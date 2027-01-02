---
id: T189
title: "Memberships Pro: club membership applications and renewals paid through Stripe (from lmsc-site #264)"
phase: 8
package: memberships-pro, events-suite
edition: pro
status: in-progress
model: opus-5.5
size: L
depends_on: [T165, T166]
spec: []
---

# T189 Memberships

Scope approved by Oli on lmsc-site [#264](https://github.com/semics-tech/lmsc-site/issues/264) (2026-12-19): "build
as an emdash module". A standalone Pro plugin like Vouchers (`semics-memberships`, `emdash-plugins-pro`
`packages/memberships-pro`), licensed by an Events or Suite key, plus the suite's Stripe routing.

## Done (milestone 1)

- **Settings** (admin): membership year (1 Jan to 31 Dec), categories (Air Rifle, Clay Pigeon Shooting), prices in
  pence (renewal 6000, individual 11000, couples 17000), joining fee per new member (unset: nothing charged), staff
  notification email, currency, Turnstile, Stripe keys, licence key.
- **`public/options`**: what the site's form shows: year, categories, options with price, people and joining fee,
  licence types, the ID acknowledgement word for word, Turnstile site key. No secret.
- **`public/apply`**: checks everything on the server (category, option, membership number for renewals, each
  applicant's name, date of birth, phone, email, address and postcode (first applicant), licence type, number and
  expiry unless "none", the ID acknowledgement; a refusal names the fields, never their values). Prices come from
  the settings only. Then licence, Turnstile and the per-IP limit. A renewal must match the imported member list
  (number, surname, category, membership running to the end of last year, from the latest import); any mismatch is
  one `RENEWAL_NOT_ELIGIBLE` (the reason goes to the site's log, not the visitor), and a number already paid this
  year is `ALREADY_APPLIED`. Then a Stripe Checkout Session (`metadata[plugin]=memberships`, one line per price
  line) and a `pending` application. 9 bridge calls.
- **`webhooks/stripe`**: `pending → paid` guarded on amount and currency (`mismatch` otherwise), then the emails
  queued once; expired and failed sessions close the application. Reached through the suite's `/_semics/stripe`.
- **Emails** (outbox, cron drain): confirmation to each applicant and a note to staff. Neither carries a date of
  birth, address, phone or licence detail.
- **`public/application`**: the thanks page's view (state, option, total), no personal data, keyed by the Stripe
  session id.
- **Admin**: Membership applications (list by status, one application's full details, "Mark card ready / done"
  with a note and who did it; Authors and up) and Member list (look up a number, import CSV pasted in, "whole list"
  replaces the list without deleting anything; Administrators only).
- **Suite**: `eventsSuite({ memberships })` loads the core and routes `memberships`-tagged Stripe sessions to it.
- Tests: unit (form, prices, list, emails, Stripe form), host (apply → webhook → emails → admin; renewal against
  the list; mismatch; licence), build (budget, trust contract). Backend 39.3 of 100 KiB.

## Done (milestone 2, 2027-01-02)

- **Suite pages** (`docs/memberships.md`): `<MembershipForm>` (posts to `/_memberships/apply`, works without JavaScript,
  shows the total, second person for couples) and `/_memberships/thanks`. A refusal names the fields and never puts what
  was typed in the URL; the tab keeps the rest for the retry, but never dates of birth or licence details.
- **`memberships-reconcile`**, daily 06:50 UTC: paid Stripe sessions with no paid application, or whose emails were not
  queued, are one `memberships.reconcile_mismatch` error. Read-only.

## Not done

- The LMSC page `/membership-renewal/` with its copy (discounts, clay card, members' gift): once the package is released.
- Waiting on the club (#264): joining fee amount and who pays it (built: once per new member), family and pro-rata
  prices, couples renewing together, both disciplines at once, approval before payment for new members.
- Publishing: `memberships-pro` is not yet in `pro-release.yml` or `npm-trust.mjs` (first publish needs the npm
  trusted-publisher bootstrap, Oli's).
