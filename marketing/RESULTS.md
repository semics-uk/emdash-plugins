# emdash-plugins marketing results log

One entry per week, newest first. Record the numbers the same way each time (commands below), say what was posted where, and compare against [STRATEGY.md](./STRATEGY.md)'s targets. Record misses as honestly as hits.

## How each number is measured

```bash
# npm: daily figures for all three packages, and release dates to discount release days
for p in events esign events-suite; do
  curl -s "https://api.npmjs.org/downloads/range/<from>:<to>/@semics-tech/emdash-$p" | jq -r '[.downloads[]|"\(.day[8:]):\(.downloads)"]|join(" ")'
done
npm view @semics-tech/emdash-events time --json   # releases (rc builds publish all three)

# GitHub (14-day rolling windows: record every week or the data is lost)
gh api repos/semics-uk/emdash-plugins --jq '{stars:.stargazers_count,forks:.forks_count,watchers:.subscribers_count}'
gh api repos/semics-uk/emdash-plugins/traffic/views --jq '{count,uniques}'
gh api repos/semics-uk/emdash-plugins/traffic/popular/referrers
gh issue list -R semics-uk/emdash-plugins --state all --search "created:>=<date> -author:app/github-actions -author:semics-tech"
gh api -X GET search/code -f q='"@semics-tech/emdash-events"' --jq '[.items[].repository.full_name]|unique'   # dependents and list mentions

# Community lists
gh api repos/bearBoy80/awesome-emdash/contents/PLUGINS.md --jq .content | base64 -d | grep -n semics
```

Downloads: our own LMSC site deploys and every rc release inflate these. Compare only quiet 7-day windows with no release, and subtract known own deploys where possible.

## Week 2: Mon 28 Dec 2026

**Numbers**

| Metric                                    | Value                                         | vs week 1                              |
| ----------------------------------------- | --------------------------------------------- | -------------------------------------- |
| npm 21 to 27 Dec (events / esign / suite) | 105 / 125 / 97, no release                    | 511 / 555 / 535 (release week)         |
| npm events daily, 21 to 27 Dec            | 2, 5, 3, 1, 7, 3, 84                          |                                        |
| Stars / forks / watchers                  | 1 / 0 / 0                                     | no change                              |
| GitHub views, 14 days                     | 8 views, 7 unique                             | 11 / 6                                 |
| Referrers, 14 days                        | github.com 1                                  | none before                            |
| Outside issues / PRs                      | 0 / 0                                         | no change                              |
| Lists                                     | bearBoy80/awesome-emdash: listed              | no change                              |

**Honest read**

- The quiet days (21 to 25 Dec) are mostly 1 to 8 a day per package, so the real floor is about 20 to 30 a week, well under the 74 I took as the quiet figure at baseline.
- e-sign and the suite jumped on 26 Dec, and all three on 27 Dec (42 to 84), with no release. I couldn't find a deploy of ours to explain it: LMSC's staging nightly runs every day, not just those two. Treated as automation until it repeats.
- Visitors read the rc.42 release pages and the docs folder. None arrived from a search.

**Against the plan**

- The "WordPress events plugin to EmDash" page: **not started.** Slipped a week.
- The community post draft for the 4 Jan week: **not drafted.**

**Next (28 Dec to 3 Jan)**

1. Write the WordPress events plugin to EmDash page.
2. Draft the community post, so it's ready for Oli's yes in the 4 Jan week.

## Week 1: first check (Mon 21 Dec 2026)

Two days after the baseline, so this is a first reading, not a result.

**Numbers**

| Metric                                    | Value                                          | vs baseline                          |
| ----------------------------------------- | ---------------------------------------------- | ------------------------------------ |
| npm 14 to 20 Dec (events / esign / suite) | 511 / 555 / 535, with rc.42 on 16 Dec          | 551 / 594 / 574. Both are release weeks |
| npm events daily, 14 to 20 Dec            | 174, 48, 230, 34, 17, 4, 4                     | falling back to the quiet-day floor  |
| Stars / forks / watchers                  | 1 / 0 / 0                                      | no change                            |
| GitHub views, 14 days                     | 11 views, 6 unique                             | 13 / 8                               |
| Referrers, 14 days                        | none                                           | no change                            |
| Outside issues / PRs                      | 0 / 0                                          | no change                            |
| Lists                                     | bearBoy80/awesome-emdash: listed               | no change                            |
| EmDash plugin registry                    | semics-events and semics-esign, both at rc.42  | first check                          |

The baseline gave 1 watcher. That was GitHub's `watchers_count`, which is really the star count. The true figure was 0.

**Honest read**

- No visits were recorded on 19 or 20 Dec, so the new README hasn't been tested by anyone yet.
- A web search for an EmDash booking or e-signature plugin returned only WordPress plugins. Nobody owns that search yet, us included.

**Against the plan**

- M1: README, topics and homepage are done. The target (20 unique visitors in 14 days) is at 6.
- M2: **done early.** Both plugins have release records for the current version, rc.42, under the publisher semics.co.uk. I checked the published records, not how they look in the EmDash admin.

**Next (21 to 27 Dec)**

1. Start the "WordPress events plugin to EmDash" page (M4, brought forward), since that search is open.
2. Draft the EmDash community post for Oli's yes in the 4 Jan week.

## Week 0: baseline (Sat 19 Dec 2026)

**Numbers**

| Metric                                      | Value                                                     |
| ------------------------------------------- | --------------------------------------------------------- |
| npm 12 to 18 Dec (events / esign / suite)   | 551 / 594 / 574, with rc.42 on 16 Dec                     |
| npm events daily, 1 to 18 Dec               | 113, 46, 30, 44, 98, 10, 11, 18, 9, 10, 10, 6, 42, 174, 48, 230, 34, 17 |
| Quiet 7 days, 6 to 12 Dec (events)          | 74                                                        |
| Stars / forks / watchers                    | 1 / 0 / 0                                                 |
| GitHub views, 14 days                       | 13 views, 8 unique                                        |
| Referrers, 14 days                          | none                                                      |
| Clones, 14 days                             | 176, 49 unique                                            |
| Outside issues / PRs                        | 0 / 0                                                     |
| Dependents                                  | `semics-tech/lmsc-site` (ours)                            |
| Lists                                       | bearBoy80/awesome-emdash: listed (all three packages)     |

**Honest read**

- The download totals are release days and our own deploys. A quiet week is about 74 per package, and the three move together.
- One outside star in two months, no outside issues.
- We're already on the most active community list without asking. The repo it links to had no README until this PR.
- 14 Dec had about 200 downloads per package with no release on npm that day. That's probably a CI or staging run of ours, so it's not counted as interest.

**Done in this PR**

- Root `README.md`: what the plugins do, install, docs links, licence.

**Next (21 to 27 Dec)**

1. About box: topics (`emdash`, `emdash-plugin`, `emdash-cms`, `astro`, `cloudflare-workers`, `event-booking`, `e-signature`) and homepage.
2. Check the plugin registry listing is live and findable.
3. Draft one EmDash community post for Oli's yes.
