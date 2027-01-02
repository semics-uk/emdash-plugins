# Memberships: setup

Club memberships sold online through Stripe Checkout: **Memberships Pro** (`@semics-tech/emdash-memberships-pro`) and the
suite, which carries its pages.

```js
import membershipsPro from "@semics-tech/emdash-memberships-pro";
const suite = eventsSuite({ memberships: membershipsPro });
```

| Path | What it is |
| --- | --- |
| `<MembershipForm />` | The application and renewal form, for any page (`import MembershipForm from "@semics-tech/emdash-events-suite/astro/MembershipForm.astro"`). Prop: `returnTo` |
| `POST /_memberships/apply` | Where the form posts: asks Memberships for a Checkout Session and sends the applicant to Stripe |
| `/_memberships/thanks` | Stripe's return page |
| `POST /_semics/stripe` | The site's one Stripe webhook endpoint |

1. In the plugin settings set the membership year, prices, staff email, Stripe and Turnstile keys and the licence key. The
   joining fee charges nothing until it is set.
2. Renewals: import the member list (**Member list**, Administrators). Without it every renewal is refused.
3. Theme the form with `--membership-accent`, `--membership-action-bg`, `--membership-action-fg` and `--events-border`.

Dates of birth, addresses and licence details are shown only on an application's admin page, never in emails or logs.
