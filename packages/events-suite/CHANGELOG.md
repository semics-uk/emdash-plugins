# @semics-tech/emdash-events-suite

## 1.0.0

### Major Changes

- 78b4df0: 1.0.0: the first stable release. The trust contract (permissions, hosts, capabilities) is frozen from here: a change to it needs a major version. Everything in the 1.0.0 release candidates rolls up into this release.
- 81c9a24: 1.0: the trust contract is frozen (T106). Each core's capabilities, allowed hosts, public routes, MCP tools and hooks are recorded in its `trust-contract.json` and checked by a test; adding any of them is now a major version that operators consent to again. Both manifests declare the EmDash range they support (`release.requires`: `env:emdash` `>=1.2.0 <2`), so EmDash and the registry refuse an install on a host outside it.

### Minor Changes

- 5cea12a: A paid waiver booking goes to the payment page after the last signature: the waiver page asks Events to continue the booking again and follows the `pay` step (using the booking token kept on the waiver path for the flow).
- 145ebd3: Gift vouchers in the booking flow (T166). Events declares the `vouchersPairing` secret that Events Pro reads (R44; the Free backend is unchanged), and its widget shows a "Gift voucher code" field when `public/event` answers `vouchers: true` (Events Pro paired with Vouchers). The booking page shows a "Gift voucher" line in the totals. `eventsIntegration({ vouchers: { pluginId, module } })` lets the no-JS checkout hold the code between reserve and continue; `callPublicRoute` keeps a refusal's extra fields in `error.details`.
  
  The suite takes `eventsSuite({ vouchers })`: its booking flow holds the code with Vouchers (settling abandoned holds through Events' lookup first), the booking page settles each hold's outcome, and the site gets one Stripe webhook endpoint, `POST /_semics/stripe`, which passes each delivery to the plugin its session is tagged for (Events by default). Without `vouchers` a site is wired exactly as before.
- 79cb347: New page `/_events/pair`: an administrator pairs Events with E-sign on the same site in one click. E-sign creates (or reuses) the site client and the pairing string goes straight into Events' encrypted `esignPairing` setting on the server; it is never shown or sent to the browser. Unpair revokes the client; a pairing left behind after E-sign is removed is cleared when the page is opened.
- 8369d39: New package (T065): `eventsSuite()` returns both sandboxed cores, both UI descriptors and the Astro integrations, passing each core's plugin id (descriptor id, or a registry `r_…` id) to every part. `<BookingWithWaiver>` books an event with one row per attendee and an "under 18" control, refuses names with control characters before booking, and on `/_events/waiver` redeems the waiver intents with E-sign (email `draft` answers count as sent), runs each inline ceremony under E-sign's CSP and forwards each receipt to Events in-process, landing on the confirmed booking.
- 9408a83: Reconcile waiver bookings and refresh the e-sign template catalogue. Events: `public/booking` lists the refs a waiver booking still waits for (`waiver.refs`, and with Pro a lookup request for each), `public/event` says `waiver: true` when a waiver is required, a retry of `public/checkout/continue` without attendees keeps the stored ones, the editor panel's template field becomes a select of the cached catalogue with a Refresh templates button (Pro), and `eventsIntegration({ reconcile })` lets the booking page run the suite's reconciliation. Suite: the booking page forwards the receipts e-sign already holds (a signer who closed the tab or signed by email), `/_events/templates` loads the catalogue, a refused signing intent offers "Try again" instead of leaving the booking held, and `<BookingWithWaiver>` shows attendee rows only for events that require a waiver.
- d37b853: `<BookingWithWaiver>` books a slot-schedule event (or an event with several starts a day) through the same day-then-time picker as Events' booking widget, paging by its own `booking_from.<eventId>` parameter; dated events keep the date select.
- d8217eb: Waiver templates load in one step. Pairing on `/_events/pair` also loads the E-sign templates into Events Pro, so the event panel offers them in its select straight away, and the paired page has a Refresh templates button for templates added later (no link to follow; the request stays on the server). `/_events/templates`, where the panel's link lands, now says what to do next and links back to your events.
- 154c99b: `<BookingWithWaiver>` follows the waiver order: for an event that signs after payment (Events Pro's
  `waiverTiming`), its note and numbered steps read Book, Pay, Sign the waiver. Events that sign before payment
  read exactly as before (T160).
- 702758c: Gift vouchers on the site (T168). The suite adds `<BuyVoucher />` (the buying form, with a live preview of the card;
  no JavaScript needed), `POST /_vouchers/buy` (asks Vouchers for a Stripe Checkout Session and sends the buyer there),
  the voucher page `/_vouchers/v?c=<code>` linked from the emails, with print styles ("Print or save as PDF", one A4
  page), Stripe's return page `/_vouchers/thanks`, and `/_vouchers/setup`, where an administrator picks the activity
  vouchers from Events' catalogue at Events' prices. All only with `eventsSuite({ vouchers })`.
  
  A gift voucher code is now checked with Vouchers before anything is reserved, in the suite's booking flow and in
  Events' no-JS checkout (`eventsIntegration({ vouchers })` also exports the module's `checkVoucher`): a mistyped,
  expired or spent code is refused on the form, so no booking is held and cancelled and no "cancelled" email is sent.
  Setup, settings and the accounting note: `docs/vouchers.md`.

### Patch Changes

- c694a8f: Accessibility fixes from the WCAG 2.2 AA audit (T101). On the sign page's email-code step, the code box has a hint. Every refusal shows inside the step and is linked to the box, and a wrong, expired or locked code marks the box invalid. Both of the step's forms return to the step (`#esign-otp`). A sign-form field to fix is described by the message that says why. The Turnstile security check switches to its compact size in a container narrower than 300 px, so the booking widget, the waitlist form, the booking-with-waiver form and the self-serve block do not scroll sideways on a 320 px screen.
- b91720d: `/_vouchers/setup` now reads Events' catalogue (`public/events`, `public/event`) with GET. It used POST, which those routes refuse, so the page said "Events' catalogue could not be read", no activities could be saved and the buy form only offered money vouchers.
- c2ee1f6: T183: a refused voucher purchase is easier to act on. The alert names the fields to fix, or says plainly that the details could not be accepted when no field is marked. The refusal comes back to the form's anchor, so the alert is in view on a phone. The fields are put back from this tab's session storage. The message and post address also turn CR LF into LF.
- d9862e2: T184: after a refused voucher purchase, the buy form puts back the text fields, the message and the experience too, not only the radio choices. rc.33's restore loop had a dangling else. It now uses the booking form's keep-form helper: fresh for 5 minutes, once, and never through Back.
- 4a758cf: T185 (#79): errors that were swallowed now reach the site's own logs. Site-side code logs to console: a crashed or unreachable plugin route, a Stripe delivery no plugin handled, a voucher hold Vouchers would not settle, and a waiver that could not be voided or forwarded. In the backend, three failures are logged: a checkout draft that could not be stored, Turnstile being unreachable or rejecting the site's secret, and an E-sign invitation that could not be queued. Every other server catch now says why staying quiet is right, and a script test keeps it that way.
- 87ced14: An integration's signing intent can carry `signBy`. E-sign then stops taking a signature at that time plus the protocol's clock skew, closes the envelope and issues its `expired` receipt, with no call back to the integration. A later intent for the same signature can extend the deadline but never shorten it. The waiver page re-issues the seats still to sign when a signature extends the booking's hold.
- cc4e168: Review follow-ups to the LMSC staging fixes. An approval stays inside the bridge call limit and its Bookings page survives a failed name read. A request the organiser never decided says so, and a hold past its deadline reads as lapsed. A queued admin notice is dropped only for an ended booking. A bad locale cannot break deadlines on `/booking`, and blocked storage cannot stop the date picker. A kept form skips dates that have gone, and is forgotten on the booking page and on Back. `theme.font` reaches the signing form (`--esign-font`), and `page.stylesheet` refuses `;` and `,`.
- 8024a25: Fixes from the LMSC staging test. `/booking` and `/_events/waiver` have a default look and take a site's theme, brand and stylesheet (`eventsSuite({ page })`). Times show in the event's own zone. The "Booking request" email says a decision is needed and by when, and notices about a booking already decided are not sent. A refused booking form keeps what was typed and, for a waiver signed per attendee, leaves no booking. A lapsed booking says how to start again. A decline shows its reason and says when the card was not charged. The admin Bookings list names the event. The attendee list shows while a booking awaits approval, with guidance for invitations that do not arrive.
- 0981cf3: Phase 3 review fixes. `public/envelopes/from-intent` hands a signing token for an existing envelope only to an inline intent that names the signer the envelope awaits (same email and capacity): Events' door-signing link now works for an attendee whose emailed waiver is still open, and an intent for anyone else can no longer take over a signer's session. The waiver page's "Try again" works in a browser (the booking cookie never reached `/_events/waiver`; the flow now keeps the access token in an HttpOnly, SameSite=Strict cookie on that path). Both manifests now declare the secret settings their Pro builds store (Events: `licenceKey`, `stripeSecretKey`, `stripeWebhookSecret`; E-sign: `licenceKey`), labelled "(Pro)" and ignored by Free: without them a site switched from Pro back to Free could not read its settings, so checkout and the admin failed (trust-contract change: three and one new secret settings, BUILD-PLAN R44). The booking page stops asking e-sign about a seat whose declined, voided or expired receipt is already recorded, until continue sends that seat a new intent.
- c3fa50f: No Free changes. Released alongside Events Pro 1.0.0-rc.23, which keeps an event's waiver order when Free's ticket form saves the event.
- af318e5: No Free changes. Released alongside Vouchers Pro 1.0.0-rc.28, which lets EmDash Authors and Editors use the voucher admin's day-to-day pages and makes issuing a voucher by hand safe to retry.
- ea6bd0a: No Free changes. Released alongside Vouchers Pro 1.0.0-rc.30, which adds an Administrator-only Refund action to the voucher admin: it refunds the Stripe payment and voids the voucher in one step.
- 7349026: No Free changes. Released alongside Vouchers Pro 1.0.0-rc.32, which fixes gift voucher purchases refused when the message or post address had a line break (browsers send CR LF; the CR was refused as a control character).
- 21e5a51: Lockstep with Pro 1.0.0-rc.40 (Vouchers schedules its new cron tasks from admin page loads).
- 2d28eb7: Lockstep with Pro 1.0.0-rc.42 (Vouchers: a refund needs a separate confirmation and shows its real outcome).
- 4c68a4b: On Free Events, `/_events/pair` asks for the Pro-only `esign/catalog-request` route once per site process instead of on every pairing and Refresh templates click, so the host logs one "Route not found" rather than one per click.
- 89d9cd1: `/_events/pair` recognises a pairing made by hand: it shows as paired (not revoked), and pressing Pair keeps that one client instead of leaving an unused second one. Only the client id of the stored pairing is read and passed to E-sign on the server; the secret is never sent anywhere.
- 29d95f7: When a waiver booking has expired or been cancelled before every seat signed, the booking page and the waiver page send E-sign the void intents Events Pro lists for it, so the booking's open envelopes are voided and can no longer be signed. A failed void never changes the page, and sending the same voids again is harmless.
- bff3368: The waiver page of an expired or cancelled booking says "This booking has expired. Please book again." with a link to the event, and shows no signing form; a signing post for it is refused before E-sign is asked. The event title and booked date stay on the waiver page after the event moves to draft or paused.
- 8adc1b1: Signing the last waiver of a paid booking now reaches the payment page. The signing page's CSP stopped the browser following the redirect to the payment provider, leaving the signer on a disabled "Sign document" button: the page now sends them on with a meta refresh and a link.
- 62f4b8e: The waiver page now shows the event title and the booked date and time (in the event's time zone, same format as the booking widget) above the disclaimer, read from Events' public routes.
- 34b15f0: Booking UI design pass (T157). `<BookingWithWaiver>` is one card: one attendee row shows, with "Add another person"
  up to the limit (without JavaScript the other rows sit under "Add more people"), and a summary of the date, the
  people and the total sits above Book. After a refused booking the calendar shows the chosen day and its times again,
  and every row that was filled. An attendee's email is labelled "Email (needed for adults)". On the waiver page the
  session and "signing for" lines share one card, and the signing form is a card that lines up with it.
- 65c2868: Booking UI polish after rc.7 (T158). `<BookingWithWaiver>` fills its host column (it was capped at 38rem); set
  `--events-widget-max` to cap it. Its Turnstile box keeps its full size whenever the form has room and uses the light
  theme, and hovering a day or a time shows a light tint and ring rather than looking chosen.
- 03b3e87: The day calendar of `<BookingWithWaiver>` no longer stretches with a wide host column: it stays at most
  `--events-calendar-max` wide (default 26rem), while the rest of the widget fills the column (T159).
- 977ad43: Themed signing pages and a cleaner pay hand-off (T169). `/sign/[token]`, `/signed/[token]` and `/verify` now take the site's look instead of the browser's defaults: `esignIntegration({ page })` accepts a `theme` (`--esign-*` properties), a whole inline `css` sheet, a `stylesheet` on the site and a `brand` (name or logo at the top, name and address at the foot). The inline sheet is allowed by its hash in the page's CSP, so nothing is loosened. `eventsSuite({ page })` passes its own page sheet, stylesheet and brand along, so on a suite site these pages match `/booking` and `/_events/waiver`; with no page options they still get the plain page sheet. EmDash's visual-edit toolbar is no longer injected into these pages or the waiver page for a signed-in editor (their CSP left it unstyled). Pressing Book on a paid booking now goes straight to the payment page by redirect. The "Continue to payment" page appears only after signing on the waiver page, and it is now a themed "Taking you to secure payment…" card. Events' integration also exports `PAGE_CSS` and `pageCss`. The sandboxed cores are unchanged.
- 2ddd9b6: "Print it yourself" vouchers can be downloaded straight after paying (T170). `/_vouchers/thanks` reads `order` and
  `session_id` from Stripe's return, asks Vouchers' new `public/order` in process (POST), and for a print voucher shows
  a "Download / print your voucher" link to `/_vouchers/v?c=<code>` once the webhook has issued it. Until then it says
  the voucher is being prepared and refreshes itself every 4 seconds (no JavaScript), up to 15 times, then says it is
  on its way by email. Other deliveries keep the old copy. The buying form's print option now says it can be
  downloaded straight after paying and that the link is emailed too. Needs Vouchers Pro with `public/order`; with an
  older Vouchers the page shows the old copy.
- 84835f7: "Book with this voucher" (T171), opt-in with `eventsSuite({ vouchers: { core, book: true } })` (or
  `book: { listPath }`; a bare Vouchers core keeps today's wiring). The voucher page `/_vouchers/v?c=<code>` shows the
  button when there is somewhere to book: an activity voucher goes to its event's booking form (`page.eventPath`) with
  its ticket type chosen, a money voucher to the page listing the activities (default `/events`). With nothing left on
  the voucher, or an event Events does not list on sale, there is no button and the page keeps its how-to-use line.
  voucher/1 §8 keeps the code out of booking URLs: the button is the voucher page's own link with `&book=1`, which sets a
  30-minute HttpOnly cookie (`semics_voucher`) and redirects with no referrer. Events' `<BookingWidget>` and the
  suite's `<BookingWithWaiver>` fill the Gift voucher field from that cookie on the server, preselect `?ticketType=`,
  carry a `#book-<event>` anchor and a "Have a gift voucher?" link to the field; the booking page clears the cookie once
  a booking used a voucher. Site-side only: the Events core bundle is unchanged.
- 9cc1b64: One-click pairing of Events Pro with Vouchers Pro on the same site (T172). With `eventsSuite({ vouchers })`,
  `/_events/pair` has a Gift vouchers section: an administrator presses **Pair with Vouchers on this site** and the page
  asks Vouchers' private `pairing/create` in process and stores the string in Events' `vouchersPairing` through the
  host's settings handler. Nothing to copy, and the string never reaches the browser. The section shows paired, not
  paired, or stale (Events holds a client that is not Vouchers' active one), and says why a pasted string cannot be
  used (a space or line break around it, an E-sign string, or not a whole string) without showing it. Pressing it
  while paired changes nothing. `/_vouchers/setup` links to it.
- d20d1d2: `<BookingWithWaiver>` now takes booking requests (T174a), as Events' `<BookingWidget>` does: for an event set up for requests it shows a select of the dates the event takes (allowed weekdays, notice, days ahead, without closed dates, from Events' `requestDates`) and the time windows as radios, and posts `request` instead of a date, so the booking waits for the organiser with "Request sent: we'll confirm a time with you." on the booking page. It works without JavaScript, the waiver steps are unchanged, and a refused form keeps the chosen window. In the Events panel, the **Requests: days** field (and the schedule and requests error messages) now show the comma list it takes, `MO,TU,…`, instead of a `MO-SU` range it refused.
- ae29db8: Per-person add-ons (T174d, with Events Pro): a booking line marked as an add-on (for example quad trekking at a price a person) counts on its own ticket type but not on the event or date capacity, makes no attendee or waiver seat, and is left out of the seat counts in emails. `<BookingWidget>` and `<BookingWithWaiver>` list add-ons under the tickets, each capped by the places chosen. Nothing changes for events without add-ons.
- 9008b2f: Booking requests: attendees after approval (T174e, with Events Pro). `<BookingWithWaiver>` books a waiver event that takes requests with a ticket count instead of attendee rows, and says the names come once the time is confirmed. On the booking page a confirmed request's seats that have no name yet ask for one (no **Sign now** for them), and the attendee form can mark each person under 18. Nothing changes for other bookings.
- cf3141d: Party packages (T174f, with Events Pro): a ticket type sold as one price for a group, for example "up to 5 people, £120". The booking form asks "How many people?" (from the type's minimum to its maximum per order) and charges the package price once. Each person still takes a place from the event or date, gets an attendee and a waiver, and per-person add-ons stay capped at one each. The booking page lists it as "Party package for 3 people". Nothing changes for events without packages.
- f25faf2: The booking widget and the waiver booking form refuse fewer people than a ticket type's minimum per order (a party package's fewest people) before sending, with a message saying how many, instead of leaving the server to refuse the order. The waiver form's quantity follows the chosen ticket type's minimum and maximum.
- 380a62f: The waiver booking form's "How many" quantity (no waiver, or names after approval) goes up to a ticket type's most per order, to 50, instead of stopping at 10, the limit on attendee rows. Groups of 11 or more can book. Attendee rows (names before payment) stay at 10.
- 71e23d8: Buy a Voucher layout fixes (T175). The voucher card grows to its content instead of clipping the To / From panel on
  narrow screens. `<BuyVoucher />` uses container queries, so it stays one column in a narrow page column (it went
  two-column at about 380px). The kind and delivery radios sit at the top right of their cards instead of stretching
  above the icon. Field borders default to `#6b6b6b` through `--events-border` (3:1 or more on white, WCAG 1.4.11; they
  were about 1.5:1). The Turnstile widget has space above it. New theming properties: `--voucher-card-font`,
  `--voucher-card-title-font`, `--voucher-buy-action-bg` and `--voucher-buy-action-fg` (documented in docs/vouchers.md).
- d79d52f: Booking-request time windows can now change by weekday, date range and season. An event's requests take
  `rules`: the first rule that matches a date (its weekday, a `MM-DD` to `MM-DD` range, and "summer", meaning the
  clocks have gone forward) replaces the usual windows that day. For example, Wednesdays from April until the
  clocks go back can offer only late windows. Rules are set through the `config/save` route (see the Events docs);
  saving the admin panel keeps them. The booking widget and the suite's booking form show only the chosen date's
  windows, and checkout refuses a window the date does not offer.
- c5385e7: Test Turnstile on the setup pages (`/_events/setup`, `/_vouchers/setup`): renders the widget with the saved site key and verifies its token with the saved secret, so a site key and secret from different widgets are caught. It runs when the page opens and says in plain words what is wrong, including an admin hostname missing from the widget's allowed hostnames (T188, from lmsc-site).
- Updated dependencies [78b4df0]
- Updated dependencies [c694a8f]
- Updated dependencies [b037939]
- Updated dependencies [f3a6720]
- Updated dependencies [3843621]
- Updated dependencies [4a758cf]
- Updated dependencies [68df531]
- Updated dependencies [2b99566]
- Updated dependencies [cb6f727]
- Updated dependencies [fb2f7f0]
- Updated dependencies [936db54]
- Updated dependencies [20f9c38]
- Updated dependencies [9c403aa]
- Updated dependencies [cbaaea2]
- Updated dependencies [87ced14]
- Updated dependencies [89d9cd1]
- Updated dependencies [2436cca]
- Updated dependencies [7897b41]
- Updated dependencies [4919885]
- Updated dependencies [a854f7f]
- Updated dependencies [c947c86]
- Updated dependencies [7868030]
- Updated dependencies [f7d4506]
- Updated dependencies [c14c6f8]
- Updated dependencies [89a5efe]
- Updated dependencies [221308b]
- Updated dependencies [79cb347]
- Updated dependencies [402b871]
- Updated dependencies [abb8f62]
- Updated dependencies [1e81d0b]
- Updated dependencies [1c4583e]
- Updated dependencies [242c27c]
- Updated dependencies [bff3368]
- Updated dependencies [79df227]
- Updated dependencies [182de22]
- Updated dependencies [2f9a7ba]
- Updated dependencies [4fa83e0]
- Updated dependencies [485cf0d]
- Updated dependencies [ab176ea]
- Updated dependencies [e232705]
- Updated dependencies [c3639af]
- Updated dependencies [8effa92]
- Updated dependencies [a76dba3]
- Updated dependencies [19058ec]
- Updated dependencies [08fb257]
- Updated dependencies [0ce1a3a]
- Updated dependencies [26fe1b3]
- Updated dependencies [cc440b4]
- Updated dependencies [a81557e]
- Updated dependencies [79cb347]
- Updated dependencies [74754f7]
- Updated dependencies [d15403a]
- Updated dependencies [5cea12a]
- Updated dependencies [27f4517]
- Updated dependencies [f378998]
- Updated dependencies [00e9058]
- Updated dependencies [d8217eb]
- Updated dependencies [b5e835c]
- Updated dependencies [dadb75b]
- Updated dependencies [4a3300b]
- Updated dependencies [67565d8]
- Updated dependencies [83ad9f2]
- Updated dependencies [145ebd3]
- Updated dependencies [cc994de]
- Updated dependencies [cc4e168]
- Updated dependencies [8024a25]
- Updated dependencies [0981cf3]
- Updated dependencies [81c9a24]
- Updated dependencies [74f9c58]
- Updated dependencies [6493d16]
- Updated dependencies [9408a83]
- Updated dependencies [29d95f7]
- Updated dependencies [34b15f0]
- Updated dependencies [65c2868]
- Updated dependencies [03b3e87]
- Updated dependencies [03b3e87]
- Updated dependencies [154c99b]
- Updated dependencies [154c99b]
- Updated dependencies [c8816af]
- Updated dependencies [702758c]
- Updated dependencies [977ad43]
- Updated dependencies [84835f7]
- Updated dependencies [bacf5e6]
- Updated dependencies [d20d1d2]
- Updated dependencies [a95a61d]
- Updated dependencies [614f215]
- Updated dependencies [ae29db8]
- Updated dependencies [9008b2f]
- Updated dependencies [cf3141d]
- Updated dependencies [f25faf2]
- Updated dependencies [d79d52f]
- Updated dependencies [79091d9]
- Updated dependencies [e23e403]
- Updated dependencies [848fb5a]
- Updated dependencies [93a6915]
- Updated dependencies [c5385e7]
- Updated dependencies [8369d39]
- Updated dependencies [facaadf]
- Updated dependencies [4c6b496]
  - @semics-tech/emdash-esign@1.0.0
  - @semics-tech/emdash-events@1.0.0

## 1.0.0-rc.42

### Patch Changes

- 2d28eb7: Lockstep with Pro 1.0.0-rc.42 (Vouchers: a refund needs a separate confirmation and shows its real outcome).
- @semics-tech/emdash-esign@1.0.0-rc.42
  - @semics-tech/emdash-events@1.0.0-rc.42

## 1.0.0-rc.41

### Patch Changes

- c5385e7: Test Turnstile on the setup pages (`/_events/setup`, `/_vouchers/setup`): renders the widget with the saved site key and verifies its token with the saved secret, so a site key and secret from different widgets are caught. It runs when the page opens and says in plain words what is wrong, including an admin hostname missing from the widget's allowed hostnames (T188, from lmsc-site).
- Updated dependencies [c5385e7]
  - @semics-tech/emdash-events@1.0.0-rc.41
  - @semics-tech/emdash-esign@1.0.0-rc.41

## 1.0.0-rc.40

### Patch Changes

- 21e5a51: Lockstep with Pro 1.0.0-rc.40 (Vouchers schedules its new cron tasks from admin page loads).
- @semics-tech/emdash-esign@1.0.0-rc.40
  - @semics-tech/emdash-events@1.0.0-rc.40

## 1.0.0-rc.39

### Patch Changes

- Updated dependencies [93a6915]
  - @semics-tech/emdash-events@1.0.0-rc.39
  - @semics-tech/emdash-esign@1.0.0-rc.39

## 1.0.0-rc.38

### Patch Changes

- Updated dependencies [848fb5a]
  - @semics-tech/emdash-events@1.0.0-rc.38
  - @semics-tech/emdash-esign@1.0.0-rc.38

## 1.0.0-rc.37

### Patch Changes

- Updated dependencies [f3a6720]
  - @semics-tech/emdash-events@1.0.0-rc.37
  - @semics-tech/emdash-esign@1.0.0-rc.37

## 1.0.0-rc.36

### Patch Changes

- 4a758cf: T185 (#79): errors that were swallowed now reach the site's own logs. Site-side code logs to console: a crashed or unreachable plugin route, a Stripe delivery no plugin handled, a voucher hold Vouchers would not settle, and a waiver that could not be voided or forwarded. In the backend, three failures are logged: a checkout draft that could not be stored, Turnstile being unreachable or rejecting the site's secret, and an E-sign invitation that could not be queued. Every other server catch now says why staying quiet is right, and a script test keeps it that way.
- Updated dependencies [4a758cf]
  - @semics-tech/emdash-events@1.0.0-rc.36
  - @semics-tech/emdash-esign@1.0.0-rc.36

## 1.0.0-rc.35

### Patch Changes

- Updated dependencies [74f9c58]
  - @semics-tech/emdash-events@1.0.0-rc.35
  - @semics-tech/emdash-esign@1.0.0-rc.35

## 1.0.0-rc.34

### Patch Changes

- d9862e2: T184: after a refused voucher purchase, the buy form puts back the text fields, the message and the experience too, not only the radio choices. rc.33's restore loop had a dangling else. It now uses the booking form's keep-form helper: fresh for 5 minutes, once, and never through Back.
- @semics-tech/emdash-esign@1.0.0-rc.34
  - @semics-tech/emdash-events@1.0.0-rc.34

## 1.0.0-rc.33

### Patch Changes

- c2ee1f6: T183: a refused voucher purchase is easier to act on. The alert names the fields to fix, or says plainly that the details could not be accepted when no field is marked. The refusal comes back to the form's anchor, so the alert is in view on a phone. The fields are put back from this tab's session storage. The message and post address also turn CR LF into LF.
- @semics-tech/emdash-esign@1.0.0-rc.33
  - @semics-tech/emdash-events@1.0.0-rc.33

## 1.0.0-rc.32

### Patch Changes

- 7349026: No Free changes. Released alongside Vouchers Pro 1.0.0-rc.32, which fixes gift voucher purchases refused when the message or post address had a line break (browsers send CR LF; the CR was refused as a control character).
- @semics-tech/emdash-esign@1.0.0-rc.32
  - @semics-tech/emdash-events@1.0.0-rc.32

## 1.0.0-rc.31

### Patch Changes

- Updated dependencies [e23e403]
  - @semics-tech/emdash-events@1.0.0-rc.31
  - @semics-tech/emdash-esign@1.0.0-rc.31

## 1.0.0-rc.30

### Patch Changes

- ea6bd0a: No Free changes. Released alongside Vouchers Pro 1.0.0-rc.30, which adds an Administrator-only Refund action to the voucher admin: it refunds the Stripe payment and voids the voucher in one step.
- @semics-tech/emdash-esign@1.0.0-rc.30
  - @semics-tech/emdash-events@1.0.0-rc.30

## 1.0.0-rc.29

### Patch Changes

- Updated dependencies [79091d9]
  - @semics-tech/emdash-events@1.0.0-rc.29
  - @semics-tech/emdash-esign@1.0.0-rc.29

## 1.0.0-rc.28

### Patch Changes

- af318e5: No Free changes. Released alongside Vouchers Pro 1.0.0-rc.28, which lets EmDash Authors and Editors use the voucher admin's day-to-day pages and makes issuing a voucher by hand safe to retry.
- @semics-tech/emdash-esign@1.0.0-rc.28
  - @semics-tech/emdash-events@1.0.0-rc.28

## 1.0.0-rc.27

### Patch Changes

- d79d52f: Booking-request time windows can now change by weekday, date range and season. An event's requests take
  `rules`: the first rule that matches a date (its weekday, a `MM-DD` to `MM-DD` range, and "summer", meaning the
  clocks have gone forward) replaces the usual windows that day. For example, Wednesdays from April until the
  clocks go back can offer only late windows. Rules are set through the `config/save` route (see the Events docs);
  saving the admin panel keeps them. The booking widget and the suite's booking form show only the chosen date's
  windows, and checkout refuses a window the date does not offer.
- Updated dependencies [d79d52f]
  - @semics-tech/emdash-events@1.0.0-rc.27
  - @semics-tech/emdash-esign@1.0.0-rc.27

## 1.0.0-rc.26

### Patch Changes

- 380a62f: The waiver booking form's "How many" quantity (no waiver, or names after approval) goes up to a ticket type's most per order, to 50, instead of stopping at 10, the limit on attendee rows. Groups of 11 or more can book. Attendee rows (names before payment) stay at 10.
- @semics-tech/emdash-esign@1.0.0-rc.26
  - @semics-tech/emdash-events@1.0.0-rc.26

## 1.0.0-rc.25

### Patch Changes

- f25faf2: The booking widget and the waiver booking form refuse fewer people than a ticket type's minimum per order (a party package's fewest people) before sending, with a message saying how many, instead of leaving the server to refuse the order. The waiver form's quantity follows the chosen ticket type's minimum and maximum.
- Updated dependencies [f25faf2]
  - @semics-tech/emdash-events@1.0.0-rc.25
  - @semics-tech/emdash-esign@1.0.0-rc.25

## 1.0.0-rc.24

### Patch Changes

- cf3141d: Party packages (T174f, with Events Pro): a ticket type sold as one price for a group, for example "up to 5 people, £120". The booking form asks "How many people?" (from the type's minimum to its maximum per order) and charges the package price once. Each person still takes a place from the event or date, gets an attendee and a waiver, and per-person add-ons stay capped at one each. The booking page lists it as "Party package for 3 people". Nothing changes for events without packages.
- Updated dependencies [cf3141d]
  - @semics-tech/emdash-events@1.0.0-rc.24
  - @semics-tech/emdash-esign@1.0.0-rc.24

## 1.0.0-rc.23

### Patch Changes

- c3fa50f: No Free changes. Released alongside Events Pro 1.0.0-rc.23, which keeps an event's waiver order when Free's ticket form saves the event.
- @semics-tech/emdash-esign@1.0.0-rc.23
  - @semics-tech/emdash-events@1.0.0-rc.23

## 1.0.0-rc.22

### Patch Changes

- ae29db8: Per-person add-ons (T174d, with Events Pro): a booking line marked as an add-on (for example quad trekking at a price a person) counts on its own ticket type but not on the event or date capacity, makes no attendee or waiver seat, and is left out of the seat counts in emails. `<BookingWidget>` and `<BookingWithWaiver>` list add-ons under the tickets, each capped by the places chosen. Nothing changes for events without add-ons.
- Updated dependencies [ae29db8]
  - @semics-tech/emdash-events@1.0.0-rc.22
  - @semics-tech/emdash-esign@1.0.0-rc.22

## 1.0.0-rc.21

### Patch Changes

- 9008b2f: Booking requests: attendees after approval (T174e, with Events Pro). `<BookingWithWaiver>` books a waiver event that takes requests with a ticket count instead of attendee rows, and says the names come once the time is confirmed. On the booking page a confirmed request's seats that have no name yet ask for one (no **Sign now** for them), and the attendee form can mark each person under 18. Nothing changes for other bookings.
- Updated dependencies [9008b2f]
  - @semics-tech/emdash-events@1.0.0-rc.21
  - @semics-tech/emdash-esign@1.0.0-rc.21

## 1.0.0-rc.20

### Patch Changes

- Updated dependencies [614f215]
  - @semics-tech/emdash-events@1.0.0-rc.20
  - @semics-tech/emdash-esign@1.0.0-rc.20

## 1.0.0-rc.19

### Patch Changes

- d20d1d2: `<BookingWithWaiver>` now takes booking requests (T174a), as Events' `<BookingWidget>` does: for an event set up for requests it shows a select of the dates the event takes (allowed weekdays, notice, days ahead, without closed dates, from Events' `requestDates`) and the time windows as radios, and posts `request` instead of a date, so the booking waits for the organiser with "Request sent: we'll confirm a time with you." on the booking page. It works without JavaScript, the waiver steps are unchanged, and a refused form keeps the chosen window. In the Events panel, the **Requests: days** field (and the schedule and requests error messages) now show the comma list it takes, `MO,TU,…`, instead of a `MO-SU` range it refused.
- Updated dependencies [d20d1d2]
  - @semics-tech/emdash-events@1.0.0-rc.19
  - @semics-tech/emdash-esign@1.0.0-rc.19

## 1.0.0-rc.18

### Patch Changes

- Updated dependencies [bacf5e6]
- Updated dependencies [a95a61d]
  - @semics-tech/emdash-events@1.0.0-rc.18
  - @semics-tech/emdash-esign@1.0.0-rc.18

## 1.0.0-rc.17

### Patch Changes

- 71e23d8: Buy a Voucher layout fixes (T175). The voucher card grows to its content instead of clipping the To / From panel on
  narrow screens. `<BuyVoucher />` uses container queries, so it stays one column in a narrow page column (it went
  two-column at about 380px). The kind and delivery radios sit at the top right of their cards instead of stretching
  above the icon. Field borders default to `#6b6b6b` through `--events-border` (3:1 or more on white, WCAG 1.4.11; they
  were about 1.5:1). The Turnstile widget has space above it. New theming properties: `--voucher-card-font`,
  `--voucher-card-title-font`, `--voucher-buy-action-bg` and `--voucher-buy-action-fg` (documented in docs/vouchers.md).
- @semics-tech/emdash-esign@1.0.0-rc.17
  - @semics-tech/emdash-events@1.0.0-rc.17

## 1.0.0-rc.16

### Patch Changes

- 84835f7: "Book with this voucher" (T171), opt-in with `eventsSuite({ vouchers: { core, book: true } })` (or
  `book: { listPath }`; a bare Vouchers core keeps today's wiring). The voucher page `/_vouchers/v?c=<code>` shows the
  button when there is somewhere to book: an activity voucher goes to its event's booking form (`page.eventPath`) with
  its ticket type chosen, a money voucher to the page listing the activities (default `/events`). With nothing left on
  the voucher, or an event Events does not list on sale, there is no button and the page keeps its how-to-use line.
  voucher/1 §8 keeps the code out of booking URLs: the button is the voucher page's own link with `&book=1`, which sets a
  30-minute HttpOnly cookie (`semics_voucher`) and redirects with no referrer. Events' `<BookingWidget>` and the
  suite's `<BookingWithWaiver>` fill the Gift voucher field from that cookie on the server, preselect `?ticketType=`,
  carry a `#book-<event>` anchor and a "Have a gift voucher?" link to the field; the booking page clears the cookie once
  a booking used a voucher. Site-side only: the Events core bundle is unchanged.
- 9cc1b64: One-click pairing of Events Pro with Vouchers Pro on the same site (T172). With `eventsSuite({ vouchers })`,
  `/_events/pair` has a Gift vouchers section: an administrator presses **Pair with Vouchers on this site** and the page
  asks Vouchers' private `pairing/create` in process and stores the string in Events' `vouchersPairing` through the
  host's settings handler. Nothing to copy, and the string never reaches the browser. The section shows paired, not
  paired, or stale (Events holds a client that is not Vouchers' active one), and says why a pasted string cannot be
  used (a space or line break around it, an E-sign string, or not a whole string) without showing it. Pressing it
  while paired changes nothing. `/_vouchers/setup` links to it.
- Updated dependencies [84835f7]
  - @semics-tech/emdash-events@1.0.0-rc.16
  - @semics-tech/emdash-esign@1.0.0-rc.16

## 1.0.0-rc.15

### Patch Changes

- 2ddd9b6: "Print it yourself" vouchers can be downloaded straight after paying (T170). `/_vouchers/thanks` reads `order` and
  `session_id` from Stripe's return, asks Vouchers' new `public/order` in process (POST), and for a print voucher shows
  a "Download / print your voucher" link to `/_vouchers/v?c=<code>` once the webhook has issued it. Until then it says
  the voucher is being prepared and refreshes itself every 4 seconds (no JavaScript), up to 15 times, then says it is
  on its way by email. Other deliveries keep the old copy. The buying form's print option now says it can be
  downloaded straight after paying and that the link is emailed too. Needs Vouchers Pro with `public/order`; with an
  older Vouchers the page shows the old copy.
- @semics-tech/emdash-esign@1.0.0-rc.15
  - @semics-tech/emdash-events@1.0.0-rc.15

## 1.0.0-rc.14

### Patch Changes

- b91720d: `/_vouchers/setup` now reads Events' catalogue (`public/events`, `public/event`) with GET. It used POST, which those routes refuse, so the page said "Events' catalogue could not be read", no activities could be saved and the buy form only offered money vouchers.
- @semics-tech/emdash-esign@1.0.0-rc.14
  - @semics-tech/emdash-events@1.0.0-rc.14

## 1.0.0-rc.13

### Patch Changes

- 977ad43: Themed signing pages and a cleaner pay hand-off (T169). `/sign/[token]`, `/signed/[token]` and `/verify` now take the site's look instead of the browser's defaults: `esignIntegration({ page })` accepts a `theme` (`--esign-*` properties), a whole inline `css` sheet, a `stylesheet` on the site and a `brand` (name or logo at the top, name and address at the foot). The inline sheet is allowed by its hash in the page's CSP, so nothing is loosened. `eventsSuite({ page })` passes its own page sheet, stylesheet and brand along, so on a suite site these pages match `/booking` and `/_events/waiver`; with no page options they still get the plain page sheet. EmDash's visual-edit toolbar is no longer injected into these pages or the waiver page for a signed-in editor (their CSP left it unstyled). Pressing Book on a paid booking now goes straight to the payment page by redirect. The "Continue to payment" page appears only after signing on the waiver page, and it is now a themed "Taking you to secure payment…" card. Events' integration also exports `PAGE_CSS` and `pageCss`. The sandboxed cores are unchanged.
- Updated dependencies [977ad43]
  - @semics-tech/emdash-esign@1.0.0-rc.13
  - @semics-tech/emdash-events@1.0.0-rc.13

## 1.0.0-rc.12

### Minor Changes

- 145ebd3: Gift vouchers in the booking flow (T166). Events declares the `vouchersPairing` secret that Events Pro reads (R44; the Free backend is unchanged), and its widget shows a "Gift voucher code" field when `public/event` answers `vouchers: true` (Events Pro paired with Vouchers). The booking page shows a "Gift voucher" line in the totals. `eventsIntegration({ vouchers: { pluginId, module } })` lets the no-JS checkout hold the code between reserve and continue; `callPublicRoute` keeps a refusal's extra fields in `error.details`.
  
  The suite takes `eventsSuite({ vouchers })`: its booking flow holds the code with Vouchers (settling abandoned holds through Events' lookup first), the booking page settles each hold's outcome, and the site gets one Stripe webhook endpoint, `POST /_semics/stripe`, which passes each delivery to the plugin its session is tagged for (Events by default). Without `vouchers` a site is wired exactly as before.
- 702758c: Gift vouchers on the site (T168). The suite adds `<BuyVoucher />` (the buying form, with a live preview of the card;
  no JavaScript needed), `POST /_vouchers/buy` (asks Vouchers for a Stripe Checkout Session and sends the buyer there),
  the voucher page `/_vouchers/v?c=<code>` linked from the emails, with print styles ("Print or save as PDF", one A4
  page), Stripe's return page `/_vouchers/thanks`, and `/_vouchers/setup`, where an administrator picks the activity
  vouchers from Events' catalogue at Events' prices. All only with `eventsSuite({ vouchers })`.
  
  A gift voucher code is now checked with Vouchers before anything is reserved, in the suite's booking flow and in
  Events' no-JS checkout (`eventsIntegration({ vouchers })` also exports the module's `checkVoucher`): a mistyped,
  expired or spent code is refused on the form, so no booking is held and cancelled and no "cancelled" email is sent.
  Setup, settings and the accounting note: `docs/vouchers.md`.

### Patch Changes

- Updated dependencies [145ebd3]
- Updated dependencies [702758c]
  - @semics-tech/emdash-events@1.0.0-rc.12
  - @semics-tech/emdash-esign@1.0.0-rc.12

## 1.0.0-rc.11

### Patch Changes

- Updated dependencies [6493d16]
- Updated dependencies [c8816af]
  - @semics-tech/emdash-events@1.0.0-rc.11
  - @semics-tech/emdash-esign@1.0.0-rc.11

## 1.0.0-rc.10

### Minor Changes

- 154c99b: `<BookingWithWaiver>` follows the waiver order: for an event that signs after payment (Events Pro's
  `waiverTiming`), its note and numbered steps read Book, Pay, Sign the waiver. Events that sign before payment
  read exactly as before (T160).

### Patch Changes

- Updated dependencies [154c99b]
- Updated dependencies [154c99b]
  - @semics-tech/emdash-esign@1.0.0-rc.10
  - @semics-tech/emdash-events@1.0.0-rc.10

## 1.0.0-rc.9

### Patch Changes

- 03b3e87: The day calendar of `<BookingWithWaiver>` no longer stretches with a wide host column: it stays at most
  `--events-calendar-max` wide (default 26rem), while the rest of the widget fills the column (T159).
- Updated dependencies [03b3e87]
- Updated dependencies [03b3e87]
  - @semics-tech/emdash-events@1.0.0-rc.9
  - @semics-tech/emdash-esign@1.0.0-rc.9

## 1.0.0-rc.8

### Patch Changes

- 65c2868: Booking UI polish after rc.7 (T158). `<BookingWithWaiver>` fills its host column (it was capped at 38rem); set
  `--events-widget-max` to cap it. Its Turnstile box keeps its full size whenever the form has room and uses the light
  theme, and hovering a day or a time shows a light tint and ring rather than looking chosen.
- Updated dependencies [65c2868]
  - @semics-tech/emdash-events@1.0.0-rc.8
  - @semics-tech/emdash-esign@1.0.0-rc.8

## 1.0.0-rc.7

### Patch Changes

- 34b15f0: Booking UI design pass (T157). `<BookingWithWaiver>` is one card: one attendee row shows, with "Add another person"
  up to the limit (without JavaScript the other rows sit under "Add more people"), and a summary of the date, the
  people and the total sits above Book. After a refused booking the calendar shows the chosen day and its times again,
  and every row that was filled. An attendee's email is labelled "Email (needed for adults)". On the waiver page the
  session and "signing for" lines share one card, and the signing form is a card that lines up with it.
- Updated dependencies [34b15f0]
  - @semics-tech/emdash-events@1.0.0-rc.7
  - @semics-tech/emdash-esign@1.0.0-rc.7

## 1.0.0-rc.6

### Patch Changes

- cc4e168: Review follow-ups to the LMSC staging fixes. An approval stays inside the bridge call limit and its Bookings page survives a failed name read. A request the organiser never decided says so, and a hold past its deadline reads as lapsed. A queued admin notice is dropped only for an ended booking. A bad locale cannot break deadlines on `/booking`, and blocked storage cannot stop the date picker. A kept form skips dates that have gone, and is forgotten on the booking page and on Back. `theme.font` reaches the signing form (`--esign-font`), and `page.stylesheet` refuses `;` and `,`.
- Updated dependencies [cc994de]
- Updated dependencies [cc4e168]
  - @semics-tech/emdash-events@1.0.0-rc.6
  - @semics-tech/emdash-esign@1.0.0-rc.6

## 1.0.0-rc.5

### Patch Changes

- 8024a25: Fixes from the LMSC staging test. `/booking` and `/_events/waiver` have a default look and take a site's theme, brand and stylesheet (`eventsSuite({ page })`). Times show in the event's own zone. The "Booking request" email says a decision is needed and by when, and notices about a booking already decided are not sent. A refused booking form keeps what was typed and, for a waiver signed per attendee, leaves no booking. A lapsed booking says how to start again. A decline shows its reason and says when the card was not charged. The admin Bookings list names the event. The attendee list shows while a booking awaits approval, with guidance for invitations that do not arrive.
- Updated dependencies [8024a25]
  - @semics-tech/emdash-events@1.0.0-rc.5
  - @semics-tech/emdash-esign@1.0.0-rc.5

## 1.0.0-rc.4

### Patch Changes

- 8adc1b1: Signing the last waiver of a paid booking now reaches the payment page. The signing page's CSP stopped the browser following the redirect to the payment provider, leaving the signer on a disabled "Sign document" button: the page now sends them on with a meta refresh and a link.
- @semics-tech/emdash-esign@1.0.0-rc.4
  - @semics-tech/emdash-events@1.0.0-rc.4

## 1.0.0-rc.3

### Patch Changes

- 87ced14: An integration's signing intent can carry `signBy`. E-sign then stops taking a signature at that time plus the protocol's clock skew, closes the envelope and issues its `expired` receipt, with no call back to the integration. A later intent for the same signature can extend the deadline but never shorten it. The waiver page re-issues the seats still to sign when a signature extends the booking's hold.
- 4c68a4b: On Free Events, `/_events/pair` asks for the Pro-only `esign/catalog-request` route once per site process instead of on every pairing and Refresh templates click, so the host logs one "Route not found" rather than one per click.
- Updated dependencies [87ced14]
  - @semics-tech/emdash-esign@1.0.0-rc.3
  - @semics-tech/emdash-events@1.0.0-rc.3

## 1.0.0-rc.2

### Minor Changes

- 79cb347: New page `/_events/pair`: an administrator pairs Events with E-sign on the same site in one click. E-sign creates (or reuses) the site client and the pairing string goes straight into Events' encrypted `esignPairing` setting on the server; it is never shown or sent to the browser. Unpair revokes the client; a pairing left behind after E-sign is removed is cleared when the page is opened.
- d37b853: `<BookingWithWaiver>` books a slot-schedule event (or an event with several starts a day) through the same day-then-time picker as Events' booking widget, paging by its own `booking_from.<eventId>` parameter; dated events keep the date select.
- d8217eb: Waiver templates load in one step. Pairing on `/_events/pair` also loads the E-sign templates into Events Pro, so the event panel offers them in its select straight away, and the paired page has a Refresh templates button for templates added later (no link to follow; the request stays on the server). `/_events/templates`, where the panel's link lands, now says what to do next and links back to your events.

### Patch Changes

- 89d9cd1: `/_events/pair` recognises a pairing made by hand: it shows as paired (not revoked), and pressing Pair keeps that one client instead of leaving an unused second one. Only the client id of the stored pairing is read and passed to E-sign on the server; the secret is never sent anywhere.
- 29d95f7: When a waiver booking has expired or been cancelled before every seat signed, the booking page and the waiver page send E-sign the void intents Events Pro lists for it, so the booking's open envelopes are voided and can no longer be signed. A failed void never changes the page, and sending the same voids again is harmless.
- bff3368: The waiver page of an expired or cancelled booking says "This booking has expired. Please book again." with a link to the event, and shows no signing form; a signing post for it is refused before E-sign is asked. The event title and booked date stay on the waiver page after the event moves to draft or paused.
- 62f4b8e: The waiver page now shows the event title and the booked date and time (in the event's time zone, same format as the booking widget) above the disclaimer, read from Events' public routes.
- Updated dependencies [89d9cd1]
- Updated dependencies [79cb347]
- Updated dependencies [402b871]
- Updated dependencies [bff3368]
- Updated dependencies [e232705]
- Updated dependencies [8effa92]
- Updated dependencies [79cb347]
- Updated dependencies [74754f7]
- Updated dependencies [d8217eb]
- Updated dependencies [29d95f7]
  - @semics-tech/emdash-esign@1.0.0-rc.2
  - @semics-tech/emdash-events@1.0.0-rc.2

## 1.0.0-rc.1

### Patch Changes

- Updated dependencies [b037939]
- Updated dependencies [fb2f7f0]
- Updated dependencies [1e81d0b]
- Updated dependencies [1c4583e]
- Updated dependencies [485cf0d]
- Updated dependencies [a76dba3]
- Updated dependencies [d15403a]
- Updated dependencies [b5e835c]
  - @semics-tech/emdash-events@1.0.0-rc.1
  - @semics-tech/emdash-esign@1.0.0-rc.1

## 1.0.0-rc.0

### Major Changes

- f0e1e43: 1.0: the trust contract is frozen (T106). Each core's capabilities, allowed hosts, public routes, MCP tools and hooks are recorded in its `trust-contract.json` and checked by a test; adding any of them is now a major version that operators consent to again. Both manifests declare the EmDash range they support (`release.requires`: `env:emdash` `>=1.2.0 <2`), so EmDash and the registry refuse an install on a host outside it.

### Minor Changes

- 5cea12a: A paid waiver booking goes to the payment page after the last signature: the waiver page asks Events to continue the booking again and follows the `pay` step (using the booking token kept on the waiver path for the flow).
- 8369d39: New package (T065): `eventsSuite()` returns both sandboxed cores, both UI descriptors and the Astro integrations, passing each core's plugin id (descriptor id, or a registry `r_…` id) to every part. `<BookingWithWaiver>` books an event with one row per attendee and an "under 18" control, refuses names with control characters before booking, and on `/_events/waiver` redeems the waiver intents with E-sign (email `draft` answers count as sent), runs each inline ceremony under E-sign's CSP and forwards each receipt to Events in-process, landing on the confirmed booking.
- 9408a83: Reconcile waiver bookings and refresh the e-sign template catalogue. Events: `public/booking` lists the refs a waiver booking still waits for (`waiver.refs`, and with Pro a lookup request for each), `public/event` says `waiver: true` when a waiver is required, a retry of `public/checkout/continue` without attendees keeps the stored ones, the editor panel's template field becomes a select of the cached catalogue with a Refresh templates button (Pro), and `eventsIntegration({ reconcile })` lets the booking page run the suite's reconciliation. Suite: the booking page forwards the receipts e-sign already holds (a signer who closed the tab or signed by email), `/_events/templates` loads the catalogue, a refused signing intent offers "Try again" instead of leaving the booking held, and `<BookingWithWaiver>` shows attendee rows only for events that require a waiver.

### Patch Changes

- c694a8f: Accessibility fixes from the WCAG 2.2 AA audit (T101). On the sign page's email-code step, the code box has a hint. Every refusal shows inside the step and is linked to the box, and a wrong, expired or locked code marks the box invalid. Both of the step's forms return to the step (`#esign-otp`). A sign-form field to fix is described by the message that says why. The Turnstile security check switches to its compact size in a container narrower than 300 px, so the booking widget, the waitlist form, the booking-with-waiver form and the self-serve block do not scroll sideways on a 320 px screen.
- 0981cf3: Phase 3 review fixes. `public/envelopes/from-intent` hands a signing token for an existing envelope only to an inline intent that names the signer the envelope awaits (same email and capacity): Events' door-signing link now works for an attendee whose emailed waiver is still open, and an intent for anyone else can no longer take over a signer's session. The waiver page's "Try again" works in a browser (the booking cookie never reached `/_events/waiver`; the flow now keeps the access token in an HttpOnly, SameSite=Strict cookie on that path). Both manifests now declare the secret settings their Pro builds store (Events: `licenceKey`, `stripeSecretKey`, `stripeWebhookSecret`; E-sign: `licenceKey`), labelled "(Pro)" and ignored by Free: without them a site switched from Pro back to Free could not read its settings, so checkout and the admin failed (trust-contract change: three and one new secret settings, BUILD-PLAN R44). The booking page stops asking e-sign about a seat whose declined, voided or expired receipt is already recorded, until continue sends that seat a new intent.
- Updated dependencies [c694a8f]
- Updated dependencies [3843621]
- Updated dependencies [68df531]
- Updated dependencies [2b99566]
- Updated dependencies [cb6f727]
- Updated dependencies [936db54]
- Updated dependencies [20f9c38]
- Updated dependencies [9c403aa]
- Updated dependencies [cbaaea2]
- Updated dependencies [2436cca]
- Updated dependencies [7897b41]
- Updated dependencies [4919885]
- Updated dependencies [a854f7f]
- Updated dependencies [c947c86]
- Updated dependencies [7868030]
- Updated dependencies [f7d4506]
- Updated dependencies [c14c6f8]
- Updated dependencies [89a5efe]
- Updated dependencies [221308b]
- Updated dependencies [abb8f62]
- Updated dependencies [242c27c]
- Updated dependencies [79df227]
- Updated dependencies [182de22]
- Updated dependencies [2f9a7ba]
- Updated dependencies [4fa83e0]
- Updated dependencies [ab176ea]
- Updated dependencies [c3639af]
- Updated dependencies [19058ec]
- Updated dependencies [08fb257]
- Updated dependencies [0ce1a3a]
- Updated dependencies [26fe1b3]
- Updated dependencies [cc440b4]
- Updated dependencies [a81557e]
- Updated dependencies [5cea12a]
- Updated dependencies [27f4517]
- Updated dependencies [f378998]
- Updated dependencies [00e9058]
- Updated dependencies [dadb75b]
- Updated dependencies [4a3300b]
- Updated dependencies [67565d8]
- Updated dependencies [83ad9f2]
- Updated dependencies [0981cf3]
- Updated dependencies [f0e1e43]
- Updated dependencies [9408a83]
- Updated dependencies [8369d39]
- Updated dependencies [d66b813]
- Updated dependencies [4c6b496]
  - @semics-tech/emdash-esign@1.0.0-rc.0
  - @semics-tech/emdash-events@1.0.0-rc.0
