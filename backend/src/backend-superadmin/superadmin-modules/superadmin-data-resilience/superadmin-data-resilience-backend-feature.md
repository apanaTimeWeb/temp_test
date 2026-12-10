---
feature: "superadmin-data-resilience"
owner_role: "superadmin"
module_version: "1.0.0"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
---

# Superadmin superadmin-data-resilience Domain Backend Feature Map

## Domain Purpose
superadmin-data-resilience is a Tier-3 aggregator (`superadmin-data-resilience.module.ts`) that imports 2 autonomous sub-modules and contains no business code of its own (Domain Quarantine, Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables | Events | Real tests / scaffold tests |
|---|---|---|---|---|
| `data-resilience-overview` | 0 | none | none | 1 / 8 |
| `data-resilience-posture` | 6 | none | none | 1 / 0 |

## Endpoint Inventory
| Sub-module | Method | Path |
|---|---|---|
| data-resilience-posture | POST | `/api/v1/superadmin/data-resilience/quick-backup` |
| data-resilience-posture | GET | `/api/v1/superadmin/data-resilience` |
| data-resilience-posture | GET | `/api/v1/superadmin/data-resilience/metrics` |
| data-resilience-posture | GET | `/api/v1/superadmin/data-resilience/rpo-rto-status` |
| data-resilience-posture | GET | `/api/v1/superadmin/data-resilience/recent-activity` |
| data-resilience-posture | GET | `/api/v1/superadmin/data-resilience/storage-breakdown` |

## Edge Cases / AI Warnings
- Sub-modules `data-resilience-overview`, `data-resilience-posture` are siblings: they MUST NOT import each other; use domain events (Rule 0A.2 item 4, Gate 3).
- Do not add business files to `superadmin-data-resilience/` root; only the aggregator module, these master documents and the collection/dependencies files may live there (Rule 0G-D, Critical Structure Gate).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
