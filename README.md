# Investor deck

The source materials, cost model, deck source and rendered PDFs for the investor deck.

## Layout
| Path | What |
|------|------|
| `source/` | **Input** as harvested: site excerpts, repo notes, brand assets, `fact-sheet.md` |
| `model/` | Illustrative cloud-cost model for a hypothetical customer (`cost_model.py` → `out.csv`/`out.json`) |
| `deck/` | Deck source: `slides.html`, `theme.css`, `build.mjs` |
| `target/` | **Output**: `deck-draft.pdf` (markers visible), `deck.pdf` (clean), `previews/*.png` |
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
