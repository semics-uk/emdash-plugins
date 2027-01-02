// Injected at `/_memberships/apply` by `eventsSuite({ memberships })` (T189): <MembershipForm>'s plain form post. Asks
// Memberships for a Checkout Session in process and sends the applicant to Stripe (303); cross-site posts get a 403.
import * as config from "virtual:semics-events-suite/config";
import { crossSiteResponse } from "@semics-tech/emdash-events/astro/lib/checkout-form";

import { handleMembershipRequest, type MembershipRequestContext } from "./lib/membership";

export const prerender = false;

const membershipsPluginId = (config as Partial<typeof config>).membershipsPluginId ?? "";

export async function POST(ctx: MembershipRequestContext) {
	const out = await handleMembershipRequest(ctx, { membershipsPluginId });
	if (out.type === "forbidden") return crossSiteResponse();
	return new Response(null, { status: 303, headers: { location: out.location, "cache-control": "no-store" } });
}
