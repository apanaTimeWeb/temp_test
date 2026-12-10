---
feature: "manager-lockers"
owner_role: "manager"
module_version: "1.0.0"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
---

# Manager manager-lockers Domain Backend Feature Map

## Domain Purpose
manager-lockers is a Tier-3 aggregator (`manager-lockers.module.ts`) that imports 1 autonomous sub-modules and contains no business code of its own (Domain Quarantine, Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables | Events | Real tests / scaffold tests |
|---|---|---|---|---|
| `lockers-management` | 4 | `admin_lockers`, `admin_members`, `admin_seats`, `manager_fines` | `manager.lockers.allotted`, `manager.lockers.released`, `manager.lockers.lost_key_reported` | 1 / 0 |

## Endpoint Inventory
| Sub-module | Method | Path |
|---|---|---|
| lockers-management | POST | `/api/v1/manager/lockers/:lockerId/allot` |
| lockers-management | PATCH | `/api/v1/manager/lockers/:lockerId/release` |
| lockers-management | PATCH | `/api/v1/manager/lockers/:lockerId/report-lost-key` |
| lockers-management | GET | `/api/v1/manager/lockers` |

## Edge Cases / AI Warnings
- Sub-modules `lockers-management` are siblings: they MUST NOT import each other; use domain events (Rule 0A.2 item 4, Gate 3).
- Do not add business files to `manager-lockers/` root; only the aggregator module, these master documents and the collection/dependencies files may live there (Rule 0G-D, Critical Structure Gate).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
