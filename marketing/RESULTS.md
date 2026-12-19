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

## Week 0: baseline (Sat 19 Dec 2026)

**Numbers**

| Metric                                      | Value                                                     |
| ------------------------------------------- | --------------------------------------------------------- |
| npm 12 to 18 Dec (events / esign / suite)   | 551 / 594 / 574, with rc.42 on 16 Dec                     |
| npm events daily, 1 to 18 Dec               | 113, 46, 30, 44, 98, 10, 11, 18, 9, 10, 10, 6, 42, 174, 48, 230, 34, 17 |
| Quiet 7 days, 6 to 12 Dec (events)          | 74                                                        |
| Stars / forks / watchers                    | 1 / 0 / 1                                                 |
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
