---
feature: "manager-seats"
owner_role: "manager"
module_version: "1.1.0"
last_verified_date: "2026-12-21"
last_verified_commit: "WORKING_TREE"
documentation_status: "SYNCED_FROM_LIVE_SOURCE"
---

# Manager manager-seats Domain Backend Feature Map

## Domain Purpose
manager-seats is a Tier-3 aggregator (`manager-seats.module.ts`) that imports 2 autonomous sub-module(s) and contains no business code of its own (Domain Quarantine, Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables | Registered Events | Unit / Integration tests |
|---|---|---|---|---|
| `seats-history` | 1 | `admin_members`, `admin_seats`, `admin_shifts`, `branches`, `manager_seat_allocation_history` | none | 1 / 1 |
| `seats-matrix` | 8 | `admin_branch_settings`, `admin_lockers`, `admin_members`, `admin_seats`, `admin_shifts`, `audit_logs`, `branches`, `libraries`, `manager_seat_allocation_history`, `outbox_events` | `ADMIN.MEMBERS_DIRECTORY.UPDATED`, `ADMIN.SEATS_MATRIX.SEAT_ALLOCATED`, `ADMIN.SEATS_MATRIX.SEAT_CREATED`, `ADMIN.SEATS_MATRIX.SEAT_VACATED`, `ADMIN.SEATS_MATRIX.SHIFT_UPDATED`, `ADMIN.SEATS_MATRIX.STATUS_UPDATED` | 1 / 1 |

## Endpoint Inventory
| Sub-module | Method | Path |
|---|---|---|
| seats-history | GET | `/api/v1/manager/seats/history` |
| seats-matrix | POST | `/api/v1/manager/seats/matrix` |
| seats-matrix | POST | `/api/v1/manager/seats/matrix/allocate` |
| seats-matrix | POST | `/api/v1/manager/seats/matrix/swap` |
| seats-matrix | PATCH | `/api/v1/manager/seats/matrix/:seatId` |
| seats-matrix | PATCH | `/api/v1/manager/seats/matrix/:seatId/release` |
| seats-matrix | GET | `/api/v1/manager/seats/matrix` |
| seats-matrix | GET | `/api/v1/manager/seats/matrix/allocations` |
| seats-matrix | GET | `/api/v1/manager/seats/matrix/candidates` |

## Edge Cases / AI Warnings
- Sub-modules (`seats-history`, `seats-matrix`) are siblings: they MUST NOT import each other; use registered domain events via `public.outbox_events` (Rule 0A.2 item 4, Gate 3).
- Do not add business files to `manager-seats/` root; only the aggregator module, master documents, and collection/dependencies files may live there (Rule 0G-D).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
