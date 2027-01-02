import { readFileSync } from "node:fs";
import esignCore from "@semics-tech/emdash-esign";
import { esignUi } from "@semics-tech/emdash-esign/ui";
import eventsCore from "@semics-tech/emdash-events";
import { PAGE_CSS, pageCss } from "@semics-tech/emdash-events/integration";
import { eventsUi } from "@semics-tech/emdash-events/ui";
import { describe, expect, it } from "vitest";

import { eventsSuite, suiteIntegration } from "../src/index";

// SX-FR-01: one call gives a site both cores, both UI kits and the Astro integrations, and every
// part is told the plugin id of each core it talks to (registry installs use `r_…` ids, S7/T005).

interface Injected {
	pattern: string;
	entrypoint: string;
}

/** Runs an integration's setup hook and returns the routes it injects and its virtual modules' source. */
function setUp(integration: { hooks: { "astro:config:setup": (args: never) => void } }) {
	const routes: Injected[] = [];
	const modules: Record<string, string> = {};
	integration.hooks["astro:config:setup"]({
		injectRoute: (route: Injected) => routes.push(route),
		updateConfig: ({ vite }: { vite: { plugins: Array<Record<string, (id: string) => unknown>> } }) => {
			for (const plugin of vite.plugins) {
				for (const id of [
					"virtual:semics-events/config",
					"virtual:semics-esign/config",
					"virtual:semics-events-suite/config",
				]) {
					const resolved = plugin.resolveId?.(id);
					if (typeof resolved === "string") modules[id] = String(plugin.load?.(resolved));
				}
			}
		},
	} as never);
	return { routes, modules };
}

/** The ids a generated virtual module exports (`export const name = <json>;`); `page` has its own tests below. */
function exportsOf(source: string | undefined): Record<string, unknown> {
	const out: Record<string, unknown> = {};
	for (const [, name, json] of (source ?? "").matchAll(/export const (\w+) = (.*?);$/gm)) {
		if (name !== "page") out[name as string] = JSON.parse(json as string);
	}
	return out;
}

function wiring(suite: ReturnType<typeof eventsSuite>) {
	const all = suite.integrations.map(setUp);
	return {
		routes: all.flatMap((a) => a.routes),
		events: exportsOf(all.map((a) => a.modules["virtual:semics-events/config"]).find(Boolean)),
		esign: exportsOf(all.map((a) => a.modules["virtual:semics-esign/config"]).find(Boolean)),
		suite: exportsOf(all.map((a) => a.modules["virtual:semics-events-suite/config"]).find(Boolean)),
	};
}

describe("eventsSuite() (SX-FR-01)", () => {
	it("SX-FR-01 returns both sandboxed cores and both UI descriptors to spread into emdash()", () => {
		const suite = eventsSuite();
		expect(suite.sandboxed).toEqual([eventsCore, esignCore]);
		expect(suite.plugins).toEqual([eventsUi(), esignUi()]);
		expect(suite.integrations.map((i) => i.name)).toEqual(["semics-events", "semics-esign", "semics-events-suite"]);
	});

	it("SX-FR-01 the plugin ids come from the core descriptors and reach both UI entries and the suite glue", () => {
		const suite = eventsSuite();
		expect(suite.pluginIds).toEqual({ events: eventsCore.id, esign: esignCore.id });
		const wired = wiring(suite);
		expect(wired.events).toEqual({ pluginId: eventsCore.id, esignPluginId: esignCore.id });
		expect(wired.esign).toEqual({ pluginId: esignCore.id });
		expect(wired.suite).toEqual({ eventsPluginId: eventsCore.id, esignPluginId: esignCore.id });
	});

	it("SX-FR-01 registry installs: the r_… ids are passed through and no core is loaded from npm", () => {
		const suite = eventsSuite({ events: { pluginId: "r_events123" }, esign: { pluginId: "r_esign456" } });
		expect(suite.sandboxed).toEqual([]);
		expect(suite.plugins).toEqual([eventsUi(), esignUi()]);
		const wired = wiring(suite);
		expect(wired.events).toEqual({ pluginId: "r_events123", esignPluginId: "r_esign456" });
		expect(wired.esign).toEqual({ pluginId: "r_esign456" });
		expect(wired.suite).toEqual({ eventsPluginId: "r_events123", esignPluginId: "r_esign456" });
	});

	it("SX-FR-01 a Pro build's descriptor replaces the Free core and keeps its id", () => {
		const pro = { ...eventsCore, entrypoint: "@semics-tech/some-pro-build/sandbox" };
		const suite = eventsSuite({ events: pro });
		expect(suite.sandboxed).toEqual([pro, esignCore]);
		expect(wiring(suite).suite).toMatchObject({ eventsPluginId: pro.id });
	});

	it("SX-FR-01 one core from npm, the other from the registry", () => {
		const suite = eventsSuite({ esign: { pluginId: "r_esign456" } });
		expect(suite.sandboxed).toEqual([eventsCore]);
		expect(wiring(suite).events).toEqual({ pluginId: eventsCore.id, esignPluginId: "r_esign456" });
	});

	it("SX-FR-01 refuses a plugin id that could not be a route segment", () => {
		for (const pluginId of ["", " ", "a/b", "../x", "x".repeat(200)]) {
			expect(() => eventsSuite({ events: { pluginId } }), JSON.stringify(pluginId)).toThrow(/plugin id/);
		}
	});

	it("SX-FR-02 injects the waiver booking page, plus the pages of both products", () => {
		const { routes } = wiring(eventsSuite());
		expect(routes.map((r) => r.pattern)).toEqual(
			expect.arrayContaining([
				"/_events/checkout",
				"/booking",
				"/_events/sign",
				"/sign/[token]",
				"/verify",
				"/_events/waiver",
			]),
		);
		expect(routes.find((r) => r.pattern === "/_events/waiver")?.entrypoint).toBe(
			"@semics-tech/emdash-events-suite/astro/WaiverPage.astro",
		);
	});

	it("SX-FR-05 the booking page reconciles through the suite's module; SX-FR-07 the catalogue page is injected", () => {
		const suite = eventsSuite();
		const { routes } = wiring(suite);
		expect(routes.find((r) => r.pattern === "/_events/templates")?.entrypoint).toBe(
			"@semics-tech/emdash-events-suite/astro/TemplatesPage.astro",
		);
		const source = setUp(suite.integrations[0] as never).modules["virtual:semics-events/config"];
		expect(source).toContain(
			'export { reconcileBooking as reconcile } from "@semics-tech/emdash-events-suite/astro/lib/reconcile";',
		);
	});

	it("SX-FR-02 suiteIntegration() alone needs both ids", () => {
		const { modules } = setUp(suiteIntegration({ eventsPluginId: "r_a", esignPluginId: "r_b" }));
		expect(exportsOf(modules["virtual:semics-events-suite/config"])).toEqual({
			eventsPluginId: "r_a",
			esignPluginId: "r_b",
		});
	});
});

// T166 (T163 §4a, §6): Vouchers is an optional third core. Without it a site's wiring is exactly as before.
describe("T166 R16 eventsSuite({ vouchers })", () => {
	it("R16 without vouchers: no Stripe endpoint, no voucher wiring", () => {
		const { routes } = wiring(eventsSuite());
		expect(routes.map((r) => r.pattern)).not.toContain("/_semics/stripe");
		expect(eventsSuite().pluginIds).not.toHaveProperty("vouchers");
	});

	it("R16 with a Vouchers id: the site's Stripe endpoint, and the id reaches Events' checkout and the suite pages", () => {
		const suite = eventsSuite({ vouchers: { pluginId: "r_vouchers1" } });
		expect(suite.pluginIds).toEqual({ events: eventsCore.id, esign: esignCore.id, vouchers: "r_vouchers1" });
		expect(suite.sandboxed).toEqual([eventsCore, esignCore]);
		const wired = wiring(suite);
		expect(wired.routes.find((r) => r.pattern === "/_semics/stripe")?.entrypoint).toBe(
			"@semics-tech/emdash-events-suite/astro/stripe-endpoint",
		);
		expect(wired.suite).toMatchObject({ vouchersPluginId: "r_vouchers1" });
		expect(wired.events).toMatchObject({ vouchersPluginId: "r_vouchers1" });
		const source = setUp(suite.integrations[0] as never).modules["virtual:semics-events/config"];
		expect(source).toContain('export { holdVoucher } from "@semics-tech/emdash-events-suite/astro/lib/voucher";');
	});

	it("R16 a Vouchers descriptor is loaded from npm with the other cores", () => {
		const vouchers = { ...eventsCore, id: "semics-vouchers", entrypoint: "@semics-tech/emdash-vouchers-pro/sandbox" };
		const suite = eventsSuite({ vouchers });
		expect(suite.sandboxed).toEqual([eventsCore, esignCore, vouchers]);
		expect(suite.pluginIds.vouchers).toBe("semics-vouchers");
	});
});

// T189: Memberships is an optional core too; it needs the site's Stripe endpoint and nothing else from the suite.
describe("T189 eventsSuite({ memberships })", () => {
	it("loads the core, gives the Stripe endpoint its id, and injects no voucher pages", () => {
		const memberships = {
			...eventsCore,
			id: "semics-memberships",
			entrypoint: "@semics-tech/emdash-memberships-pro/sandbox",
		};
		const suite = eventsSuite({ memberships });
		expect(suite.sandboxed).toEqual([eventsCore, esignCore, memberships]);
		expect(suite.pluginIds).toEqual({ events: eventsCore.id, esign: esignCore.id, memberships: "semics-memberships" });
		const wired = wiring(suite);
		const patterns = wired.routes.map((r) => r.pattern);
		expect(patterns).toContain("/_semics/stripe");
		expect(patterns).not.toContain("/_vouchers/buy");
		expect(wired.suite).toMatchObject({ membershipsPluginId: "semics-memberships" });
		expect(wired.suite).not.toHaveProperty("vouchersPluginId");
	});

	it("with Vouchers as well, the Stripe endpoint is injected once", () => {
		const wired = wiring(eventsSuite({ vouchers: { pluginId: "r_v" }, memberships: { pluginId: "r_m" } }));
		expect(wired.routes.filter((r) => r.pattern === "/_semics/stripe")).toHaveLength(1);
		expect(wired.suite).toMatchObject({ vouchersPluginId: "r_v", membershipsPluginId: "r_m" });
	});
});

// T168 (T163 §4, §5): with Vouchers the site also gets the buying endpoint, the voucher page, the thank-you page and
// the activity setup page; <BuyVoucher> is exported for the site's own page. Without Vouchers none of them.
describe("T168 R16 the voucher pages", () => {
	const VOUCHER_ROUTES = ["/_vouchers/buy", "/_vouchers/v", "/_vouchers/thanks", "/_vouchers/setup"];

	it("R16 are injected only with vouchers", () => {
		const without = wiring(eventsSuite()).routes.map((r) => r.pattern);
		for (const route of VOUCHER_ROUTES) expect(without).not.toContain(route);
		const routes = wiring(eventsSuite({ vouchers: { pluginId: "r_vouchers1" } })).routes;
		const injected = routes.filter((r) => VOUCHER_ROUTES.includes(r.pattern)).map((r) => [r.pattern, r.entrypoint]);
		expect(Object.fromEntries(injected)).toEqual({
			"/_vouchers/buy": "@semics-tech/emdash-events-suite/astro/buy-endpoint",
			"/_vouchers/v": "@semics-tech/emdash-events-suite/astro/VoucherPage.astro",
			"/_vouchers/thanks": "@semics-tech/emdash-events-suite/astro/VoucherThanks.astro",
			"/_vouchers/setup": "@semics-tech/emdash-events-suite/astro/VouchersSetupPage.astro",
		});
	});

	it("R16 the package exports <BuyVoucher> and each injected page", () => {
		const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as {
			exports: Record<string, string>;
		};
		for (const entry of [
			"./astro/BuyVoucher.astro",
			"./astro/VoucherPage.astro",
			"./astro/VoucherThanks.astro",
			"./astro/VouchersSetupPage.astro",
			"./astro/buy-endpoint",
		]) {
			expect(pkg.exports[entry], entry).toBeTruthy();
		}
	});
});

describe("page options", () => {
	it("reach both the booking page and the waiver page", () => {
		const page = { theme: { accent: "#123456" }, eventPath: "/activities/{slug}" };
		const suite = eventsSuite({ page });
		const sources = suite.integrations.flatMap((i) => Object.values(setUp(i as never).modules));
		const pages = sources.filter((s) => s.includes(`export const page = ${JSON.stringify(page)};`));
		expect(pages).toHaveLength(2);
	});

	it("default to none", () => {
		const sources = eventsSuite().integrations.flatMap((i) => Object.values(setUp(i as never).modules));
		expect(sources.filter((s) => s.includes("export const page = {};"))).toHaveLength(2);
	});
});

// T169: e-sign's own pages (/sign, /signed, /verify) look like the booking and waiver pages: the suite hands
// esignIntegration({ page }) the Events page sheet with the site's theme, its stylesheet and its brand.
describe("T169 page options reach e-sign's pages", () => {
	const esignPage = (suite: ReturnType<typeof eventsSuite>) => {
		const source = suite.integrations
			.map((i) => setUp(i as never).modules["virtual:semics-esign/config"])
			.find(Boolean);
		const json = /^export const page = (.*);$/m.exec(source ?? "")?.[1];
		return json === undefined ? undefined : JSON.parse(json);
	};

	it("T169 the site's theme, stylesheet and brand, as the exact sheet the waiver page sends", () => {
		const page = {
			theme: { accent: "#1f3a2e", "heading-font": "Georgia, serif" },
			stylesheet: "/brand/fonts.css",
			brand: { name: "Lea Marston Shooting Club", logo: "/brand/logo.png", address: "Blackgreaves Lane" },
			eventPath: "/activities/{slug}",
		};
		expect(esignPage(eventsSuite({ page }))).toEqual({
			css: pageCss(page),
			stylesheet: "/brand/fonts.css",
			brand: page.brand,
		});
	});

	it("T169 a site with no page options still gets the plain page sheet, never a bare page", () => {
		expect(esignPage(eventsSuite())).toEqual({ css: PAGE_CSS });
	});
});

// T171: "Book with this voucher" is opt-in, so a site that takes no bookings online (staff redeem by hand) sees no
// change: `vouchers: { core, book: true }` or `book: { listPath }` (where a money voucher's button goes).
describe("T171 R16 eventsSuite({ vouchers: { core, book } })", () => {
	it("R16 without book: no booking link in the suite config", () => {
		expect(wiring(eventsSuite({ vouchers: { pluginId: "r_vouchers1" } })).suite).not.toHaveProperty("voucherBook");
		expect(
			wiring(eventsSuite({ vouchers: { core: { pluginId: "r_vouchers1" }, book: false } })).suite,
		).not.toHaveProperty("voucherBook");
	});

	it("R16 the core may be wrapped: same ids and loading as before", () => {
		const vouchers = { ...eventsCore, id: "semics-vouchers", entrypoint: "@semics-tech/emdash-vouchers-pro/sandbox" };
		const suite = eventsSuite({ vouchers: { core: vouchers, book: true } });
		expect(suite.sandboxed).toEqual([eventsCore, esignCore, vouchers]);
		expect(suite.pluginIds.vouchers).toBe("semics-vouchers");
		expect(wiring(suite).suite).toMatchObject({ vouchersPluginId: "semics-vouchers" });
	});

	it("R16 book: true lists activities at /events; a site path may replace it", () => {
		const on = wiring(eventsSuite({ vouchers: { core: { pluginId: "r_vouchers1" }, book: true } })).suite;
		expect(on.voucherBook).toEqual({ listPath: "/events" });
		const list = wiring(
			eventsSuite({ vouchers: { core: { pluginId: "r_vouchers1" }, book: { listPath: "/whats-on" } } }),
		).suite;
		expect(list.voucherBook).toEqual({ listPath: "/whats-on" });
	});

	it("R16 refuses a list path that is not a plain path on this site", () => {
		for (const listPath of ["https://evil.example/", "//evil.example", "/a?b=1", "/a#x", "events"]) {
			expect(
				() => eventsSuite({ vouchers: { core: { pluginId: "r_vouchers1" }, book: { listPath } } }),
				listPath,
			).toThrow(/vouchers\.book\.listPath/);
		}
	});
});
