---
feature: "admin-seats"
owner_role: "admin"
module_version: "1.0.0"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
---

# Admin admin-seats Domain Backend Feature Map

## Domain Purpose
admin-seats is a Tier-3 aggregator (`admin-seats.module.ts`) that imports 2 autonomous sub-modules and contains no business code of its own (Domain Quarantine, Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables | Events | Real tests / scaffold tests |
|---|---|---|---|---|
| `seats-management` | 4 | `admin_seats`, `branches` | `ADMIN.SEATS_MANAGEMENT.CREATED`, `ADMIN.SEATS_MANAGEMENT.UPDATED`, `ADMIN.SEATS_MANAGEMENT.DELETED` | 1 / 0 |
| `seats-matrix` | 2 | `admin_seats`, `admin_members`, `admin_shifts` | none | 1 / 0 |

## Endpoint Inventory
| Sub-module | Method | Path |
|---|---|---|
| seats-management | POST | `/api/v1/admin/seats` |
| seats-management | PATCH | `/api/v1/admin/seats/:id` |
| seats-management | DELETE | `/api/v1/admin/seats/:id` |
| seats-management | GET | `/api/v1/admin/seats` |
| seats-matrix | PATCH | `/api/v1/admin/seats_shifts_lockers/seat-matrix/:id/status` |
| seats-matrix | GET | `/api/v1/admin/seats_shifts_lockers/seat-matrix` |

## Edge Cases / AI Warnings
- Sub-modules `seats-management`, `seats-matrix` are siblings: they MUST NOT import each other; use domain events (Rule 0A.2 item 4, Gate 3).
- Do not add business files to `admin-seats/` root; only the aggregator module, these master documents and the collection/dependencies files may live there (Rule 0G-D, Critical Structure Gate).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
