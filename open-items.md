# Open items register

Every amber marker in the deck must have a row here; `deck/build.mjs` checks this.
- **O#: OPEN**: unknown, needs input. Blocks the clean build.
- **A#: ASSUMPTION**: a placeholder estimate we chose. It appears as normal text in the clean build, so validate it before sending.

| ID | Kind | Slide | Question | Owner | Proposed / current value | Status |
|----|------|-------|----------|-------|--------------------------|--------|
| O1 | OPEN | Title | One-line positioning | founder | — | open |
| O2 | OPEN | Title | Target workload / buyer | founder | — | open |
| O3 | OPEN | Ask | Raise amount | founder | — | open |
| O4 | OPEN | Ask | Milestone the round buys | founder | — | open |
| O5 | OPEN | Ask | Use of funds split | founder | — | open |
| A1 | ASSUMPTION | Value case | Hypothetical customer annual infra spend | us | $4.0M (model/cost_model.py BASELINE) | placeholder |
| A2 | ASSUMPTION | Model | Storage spend | us | $0.6M | placeholder |
| A3 | ASSUMPTION | Model | License spend | us | $0.4M | placeholder |
| A4 | ASSUMPTION | Model | Ops spend attributable to fleet | us | $0.6M | placeholder |
| A5 | ASSUMPTION | Model | Compute reduction (from benchmark) | us | 50% | needs source |
| A6 | ASSUMPTION | Model | Storage reduction (from benchmark) | us | 30% | needs source |
| A7 | ASSUMPTION | Model | License reduction | us | 75% | placeholder |
| A8 | ASSUMPTION | Model | Ops reduction | us | 20% | placeholder |
| A9 | ASSUMPTION | Model | Product subscription price | founder | $450k/yr | pricing OPEN |
| A10 | ASSUMPTION | Model | One-off migration cost | us | $300k | placeholder |
