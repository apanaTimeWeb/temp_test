---
feature: "admin-shifts"
owner_role: "admin"
module_version: "1.0.0"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
---

# Admin admin-shifts Domain Backend Feature Map

## Domain Purpose
admin-shifts is a Tier-3 aggregator (`admin-shifts.module.ts`) that imports 2 autonomous sub-modules and contains no business code of its own (Domain Quarantine, Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables | Events | Real tests / scaffold tests |
|---|---|---|---|---|
| `shifts-gap` | 1 | `admin_shifts`, `admin_members` | none | 1 / 0 |
| `shifts-management` | 4 | `admin_shifts`, `branches` | `ADMIN.SHIFTS_MANAGEMENT.CREATED`, `ADMIN.SHIFTS_MANAGEMENT.UPDATED`, `ADMIN.SHIFTS_MANAGEMENT.DELETED` | 1 / 0 |

## Endpoint Inventory
| Sub-module | Method | Path |
|---|---|---|
| shifts-gap | GET | `/api/v1/admin/shifts/gap` |
| shifts-management | POST | `/api/v1/admin/shifts` |
| shifts-management | PATCH | `/api/v1/admin/shifts/:id` |
| shifts-management | DELETE | `/api/v1/admin/shifts/:id` |
| shifts-management | GET | `/api/v1/admin/shifts` |

## Edge Cases / AI Warnings
- Sub-modules `shifts-gap`, `shifts-management` are siblings: they MUST NOT import each other; use domain events (Rule 0A.2 item 4, Gate 3).
- Do not add business files to `admin-shifts/` root; only the aggregator module, these master documents and the collection/dependencies files may live there (Rule 0G-D, Critical Structure Gate).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
