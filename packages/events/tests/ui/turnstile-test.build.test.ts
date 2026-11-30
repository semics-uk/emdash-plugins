// T188: the Test Turnstile wiring on both setup pages (source checks; the logic is in turnstile-test.test.ts).
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), "utf8");

describe("T188 Test Turnstile on the setup pages", () => {
	it("T188 both setup pages check the origin first and carry the test; the widget names the hostname problem", () => {
		const events = read("../../src/astro/SetupPage.astro");
		expect(events.indexOf("isCrossSiteRequest(Astro.request")).toBeGreaterThan(-1);
		expect(events.indexOf("isCrossSiteRequest(Astro.request")).toBeLessThan(events.indexOf("readTestToken("));
		expect(events).toContain('getPluginSetting(pluginId, "turnstileSecretKey")');
		expect(events).toContain("<TurnstileTest siteKey={siteKey} />");
		const vouchers = read("../../../events-suite/src/astro/VouchersSetupPage.astro");
		expect(vouchers.indexOf("isCrossSiteRequest(Astro.request")).toBeLessThan(vouchers.indexOf("readTestToken("));
		expect(vouchers).toContain('getPluginSetting(vouchersPluginId, "turnstileSecretKey")');
		expect(vouchers).toContain("<TurnstileTest siteKey={siteKey} />");
		const widget = read("../../src/astro/TurnstileTest.astro");
		expect(widget).toContain("render=explicit&onload=semicsTurnstileTest");
		expect(widget).toContain("Hostname Management");
		expect(read("../../package.json")).toContain('"./astro/TurnstileTest.astro": "./src/astro/TurnstileTest.astro"');
	});
});
