# @semics-tech/emdash-esign

## 1.0.0

### Major Changes

- 78b4df0: 1.0.0: the first stable release. The trust contract (permissions, hosts, capabilities) is frozen from here: a change to it needs a major version. Everything in the 1.0.0 release candidates rolls up into this release.
- 81c9a24: 1.0: the trust contract is frozen (T106). Each core's capabilities, allowed hosts, public routes, MCP tools and hooks are recorded in its `trust-contract.json` and checked by a test; adding any of them is now a major version that operators consent to again. Both manifests declare the EmDash range they support (`release.requires`: `env:emdash` `>=1.2.0 <2`), so EmDash and the registry refuse an install on a host outside it.

### Minor Changes

- b037939: Attendee signing list on the booking page (T133, R95; the routes behind it are Events Pro's). When Events Pro describes a waiver booking's seats, `/booking` lists every attendee as Signed or Waiting, with a "Sign now on this device" button (the attendee signs on the buyer's phone or a front-desk tablet; a minor's guardian signs for them), "Resend invitation" for adults invited by email, and a form to correct the names and emails of attendees who have not signed until the site's cutoff. Every action is a plain form post: no JavaScript is needed. Free shows nothing new. E-sign's `public/envelopes/from-intent` honours two optional intent fields (protocol §5.1, §8.1): `resend: true` emails the open envelope's invitation again with a fresh link, and `replace: true` voids the open envelope for the seat (audited as the integration) unless it already names that signer, and never creates one. An older e-sign ignores both.
- cb6f727: Add the hash-chained audit trail (`audit_events`): `hash_n = SHA256(hash_n-1 ‖ event)` over salted commitments of personal fields, so the retention purge never breaks verification; create-only appends that never fork; an exported chain verifier and `finalEnvelopeHash`. Envelope create, send and from-intent now write `envelope.created` / `envelope.sent` events, and every envelope carries a private `piiSalt`.
- 936db54: Add envelopes: private `envelopes/create`, `send`, `get` and `list` routes, snapshots frozen at send with `docSha256`, the envelope status machine, and `public/envelopes/from-intent` (verified `esign-intent/1` intents, idempotent per `(cid, ref)`).
- 20f9c38: Unsigned envelopes now end: an hourly `expire` task closes `sent` and `in_progress` envelopes past their `expiresAt` (audited `envelope.expired`), so retention can purge them. Deletion on request by signer email also finds drafts (new indexed `signerEmail`). Automatic reminders stay Pro.
- 9c403aa: Harden the signing ceremony and its evidence (Phase 1 review, T117). A GET of `/sign/[token]` no longer records the first view, since mail scanners prefetch emailed links: `public/session` records `signer.viewed` (and `sent → in_progress`) only with `open: true`, which the sign page sends with its first sign or decline post. `public/session` returns the consent wording's SHA-256 as `consent.sha256`; `public/submit` requires it as `consentSha256`, refuses a submit made against wording that has since changed (`CONSENT_CHANGED`), and records it on `signer.consented`, the signer and the certificate. Drawn signature points must lie in 0–1. The session lookup is refused for an IP over the ceremony failure limit (R29), with one counter for session, submit and decline. Session, submit and decline decrypt the integration master key only for an integration's envelope, so a lost `EMDASH_ENCRYPTION_KEY` never blocks a plain signature. Admin `envelope.created`, `envelope.sent` and `envelope.voided` events record the acting user's id. Resend writes a missing `envelope.sent` only at its place after `envelope.created`. Overlapping `intent-finish` runs derive the same invitation token. The signed PDF renders the snapshot's Markdown as the ceremony does. The audit timeline's page action has a handler. Without a site URL no email with a relative link is queued and the admin says why.
- cbaaea2: Add the Integrations admin page: create integration clients (pairing string shown once), revoke, and generate the master key.
- 2436cca: An envelope can carry an uploaded PDF as its document (`document`, E-sign Pro's PDF templates): `public/session` describes it (file name, size, pages; no text snapshot is read) and the signing page offers links to open or download it beside its SHA-256, never an embed. The Free core never signs such an envelope (`ENVELOPE_CLOSED`, nothing written) because it cannot show or stamp the PDF; declining still works.
- a854f7f: Retention (ES-FR-22): a daily `retention` job deletes personal data once the personal-data period has passed (default 12 months after an envelope closed) and the signed record (PDF, document, audit trail) once the signed-records period has passed (default 7 years). The audit chain still verifies after the first purge and `/verify` still matches the signed PDF until the second. Open envelopes are never touched. The Envelopes page can delete one signer's or one envelope's personal data on request. Smaller backend: packed font metrics and one shared ISO-time helper.
- c947c86: Add the `esign-request` Portable Text block and the `/_esign/start` form endpoint for self-serve signing forms. The route behind them, `public/self-serve/start`, is an E-sign Pro feature; on Free the block shows a short "not available" note instead of a form. Add `esignUi()`'s editor block and the `./astro/SelfServeBlock.astro` and `./astro/self-serve-endpoint` exports.
- 7868030: Envelopes with several signers (made by E-sign Pro) are handled safely by the Free core: each signer's first view and decline is recorded as their own audit event (`data.signer`), Free never completes such an envelope (a signature is refused with `ENVELOPE_CLOSED` and nothing is written, so a site switched back from Pro keeps a half-signed envelope intact), the signed PDF and certificate list every signer, and the signing page shows a waiting state while other signers still have to sign. New `ceremonyHandlers` seam (`src/seams.ts`) for an edition that routes several signers, a `SIGNING_OUT_OF_TURN` error code, and the schedule flag moves to v7 for the Pro `reminders` task.
- f7d4506: Add the signature pad to the signing page. With scripts on, the signer may also draw their signature (mouse, touch or pen) with keyboard-reachable Undo and Clear; typing the name stays required and works without JavaScript. The pad keeps vectors only (`{ v, w, h, strokes }`, whole-pixel points, at most 64 strokes), never an image. Its script is inlined and allowed by hash in the page's Content-Security-Policy. Fixes `/sign/[token]` calling the core under the default plugin id instead of the integration's configured one.
- c14c6f8: Add the signed PDF: a one-shot `signed-pdf-<envelopeId>` cron job, scheduled by `public/submit` at completion, renders the document, the signature and a certificate of completion (every audit event, the audit head and `finalHash`) once, stores it in `artifacts` as 256 KiB base64 chunks and records `pdfSha256`. `public/download` serves the stored bytes through a 15-minute signed link (`esign/download`); `public/session` (for the signer of a completed envelope) and `envelopes/get` return that link once the PDF is ready.
- 89a5efe: Add `<SigningCeremony>` (`@semics-tech/emdash-esign/astro/SigningCeremony.astro`), now used by `/sign/[token]`. The snapshot is parsed into a small allowlisted Markdown tree (headings, paragraphs, lists, quotes, code, emphasis, safe http(s)/mailto links) and rendered as escaped text only, with the exact hashed text and its SHA-256 beside it. The page sends a strict Content-Security-Policy (`ceremonyCsp()`) that allows only the ceremony's own inlined script and style by hash. With scripts on, Sign stays disabled until the consent box, intent box, typed name and required fields are complete, and after signing the page polls `public/session` and shows the signed PDF's download link. `handleSign` now also posts drawn signatures (pad `{ v, w, h, strokes }` normalised to 0-1 points, at most 32 KB) and session-declared field values; the no-JS form path is unchanged.
- 221308b: E-sign: signing intents now only start envelopes from templates marked "Available to integrations" (a new toggle on the template forms; existing templates start switched off, so turn it on for the templates your Events site uses). Consumed intent nonces are deleted by an hourly `nonce-sweep` task once they can no longer be replayed. Both cores re-run their one-time schedule check after this update so the new task is scheduled.
- 79cb347: New private route `integrations/pair` (status, pair, unpair) behind the Events suite's one-click pairing: administrators only, refused for browser requests, idempotent (one reusable "Events on this site" client). The Integrations page points to `/_events/pair`.
- abb8f62: Add private `templates/create`, `update`, `get`, `list` and `archive` routes with versioned Markdown templates.
- 154c99b: An integration can say a document must be signed: an intent with `noDecline: true` (esign-intent/1, optional,
  ignored by older versions) creates an envelope whose signing page has no Decline button, and `public/decline`
  refuses it with `DECLINE_NOT_ALLOWED` (T160).
- 4c6b496: Translations and right-to-left layouts for the UI kits (T102). Every text the Events and E-sign components, pages and client scripts show now comes from `src/i18n` (exported as `./i18n`), which ships English and Arabic. Components take a `locale` prop; without one they use the page's locale when the site configures Astro i18n, else British English. Each component sets its own `lang` and `dir`, the injected pages set them on `<html>`, and the styles use logical sides, so Arabic pages mirror. Client scripts read their messages from the page instead of carrying English. The sandboxed cores are unchanged: they still answer with codes, and the message tables stay out of the backend bundle. `docs/i18n.md` explains how to add a language.

### Patch Changes

- c694a8f: Accessibility fixes from the WCAG 2.2 AA audit (T101). On the sign page's email-code step, the code box has a hint. Every refusal shows inside the step and is linked to the box, and a wrong, expired or locked code marks the box invalid. Both of the step's forms return to the step (`#esign-otp`). A sign-form field to fix is described by the message that says why. The Turnstile security check switches to its compact size in a container narrower than 300 px, so the booking widget, the waitlist form, the booking-with-waiver form and the self-serve block do not scroll sideways on a 320 px screen.
- f3a6720: T185 fix: plugin log lines now actually reach the site's log. In the sandbox `ctx.log` is a call to the host, and rc.35–36 didn't wait for it, so the call was dropped when the request ended. `report()` now waits, and so do the outbox drain, Turnstile, checkout and E-sign's own error lines (a signed PDF that doesn't match, or wasn't generated). A failing log never fails the caller.
- 3843621: Smaller sandbox backends with no change in behaviour. Events validates checkout bodies with a small built-in validator instead of `zod/mini` (same rules, same issue paths and codes), both cores drop unused shared code, and repeated helpers now exist once. The Events backend goes from 119.8 KiB to 95.1 KiB and E-sign from 100.9 KiB to 99.3 KiB, well under the registry's 128 KiB per-file limit.
- 4a758cf: T185 (#79): errors that were swallowed now reach the site's own logs. Site-side code logs to console: a crashed or unreachable plugin route, a Stripe delivery no plugin handled, a voucher hold Vouchers would not settle, and a waiver that could not be voided or forwarded. In the backend, three failures are logged: a checkout draft that could not be stored, Turnstile being unreachable or rejecting the site's secret, and an E-sign invitation that could not be queued. Every other server catch now says why staying quiet is right, and a script test keeps it that way.
- 68df531: Schedule recurring cron tasks even when EmDash never runs `plugin:activate`, which is the case for cores listed under `sandboxed: [...]` in `astro.config.mjs`. Events now sweeps expired holds and sends its emails on an npm/config install, and E-sign drains its outbox. The first public event read, admin page load, template creation or verify-page call schedules them once.
- 2b99566: Registry listings and docs (T103). Both manifests gain a display name, keywords, the profile sections (description, installation, FAQ, security, kept in `listing/`) and release images (icon, banner, screenshots made by the playground's Playwright spec). No capability, host, storage or route changed. The READMEs now point at the operator guides in `apps/docs`, and the E-sign retention notes say that the certificate keeps the participant's (minor's) name and the signed PDF keeps "Details entered by the signer" until the signed-records period ends.
- fb2f7f0: Fixes two bugs found by the Pro playground e2e (T135). An integration client could create only one envelope on a real site: the `clients` collection declared `clientId` unique, and EmDash 1.2 builds a unique index over every collection of the plugin, so the second envelope from the same client (which also carries `clientId`) failed with a UNIQUE constraint error. The index is gone (EmDash drops it on upgrade; a client's document id is its client id, which keeps it unique), and the client is read by id. A guardian's signing page also showed "Signing as guardian for [object Object]": it now names the child.
- 87ced14: An integration's signing intent can carry `signBy`. E-sign then stops taking a signature at that time plus the protocol's clock skew, closes the envelope and issues its `expired` receipt, with no call back to the integration. A later intent for the same signature can extend the deadline but never shorten it. The waiver page re-issues the seats still to sign when a signature extends the booking's hold.
- 89d9cd1: `integrations/pair` takes an optional `clientId` (the client in Events' stored pairing). A hand-made client an administrator pasted into Events is now reported as active, and pairing again adopts it as the site client instead of creating a second one; the auto-pair client it replaces is revoked, as is the site client on unpair.
- 7897b41: Phase 1 review fixes. The sign, signed-copy and verify pages pass `Astro.request` to `callPublicRoute`, which now carries the visitor's user agent, client-IP headers and Cloudflare `cf` object onto in-process route calls (never cookies, credentials or the Referer), so audit events record the signer's IP and user agent and per-IP limits apply per visitor. The default consent wording is now "I agree to use electronic records and an electronic signature for this document." and no longer claims the effect of a handwritten signature. The signature hash covers the values the signer entered and is salted with the envelope's audit salt, and the signed PDF lists the entered values. The sign and verify pages refuse cross-site form posts (403), since EmDash turns Astro's origin check off. The admin envelope list pages past the newest 100 (keeping the status filter), and the new-envelope form takes signer fields, one per line as `key: Label`, ending in `*` when required.
- 4919885: Signed receipts for integrations (protocol §5.2, §8.2-§8.5). When the signer signs or declines an envelope an integration created, `/sign/[token]` sends the browser back to the intent's return URL with the receipt in the URL fragment (`#receipt=`), never a query string. `public/receipts/lookup` answers a client-signed lookup with `none`, `pending` or the terminal receipt (with `pdfSha256` once the signed PDF is stored). `public/templates/catalog` lists the templates marked "available to integrations". Decline and void now record `closedAt`, the receipt's `at`.
- 402b871: The Templates page lists each template's ID, and the template editor shows the ID so you can copy it into a paired site such as Events.
- a81557e: The integration injects `/_events/opt-out`, the page behind the unsubscribe link in Events Pro's reminder and update emails: opening it changes nothing, its button asks the core's `public/mail/opt-out` (Events Pro). The self-scheduling flag moves to `cron:scheduled:v11` so sites already scheduled pick up Events Pro's `reminders` task.
- 4a3300b: Waitlist for sold-out events. With "Waitlist when sold out" on, the booking widget shows a "Join the waitlist" form once tickets (or a date) are sold out. When seats come free, the new `waitlist` cron task (every minute) holds them for the first person in line for 24 hours and emails a one-time claim link; claiming it on the booking page confirms a free booking (or goes to payment), and an unclaimed offer passes to the next person. Joining has a bot check and a per-connection limit. Waitlist entries are deleted by the retention job after the retention period and by the admin's "Delete personal data" (by email). The schedules flag moves to v9, so both cores schedule their recurring tasks once more.
- cc4e168: Review follow-ups to the LMSC staging fixes. An approval stays inside the bridge call limit and its Bookings page survives a failed name read. A request the organiser never decided says so, and a hold past its deadline reads as lapsed. A queued admin notice is dropped only for an ended booking. A bad locale cannot break deadlines on `/booking`, and blocked storage cannot stop the date picker. A kept form skips dates that have gone, and is forgotten on the booking page and on Back. `theme.font` reaches the signing form (`--esign-font`), and `page.stylesheet` refuses `;` and `,`.
- 8024a25: Fixes from the LMSC staging test. `/booking` and `/_events/waiver` have a default look and take a site's theme, brand and stylesheet (`eventsSuite({ page })`). Times show in the event's own zone. The "Booking request" email says a decision is needed and by when, and notices about a booking already decided are not sent. A refused booking form keeps what was typed and, for a waiver signed per attendee, leaves no booking. A lapsed booking says how to start again. A decline shows its reason and says when the card was not charged. The admin Bookings list names the event. The attendee list shows while a booking awaits approval, with guidance for invitations that do not arrive.
- 0981cf3: Phase 3 review fixes. `public/envelopes/from-intent` hands a signing token for an existing envelope only to an inline intent that names the signer the envelope awaits (same email and capacity): Events' door-signing link now works for an attendee whose emailed waiver is still open, and an intent for anyone else can no longer take over a signer's session. The waiver page's "Try again" works in a browser (the booking cookie never reached `/_events/waiver`; the flow now keeps the access token in an HttpOnly, SameSite=Strict cookie on that path). Both manifests now declare the secret settings their Pro builds store (Events: `licenceKey`, `stripeSecretKey`, `stripeWebhookSecret`; E-sign: `licenceKey`), labelled "(Pro)" and ignored by Free: without them a site switched from Pro back to Free could not read its settings, so checkout and the admin failed (trust-contract change: three and one new secret settings, BUILD-PLAN R44). The booking page stops asking e-sign about a seat whose declined, voided or expired receipt is already recorded, until continue sends that seat a new intent.
- 74f9c58: T185 (#79): failed emails reach the site's own logs (ctx.log). A message's first failure logs one warning per tick (`outbox.send_failed`) and giving up logs one error (`outbox.gave_up`). Each line has the count, the email's kind and a scrubbed error. Provider errors are now scrubbed of email addresses too, in the log and in the stored row. Events still writes a line only while the cron tick has bridge calls to spare.
- 03b3e87: The `esign-request` block's Turnstile box keeps its full size whenever the form has room (it measured the empty box
  before layout and could pick the compact size on a desktop) and uses the light theme, like the booking widgets (T159).
- 977ad43: Themed signing pages and a cleaner pay hand-off (T169). `/sign/[token]`, `/signed/[token]` and `/verify` now take the site's look instead of the browser's defaults: `esignIntegration({ page })` accepts a `theme` (`--esign-*` properties), a whole inline `css` sheet, a `stylesheet` on the site and a `brand` (name or logo at the top, name and address at the foot). The inline sheet is allowed by its hash in the page's CSP, so nothing is loosened. `eventsSuite({ page })` passes its own page sheet, stylesheet and brand along, so on a suite site these pages match `/booking` and `/_events/waiver`; with no page options they still get the plain page sheet. EmDash's visual-edit toolbar is no longer injected into these pages or the waiver page for a signed-in editor (their CSP left it unstyled). Pressing Book on a paid booking now goes straight to the payment page by redirect. The "Continue to payment" page appears only after signing on the waiver page, and it is now a themed "Taking you to secure payment…" card. Events' integration also exports `PAGE_CSS` and `pageCss`. The sandboxed cores are unchanged.
- 93a6915: Mail stuck in the outbox is reported: an `outbox-watch` task every 5 minutes writes one `outbox.stuck` error to the site's log for rows pending 15 minutes past their due time, each row once (T187).
- 8369d39: The UI helpers under `src/astro/lib` are exported as `./astro/lib/*` (for example `callPublicRoute`, `forwardReceipt`, `handleSign`, `ceremonyCsp`), so the suite (T065) can compose them without importing `.astro` files.

## 1.0.0-rc.42

No changes in this release.

## 1.0.0-rc.41

No changes in this release.

## 1.0.0-rc.40

No changes in this release.

## 1.0.0-rc.39

### Patch Changes

- 93a6915: Mail stuck in the outbox is reported: an `outbox-watch` task every 5 minutes writes one `outbox.stuck` error to the site's log for rows pending 15 minutes past their due time, each row once (T187).

## 1.0.0-rc.38

No changes in this release.

## 1.0.0-rc.37

### Patch Changes

- f3a6720: T185 fix: plugin log lines now actually reach the site's log. In the sandbox `ctx.log` is a call to the host, and rc.35–36 didn't wait for it, so the call was dropped when the request ended. `report()` now waits, and so do the outbox drain, Turnstile, checkout and E-sign's own error lines (a signed PDF that doesn't match, or wasn't generated). A failing log never fails the caller.

## 1.0.0-rc.36

### Patch Changes

- 4a758cf: T185 (#79): errors that were swallowed now reach the site's own logs. Site-side code logs to console: a crashed or unreachable plugin route, a Stripe delivery no plugin handled, a voucher hold Vouchers would not settle, and a waiver that could not be voided or forwarded. In the backend, three failures are logged: a checkout draft that could not be stored, Turnstile being unreachable or rejecting the site's secret, and an E-sign invitation that could not be queued. Every other server catch now says why staying quiet is right, and a script test keeps it that way.

## 1.0.0-rc.35

### Patch Changes

- 74f9c58: T185 (#79): failed emails reach the site's own logs (ctx.log). A message's first failure logs one warning per tick (`outbox.send_failed`) and giving up logs one error (`outbox.gave_up`). Each line has the count, the email's kind and a scrubbed error. Provider errors are now scrubbed of email addresses too, in the log and in the stored row. Events still writes a line only while the cron tick has bridge calls to spare.

## 1.0.0-rc.34

No changes in this release.

## 1.0.0-rc.33

No changes in this release.

## 1.0.0-rc.32

No changes in this release.

## 1.0.0-rc.31

No changes in this release.

## 1.0.0-rc.30

No changes in this release.

## 1.0.0-rc.29

No changes in this release.

## 1.0.0-rc.28

No changes in this release.

## 1.0.0-rc.27

No changes in this release.

## 1.0.0-rc.26

No changes in this release.

## 1.0.0-rc.25

No changes in this release.

## 1.0.0-rc.24

No changes in this release.

## 1.0.0-rc.23

No changes in this release.

## 1.0.0-rc.22

No changes in this release.

## 1.0.0-rc.21

No changes in this release.

## 1.0.0-rc.20

No changes in this release.

## 1.0.0-rc.19

No changes in this release.

## 1.0.0-rc.18

No changes in this release.

## 1.0.0-rc.17

No changes in this release.

## 1.0.0-rc.16

No changes in this release.

## 1.0.0-rc.15

No changes in this release.

## 1.0.0-rc.14

No changes in this release.

## 1.0.0-rc.13

### Patch Changes

- 977ad43: Themed signing pages and a cleaner pay hand-off (T169). `/sign/[token]`, `/signed/[token]` and `/verify` now take the site's look instead of the browser's defaults: `esignIntegration({ page })` accepts a `theme` (`--esign-*` properties), a whole inline `css` sheet, a `stylesheet` on the site and a `brand` (name or logo at the top, name and address at the foot). The inline sheet is allowed by its hash in the page's CSP, so nothing is loosened. `eventsSuite({ page })` passes its own page sheet, stylesheet and brand along, so on a suite site these pages match `/booking` and `/_events/waiver`; with no page options they still get the plain page sheet. EmDash's visual-edit toolbar is no longer injected into these pages or the waiver page for a signed-in editor (their CSP left it unstyled). Pressing Book on a paid booking now goes straight to the payment page by redirect. The "Continue to payment" page appears only after signing on the waiver page, and it is now a themed "Taking you to secure payment…" card. Events' integration also exports `PAGE_CSS` and `pageCss`. The sandboxed cores are unchanged.

## 1.0.0-rc.12

No changes in this release.

## 1.0.0-rc.11

No changes in this release.

## 1.0.0-rc.10

### Minor Changes

- 154c99b: An integration can say a document must be signed: an intent with `noDecline: true` (esign-intent/1, optional,
  ignored by older versions) creates an envelope whose signing page has no Decline button, and `public/decline`
  refuses it with `DECLINE_NOT_ALLOWED` (T160).

## 1.0.0-rc.9

### Patch Changes

- 03b3e87: The `esign-request` block's Turnstile box keeps its full size whenever the form has room (it measured the empty box
  before layout and could pick the compact size on a desktop) and uses the light theme, like the booking widgets (T159).

## 1.0.0-rc.8

No changes in this release.

## 1.0.0-rc.7

No changes in this release.

## 1.0.0-rc.6

### Patch Changes

- cc4e168: Review follow-ups to the LMSC staging fixes. An approval stays inside the bridge call limit and its Bookings page survives a failed name read. A request the organiser never decided says so, and a hold past its deadline reads as lapsed. A queued admin notice is dropped only for an ended booking. A bad locale cannot break deadlines on `/booking`, and blocked storage cannot stop the date picker. A kept form skips dates that have gone, and is forgotten on the booking page and on Back. `theme.font` reaches the signing form (`--esign-font`), and `page.stylesheet` refuses `;` and `,`.

## 1.0.0-rc.5

### Patch Changes

- 8024a25: Fixes from the LMSC staging test. `/booking` and `/_events/waiver` have a default look and take a site's theme, brand and stylesheet (`eventsSuite({ page })`). Times show in the event's own zone. The "Booking request" email says a decision is needed and by when, and notices about a booking already decided are not sent. A refused booking form keeps what was typed and, for a waiver signed per attendee, leaves no booking. A lapsed booking says how to start again. A decline shows its reason and says when the card was not charged. The admin Bookings list names the event. The attendee list shows while a booking awaits approval, with guidance for invitations that do not arrive.

## 1.0.0-rc.4

No changes in this release.

## 1.0.0-rc.3

### Patch Changes

- 87ced14: An integration's signing intent can carry `signBy`. E-sign then stops taking a signature at that time plus the protocol's clock skew, closes the envelope and issues its `expired` receipt, with no call back to the integration. A later intent for the same signature can extend the deadline but never shorten it. The waiver page re-issues the seats still to sign when a signature extends the booking's hold.

## 1.0.0-rc.2

### Minor Changes

- 79cb347: New private route `integrations/pair` (status, pair, unpair) behind the Events suite's one-click pairing: administrators only, refused for browser requests, idempotent (one reusable "Events on this site" client). The Integrations page points to `/_events/pair`.

### Patch Changes

- 89d9cd1: `integrations/pair` takes an optional `clientId` (the client in Events' stored pairing). A hand-made client an administrator pasted into Events is now reported as active, and pairing again adopts it as the site client instead of creating a second one; the auto-pair client it replaces is revoked, as is the site client on unpair.
- 402b871: The Templates page lists each template's ID, and the template editor shows the ID so you can copy it into a paired site such as Events.

## 1.0.0-rc.1

### Minor Changes

- b037939: Attendee signing list on the booking page (T133, R95; the routes behind it are Events Pro's). When Events Pro describes a waiver booking's seats, `/booking` lists every attendee as Signed or Waiting, with a "Sign now on this device" button (the attendee signs on the buyer's phone or a front-desk tablet; a minor's guardian signs for them), "Resend invitation" for adults invited by email, and a form to correct the names and emails of attendees who have not signed until the site's cutoff. Every action is a plain form post: no JavaScript is needed. Free shows nothing new. E-sign's `public/envelopes/from-intent` honours two optional intent fields (protocol §5.1, §8.1): `resend: true` emails the open envelope's invitation again with a fresh link, and `replace: true` voids the open envelope for the seat (audited as the integration) unless it already names that signer, and never creates one. An older e-sign ignores both.

### Patch Changes

- fb2f7f0: Fixes two bugs found by the Pro playground e2e (T135). An integration client could create only one envelope on a real site: the `clients` collection declared `clientId` unique, and EmDash 1.2 builds a unique index over every collection of the plugin, so the second envelope from the same client (which also carries `clientId`) failed with a UNIQUE constraint error. The index is gone (EmDash drops it on upgrade; a client's document id is its client id, which keeps it unique), and the client is read by id. A guardian's signing page also showed "Signing as guardian for [object Object]": it now names the child.

## 1.0.0-rc.0

### Major Changes

- f0e1e43: 1.0: the trust contract is frozen (T106). Each core's capabilities, allowed hosts, public routes, MCP tools and hooks are recorded in its `trust-contract.json` and checked by a test; adding any of them is now a major version that operators consent to again. Both manifests declare the EmDash range they support (`release.requires`: `env:emdash` `>=1.2.0 <2`), so EmDash and the registry refuse an install on a host outside it.

### Minor Changes

- cb6f727: Add the hash-chained audit trail (`audit_events`): `hash_n = SHA256(hash_n-1 ‖ event)` over salted commitments of personal fields, so the retention purge never breaks verification; create-only appends that never fork; an exported chain verifier and `finalEnvelopeHash`. Envelope create, send and from-intent now write `envelope.created` / `envelope.sent` events, and every envelope carries a private `piiSalt`.
- 936db54: Add envelopes: private `envelopes/create`, `send`, `get` and `list` routes, snapshots frozen at send with `docSha256`, the envelope status machine, and `public/envelopes/from-intent` (verified `esign-intent/1` intents, idempotent per `(cid, ref)`).
- 20f9c38: Unsigned envelopes now end: an hourly `expire` task closes `sent` and `in_progress` envelopes past their `expiresAt` (audited `envelope.expired`), so retention can purge them. Deletion on request by signer email also finds drafts (new indexed `signerEmail`). Automatic reminders stay Pro.
- 9c403aa: Harden the signing ceremony and its evidence (Phase 1 review, T117). A GET of `/sign/[token]` no longer records the first view, since mail scanners prefetch emailed links: `public/session` records `signer.viewed` (and `sent → in_progress`) only with `open: true`, which the sign page sends with its first sign or decline post. `public/session` returns the consent wording's SHA-256 as `consent.sha256`; `public/submit` requires it as `consentSha256`, refuses a submit made against wording that has since changed (`CONSENT_CHANGED`), and records it on `signer.consented`, the signer and the certificate. Drawn signature points must lie in 0–1. The session lookup is refused for an IP over the ceremony failure limit (R29), with one counter for session, submit and decline. Session, submit and decline decrypt the integration master key only for an integration's envelope, so a lost `EMDASH_ENCRYPTION_KEY` never blocks a plain signature. Admin `envelope.created`, `envelope.sent` and `envelope.voided` events record the acting user's id. Resend writes a missing `envelope.sent` only at its place after `envelope.created`. Overlapping `intent-finish` runs derive the same invitation token. The signed PDF renders the snapshot's Markdown as the ceremony does. The audit timeline's page action has a handler. Without a site URL no email with a relative link is queued and the admin says why.
- cbaaea2: Add the Integrations admin page: create integration clients (pairing string shown once), revoke, and generate the master key.
- 2436cca: An envelope can carry an uploaded PDF as its document (`document`, E-sign Pro's PDF templates): `public/session` describes it (file name, size, pages; no text snapshot is read) and the signing page offers links to open or download it beside its SHA-256, never an embed. The Free core never signs such an envelope (`ENVELOPE_CLOSED`, nothing written) because it cannot show or stamp the PDF; declining still works.
- a854f7f: Retention (ES-FR-22): a daily `retention` job deletes personal data once the personal-data period has passed (default 12 months after an envelope closed) and the signed record (PDF, document, audit trail) once the signed-records period has passed (default 7 years). The audit chain still verifies after the first purge and `/verify` still matches the signed PDF until the second. Open envelopes are never touched. The Envelopes page can delete one signer's or one envelope's personal data on request. Smaller backend: packed font metrics and one shared ISO-time helper.
- c947c86: Add the `esign-request` Portable Text block and the `/_esign/start` form endpoint for self-serve signing forms. The route behind them, `public/self-serve/start`, is an E-sign Pro feature; on Free the block shows a short "not available" note instead of a form. Add `esignUi()`'s editor block and the `./astro/SelfServeBlock.astro` and `./astro/self-serve-endpoint` exports.
- 7868030: Envelopes with several signers (made by E-sign Pro) are handled safely by the Free core: each signer's first view and decline is recorded as their own audit event (`data.signer`), Free never completes such an envelope (a signature is refused with `ENVELOPE_CLOSED` and nothing is written, so a site switched back from Pro keeps a half-signed envelope intact), the signed PDF and certificate list every signer, and the signing page shows a waiting state while other signers still have to sign. New `ceremonyHandlers` seam (`src/seams.ts`) for an edition that routes several signers, a `SIGNING_OUT_OF_TURN` error code, and the schedule flag moves to v7 for the Pro `reminders` task.
- f7d4506: Add the signature pad to the signing page. With scripts on, the signer may also draw their signature (mouse, touch or pen) with keyboard-reachable Undo and Clear; typing the name stays required and works without JavaScript. The pad keeps vectors only (`{ v, w, h, strokes }`, whole-pixel points, at most 64 strokes), never an image. Its script is inlined and allowed by hash in the page's Content-Security-Policy. Fixes `/sign/[token]` calling the core under the default plugin id instead of the integration's configured one.
- c14c6f8: Add the signed PDF: a one-shot `signed-pdf-<envelopeId>` cron job, scheduled by `public/submit` at completion, renders the document, the signature and a certificate of completion (every audit event, the audit head and `finalHash`) once, stores it in `artifacts` as 256 KiB base64 chunks and records `pdfSha256`. `public/download` serves the stored bytes through a 15-minute signed link (`esign/download`); `public/session` (for the signer of a completed envelope) and `envelopes/get` return that link once the PDF is ready.
- 89a5efe: Add `<SigningCeremony>` (`@semics-tech/emdash-esign/astro/SigningCeremony.astro`), now used by `/sign/[token]`. The snapshot is parsed into a small allowlisted Markdown tree (headings, paragraphs, lists, quotes, code, emphasis, safe http(s)/mailto links) and rendered as escaped text only, with the exact hashed text and its SHA-256 beside it. The page sends a strict Content-Security-Policy (`ceremonyCsp()`) that allows only the ceremony's own inlined script and style by hash. With scripts on, Sign stays disabled until the consent box, intent box, typed name and required fields are complete, and after signing the page polls `public/session` and shows the signed PDF's download link. `handleSign` now also posts drawn signatures (pad `{ v, w, h, strokes }` normalised to 0-1 points, at most 32 KB) and session-declared field values; the no-JS form path is unchanged.
- 221308b: E-sign: signing intents now only start envelopes from templates marked "Available to integrations" (a new toggle on the template forms; existing templates start switched off, so turn it on for the templates your Events site uses). Consumed intent nonces are deleted by an hourly `nonce-sweep` task once they can no longer be replayed. Both cores re-run their one-time schedule check after this update so the new task is scheduled.
- abb8f62: Add private `templates/create`, `update`, `get`, `list` and `archive` routes with versioned Markdown templates.
- 4c6b496: Translations and right-to-left layouts for the UI kits (T102). Every text the Events and E-sign components, pages and client scripts show now comes from `src/i18n` (exported as `./i18n`), which ships English and Arabic. Components take a `locale` prop; without one they use the page's locale when the site configures Astro i18n, else British English. Each component sets its own `lang` and `dir`, the injected pages set them on `<html>`, and the styles use logical sides, so Arabic pages mirror. Client scripts read their messages from the page instead of carrying English. The sandboxed cores are unchanged: they still answer with codes, and the message tables stay out of the backend bundle. `docs/i18n.md` explains how to add a language.

### Patch Changes

- c694a8f: Accessibility fixes from the WCAG 2.2 AA audit (T101). On the sign page's email-code step, the code box has a hint. Every refusal shows inside the step and is linked to the box, and a wrong, expired or locked code marks the box invalid. Both of the step's forms return to the step (`#esign-otp`). A sign-form field to fix is described by the message that says why. The Turnstile security check switches to its compact size in a container narrower than 300 px, so the booking widget, the waitlist form, the booking-with-waiver form and the self-serve block do not scroll sideways on a 320 px screen.
- 3843621: Smaller sandbox backends with no change in behaviour. Events validates checkout bodies with a small built-in validator instead of `zod/mini` (same rules, same issue paths and codes), both cores drop unused shared code, and repeated helpers now exist once. The Events backend goes from 119.8 KiB to 95.1 KiB and E-sign from 100.9 KiB to 99.3 KiB, well under the registry's 128 KiB per-file limit.
- 68df531: Schedule recurring cron tasks even when EmDash never runs `plugin:activate`, which is the case for cores listed under `sandboxed: [...]` in `astro.config.mjs`. Events now sweeps expired holds and sends its emails on an npm/config install, and E-sign drains its outbox. The first public event read, admin page load, template creation or verify-page call schedules them once.
- 2b99566: Registry listings and docs (T103). Both manifests gain a display name, keywords, the profile sections (description, installation, FAQ, security, kept in `listing/`) and release images (icon, banner, screenshots made by the playground's Playwright spec). No capability, host, storage or route changed. The READMEs now point at the operator guides in `apps/docs`, and the E-sign retention notes say that the certificate keeps the participant's (minor's) name and the signed PDF keeps "Details entered by the signer" until the signed-records period ends.
- 7897b41: Phase 1 review fixes. The sign, signed-copy and verify pages pass `Astro.request` to `callPublicRoute`, which now carries the visitor's user agent, client-IP headers and Cloudflare `cf` object onto in-process route calls (never cookies, credentials or the Referer), so audit events record the signer's IP and user agent and per-IP limits apply per visitor. The default consent wording is now "I agree to use electronic records and an electronic signature for this document." and no longer claims the effect of a handwritten signature. The signature hash covers the values the signer entered and is salted with the envelope's audit salt, and the signed PDF lists the entered values. The sign and verify pages refuse cross-site form posts (403), since EmDash turns Astro's origin check off. The admin envelope list pages past the newest 100 (keeping the status filter), and the new-envelope form takes signer fields, one per line as `key: Label`, ending in `*` when required.
- 4919885: Signed receipts for integrations (protocol §5.2, §8.2-§8.5). When the signer signs or declines an envelope an integration created, `/sign/[token]` sends the browser back to the intent's return URL with the receipt in the URL fragment (`#receipt=`), never a query string. `public/receipts/lookup` answers a client-signed lookup with `none`, `pending` or the terminal receipt (with `pdfSha256` once the signed PDF is stored). `public/templates/catalog` lists the templates marked "available to integrations". Decline and void now record `closedAt`, the receipt's `at`.
- a81557e: The integration injects `/_events/opt-out`, the page behind the unsubscribe link in Events Pro's reminder and update emails: opening it changes nothing, its button asks the core's `public/mail/opt-out` (Events Pro). The self-scheduling flag moves to `cron:scheduled:v11` so sites already scheduled pick up Events Pro's `reminders` task.
- 4a3300b: Waitlist for sold-out events. With "Waitlist when sold out" on, the booking widget shows a "Join the waitlist" form once tickets (or a date) are sold out. When seats come free, the new `waitlist` cron task (every minute) holds them for the first person in line for 24 hours and emails a one-time claim link; claiming it on the booking page confirms a free booking (or goes to payment), and an unclaimed offer passes to the next person. Joining has a bot check and a per-connection limit. Waitlist entries are deleted by the retention job after the retention period and by the admin's "Delete personal data" (by email). The schedules flag moves to v9, so both cores schedule their recurring tasks once more.
- 0981cf3: Phase 3 review fixes. `public/envelopes/from-intent` hands a signing token for an existing envelope only to an inline intent that names the signer the envelope awaits (same email and capacity): Events' door-signing link now works for an attendee whose emailed waiver is still open, and an intent for anyone else can no longer take over a signer's session. The waiver page's "Try again" works in a browser (the booking cookie never reached `/_events/waiver`; the flow now keeps the access token in an HttpOnly, SameSite=Strict cookie on that path). Both manifests now declare the secret settings their Pro builds store (Events: `licenceKey`, `stripeSecretKey`, `stripeWebhookSecret`; E-sign: `licenceKey`), labelled "(Pro)" and ignored by Free: without them a site switched from Pro back to Free could not read its settings, so checkout and the admin failed (trust-contract change: three and one new secret settings, BUILD-PLAN R44). The booking page stops asking e-sign about a seat whose declined, voided or expired receipt is already recorded, until continue sends that seat a new intent.
- 8369d39: The UI helpers under `src/astro/lib` are exported as `./astro/lib/*` (for example `callPublicRoute`, `forwardReceipt`, `handleSign`, `ceremonyCsp`), so the suite (T065) can compose them without importing `.astro` files.
