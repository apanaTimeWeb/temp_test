---
feature: "manager-dashboard"
owner_role: "manager"
module_version: "1.1.0"
last_verified_date: "2026-12-21"
last_verified_commit: "WORKING_TREE"
documentation_status: "SYNCED_FROM_LIVE_SOURCE"
---

# Manager manager-dashboard Domain Backend Feature Map

## Domain Purpose
manager-dashboard is a Tier-3 aggregator (`manager-dashboard.module.ts`) that imports 2 autonomous sub-module(s) and contains no business code of its own (Domain Quarantine, Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables | Registered Events | Unit / Integration tests |
|---|---|---|---|---|
| `dashboard-overview` | 5 | `admin_complaints`, `admin_daily_settlements`, `admin_enquiries`, `admin_members`, `admin_payments`, `admin_seats`, `admin_shifts`, `branches`, `libraries`, `manager_member_attendances` | `DASHBOARD.OVERVIEW.VIEWED` | 1 / 1 |
| `dashboard-reports` | 1 | `admin_assets`, `admin_complaints`, `admin_enquiries`, `admin_lockers`, `admin_members`, `admin_shifts`, `branches`, `libraries`, `manager_asset_maintenance_logs`, `manager_member_attendances` | `DASHBOARD.REPORTS.GENERATED` | 1 / 1 |

## Endpoint Inventory
| Sub-module | Method | Path |
|---|---|---|
| dashboard-overview | GET | `/` |
| dashboard-overview | GET | `/kpis` |
| dashboard-overview | GET | `/recent-activity` |
| dashboard-overview | GET | `/occupancy-summary` |
| dashboard-overview | GET | `/quick-stats` |
| dashboard-reports | GET | `/` |

## Edge Cases / AI Warnings
- Sub-modules (`dashboard-overview`, `dashboard-reports`) are siblings: they MUST NOT import each other; use registered domain events via `public.outbox_events` (Rule 0A.2 item 4, Gate 3).
- Do not add business files to `manager-dashboard/` root; only the aggregator module, master documents, and collection/dependencies files may live there (Rule 0G-D).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
