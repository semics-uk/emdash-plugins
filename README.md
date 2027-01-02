# semics plugins for EmDash

Event bookings and e-signatures for [EmDash CMS](https://emdashcms.com). Free and open source (MIT).

| Package                                                                            | Plugin         | What it does                                                                                                                                                                       |
| ---------------------------------------------------------------------------------- | -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`@semics-tech/emdash-events`](https://www.npmjs.com/package/@semics-tech/emdash-events)             | `semics-events` | Events from your own collection, ticket types, capacity, holds, a booking page, confirmation emails, calendar files, a waitlist, recurring events, slot schedules and check-in. |
| [`@semics-tech/emdash-esign`](https://www.npmjs.com/package/@semics-tech/emdash-esign)               | `semics-esign`  | Markdown templates, one signer per envelope, a typed name with an optional drawn signature, a hash-chained audit trail, a signed PDF with a certificate, and a public `/verify` page. |
| [`@semics-tech/emdash-events-suite`](https://www.npmjs.com/package/@semics-tech/emdash-events-suite) |                | Links the two on one site: one booking form, with waivers signed on the same visit when Events Pro is installed.                                                                                |

Each product has a **sandboxed core**, which holds the rules and data and runs in EmDash's plugin sandbox with only the permissions its manifest asks for, and a **UI kit** of Astro components and pages installed from npm.

## Install

```sh
pnpm add @semics-tech/emdash-events @emdash-cms/sandbox-workerd
```

Then add the plugin and its integration to `astro.config.mjs`. The [install guide](apps/docs/pages/install.md) has the full config for each package.

## Documentation

1. [Install](apps/docs/pages/install.md)
2. [Configure](apps/docs/pages/configure.md): secrets, email, site URL, Turnstile, proxy headers
3. Guides: [Events](apps/docs/pages/events.md), [E-sign](apps/docs/pages/esign.md), [waivers](apps/docs/pages/waivers.md)
4. [Pages and components](apps/docs/pages/site-pages.md)
5. Moving from WordPress: [The Events Calendar to EmDash](apps/docs/pages/wordpress-events.md)
6. Before going live: [Data and retention](apps/docs/pages/privacy.md), [Troubleshooting](apps/docs/pages/troubleshooting.md)

Requirements: EmDash 1.2 on Astro with a sandbox runner, and Node 24.15 or newer for local builds.

## Free and Pro

Everything in this repository is free and MIT licensed. Pro editions add paid tickets, waivers, QR passes, several signers and more; security, privacy, the audit trail and data export are never Pro. See [Free and Pro](apps/docs/pages/editions.md) and [plugins.semics.co.uk](https://plugins.semics.co.uk).

## Contributing and security

See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md). Issues and pull requests are welcome.

## Licence

[MIT](LICENSE), by SEMICS LTD.
