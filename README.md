# RamSQL investor deck

The investor deck for RamSQL (SB0 LTD) at the post-seed / pre-Series A stage, with its source materials, cost model and rendered PDFs.

**Status:** draft. 16 OPEN items and 9 assumptions are marked in amber; see `open-items.md`. The most critical is **O9**: how RamSQL stays in sync with the Postgres primary, which the value case depends on.

Open `target/ramsql-deck-draft.pdf` to read the current draft.

## Layout
| Path | What |
|------|------|
| `source/` | **Input** as harvested: site excerpts, repo notes, brand assets, `fact-sheet.md` |
| `model/` | Illustrative value case: a hypothetical SaaS moves its Postgres reporting replicas to RamSQL (`cost_model.py` → `out.csv`/`out.json`) |
| `deck/` | Deck source: `slides.html`, `theme.css`, `build.mjs` |
| `target/` | **Output**: `ramsql-deck-draft.pdf` (markers visible), `ramsql-deck.pdf` (clean), `previews/*.png` |
| `open-items.md` | Register of every OPEN / ASSUMPTION marker |

## Build
Requires Node 18+, Python 3, and Playwright with Chromium (`npm i playwright && npx playwright install chromium` on a fresh machine).

```bash
node deck/build.mjs            # draft: amber markers visible
node deck/build.mjs --clean    # final: fails while OPEN items remain
```

## Open-item convention
- `<span class="open" data-id="O3">$X M</span>` marks something unknown that needs input. It shows in amber and blocks the clean build.
- `<span class="assume" data-id="A1">$4.0M</span>` marks a placeholder estimate. It shows in amber in the draft and as normal text in the clean build.
- Amber (`--open`) is reserved for these markers and is not used anywhere else in the design.

## Process
1. Brief  2. Discovery → fact sheet  3. Asset harvest  4. Outline (titles only)  5. Build  6. Review (read-alone and skeptical-VC passes)  7. Deliver

## Narrative (19 slides)
1 Title · 2 Problem · 3 Product · 4 How it works · 5 Proof (4.18×) · 6 Wedge: reads first · 7–8 Value case and sensitivity · 9 Stack moat (Sig → ZPM → RamSQL → SB0) · 10 Progress · 11 Market · 12 Business model & GTM · 13 Competition · 14 Roadmap · 15 Team · 16 Ask · App. A Methodology · B Model inputs · C Risks

## Before sending
- [ ] Every OPEN item resolved, so `node deck/build.mjs --clean` passes
- [ ] Assumptions A1–A12 validated with the founder
- [ ] AWS prices (F10, F11) confirmed on the AWS pricing pages
- [ ] SB0 LTD approves the use of its name, logos and benchmark claims
