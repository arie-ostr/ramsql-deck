#!/usr/bin/env python3
"""Illustrative cloud-cost model for a HYPOTHETICAL customer.

Every input below is either:
  - SOURCED  -> cite in source/fact-sheet.md (public price list, product benchmark)
  - ASSUME   -> placeholder; must appear in open-items.md until validated

Outputs: model/out.csv and model/out.json (read by deck/build.mjs).
No third-party dependencies, so it runs anywhere with python3.
"""
import csv
import json
from pathlib import Path

HERE = Path(__file__).parent

# ---------------------------------------------------------------------------
# Hypothetical customer baseline (annual USD). ASSUME until refined from
# public price lists (e.g. AWS on-demand/reserved pricing for chosen instances).
# ---------------------------------------------------------------------------
BASELINE = {
    "compute":  2_400_000,  # A1: DB + app nodes
    "storage":    600_000,  # A2: block storage + IOPS
    "licenses":   400_000,  # A3: commercial DB / OS licenses, support
    "ops":        600_000,  # A4: SRE/DBA time attributable to the fleet
}

# ---------------------------------------------------------------------------
# Efficiency levers: fraction of each cost bucket removed.
# Must be derived from the product's PUBLISHED benchmarks (cite source).
# "base" is the benchmark-implied value; scenarios scale it.
# ---------------------------------------------------------------------------
LEVERS = {
    "compute":  0.50,  # A5: e.g. 2x throughput/core -> half the cores
    "storage":  0.30,  # A6: e.g. compression / lower write amplification
    "licenses": 0.75,  # A7: replace commercial licenses
    "ops":      0.20,  # A8: fewer nodes, less tuning
}

# How much of the benchmark-implied gain is realised in production.
SCENARIOS = {
    "conservative": 0.5,
    "base":         0.8,
    "aggressive":   1.0,
}

# Cost of adopting the product (annual subscription + one-off migration).
ADOPTION = {
    "subscription": 450_000,  # A9: pricing is OPEN; placeholder
    "migration":    300_000,  # A10: one-off
}


def run():
    total_before = sum(BASELINE.values())
    rows = []
    for name, realisation in SCENARIOS.items():
        after = {k: v * (1 - LEVERS[k] * realisation) for k, v in BASELINE.items()}
        total_after = sum(after.values()) + ADOPTION["subscription"]
        savings = total_before - total_after
        payback_months = (ADOPTION["migration"] / (savings / 12)) if savings > 0 else None
        rows.append({
            "scenario": name,
            "realisation": realisation,
            "before_total": round(total_before),
            **{f"after_{k}": round(v) for k, v in after.items()},
            "after_subscription": ADOPTION["subscription"],
            "after_total": round(total_after),
            "savings": round(savings),
            "savings_pct": round(100 * savings / total_before, 1),
            "payback_months": round(payback_months, 1) if payback_months else None,
        })

    with open(HERE / "out.csv", "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=rows[0].keys())
        w.writeheader()
        w.writerows(rows)

    out = {"baseline": BASELINE, "levers": LEVERS, "adoption": ADOPTION,
           "scenarios": rows}
    (HERE / "out.json").write_text(json.dumps(out, indent=2))
    for r in rows:
        print(f"{r['scenario']:>12}: ${r['before_total']:,} -> ${r['after_total']:,} "
              f"({r['savings_pct']}% saved, payback {r['payback_months']} mo)")


if __name__ == "__main__":
    run()
