# Open items register

Every amber marker in the deck must have a row here; `deck/build.mjs` checks this.
- **O#: OPEN**: unknown, needs input from the founder. Blocks the clean build.
- **A#: ASSUMPTION**: a placeholder estimate we chose. It appears as normal text in the clean build, so validate it before sending.

## OPEN: needs founder input

| ID | Kind | Slide(s) | Question | Owner | Current / proposed | Status |
|----|------|----------|----------|-------|--------------------|--------|
| O1 | OPEN | Team, Risks | Founders, backgrounds, headcount, key-person risk | founder | git history shows a single committer ("SB"); do not imply a larger team | open |
| O2 | OPEN | Ask | Raise amount | founder | — | open |
| O3 | OPEN | Ask | Use of funds split and runway | founder | engineering / GTM / cloud | open |
| O4 | OPEN | Roadmap, Ask | Milestones this round buys, with dates | founder | pick from ROADMAP.md gates | open |
| O5 | OPEN | Business model | Pricing unit and list price / target ACV | founder | model uses A9 = $100k/yr | open |
| O6 | OPEN | Traction, Ask | Design partners, pilots, LOIs, inbound license requests | founder | — | open |
| O7 | OPEN | Traction | GitHub stars/trend, downloads, contributors | us/founder | GitHub API blocked for this session; pull manually | open |
| O8 | OPEN | Problem, Market | Market sizing (bottom-up count, top-down reference), pain metric | us + founder | — | open |
| O9 | OPEN | Wedge, Risks | **How RamSQL stays in sync with the Postgres primary** (logical replication / CDC / batch load) | founder | Not found in the docs. The value case depends on it. | open, critical |
| O10 | OPEN | Competition | Position vs ClickHouse, DuckDB, SingleStore, Aurora/AlloyDB columnar, Redis | us + founder | needs numbers or a "different job" argument | open |
| O11 | OPEN | Team | Funding to date (seed amount, lead, date) | founder | stage given: post-seed / pre-A | open |
| O12 | OPEN | Business model | Managed cloud plans | founder | — | open |
| O13 | OPEN | Proof | How to describe IRDB to investors in one line | founder | the dbMeter reviewers' reference in-memory engine | open |
| O14 | OPEN | Moat | Is SB0 (OS) pitched as a product or as the internal platform? | founder | currently framed as the moat/platform | open |
| O15 | OPEN | Ask | Contact name and email | founder | licensing@ramsql.com is public | open |
| O16 | OPEN | Title | Date / round name | founder | — | open |

## ASSUMPTION: value-case inputs (model/cost_model.py)

| ID | Kind | Slide(s) | Question | Owner | Current / proposed | Status |
|----|------|----------|----------|-------|--------------------|--------|
| A1 | ASSUMPTION | Value case, App. B | Number of Postgres read replicas in the hypothetical analytics tier | us | 20 × db.r7g.4xlarge | placeholder |
| A2 | ASSUMPTION | App. B | Storage per replica | us | 1 TB gp3 | placeholder |
| A3 | ASSUMPTION | App. B | Ops cost of the tier today | us | $90k/yr (~0.5 FTE) | placeholder |
| A4 | ASSUMPTION | Sensitivity, App. B | Hot reporting set size | us | 5M fact rows (= largest public run, F7) | placeholder |
| A5 | ASSUMPTION | App. B | RAM headroom per node | us | 75% | placeholder |
| A6 | ASSUMPTION | App. B | HA minimum node count | us | 2 | placeholder |
| A7 | ASSUMPTION | model | WAL/checkpoint storage per node | us | 200 GB gp3 | placeholder |
| A8 | ASSUMPTION | App. B | Ops cost after (self-managed EC2) | us | $90k/yr (unchanged, conservative) | placeholder |
| A9 | ASSUMPTION | Value case, Market, App. B | Annual RamSQL license for this customer | founder | $100k/yr; pricing is O5 | placeholder |
| A10 | ASSUMPTION | Value case, App. B | One-off migration cost | us | $80k | placeholder |
| A11 | ASSUMPTION | model | RDS gp3 $/GB-month | us | $0.115 | verify |
| A12 | ASSUMPTION | model | EBS gp3 $/GB-month | us | $0.08 | verify |

## To verify before sending (not markers)
- F10 and F11 instance prices come from third-party trackers; confirm them on the AWS pricing pages.
- The scenario speed-ups (3× / 6× / 10×) are our deliberate cut from the measured ~70×; the founder should be comfortable defending them.
- Get the company's approval: the deck uses SB0 LTD's name, logos and benchmark claims (LICENSE §4c).
