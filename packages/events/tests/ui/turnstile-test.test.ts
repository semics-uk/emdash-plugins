/**
 * T188 "Test Turnstile" on the setup pages (from lmsc-site): a real token from the saved site key, verified with the
 * saved secret, tells a matching pair from keys copied off two different widgets, and says so in plain words.
 */
import { describe, expect, it } from "vitest";

import {
	explainCodes,
	isTurnstileTestRequest,
	readTestToken,
	SITEVERIFY_URL,
	savedSiteKey,
	type TurnstileTestContext,
	turnstileTest,
	turnstileTestResponse,
} from "../../src/astro/lib/turnstile-test";

const SECRET = "0x4AAA-very-secret-value";
const ok = (data: unknown) => Response.json({ success: true, data });

interface World {
	values?: Record<string, unknown>;
	secretSet?: boolean;
	settings?: Response;
	secret?: unknown;
	verify?: Response | Error;
	locals?: unknown;
}

function world(w: World = {}) {
	const sent: Array<{ url: string; body: string }> = [];
	const ctx: TurnstileTestContext = {
		locals: "locals" in w ? w.locals : { user: { id: "u1" } },
		readSettings: async () =>
			w.settings ??
			ok({
				values: { turnstileSiteKey: "0x4AAA-site", ...w.values },
				secretsSet: { turnstileSecretKey: w.secretSet ?? true },
			}),
		readSecret: async () => {
			if (w.secret instanceof Error) throw w.secret;
			return "secret" in w ? w.secret : SECRET;
		},
		fetch: async (url, init) => {
			sent.push({ url, body: String(init.body) });
			if (w.verify instanceof Error) throw w.verify;
			return w.verify ?? Response.json({ success: true, "error-codes": [] });
		},
	};
	return { ctx, sent };
}

describe("T188 Test Turnstile", () => {
	it("T188 verifies the widget's token with the saved secret and says the keys match", async () => {
		const { ctx, sent } = world();
		const result = await turnstileTest(ctx, "tok-1");
		expect(result.state).toBe("match");
		expect(result.message).toMatch(/^Keys match/);
		expect(sent).toHaveLength(1);
		expect(sent[0]?.url).toBe(SITEVERIFY_URL);
		const form = new URLSearchParams(sent[0]?.body);
		expect(form.get("secret")).toBe(SECRET);
		expect(form.get("response")).toBe("tok-1");
		expect(JSON.stringify(result)).not.toContain(SECRET);
	});

	it("T188 a secret from a different widget refuses the token: says the secret does not match the site key", async () => {
		const { ctx } = world({ verify: Response.json({ success: false, "error-codes": ["invalid-input-response"] }) });
		const result = await turnstileTest(ctx, "tok-1");
		expect(result.state).toBe("mismatch");
		expect(result.message).toContain("Secret doesn't match this site key");
		expect(result.message).toContain("same widget");
		expect(result.codes).toEqual(["invalid-input-response"]);
	});

	it("T188 each siteverify code is in plain words", () => {
		expect(explainCodes(["invalid-input-secret"]).message).toContain("does not recognise the saved secret key");
		expect(explainCodes(["timeout-or-duplicate"]).state).toBe("retry");
		expect(explainCodes(["internal-error"]).state).toBe("unavailable");
		expect(explainCodes(["missing-input-secret"]).state).toBe("unset");
		const odd = explainCodes(["bad-request"]);
		expect(odd.state).toBe("error");
		expect(odd.message).toContain("bad-request");
	});

	it("T188 refuses a visitor who is not signed in or may not manage plugins, before reading or calling anything", async () => {
		const out = world({ locals: {} });
		expect((await turnstileTest(out.ctx, "tok")).state).toBe("forbidden");
		expect(out.sent).toHaveLength(0);
		const denied = world({ settings: Response.json({ success: false }, { status: 403 }) });
		expect((await turnstileTest(denied.ctx, "tok")).state).toBe("forbidden");
		expect(denied.sent).toHaveLength(0);
		expect(turnstileTestResponse({ state: "forbidden", message: "x" }).status).toBe(403);
	});

	it("T188 says what is missing: no site key, no secret, no token, an unreadable secret", async () => {
		expect((await turnstileTest(world({ values: { turnstileSiteKey: "" } }).ctx, "tok")).message).toContain(
			"No Turnstile site key",
		);
		expect((await turnstileTest(world({ secretSet: false }).ctx, "tok")).message).toContain("No Turnstile secret key");
		expect((await turnstileTest(world().ctx, "")).state).toBe("error");
		expect((await turnstileTest(world().ctx, 42)).state).toBe("error");
		const lost = world({ secret: new Error("cannot decrypt") });
		const result = await turnstileTest(lost.ctx, "tok");
		expect(result.message).toContain("encryption key changed");
		expect(lost.sent).toHaveLength(0);
	});

	it("T188 Cloudflare down or failing is not blamed on the keys", async () => {
		expect((await turnstileTest(world({ verify: new Error("net") }).ctx, "tok")).state).toBe("unavailable");
		expect((await turnstileTest(world({ verify: new Response("no", { status: 502 }) }).ctx, "tok")).state).toBe(
			"unavailable",
		);
	});

	it("T188 the page reads the saved site key, and nothing without the administrator's settings", async () => {
		expect(await savedSiteKey(world().ctx.readSettings)).toBe("0x4AAA-site");
		expect(await savedSiteKey(async () => Response.json({}, { status: 403 }))).toBeNull();
		expect(await savedSiteKey(async () => ok({ values: {} }))).toBeNull();
	});

	it("T188 only the widget's JSON post is a test; the page's forms are not", async () => {
		const json = new Request("https://site.test/_events/setup", {
			method: "POST",
			headers: { "content-type": "application/json" },
			body: JSON.stringify({ turnstileTest: "tok" }),
		});
		expect(isTurnstileTestRequest(json)).toBe(true);
		expect(await readTestToken(json)).toBe("tok");
		const form = new Request("https://site.test/_vouchers/setup", { method: "POST", body: new URLSearchParams() });
		expect(isTurnstileTestRequest(form)).toBe(false);
		expect(isTurnstileTestRequest(new Request("https://site.test/_events/setup"))).toBe(false);
	});
});
