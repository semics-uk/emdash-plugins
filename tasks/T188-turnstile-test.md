---
id: T188
title: "Test Turnstile on the setup pages: catch a site key and secret from different widgets (from lmsc-site)"
phase: 8
package: events
edition: free
status: done
model: opus-5.5
size: S
depends_on: [T178]
spec: []
---

# T188 Test Turnstile

Approved by Oli through lmsc-site (2026-11-30). From 25 to 29 Nov 2026, LMSC's Forms plugin (not ours) had a Turnstile
secret from a different widget than its site key, and every enquiry was refused for 4 days unnoticed. Siteverify
accepts the other widget's secret as valid and refuses the visitor's token like a bot's (`invalid-input-response`),
so `verifyTurnstile` logs nothing and a dummy-token check cannot catch it. Only a real token from the saved site key,
verified with the saved secret, proves the pair.

## Done

- `events/src/astro/lib/turnstile-test.ts` and `TurnstileTest.astro`, on `/_events/setup` (Events) and
  `/_vouchers/setup` (suite, Vouchers Pro's keys). The widget renders with the saved site key (explicit render) and
  runs when the page opens, so opening the setup page after saving the keys is the test; a button tests again. Its
  token is posted as JSON to the same page, which checks the origin, the administrator (the host's settings read,
  `plugins:manage`), decrypts the saved secret on the server and calls siteverify once. The answer is a sentence:
  "Keys match", "Secret doesn't match this site key…", an unreadable secret, Cloudflare unreachable. The widget's own
  errors are named too: 1102xx says the site's hostname is missing from the widget's allowed hostnames.
- Site side only: neither backend changes (Free Events bytes unchanged). Vouchers Pro's admin pairing section links
  to `/_vouchers/setup#turnstile` ("Test Turnstile keys").
- Tests: `tests/ui/turnstile-test.test.ts` (logic), `turnstile-test.build.test.ts` (wiring), playground e2e in
  `t178-setup-check.spec.ts` (match, mismatch, hostname error, test again, 403 signed out).

## Not done

- Running it automatically after Save on the host's settings page: that page is EmDash's, not ours.
- `turnstile.all_failing` (N refusals in a row): needs a counter in KV on every verification (2 more bridge calls in
  checkout and purchase, and Free backend bytes), and a run of refusals also happens under a bot wave. Left out.
- E-sign's self-serve block also uses Turnstile; it has no test yet.
