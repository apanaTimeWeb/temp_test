---
feature: "admin-dashboard"
owner_role: "admin"
module_version: "1.0.0"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
---

# Admin admin-dashboard Domain Backend Feature Map

## Domain Purpose
admin-dashboard is a Tier-3 aggregator (`admin-dashboard.module.ts`) that imports 2 autonomous sub-modules and contains no business code of its own (Domain Quarantine, Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables | Events | Real tests / scaffold tests |
|---|---|---|---|---|
| `dashboard-overview` | 1 | `admin_members`, `admin_seats`, `admin_lockers`, `admin_payments` (+4 more) | `admin.dashboard.overview.viewed` | 1 / 0 |
| `dashboard-reports` | 1 | `admin_payments`, `admin_expenses`, `admin_members`, `admin_shifts` (+5 more) | `admin.dashboard.reports.generated` | 1 / 0 |

## Endpoint Inventory
| Sub-module | Method | Path |
|---|---|---|
| dashboard-overview | GET | `/api/v1/admin/dashboard/overview` |
| dashboard-reports | GET | `/api/v1/admin/reports` |

## Edge Cases / AI Warnings
- Sub-modules `dashboard-overview`, `dashboard-reports` are siblings: they MUST NOT import each other; use domain events (Rule 0A.2 item 4, Gate 3).
- Do not add business files to `admin-dashboard/` root; only the aggregator module, these master documents and the collection/dependencies files may live there (Rule 0G-D, Critical Structure Gate).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
