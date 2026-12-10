---
feature: "superadmin-data-archival"
owner_role: "superadmin"
module_version: "1.0.0"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
---

# Superadmin superadmin-data-archival Domain Backend Feature Map

## Domain Purpose
superadmin-data-archival is a Tier-3 aggregator (`superadmin-data-archival.module.ts`) that imports 1 autonomous sub-modules and contains no business code of its own (Domain Quarantine, Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables | Events | Real tests / scaffold tests |
|---|---|---|---|---|
| `data-archival-retention-policy` | 8 | `superadmin_archive_records` | none | 3 / 10 |

## Endpoint Inventory
| Sub-module | Method | Path |
|---|---|---|
| data-archival-retention-policy | PUT | `/api/v1/superadmin/data-archival/retention-policy` |
| data-archival-retention-policy | POST | `/api/v1/superadmin/data-archival/retention-policy/retention/rules` |
| data-archival-retention-policy | PATCH | `/api/v1/superadmin/data-archival/retention-policy/retention/rules/:id` |
| data-archival-retention-policy | POST | `/api/v1/superadmin/data-archival/retention-policy/archive/records/:id/unarchive` |
| data-archival-retention-policy | POST | `/api/v1/superadmin/data-archival/retention-policy/archive/records/:id/legal-hold` |
| data-archival-retention-policy | GET | `/api/v1/superadmin/data-archival/retention-policy` |
| data-archival-retention-policy | GET | `/api/v1/superadmin/data-archival/retention-policy/retention/overview` |
| data-archival-retention-policy | GET | `/api/v1/superadmin/data-archival/retention-policy/archive/records` |

## Edge Cases / AI Warnings
- Sub-modules `data-archival-retention-policy` are siblings: they MUST NOT import each other; use domain events (Rule 0A.2 item 4, Gate 3).
- Do not add business files to `superadmin-data-archival/` root; only the aggregator module, these master documents and the collection/dependencies files may live there (Rule 0G-D, Critical Structure Gate).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
