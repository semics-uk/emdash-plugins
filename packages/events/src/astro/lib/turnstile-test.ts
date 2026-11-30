// i18n-ignore-file: administrators only, in English like the setup check it sits on (T188).
/**
 * "Test Turnstile" on the setup pages, `/_events/setup` and `/_vouchers/setup` (T188, from lmsc-site).
 *
 * Why: a site key and a secret key copied from two different Turnstile widgets look fine on their own. Siteverify
 * takes the other widget's secret as valid and refuses every visitor's token like a bot's, so nothing is logged and
 * every booking or purchase is refused (LMSC's Forms plugin, 25 to 29 Nov 2026). A dummy token cannot catch this.
 * Only a real token from the saved site key, verified with the saved secret, proves the two belong together.
 *
 * So the page renders the widget with the saved site key (`TurnstileTest.astro`). The token it gets is posted back
 * to the same page, which calls `turnstileTest` here: the administrator check (the host's plugin-settings read checks
 * `plugins:manage`), the saved secret decrypted on the server, and one siteverify call. The answer is a plain
 * sentence. The secret never reaches the page.
 *
 * Runs on the site, not in the sandbox, so neither backend carries it. Web APIs only, no `@semics-tech/shared`
 * (the UI ships as source).
 */

export const SITEVERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

/** The JSON body the widget posts: `{ turnstileTest: <token> }`. */
export const TEST_FIELD = "turnstileTest";

export interface TurnstileTestContext {
	/** Astro's locals: a visitor with no `user` is refused before anything is read. */
	locals: unknown;
	/** The host's plugin-settings read for the plugin under test, with the visitor's locals (checks `plugins:manage`). */
	readSettings(): Promise<Response>;
	/** The plugin's stored `turnstileSecretKey`, decrypted on the server; throws when it cannot be. */
	readSecret(): Promise<unknown>;
	fetch(url: string, init: RequestInit): Promise<Response>;
}

export type TurnstileTestState = "match" | "mismatch" | "unset" | "retry" | "unavailable" | "forbidden" | "error";

export interface TurnstileTestResult {
	state: TurnstileTestState;
	message: string;
	/** Siteverify's own codes, for the administrator to quote. */
	codes?: string[];
}

const SAME_WIDGET =
	"Copy the site key and the secret key from the same widget in Cloudflare (Turnstile, the widget, Settings), then save and test again.";

const RESULTS = {
	forbidden: { state: "forbidden", message: "Sign in to the admin as an administrator, then open this page again." },
	error: { state: "error", message: "The test could not read the site's settings. Reload the page and try again." },
	noSecret: {
		state: "unset",
		message: "No Turnstile secret key is saved. Add it in the plugin's settings, then test again.",
	},
	noSiteKey: {
		state: "unset",
		message: "No Turnstile site key is saved. Add it in the plugin's settings, then test again.",
	},
	noToken: { state: "error", message: "The widget gave no token. Reload the page and try again." },
	unreadable: {
		state: "error",
		message:
			"The saved secret key cannot be read: the site's encryption key changed since it was saved. Save the secret key again, then test again.",
	},
	unavailable: {
		state: "unavailable",
		message: "Cloudflare could not be reached to check the token. Try again in a minute.",
	},
	match: {
		state: "match",
		message: "Keys match: Cloudflare accepted a token from the saved site key with the saved secret key.",
	},
} as const satisfies Record<string, TurnstileTestResult>;

/** Siteverify's error codes in plain words. The token is fresh from the saved site key, so a refused token means the pair. */
const CODES: Record<string, { state: TurnstileTestState; message: string }> = {
	"missing-input-secret": {
		state: "unset",
		message: "No Turnstile secret key is saved. Add it in the plugin's settings.",
	},
	"invalid-input-secret": {
		state: "mismatch",
		message: `Cloudflare does not recognise the saved secret key. ${SAME_WIDGET}`,
	},
	"invalid-input-response": {
		state: "mismatch",
		message: `Secret doesn't match this site key: it belongs to a different widget. ${SAME_WIDGET}`,
	},
	"timeout-or-duplicate": {
		state: "retry",
		message: "The test token expired before it was checked. Run the test again.",
	},
	"internal-error": {
		state: "unavailable",
		message: "Cloudflare had a problem checking the token. Try again in a minute.",
	},
};

const record = (v: unknown): Record<string, unknown> =>
	v && typeof v === "object" ? (v as Record<string, unknown>) : {};

/** What siteverify's error codes mean for the saved keys. */
export function explainCodes(codes: string[]): TurnstileTestResult {
	const known = codes.map((c) => CODES[c]).find(Boolean);
	if (known) return { ...known, codes };
	return {
		state: "error",
		message: `Cloudflare refused the test token (${codes.join(", ") || "no reason given"}). ${SAME_WIDGET}`,
		codes,
	};
}

/** The saved site key, or null when the visitor may not manage plugins or the settings cannot be read. */
export async function savedSiteKey(readSettings: () => Promise<Response>): Promise<string | null> {
	const res = await readSettings().catch(() => null);
	if (!res?.ok) return null;
	// Not JSON: no key, so the page shows no test.
	const body = record(await res.json().catch(() => null));
	const key = record(record(body.data).values).turnstileSiteKey;
	return typeof key === "string" && key.trim() ? key.trim() : null;
}

/** The page's POST: verify the widget's token with the saved secret, as the signed-in administrator. */
export async function turnstileTest(ctx: TurnstileTestContext, token: unknown): Promise<TurnstileTestResult> {
	if (!record(ctx.locals).user) return RESULTS.forbidden;
	// Shown to the administrator as the error state; nothing for the site's log.
	const res = await ctx.readSettings().catch(() => null);
	if (!res) return RESULTS.error;
	if (res.status === 401 || res.status === 403) return RESULTS.forbidden;
	// Not JSON: the error state.
	const body = record(await res.json().catch(() => null));
	if (!res.ok || body.success !== true) return RESULTS.error;
	const data = record(body.data);
	const siteKey = record(data.values).turnstileSiteKey;
	if (typeof siteKey !== "string" || !siteKey.trim()) return RESULTS.noSiteKey;
	if (record(data.secretsSet).turnstileSecretKey !== true) return RESULTS.noSecret;
	if (typeof token !== "string" || !token || token.length > 4096) return RESULTS.noToken;

	// Shown to the administrator as unreadable; nothing for the site's log.
	const secret = await ctx.readSecret().catch(() => null);
	if (typeof secret !== "string" || !secret) return RESULTS.unreadable;

	const form = new URLSearchParams({ secret, response: token });
	// Shown to the administrator; the test is theirs, not the site log's.
	const answer = await ctx.fetch(SITEVERIFY_URL, { method: "POST", body: form }).catch(() => null);
	if (!answer?.ok) return RESULTS.unavailable;
	// Not JSON: treated as a refusal with no codes, shown to the administrator.
	const result = record(await answer.json().catch(() => null));
	if (result.success === true) return RESULTS.match;
	const codes = Array.isArray(result["error-codes"])
		? result["error-codes"].filter((c): c is string => typeof c === "string")
		: [];
	return explainCodes(codes);
}

/** The JSON answer for the widget's script. */
export function turnstileTestResponse(result: TurnstileTestResult): Response {
	return Response.json(result, {
		status: result.state === "forbidden" ? 403 : 200,
		headers: { "Cache-Control": "private, no-store" },
	});
}

/** A JSON POST from the test widget (the page's other POSTs, if any, are forms). */
export function isTurnstileTestRequest(request: Request): boolean {
	return request.method === "POST" && (request.headers.get("content-type") ?? "").startsWith("application/json");
}

/** Reads the token from the widget's JSON body; anything else gives an empty token. */
export async function readTestToken(request: Request): Promise<unknown> {
	const body = record(await request.json().catch(() => null));
	return body[TEST_FIELD];
}
