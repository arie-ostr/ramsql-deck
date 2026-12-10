# Fact sheet: RamSQL / SB0 LTD

Every number in the deck must appear here with its source. Claims with no source go into the deck only as OPEN or ASSUMPTION markers (see `../open-items.md`).

Harvested 2026-12-10 from `github.com/SB0LTD/ramsql` at commit `700ca2f`, which includes the site source (`ramsql.com/public`), and from `github.com/SB0LTD/sig` and `github.com/SB0LTD/zpm`. Local copies are in `site/` and `repo-notes/`.

## Product

| # | Claim | Value | Source |
|---|-------|-------|--------|
| F1 | What it is | An in-memory SQL server written entirely in Sig. It has no heap allocator, no GC and no third-party C code at runtime. Clients connect over the PostgreSQL wire protocol. | repo-notes/README.md |
| F4 | Compatibility | All 106 PostgreSQL smoke programs match PG 18.3 exactly. Stock `pg_dump`/`pg_restore` from PG 16 and 18 round-trip. | README.md "What works today" |
| F5 | Interfaces | PostgreSQL v3 (psycopg 3, libpq, JDBC; SCRAM, TLS 1.3 preview). MySQL protocol and SQL Server TDS are experimental. It can also be embedded in Sig. | README.md |
| F6 | Platforms | Six hosted targets (Linux, macOS, Windows × x86-64/AArch64), plus native SB0 | README.md |
| F7 | Largest public scale run | A 5M-row campaign; the 100M rows/table target is *not yet achieved* | compatibility/MACHINE_CAPACITY_AND_100M_PLAN.md; ROADMAP.md |
| F8 | Memory plan | 1M-row BI schema: a 6.9 GB startup region inside an 8 GiB grant; the plan is computed before startup; admission is refused with SQLSTATE 53200 instead of an OOM kill | README.md capacity excerpt |
| F9 | Maturity | Alpha / prerelease 0.4.9; "for controlled testing, benchmarking and review"; the production gates are open | README.md; ROADMAP.md |
| F12 | Release cadence | 0.3.0-beta.2 on 2026-10-27 → 0.4.9 published by 2026-12-08 (about 11 releases in ~6 weeks) | CHANGELOG.md; benchmark-data/index.json |
| F13 | License / model | Proprietary, source-available. Free for personal use, research and teaching. Commercial, production, hosted or embedded use needs a written license from SB0 LTD. | LICENSE |

## Benchmarks
All figures come from dbMeter (the reviewers' harness) in public GitHub Actions, with every engine on the same runner. Each figure is the median of three 60-second trials, and one wrong answer voids the run.

| # | Claim | Value | Source |
|---|-------|-------|--------|
| F2 | Cache-proof BI mix, 8 clients, 1M rows | RamSQL 1,293.5 q/s; IRDB 309.1; PostgreSQL 18.3 18.5 → **4.18× the fastest reference** | dbMeter run 47993573496; site/benchmark-data/mix.json |
| F3 | Same run vs PostgreSQL | 1,293.5 / 18.5 ≈ **70×** | derived from F2 |
| F14 | p99 latency, mix, 8 clients | RamSQL 16.6 ms; IRDB 105 ms; PostgreSQL 4,784 ms | mix.json |
| F15 | 48 clients on 4 vCPUs | RamSQL 1,291.9; IRDB 326.0; PG 43.8 → 3.96× | concurrency.json |
| F16 | Skewed data, 8 clients | RamSQL 1,272.8; IRDB 283.9; PG 16.6 → 4.48× | skew.json |
| F17 | 4M rows, 8 clients | RamSQL 238.1; IRDB 97.7; PG 5.6 → 2.44× | scale.json |
| F18 | Reviewer BI (0.4.8, IRDB result cache on) | 19-query mix 28.7×; top-N sort 124×; PK lookup 880,195 q/s (5.2× PG) | README.md; dbMeter run 47901464317 |
| F19 | **Weakness**: concurrent durable writes | With 8 readers: PG 3,838 updates/s vs RamSQL 74 | writes.json; README.md |

## Stack (the "OS" part)

| # | Claim | Value | Source |
|---|-------|-------|--------|
| F20 | Sig | A compiler that keeps Zig language compatibility and adds memory-awareness ("knows how much memory it has"). Latest 0.6.10. MIT. | sig/README.md, LICENSE |
| F21 | ZPM | The package manager and shared engine layer: SQL engine, MVCC storage, wire codecs, TCP. MIT. | zpm/README.md; ramsql README layer table |
| F22 | SB0 native OS target | `aarch64-sb0`: SB0K kernel image and SB0X userspace image, using a native backend and linker | sig/compiler/SB0_ABI_TARGET.md |
| F23 | RamSQL on SB0 | The full PostgreSQL server builds for SB0 "with no workarounds" (Sig 0.6.10). QEMU tests exercise SQL, protocol and transactions. TCP, WAL, SCRAM and full SB0S integration are not yet done. | sig/README.md; BETA_USABILITY.md |

## Prices (used in the value case)

| # | Claim | Value | Source |
|---|-------|-------|--------|
| F10 | RDS PostgreSQL db.r7g.4xlarge, us-east-1, on-demand, single-AZ | ≈ $1.913/hr | bytebase.com/dbcost, sparecores.com (third-party; **verify on aws.amazon.com/rds/postgresql/pricing**) |
| F11 | EC2 r7g.4xlarge (16 vCPU, 128 GiB), us-east-1, on-demand | $0.8568/hr | doit.com, holori.com (third-party; **verify with the AWS Price List**) |

## Not found in the source (must come from the founder)
Team, funding history, users or design partners, revenue, pricing, GitHub stars and downloads (the API was blocked for this session), market sizing, and the raise.
