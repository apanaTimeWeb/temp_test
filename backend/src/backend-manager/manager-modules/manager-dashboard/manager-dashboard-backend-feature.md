---
feature: "manager-dashboard"
owner_role: "manager"
module_version: "1.0.0"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
---

# Manager manager-dashboard Domain Backend Feature Map

## Domain Purpose
manager-dashboard is a Tier-3 aggregator (`manager-dashboard.module.ts`) that imports 2 autonomous sub-modules and contains no business code of its own (Domain Quarantine, Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables | Events | Real tests / scaffold tests |
|---|---|---|---|---|
| `dashboard-overview` | 5 | `admin_members`, `manager_member_attendances`, `admin_enquiries`, `admin_seats` (+1 more) | `manager.dashboard.overview.loaded` | 1 / 0 |
| `dashboard-reports` | 1 | none | `manager.dashboard.reports.generated` | 1 / 0 |

## Endpoint Inventory
| Sub-module | Method | Path |
|---|---|---|
| dashboard-overview | GET | `/api/v1/manager/dashboard/overview` |
| dashboard-overview | GET | `/api/v1/manager/dashboard/overview/kpis` |
| dashboard-overview | GET | `/api/v1/manager/dashboard/overview/recent-activity` |
| dashboard-overview | GET | `/api/v1/manager/dashboard/overview/occupancy-summary` |
| dashboard-overview | GET | `/api/v1/manager/dashboard/overview/quick-stats` |
| dashboard-reports | GET | `/api/v1/manager/reports` |

## Edge Cases / AI Warnings
- Sub-modules `dashboard-overview`, `dashboard-reports` are siblings: they MUST NOT import each other; use domain events (Rule 0A.2 item 4, Gate 3).
- Do not add business files to `manager-dashboard/` root; only the aggregator module, these master documents and the collection/dependencies files may live there (Rule 0G-D, Critical Structure Gate).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
