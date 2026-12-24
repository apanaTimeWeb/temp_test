---
feature: "superadmin-analytics"
owner_role: "superadmin"
module_version: "2.0.0"
last_verified_date: "2026-12-24"
last_verified_commit: "WORKING_TREE"
documentation_status: "VERIFIED_LIVE_SOURCE"
---

# Superadmin superadmin-analytics Domain Backend Feature Map

## Domain Purpose
superadmin-analytics is a Tier-3 aggregator (`superadmin-analytics.module.ts`) owning 2 autonomous sub-modules (`analytics-platform-reports`, `analytics-billing-reports`) with no business code at domain root (Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Primary Tables | Key Formulas |
|---|---|---|---|
| `analytics-billing-reports` | 3 | `superadmin_billing_invoices_records`, `superadmin_billing_credit_note_records`, `superadmin_saas_subscriptions`, `superadmin_saas_plans`, `libraries` | `mrrMinor` = normalized unexpired active/trial subscriptions; `yrrMinor = mrrMinor * 12`; `totalRevenueMinor` = collected invoice payments in filtered window |
| `analytics-platform-reports` | 3 | `libraries`, `branches`, `superadmin_saas_subscriptions`, `superadmin_saas_plans`, `superadmin_billing_invoices_records` | `growthRate = newInPeriod / priorBaseline * 100` (cohort-scoped, `0` when no new additions or baseline) |

## Endpoint Inventory
| Sub-module | Method | Path |
|---|---|---|
| analytics-billing-reports | POST | `/api/v1/superadmin/analytics/billing-reports` |
| analytics-billing-reports | POST | `/api/v1/superadmin/analytics/billing-reports/export` |
| analytics-billing-reports | GET | `/api/v1/superadmin/analytics/billing-reports` |
| analytics-platform-reports | POST | `/api/v1/superadmin/analytics/platform-reports` |
| analytics-platform-reports | POST | `/api/v1/superadmin/analytics/platform-reports/export` |
| analytics-platform-reports | GET | `/api/v1/superadmin/analytics/platform-reports` |

## Retirement Note
- `analytics-usage-reports` (consolidated into `superadmin-usage/usage-overview`) and `analytics-security-reports` (consolidated into `superadmin-security/*`) were cleanly retired on `2026-12-24`.
