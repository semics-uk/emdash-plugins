/**
 * Club memberships on the site (T189, lmsc-site #264): glue between the site's pages and Memberships' public routes,
 * in process. No JavaScript needed.
 *
 * - `<MembershipForm>` renders what `public/options` offers and posts to `/_memberships/apply`.
 * - `/_memberships/apply` (`handleMembershipRequest`): refuses cross-site posts, passes the form on (`readMembershipForm`)
 *   and sends the applicant to Stripe Checkout with a 303. Memberships checks everything and works out the price. A
 *   refusal goes back to the form with its code and the fields to fix, never what was typed
 *   (`?membership_error=&membership_fields=`).
 * - `/_memberships/thanks` (`loadMembershipThanks`): Stripe's return page, with no personal data.
 *
 * Web APIs only, no `@semics-tech/shared` (R35); prices and rules stay in Memberships.
 */
import { callPublicRoute, type PublicRouteContext, siteLog } from "@semics-tech/emdash-events/astro/lib/call";
import { isCrossSiteRequest } from "@semics-tech/emdash-events/astro/lib/checkout-form";
import { isPayUrl } from "@semics-tech/emdash-events/astro/lib/payment";

export const MEMBERSHIP_PATH = "/_memberships/apply";
export const MEMBERSHIP_THANKS_PATH = "/_memberships/thanks";
/** The form's id: a refusal comes back to `#<id>`, so the alert is in view. */
export const MEMBERSHIP_FORM_ID = "semics-membership";

/** What Memberships' `public/options` answers. */
export interface MembershipOptions {
	cycleYear: number;
	cycleStart: string;
	cycleEnd: string;
	categories: string[];
	options: Array<{
		id: string;
		label: string;
		priceMinor: number;
		applicants: number;
		needsMemberNumber: boolean;
		joiningFeeMinor: number;
	}>;
	licenceTypes: Array<{ id: string; label: string }>;
	idAcknowledgement: string;
	currency: string;
	turnstileSiteKey?: string;
}

/** One person's fields; the second person's are `second.<name>`. */
export const PERSON_FIELDS = [
	"fullName",
	"dateOfBirth",
	"phone",
	"email",
	"address",
	"postcode",
	"licenceType",
	"licenceNumber",
	"licenceExpiry",
] as const;
export type PersonField = (typeof PERSON_FIELDS)[number];

const PERSON_LABELS: Record<PersonField, string> = {
	fullName: "Full name",
	dateOfBirth: "Date of birth",
	phone: "Telephone",
	email: "Email",
	address: "Home address",
	postcode: "Postcode",
	licenceType: "Licence type",
	licenceNumber: "Licence number",
	licenceExpiry: "Licence expiry date",
};

/** What each field is called on the form, so a refusal can name what to fix. */
export const MEMBERSHIP_FIELD_LABELS: Record<string, string> = {
	category: "Membership category",
	option: "Membership option",
	memberNumber: "Membership number",
	idAcknowledged: "ID confirmation",
	...Object.fromEntries(
		PERSON_FIELDS.flatMap((f) => [
			[f, PERSON_LABELS[f]],
			[`second.${f}`, `${PERSON_LABELS[f]} (second person)`],
		]),
	),
};

/** The messages a refused application shows, by code; anything else is INTERNAL's. */
export const MEMBERSHIP_MESSAGES: Record<string, string> = {
	RENEWAL_NOT_ELIGIBLE:
		"We could not match those details to a current membership. Check your membership number, surname and category, apply as a new member, or call the club.",
	ALREADY_APPLIED: "This membership has already been renewed for the year. If that is not right, please call the club.",
	TURNSTILE_FAILED: "We could not check you are not a robot. Please try again.",
	RATE_LIMITED: "Too many tries. Please wait a few minutes and try again.",
	PAYMENT_FAILED: "We could not start the payment, and nothing was charged. Please try again later.",
	LICENCE_REQUIRED: "Memberships are not on sale on this site yet.",
	LICENCE_INVALID: "Memberships are not on sale on this site yet.",
	INTERNAL: "Something went wrong, and nothing was charged. Please try again.",
};

const CODE = /^[A-Z][A-Z0-9_]{1,63}$/;
const known = (f: unknown): f is string => typeof f === "string" && Object.hasOwn(MEMBERSHIP_FIELD_LABELS, f);

export interface MembershipState {
	code: string;
	fields: string[];
}

export function membershipMessage(state: MembershipState): string {
	if (state.code !== "BAD_REQUEST") return MEMBERSHIP_MESSAGES[state.code] ?? (MEMBERSHIP_MESSAGES.INTERNAL as string);
	if (state.fields.length === 0) return "We could not accept those details. Please check them and try again.";
	return `Please check: ${state.fields.map((f) => MEMBERSHIP_FIELD_LABELS[f]).join(", ")}.`;
}

/** A refusal read back for the form, or null. */
export function readMembershipState(url: URL): MembershipState | null {
	const code = url.searchParams.get("membership_error") ?? "";
	if (!CODE.test(code)) return null;
	return { code, fields: (url.searchParams.get("membership_fields") ?? "").split(",").filter(known) };
}

const field = (form: FormData, name: string) => {
	const v = form.get(name);
	return typeof v === "string" ? v.trim().replace(/\r\n?/g, "\n") : "";
};

/** The form as `public/apply` takes it. Memberships does all the checking, so its rules live in one place. */
export function readMembershipForm(form: FormData): Record<string, unknown> {
	const option = field(form, "option");
	const person = (prefix: string) =>
		Object.fromEntries(PERSON_FIELDS.map((f) => [f, field(form, `${prefix}${f}`)]).filter(([, v]) => v !== ""));
	const memberNumber = field(form, "memberNumber");
	const second = person("second.");
	const token = field(form, "cf-turnstile-response");
	return {
		category: field(form, "category"),
		option,
		...(memberNumber ? { memberNumber } : {}),
		// Without JavaScript the second person's fields always show: only a couple's are passed on.
		applicants: option === "couple" ? [person(""), second] : [person("")],
		idAcknowledged: field(form, "idAcknowledged") === "yes",
		...(token ? { turnstileToken: token } : {}),
		returnPath: MEMBERSHIP_THANKS_PATH,
	};
}

/** A same-site path to go back to, or "/". */
function backTo(raw: string, origin: string): string {
	if (!raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) return "/";
	try {
		const url = new URL(raw, origin);
		return url.origin === origin ? url.pathname : "/";
	} catch {
		// Not a URL on this site: go home.
		return "/";
	}
}

const errorLocation = (path: string, code: string, fields: readonly string[] = []) => {
	const q = new URLSearchParams({ membership_error: code });
	if (fields.length > 0) q.set("membership_fields", fields.join(","));
	return `${path}?${q}#${MEMBERSHIP_FORM_ID}`;
};

export type MembershipOutcome = { type: "redirect"; location: string } | { type: "forbidden" };

export interface MembershipRequestContext {
	locals: PublicRouteContext["locals"];
	url: URL;
	request: Request;
}

/** `POST /_memberships/apply`. */
export async function handleMembershipRequest(
	ctx: MembershipRequestContext,
	ids: { membershipsPluginId: string },
): Promise<MembershipOutcome> {
	if (isCrossSiteRequest(ctx.request, ctx.url)) return { type: "forbidden" };
	// No form body: an empty form, which Memberships refuses.
	const form = await ctx.request.formData().catch(() => new FormData());
	const back = backTo(field(form, "returnTo"), ctx.url.origin);
	const out = await callPublicRoute<{ url?: unknown }>(
		{ locals: ctx.locals, url: ctx.url, request: ctx.request },
		{ method: "POST", path: "public/apply", pluginId: ids.membershipsPluginId, body: readMembershipForm(form) },
	);
	// Memberships logs each refusal itself, and a crashed call is logged by callPublicRoute (T185).
	if (out.ok) {
		if (isPayUrl(out.data.url)) return { type: "redirect", location: out.data.url };
		siteLog("error", "suite.membership_checkout_url_invalid", { pluginId: ids.membershipsPluginId });
		return { type: "redirect", location: errorLocation(back, "PAYMENT_FAILED") };
	}
	const code = CODE.test(out.error.code) ? out.error.code : "INTERNAL";
	const fields = out.error.details?.fields;
	return { type: "redirect", location: errorLocation(back, code, Array.isArray(fields) ? fields.filter(known) : []) };
}

/** What `<MembershipForm>` offers; null when Memberships cannot be reached. */
export async function loadMembershipOptions(
	ctx: PublicRouteContext,
	membershipsPluginId: string,
): Promise<MembershipOptions | null> {
	const out = await callPublicRoute<MembershipOptions>(ctx, {
		method: "POST",
		path: "public/options",
		pluginId: membershipsPluginId,
		body: {},
	});
	return out.ok ? out.data : null;
}

/** How many times the thanks page refreshes itself (every 4 s) while Stripe confirms the payment. */
export const MEMBERSHIP_THANKS_TRIES = 15;
const APPLICATION_ID = /^ma_[0-9a-f]{32}$/;
const SESSION_ID = /^cs_(test|live)_\w{1,250}$/;

/**
 * What `/_memberships/thanks` shows: `cancelled` (left Stripe without paying), `paid`, `waiting` (Stripe has not
 * confirmed yet; refreshes to `refresh`), `later` (still not confirmed, or nothing to go on: the email follows) and
 * `closed` (the payment did not complete).
 */
export type MembershipThanks =
	| { state: "cancelled" | "later" | "closed" }
	| { state: "paid"; cycleYear: number }
	| { state: "waiting"; refresh: string };

export async function loadMembershipThanks(
	ctx: PublicRouteContext,
	membershipsPluginId: string,
): Promise<MembershipThanks> {
	const q = ctx.url.searchParams;
	if (q.get("cancelled") === "1") return { state: "cancelled" };
	const application = q.get("application") ?? "";
	const session = q.get("session_id") ?? "";
	if (!membershipsPluginId || !APPLICATION_ID.test(application) || !SESSION_ID.test(session)) return { state: "later" };
	const out = await callPublicRoute<{ state?: unknown; cycleYear?: unknown }>(ctx, {
		method: "POST",
		path: "public/application",
		pluginId: membershipsPluginId,
		body: { application, session },
	});
	if (!out.ok) return { state: "later" };
	if (out.data.state === "closed") return { state: "closed" };
	if (out.data.state === "paid") return { state: "paid", cycleYear: Number(out.data.cycleYear) };
	const tries = /^\d{1,3}$/.test(q.get("try") ?? "") ? Number(q.get("try")) : 0;
	if (tries >= MEMBERSHIP_THANKS_TRIES) return { state: "later" };
	const next = new URLSearchParams({ application, session_id: session, try: String(tries + 1) });
	return { state: "waiting", refresh: `${ctx.url.pathname}?${next}` };
}
