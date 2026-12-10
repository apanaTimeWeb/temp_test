---
feature: "superadmin-api-rate-limits"
owner_role: "superadmin"
module_version: "1.0.0"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
---

# Superadmin superadmin-api-rate-limits Domain Backend Feature Map

## Domain Purpose
superadmin-api-rate-limits is a Tier-3 aggregator (`superadmin-api-rate-limits.module.ts`) that imports 1 autonomous sub-modules and contains no business code of its own (Domain Quarantine, Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables | Events | Real tests / scaffold tests |
|---|---|---|---|---|
| `api-rate-limits-policy` | 2 | `superadmin_api_rate_limits_records` | none | 2 / 2 |

## Endpoint Inventory
| Sub-module | Method | Path |
|---|---|---|
| api-rate-limits-policy | PUT | `/api/v1/superadmin/api-rate-limits/policy` |
| api-rate-limits-policy | GET | `/api/v1/superadmin/api-rate-limits/policy` |

## Edge Cases / AI Warnings
- Sub-modules `api-rate-limits-policy` are siblings: they MUST NOT import each other; use domain events (Rule 0A.2 item 4, Gate 3).
- Do not add business files to `superadmin-api-rate-limits/` root; only the aggregator module, these master documents and the collection/dependencies files may live there (Rule 0G-D, Critical Structure Gate).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
