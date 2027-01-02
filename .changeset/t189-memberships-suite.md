---
"@semics-tech/emdash-events-suite": minor
---

`eventsSuite({ memberships })` adds the Memberships Pro core: it is loaded with the other cores, the package gains `<MembershipForm />` with its pages `/_memberships/apply` and `/_memberships/thanks`, and the site's Stripe endpoint `/_semics/stripe` hands it the Checkout sessions tagged `memberships` (T189).
