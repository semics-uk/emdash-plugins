# emdash-plugins marketing strategy

_Written 2026-12-19. Owner: the OSS marketing chat. Results go in [RESULTS.md](./RESULTS.md) every week. Covers the free, MIT-licensed plugins in this repo only. The Pro editions are out of scope._

The question this plan answers: **can semics Events and E-sign become the plugins EmDash sites reach for when they need bookings or signatures?** EmDash is new (1.0 in 2026, about 6,000 stars on GitHub), its plugin ecosystem is small, and the community lists are still being written. Being early and findable matters more here than in any of our other projects. The decision date is **18 Jan 2027**.

## 1. Baseline (19 Dec 2026)

How each number was measured is in [RESULTS.md](./RESULTS.md#how-each-number-is-measured).

| Metric                                         | Today                                                         | Notes                                                                                          |
| ---------------------------------------------- | ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| npm, 7 days to 18 Dec (events / esign / suite) | 551 / 594 / 574                                               | **not clean**: rc.42 published 16 Dec (174 to 240 a day on 14 and 16 Dec)                      |
| npm, quietest days (6 to 12 Dec, events)       | 10, 11, 18, 9, 10, 10, 6: **74 in 7 days**                    | the closest thing to a floor. The three packages move in lockstep, so they're the same installers |
| npm, 30 days (events)                          | 3,181                                                         | dominated by 11 rc releases and our own LMSC site deploys                                      |
| GitHub stars / forks / watchers                | 1 / 0 / 0                                                     | one outside star (26 Oct)                                                                      |
| GitHub views, 14 days                          | 13 views, 8 unique                                            |                                                                                                |
| Referrers, 14 days                             | none                                                          |                                                                                                |
| Clones, 14 days                                | 176, 49 unique                                                | CI and agents                                                                                  |
| Outside issues / PRs / discussions             | 0 / 0 / n/a (Discussions off)                                 |                                                                                                |
| Dependents                                     | 1: `semics-tech/lmsc-site` (our own)                          | GitHub code search                                                                             |
| Community lists                                | **listed** in bearBoy80/awesome-emdash `PLUGINS.md` (added by the maintainer) | not in aceitw/awesome-emdash (that list hasn't merged a PR since May)                          |
| Repo landing page                              | **no root README**                                            | the plugins site sends visitors to the repo, and they land on a bare file list                  |
| About box                                      | description set; **no topics, no homepage**                   |                                                                                                |

**Honest reading:** the downloads look healthy, but almost all of them are release days and our own deploys. The three packages move in lockstep at about 10 a day each on quiet days, which is roughly one install pipeline. There's one outside star and no outside issues. The useful finding is that a community list already includes us without our asking, so the ecosystem is watching. The leaks are on our side: no README on the repo, no topics, and no homepage link.

## 2. Who it's for

1. **Agencies and developers building EmDash sites for clubs, venues and small organisations** that take bookings: classes, events, activity sessions. Events covers tickets, capacity, waitlists, recurring slots and check-in.
2. **Sites that need a simple signature**: waivers, consent forms, agreements. E-sign gives one signer per envelope, a hash-chained audit trail and a `/verify` page.
3. **WordPress agencies moving to EmDash** who used plugins such as The Events Calendar or a booking plugin, and need an equivalent.

**Not for:** multi-signer contract workflows (DocuSign territory), or ticketing at festival scale.

## 3. Positioning

**One line:** _Event bookings and e-signatures for EmDash. Free and open source, sandboxed, made for real sites._

Proof points:

1. **Running on a live site**: an activity centre takes real bookings with it (name only with the owner's agreement; until then say "in production").
2. **Sandboxed core**, so it runs in EmDash's plugin sandbox, which is EmDash's main security pitch.
3. **Security, privacy and data export are never paywalled**: consent capture, the audit trail, retention and CSV export are in the free edition.
4. **MIT, with documentation** on install, configuration, privacy and accessibility.

## 4. Channels worth trying

| Channel                                                       | Why                                                                                     | Cost                          | Note                                                                            |
| ------------------------------------------------------------- | --------------------------------------------------------------------------------------- | ----------------------------- | ------------------------------------------------------------------------------- |
| **Root README**                                               | The plugins site and the awesome list both send visitors to a repo with no README        | this PR                       | Done in the baseline PR.                                                        |
| **About box: topics and homepage**                            | GitHub topic pages (`emdash`, `emdash-plugin`) are where people browse                  | free                          |                                                                                 |
| **EmDash plugin registry listing**                            | The official in-admin install path. The docs say Free is on the registry                | check                         | **Live** (checked 21 Dec): both plugins at rc.42.                                |
| **EmDash Discord / GitHub Discussions (showcase)**            | Where EmDash builders gather                                                            | a post (Oli's yes)            | One post with the live-site proof, once the README is in.                        |
| **"WordPress events plugin → EmDash" migration page**         | Targets agencies moving from WordPress, a stated EmDash goal                            | a docs PR                     | After the README.                                                               |
| **aceitw/awesome-emdash**                                     | Second list                                                                             | one PR (Oli's yes)            | Low odds: two outside PRs open since Oct and Dec, no merges since May.          |
| **Cross-promotion from plugins.semics.co.uk**                 | Already links the repo                                                                  | none                          |                                                                                 |

Aimee: **no brand yet.** Not worth it until the README and registry listing exist and there's somewhere for a blog to send people. Revisit at the decision.

## 5. Four-week plan (21 Dec 2026 to 17 Jan 2027)

| #   | Week   | Experiment                                                       | Metric                              | Target by 18 Jan                           |
| --- | ------ | ---------------------------------------------------------------- | ----------------------------------- | ------------------------------------------ |
| M1  | 21 Dec | Root README (this PR); About-box topics and homepage             | views and referrers                 | ≥ 20 unique visitors in a 14-day window    |
| M2  | 28 Dec | Check the registry listing is live and findable                  | listed or not                       | listed, or a gap raised with the dev routine |
| M3  | 4 Jan  | One EmDash community post (Oli's yes)                            | referrers from discord.com or github.com/emdash-cms; stars | ≥ 10 unique visitors from it, +3 stars |
| M4  | 11 Jan | WordPress → EmDash events page                                   | search rank later                   | live                                       |

### Update, 2 Jan 2027: this is now the lead project

- emdash-plugins gets most of the marketing time for four weeks. Target by 30 Jan: 30 unique visitors in a 14-day window, and 3 new stars or outside issues across the OSS projects.
- The EmDash repo has about 15,000 stars, not the 6,000 quoted above.
- **M3 changes.** EmDash's [AI usage policy](https://github.com/emdash-cms/emdash/blob/main/AI_POLICY.md) bars AI agents from commenting on issues or Discussions, and from looking for contribution opportunities. This chat will not do either. It may help draft an opening Discussion post, which Oli would review, edit, disclose and post himself.
- Plugin posts in Show and tell mostly get 1 to 4 upvotes. The best recent one got 11. Expect a few visitors, not a launch.
- So the main work is what we control: the WordPress events migration page, docs and the registry listing.

### The decision on 18 Jan

Signs of traction (any two): 5 or more stars; an outside issue, discussion or PR; a public site or repo other than ours depending on a `@semics-tech/emdash-*` package; quiet-week downloads above 150 for `emdash-events` that aren't ours.
