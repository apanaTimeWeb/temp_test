---
feature: "manager-lockers"
owner_role: "manager"
module_version: "1.1.0"
last_verified_date: "2026-12-21"
last_verified_commit: "WORKING_TREE"
documentation_status: "SYNCED_FROM_LIVE_SOURCE"
---

# Manager manager-lockers Domain Backend Feature Map

## Domain Purpose
manager-lockers is a Tier-3 aggregator (`manager-lockers.module.ts`) that imports 1 autonomous sub-module(s) and contains no business code of its own (Domain Quarantine, Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables | Registered Events | Unit / Integration tests |
|---|---|---|---|---|
| `lockers-management` | 6 | `admin_lockers`, `admin_members`, `admin_seats`, `admin_security_deposits`, `admin_shifts`, `audit_logs`, `branches`, `libraries`, `manager_fines`, `outbox_events` | `ADMIN.LOCKERS_MATRIX.CREATED`, `ADMIN.LOCKERS_MATRIX.UPDATED`, `FINANCE.SECURITY_DEPOSIT.SETTLED` | 1 / 1 |

## Endpoint Inventory
| Sub-module | Method | Path |
|---|---|---|
| lockers-management | POST | `/api/v1/manager/lockers` |
| lockers-management | POST | `/api/v1/manager/lockers/:lockerId/allot` |
| lockers-management | PATCH | `/api/v1/manager/lockers/:lockerId/release` |
| lockers-management | PATCH | `/api/v1/manager/lockers/:lockerId/report-lost-key` |
| lockers-management | GET | `/api/v1/manager/lockers` |
| lockers-management | GET | `/api/v1/manager/lockers/member-options` |

## Edge Cases / AI Warnings
- Sub-modules (`lockers-management`) are siblings: they MUST NOT import each other; use registered domain events via `public.outbox_events` (Rule 0A.2 item 4, Gate 3).
- Do not add business files to `manager-lockers/` root; only the aggregator module, master documents, and collection/dependencies files may live there (Rule 0G-D).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
