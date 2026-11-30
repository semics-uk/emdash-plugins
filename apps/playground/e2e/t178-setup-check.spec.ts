import { expect, type Page, test } from "@playwright/test";

import { saveSettings } from "./harness/pro";

// T178: the Events setup check (field mapping, encryption key, Turnstile) runs on the site at
// `/_events/setup`, not in the sandboxed backend. Administrators only: the host's own plugin-settings read
// checks the session. No secret value reaches the browser, only whether each one is readable.

test.describe.configure({ mode: "serial" });

/** Signs the browser context in as the seeded admin through the real magic-link flow (mail capture). */
async function signIn(page: Page, baseURL: string) {
	const origin = { origin: baseURL, "x-forwarded-for": "198.51.100.178" };
	const sent = await page.request.post("/_emdash/api/auth/magic-link/send", {
		data: { email: "admin@example.com" },
		headers: origin,
	});
	expect(sent.ok(), await sent.text()).toBe(true);
	let token: string | undefined;
	for (let i = 0; i < 20 && !token; i++) {
		const { messages } = (await (await page.request.get("/e2e/mail?to=admin%40example.com")).json()) as {
			messages: Array<{ text?: string; html?: string }>;
		};
		const last = messages.at(-1);
		token = /[?&]token=([A-Za-z0-9_-]+)/.exec(`${last?.text ?? ""} ${last?.html ?? ""}`)?.[1];
		if (!token) await page.waitForTimeout(250);
	}
	expect(token, "magic link token").toBeDefined();
	const verified = await page.request.post("/_emdash/api/auth/magic-link/verify", { data: { token }, headers: origin });
	expect(verified.ok(), await verified.text()).toBe(true);
}

test("T178 the setup check is refused signed out and shows the mapping to an administrator", async ({
	page,
	baseURL,
}) => {
	const anonymous = await page.goto("/_events/setup");
	expect(anonymous?.status()).toBe(403);
	await expect(page.getByTestId("setup-forbidden")).toBeVisible();
	await expect(page.getByTestId("setup-fields")).toHaveCount(0);

	await signIn(page, baseURL as string);
	const res = await page.goto("/_events/setup");
	expect(res?.status()).toBe(200);
	await expect(page.getByTestId("setup-page")).toHaveAttribute("data-state", "ok");
	const fields = page.getByTestId("setup-fields");
	await expect(fields).toContainText("Events collection");
	await expect(fields).toContainText("Start field");
	await expect(page.getByRole("link", { name: "Open plugin settings" })).toHaveAttribute(
		"href",
		"/_emdash/admin/plugins-manager/semics-events/settings",
	);
	expect(res?.headers()["cache-control"]).toContain("no-store");
});

// T188: Test Turnstile. The browser gets a stand-in api.js (explicit render, like Cloudflare's); the server's
// siteverify is answered by e2e/harness/stripe-preload.mjs, which passes only TURNSTILE_PASS. So a token
// "from another widget" is any other token: siteverify refuses it with invalid-input-response, as Cloudflare
// does for a secret from a different widget.
const TURNSTILE_PASS = "e2e-turnstile-pass";

/** Turnstile's api.js in explicit mode: renders a box, then gives the token or a widget error code. */
const explicitStub = (outcome: { token: string } | { error: string }) => `(function () {
	window.turnstile = {
		render: function (el, opts) {
			var box = document.createElement("div");
			box.setAttribute("data-turnstile-stub", "");
			el.appendChild(box);
			setTimeout(function () {
				${"token" in outcome ? `opts.callback(${JSON.stringify(outcome.token)});` : `opts["error-callback"](${JSON.stringify(outcome.error)});`}
			}, 50);
			return "w1";
		},
		remove: function () {},
	};
	var onload = new URL(document.currentScript.src).searchParams.get("onload");
	if (onload && typeof window[onload] === "function") window[onload]();
})();`;

async function stubTurnstile(page: Page, outcome: { token: string } | { error: string }) {
	await page.unroute("https://challenges.cloudflare.com/**");
	await page.route("https://challenges.cloudflare.com/**", (route) =>
		route.fulfill({ status: 200, contentType: "text/javascript", body: explicitStub(outcome) }),
	);
}

test("T188 Test Turnstile says whether the saved keys match, and names a hostname the widget refuses", async ({
	page,
	baseURL,
}) => {
	await signIn(page, baseURL as string);
	await page.goto("/_events/setup");
	await expect(page.getByTestId("turnstile-test-result")).toContainText("No Turnstile site key is saved");

	await saveSettings(page.request, { turnstileSiteKey: "1x00000000000000000000AA", turnstileSecretKey: "e2e-secret" });
	try {
		await stubTurnstile(page, { token: TURNSTILE_PASS });
		await page.goto("/_events/setup");
		const result = page.getByTestId("turnstile-test-result");
		await expect(result).toHaveAttribute("data-state", "match");
		await expect(result).toContainText("Keys match");
		await expect(page.locator("body")).not.toContainText("e2e-secret");

		await stubTurnstile(page, { token: "token-from-another-widget" });
		await page.goto("/_events/setup");
		await expect(result).toHaveAttribute("data-state", "mismatch");
		await expect(result).toContainText("Secret doesn't match this site key");

		await stubTurnstile(page, { error: "110200" });
		await page.goto("/_events/setup");
		await expect(result).toHaveAttribute("data-state", "widget");
		await expect(result).toContainText("is not in the widget's allowed hostnames");
		await expect(result).toContainText(new URL(baseURL as string).hostname);

		// Test again, once the problem is fixed, without reloading.
		await stubTurnstile(page, { token: TURNSTILE_PASS });
		await page.evaluate(() => {
			// The stand-in script is loaded again so its render gives the new outcome.
			const s = document.createElement("script");
			s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
			document.head.appendChild(s);
		});
		await page.waitForFunction(() => (window as unknown as { turnstile?: unknown }).turnstile);
		await page.getByTestId("turnstile-test-run").click();
		await expect(result).toHaveAttribute("data-state", "match");

		// Signed out, the test answers 403 and verifies nothing.
		const out = await page.context().browser()?.newContext({ baseURL });
		const anon = await out?.request.post("/_events/setup", {
			data: { turnstileTest: TURNSTILE_PASS },
			headers: { "content-type": "application/json", origin: baseURL as string },
		});
		expect(anon?.status()).toBe(403);
		await out?.close();
	} finally {
		await saveSettings(page.request, { turnstileSiteKey: "", turnstileSecretKey: "" });
	}
});
