import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { collectFields, saveMembershipKept, takeMembershipKept } from "../src/astro/lib/keep-form";
import {
	handleMembershipRequest,
	loadMembershipOptions,
	loadMembershipThanks,
	MEMBERSHIP_FORM_ID,
	MEMBERSHIP_PATH,
	MEMBERSHIP_THANKS_TRIES,
	membershipMessage,
	readMembershipForm,
	readMembershipState,
} from "../src/astro/lib/membership";
import { eventsSuite } from "../src/index";

// T189 (lmsc-site #264): <MembershipForm> posts to /_memberships/apply, which asks Memberships' public/apply in process and
// sends the applicant to Stripe. Memberships is faked here; its own host tests run the real plugin.

const ID = "semics-memberships";
const ORIGIN = "https://site.example";
const STRIPE = "https://checkout.stripe.com/c/pay/cs_test_1";
const ok = (data: Record<string, unknown>) => ({ success: true, data: { ok: true, ...data } });
const refused = (code: string, extra = {}) => ({
	success: true,
	data: { ok: false, error: { code, message: code }, ...extra },
});

function host(respond: (path: string, body: Record<string, unknown>) => unknown) {
	const calls: Array<{ id: string; path: string; body: Record<string, unknown> }> = [];
	const handler = async (id: string, _method: string, path: string, request: Request) => {
		const body = (await request.json()) as Record<string, unknown>;
		calls.push({ id, path, body });
		return respond(path, body);
	};
	return { calls, locals: { emdash: { handlePublicPluginApiRoute: handler } } as never };
}

const PERSON = {
	fullName: " Ada Lovelace ",
	dateOfBirth: "1990-05-01",
	phone: "01675 000000",
	email: "ada@example.com",
	address: "1 Lane\r\nTown",
	postcode: "B76 0BG",
	licenceType: "shotgun",
	licenceNumber: "SGC123",
	licenceExpiry: "2029-01-01",
};
const FORM = {
	returnTo: "/membership-renewal",
	category: "Air Rifle",
	option: "individual",
	...PERSON,
	idAcknowledged: "yes",
	"cf-turnstile-response": "ts",
};
const formData = (fields: Record<string, string>) => {
	const f = new FormData();
	for (const [k, v] of Object.entries(fields)) f.set(k, v);
	return f;
};
const run = (h: ReturnType<typeof host>, fields: Record<string, string>, headers: Record<string, string> = {}) => {
	const request = new Request(`${ORIGIN}${MEMBERSHIP_PATH}`, {
		method: "POST",
		body: new URLSearchParams(fields),
		headers: { "sec-fetch-site": "same-origin", ...headers },
	});
	return handleMembershipRequest({ locals: h.locals, url: new URL(request.url), request }, { membershipsPluginId: ID });
};

describe("T189 the membership form's post", () => {
	it("passes the fields on trimmed, and a second person only for a couple", () => {
		const one = readMembershipForm(formData({ ...FORM, "second.fullName": "Bob" }));
		expect(one).toEqual({
			category: "Air Rifle",
			option: "individual",
			applicants: [{ ...PERSON, fullName: "Ada Lovelace", address: "1 Lane\nTown" }],
			idAcknowledged: true,
			turnstileToken: "ts",
			returnPath: "/_memberships/thanks",
		});
		const two = readMembershipForm(formData({ ...FORM, option: "couple", "second.fullName": "Bob" }));
		expect((two.applicants as unknown[])[1]).toEqual({ fullName: "Bob" });
		expect(readMembershipForm(formData({ ...FORM, idAcknowledged: "" })).idAcknowledged).toBe(false);
		expect(readMembershipForm(formData({ ...FORM, option: "renewal", memberNumber: "42" })).memberNumber).toBe("42");
	});

	it("sends the applicant to Stripe", async () => {
		const h = host(() => ok({ url: STRIPE }));
		expect(await run(h, FORM)).toEqual({ type: "redirect", location: STRIPE });
		expect(h.calls).toMatchObject([{ id: ID, path: "public/apply" }]);
	});

	it("a refusal goes back to the form naming the known fields, never what was typed", async () => {
		const h = host(() => refused("BAD_REQUEST", { fields: ["email", "second.phone", "applicants", "<x>"] }));
		const out = await run(h, FORM);
		const location = out.type === "redirect" ? out.location : "";
		const url = new URL(location, ORIGIN);
		expect(url.pathname).toBe("/membership-renewal");
		expect(url.hash).toBe(`#${MEMBERSHIP_FORM_ID}`);
		for (const typed of ["Ada", "example.com", "SGC123", "1990"]) expect(location).not.toContain(typed);
		const state = readMembershipState(url);
		expect(state).toEqual({ code: "BAD_REQUEST", fields: ["email", "second.phone"] });
		expect(membershipMessage(state as never)).toBe("Please check: Email, Telephone (second person).");
	});

	it("says what to do for the other refusals, and never leaves the site", async () => {
		const out = await run(
			host(() => refused("RENEWAL_NOT_ELIGIBLE")),
			{ ...FORM, returnTo: "//evil.example" },
		);
		expect(out).toEqual({
			type: "redirect",
			location: `/?membership_error=RENEWAL_NOT_ELIGIBLE#${MEMBERSHIP_FORM_ID}`,
		});
		expect(membershipMessage({ code: "RENEWAL_NOT_ELIGIBLE", fields: [] })).toContain("apply as a new member");
		expect(membershipMessage({ code: "NEW_CODE", fields: [] })).toContain("Something went wrong");
		expect(membershipMessage({ code: "BAD_REQUEST", fields: [] })).toContain("could not accept");
		expect(readMembershipState(new URL(`${ORIGIN}/?membership_error=<b>`))).toBeNull();
	});

	it("refuses a cross-site post and a payment page that is not https", async () => {
		const h = host(() => ok({ url: "http://evil.example" }));
		expect(await run(h, FORM, { "sec-fetch-site": "cross-site", origin: "https://evil.example" })).toEqual({
			type: "forbidden",
		});
		expect(h.calls).toHaveLength(0);
		expect(await run(h, FORM)).toMatchObject({ location: expect.stringContaining("PAYMENT_FAILED") });
	});
});

describe("T189 the membership thanks page", () => {
	const q = `application=ma_${"a".repeat(32)}&session_id=cs_test_1`;
	const thanks = (respond: () => unknown, query = q) =>
		loadMembershipThanks({ locals: host(respond).locals, url: new URL(`${ORIGIN}/_memberships/thanks?${query}`) }, ID);

	it("shows the payment's state, refreshing only so many times", async () => {
		expect(await thanks(() => ok({}), "cancelled=1")).toEqual({ state: "cancelled" });
		expect(await thanks(() => ok({ state: "paid", cycleYear: 2027 }))).toEqual({ state: "paid", cycleYear: 2027 });
		expect(await thanks(() => ok({ state: "closed" }))).toEqual({ state: "closed" });
		expect(await thanks(() => ok({ state: "pending" }))).toMatchObject({
			state: "waiting",
			refresh: expect.stringContaining("try=1"),
		});
		expect(await thanks(() => ok({ state: "pending" }), `${q}&try=${MEMBERSHIP_THANKS_TRIES}`)).toEqual({
			state: "later",
		});
		expect(await thanks(() => refused("NOT_FOUND"))).toEqual({ state: "later" });
		expect(await thanks(() => ok({ state: "paid" }), "application=x&session_id=y")).toEqual({ state: "later" });
	});

	it("options: what the form shows, or null when Memberships can't be reached", async () => {
		const ctx = (r: () => unknown) => ({ locals: host(r).locals, url: new URL(ORIGIN) });
		expect(
			await loadMembershipOptions(
				ctx(() => ok({ cycleYear: 2027 })),
				ID,
			),
		).toMatchObject({ cycleYear: 2027 });
		expect(
			await loadMembershipOptions(
				ctx(() => refused("INTERNAL")),
				ID,
			),
		).toBeNull();
	});
});

describe("T189 the form component", () => {
	const source = readFileSync(new URL("../src/astro/MembershipForm.astro", import.meta.url), "utf8");

	it("marks dates of birth and licence details as never kept in the browser", () => {
		for (const f of ["dateOfBirth", "licenceNumber", "licenceExpiry"])
			expect(source.split("\n").find((l) => l.includes(`name("${f}")`))).toContain("data-private");
		expect(source).toContain('hasAttribute("data-private")');
	});

	it("keeps the rest once, only after a refusal", () => {
		const data = new Map<string, string>();
		const storage = {
			getItem: (k: string) => data.get(k) ?? null,
			setItem: (k: string, v: string) => void data.set(k, v),
			removeItem: (k: string) => void data.delete(k),
		};
		const typed = [{ name: "fullName", type: "text", value: "Ada" }];
		const after = new URLSearchParams("membership_error=BAD_REQUEST");
		saveMembershipKept(storage, typed, 1000);
		expect(takeMembershipKept(storage, after, 2000)).toEqual(collectFields(typed));
		expect(takeMembershipKept(storage, after, 2000)).toBeNull();
		saveMembershipKept(storage, typed, 1000);
		expect(takeMembershipKept(storage, new URLSearchParams(), 2000)).toBeNull();
	});

	it("its pages are injected only with memberships, and exported", () => {
		const routes = (options: Parameters<typeof eventsSuite>[0]) => {
			const out: string[] = [];
			for (const i of eventsSuite(options).integrations)
				i.hooks["astro:config:setup"]({ injectRoute: (r) => void out.push(r.pattern), updateConfig: () => {} });
			return out.filter((p) => p.startsWith("/_memberships/"));
		};
		expect(routes({})).toEqual([]);
		expect(routes({ memberships: { pluginId: "r_m" } })).toEqual(["/_memberships/apply", "/_memberships/thanks"]);
		const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
		for (const e of ["MembershipForm.astro", "MembershipThanks.astro", "membership-endpoint"])
			expect(pkg.exports[`./astro/${e}`], e).toBeTruthy();
	});
});
