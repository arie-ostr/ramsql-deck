#!/usr/bin/env python3
"""Illustrative value case: a HYPOTHETICAL mid-size SaaS moves its
customer-facing analytics (reporting read tier) from PostgreSQL read
replicas on RDS to RamSQL on EC2. The PostgreSQL primary stays in place:
RamSQL is behind on concurrent durable writes, so writes are out of scope.

Every input is tagged:
  F#  -> sourced fact, see source/fact-sheet.md
  A#  -> assumption, see open-items.md (amber in the draft deck)

Outputs model/out.csv and model/out.json (read by deck/build.mjs).
Standard library only.
"""
import csv
import json
import math
from pathlib import Path

HERE = Path(__file__).parent
HOURS = 8760

# --- Prices (us-east-1 on-demand, third-party trackers; verify with AWS) ---
RDS_R7G_4XL_HR = 1.913    # F10: db.r7g.4xlarge RDS PostgreSQL, 16 vCPU / 128 GiB
EC2_R7G_4XL_HR = 0.8568   # F11: r7g.4xlarge EC2, 16 vCPU / 128 GiB
RDS_GP3_GB_MO  = 0.115    # A11: RDS gp3 storage $/GB-month
EBS_GP3_GB_MO  = 0.08     # A12: EBS gp3 $/GB-month

# --- Hypothetical customer: reporting tier today ---
REPLICAS          = 20      # A1: PostgreSQL read replicas serving dashboards
REPLICA_STORAGE   = 1000    # A2: GB per replica
OPS_TODAY         = 90_000  # A3: ~0.5 FTE tuning reporting queries / replicas
HOT_ROWS_M        = 5       # A4: hot reporting set, millions of fact rows
                            #     (5M = largest scale RamSQL has publicly run, F7)

# --- RamSQL side ---
GB_PER_M_ROWS     = 6.9     # F8: 6.9 GB startup region for the 1M-row BI schema
NODE_RAM_GB       = 128     # r7g.4xlarge
HEADROOM          = 0.75    # A5: plan to use at most 75% of node RAM
MIN_NODES         = 2       # A6: high availability floor
NODE_STORAGE_GB   = 200     # A7: WAL + checkpoints per node
OPS_AFTER         = 90_000  # A8: unchanged; self-managed EC2 offsets fewer nodes
LICENSE           = 100_000 # A9: annual RamSQL commercial licence (pricing OPEN)
MIGRATION         = 80_000  # A10: one-off: query validation, dual-run, cut-over

# Realised throughput gain per node vs a PostgreSQL replica of the same size.
# Measured on the cache-proof BI mix: ~70x vs PostgreSQL 18.3 (F3), 4.18x vs
# the fastest reference engine (F2). We deliberately haircut hard.
SCENARIOS = {
    "conservative": 3,
    "base":         6,
    "aggressive":  10,
}
SENSITIVITY = [1.5, 2, 3, 6, 10, 20]


def annual_today():
    compute = REPLICAS * RDS_R7G_4XL_HR * HOURS
    storage = REPLICAS * REPLICA_STORAGE * RDS_GP3_GB_MO * 12
    return {"compute": compute, "storage": storage, "ops": OPS_TODAY, "license": 0.0}


def nodes_needed(gain):
    by_throughput = math.ceil(REPLICAS / gain)
    ram_needed = HOT_ROWS_M * GB_PER_M_ROWS
    if ram_needed > NODE_RAM_GB * HEADROOM:
        raise SystemExit(f"hot set {ram_needed:.0f} GB does not fit one node; model sharding first")
    return max(MIN_NODES, by_throughput), ram_needed


def annual_after(gain):
    n, _ = nodes_needed(gain)
    return n, {
        "compute": n * EC2_R7G_4XL_HR * HOURS,
        "storage": n * NODE_STORAGE_GB * EBS_GP3_GB_MO * 12,
        "ops": OPS_AFTER,
        "license": LICENSE,
    }


def run():
    before = annual_today()
    tb = sum(before.values())
    rows = []
    for name, gain in SCENARIOS.items():
        n, after = annual_after(gain)
        ta = sum(after.values())
        sav = tb - ta
        rows.append({
            "scenario": name, "gain": gain, "nodes": n,
            "before_total": round(tb),
            **{f"before_{k}": round(v) for k, v in before.items()},
            **{f"after_{k}": round(v) for k, v in after.items()},
            "after_total": round(ta),
            "savings": round(sav),
            "savings_pct": round(100 * sav / tb, 1),
            "payback_months": round(MIGRATION / (sav / 12), 1) if sav > 0 else None,
        })

    sens = []
    for g in SENSITIVITY:
        n, after = annual_after(g)
        sav = tb - sum(after.values())
        sens.append({"gain": g, "nodes": n, "savings": round(sav), "savings_pct": round(100 * sav / tb, 1)})

    with open(HERE / "out.csv", "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=rows[0].keys())
        w.writeheader()
        w.writerows(rows)

    _, ram = nodes_needed(1)
    out = {
        "inputs": {"replicas": REPLICAS, "hot_rows_m": HOT_ROWS_M, "ram_needed_gb": ram,
                   "node_ram_gb": NODE_RAM_GB, "license": LICENSE, "migration": MIGRATION,
                   "rds_hr": RDS_R7G_4XL_HR, "ec2_hr": EC2_R7G_4XL_HR},
        "scenarios": rows, "sensitivity": sens,
    }
    (HERE / "out.json").write_text(json.dumps(out, indent=2))
    for r in rows:
        print(f"{r['scenario']:>12} ({r['gain']}x, {r['nodes']} nodes): ${r['before_total']:,} -> "
              f"${r['after_total']:,}  {r['savings_pct']}% saved, payback {r['payback_months']} mo")
    print("sensitivity:", ", ".join(f"{s['gain']}x->{s['savings_pct']}%" for s in sens))


if __name__ == "__main__":
    run()
