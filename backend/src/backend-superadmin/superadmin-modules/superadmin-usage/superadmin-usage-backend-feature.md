---
feature: "superadmin-usage"
owner_role: "superadmin"
module_version: "1.0.0"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
---

# Superadmin superadmin-usage Domain Backend Feature Map

## Domain Purpose
superadmin-usage is a Tier-3 aggregator (`superadmin-usage.module.ts`) that imports 2 autonomous sub-modules and contains no business code of its own (Domain Quarantine, Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables | Events | Real tests / scaffold tests |
|---|---|---|---|---|
| `usage-overview` | 4 | `libraries`, `superadmin_saas_subscriptions`, `superadmin_saas_plans`, `superadmin_usage_overview_records` | none | 4 / 6 |
| `usage-quota-requests` | 6 | `superadmin_usage_quota_requests`, `superadmin_usage_quota_requests_records` | `USAGE.QUOTA_REQUEST.APPROVED`, `USAGE.QUOTA_REQUEST.REJECTED` | 6 / 8 |

## Endpoint Inventory
| Sub-module | Method | Path |
|---|---|---|
| usage-overview | GET | `/api/v1/superadmin/usage/overview` |
| usage-overview | GET | `/api/v1/superadmin/usage/overview/summary` |
| usage-overview | GET | `/api/v1/superadmin/usage/overview/libraries/:libraryId` |
| usage-overview | GET | `/api/v1/superadmin/usage/overview/:libraryId` |
| usage-quota-requests | POST | `/api/v1/superadmin/usage/quota-requests/approve` |
| usage-quota-requests | POST | `/api/v1/superadmin/usage/quota-requests/:id/approve` |
| usage-quota-requests | POST | `/api/v1/superadmin/usage/quota-requests/reject` |
| usage-quota-requests | POST | `/api/v1/superadmin/usage/quota-requests/:id/reject` |
| usage-quota-requests | GET | `/api/v1/superadmin/usage/quota-requests` |
| usage-quota-requests | GET | `/api/v1/superadmin/usage/quota-requests/kpis` |

## Edge Cases / AI Warnings
- Sub-modules `usage-overview`, `usage-quota-requests` are siblings: they MUST NOT import each other; use domain events (Rule 0A.2 item 4, Gate 3).
- Do not add business files to `superadmin-usage/` root; only the aggregator module, these master documents and the collection/dependencies files may live there (Rule 0G-D, Critical Structure Gate).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
