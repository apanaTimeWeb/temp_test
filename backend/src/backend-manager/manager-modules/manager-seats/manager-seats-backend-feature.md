---
feature: "manager-seats"
owner_role: "manager"
module_version: "1.0.0"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
---

# Manager manager-seats Domain Backend Feature Map

## Domain Purpose
manager-seats is a Tier-3 aggregator (`manager-seats.module.ts`) that imports 2 autonomous sub-modules and contains no business code of its own (Domain Quarantine, Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables | Events | Real tests / scaffold tests |
|---|---|---|---|---|
| `seats-history` | 1 | `manager_seat_allocation_history`, `admin_seats`, `admin_members`, `admin_shifts` | none | 1 / 0 |
| `seats-matrix` | 4 | `admin_seats`, `admin_members`, `manager_seat_allocation_history` | `manager.seats.matrix.allocated`, `manager.seats.matrix.released` | 1 / 0 |

## Endpoint Inventory
| Sub-module | Method | Path |
|---|---|---|
| seats-history | GET | `/api/v1/manager/seats/history` |
| seats-matrix | POST | `/api/v1/manager/seats/matrix/allocate` |
| seats-matrix | PATCH | `/api/v1/manager/seats/matrix/:seatId/release` |
| seats-matrix | GET | `/api/v1/manager/seats/matrix` |
| seats-matrix | GET | `/api/v1/manager/seats/matrix/allocations` |

## Edge Cases / AI Warnings
- Sub-modules `seats-history`, `seats-matrix` are siblings: they MUST NOT import each other; use domain events (Rule 0A.2 item 4, Gate 3).
- Do not add business files to `manager-seats/` root; only the aggregator module, these master documents and the collection/dependencies files may live there (Rule 0G-D, Critical Structure Gate).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
