// Provided by the suite integration's Vite plugin (`eventsSuite()` / `suiteIntegration(ids)`).
declare module "virtual:semics-events-suite/config" {
	/** The Events core's plugin id on this site (a slug for npm installs, `r_…` from the registry). */
	export const eventsPluginId: string;
	/** The E-sign core's plugin id on this site. */
	export const esignPluginId: string;
	/** How the site dresses the suite's page (`eventsSuite({ page })`); checked by Events' integration. */
	export const page: import("@semics-tech/emdash-events/astro/lib/page").PageOptions;
	/** The Vouchers core's plugin id (T166); only exported with `eventsSuite({ vouchers })`. */
	export const vouchersPluginId: string | undefined;
	/** "Book with this voucher" (T171); only exported with `eventsSuite({ vouchers: { core, book } })`. */
	export const voucherBook: { listPath: string } | undefined;
	/** The Memberships core's plugin id (T189); only exported with `eventsSuite({ memberships })`. */
	export const membershipsPluginId: string | undefined;
}
