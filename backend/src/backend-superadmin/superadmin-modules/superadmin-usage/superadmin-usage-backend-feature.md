---
feature: "superadmin-usage"
owner_role: "superadmin"
module_version: "2.0.0"
last_verified_date: "2026-12-24"
last_verified_commit: "WORKING_TREE"
documentation_status: "VERIFIED_LIVE_SOURCE"
---

# Superadmin superadmin-usage Domain Backend Feature Map

## Domain Purpose
superadmin-usage is a Tier-3 aggregator (`superadmin-usage.module.ts`) owning 1 autonomous sub-module (`usage-overview`) with no business code at domain root (Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables Read (Live) | Events |
|---|---|---|---|
| `usage-overview` | 4 | `libraries`, `superadmin_saas_subscriptions`, `superadmin_saas_plans`, `branches`, `role_user_assignments`, `roles`, `admin_staff`, `admin_members`, `admin_seats`, `admin_lockers`, `audit_logs` | none |

## Endpoint Inventory
| Sub-module | Method | Path |
|---|---|---|
| usage-overview | GET | `/api/v1/superadmin/usage/overview` |
| usage-overview | GET | `/api/v1/superadmin/usage/overview/summary` |
| usage-overview | GET | `/api/v1/superadmin/usage/overview/libraries/:libraryId` |
| usage-overview | GET | `/api/v1/superadmin/usage/overview/:libraryId` |

## Retirement Note
- `usage-quota-requests` was cleanly retired on `2026-12-24` (replaced by plan/subscription upgrades in `superadmin-subscriptions` & `superadmin-plans`). Historical migrations are preserved in `src/core/database/legacy-migrations/`, and empty retired tables (`superadmin_usage_overview_records`, `superadmin_usage_quota_requests_records`, `superadmin_usage_quota_requests`) are safely dropped by `1796600000082-SuperadminUsageCleanup-DropRetiredTables.ts`.
