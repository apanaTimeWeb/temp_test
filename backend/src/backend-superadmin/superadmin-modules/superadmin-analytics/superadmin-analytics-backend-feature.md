---
feature: "superadmin-analytics"
owner_role: "superadmin"
module_version: "1.0.0"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
---

# Superadmin superadmin-analytics Domain Backend Feature Map

## Domain Purpose
superadmin-analytics is a Tier-3 aggregator (`superadmin-analytics.module.ts`) that imports 4 autonomous sub-modules and contains no business code of its own (Domain Quarantine, Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables | Events | Real tests / scaffold tests |
|---|---|---|---|---|
| `analytics-billing-reports` | 3 | `superadmin_billing_invoices` | none | 0 / 10 |
| `analytics-platform-reports` | 3 | `libraries` | none | 1 / 10 |
| `analytics-security-reports` | 4 | `user_login_attempts`, `user_mfa_enrollments`, `users` | none | 0 / 10 |
| `analytics-usage-reports` | 4 | `audit_logs` | none | 0 / 10 |

## Endpoint Inventory
| Sub-module | Method | Path |
|---|---|---|
| analytics-billing-reports | POST | `/api/v1/superadmin/analytics/billing-reports` |
| analytics-billing-reports | POST | `/api/v1/superadmin/analytics/billing-reports/export` |
| analytics-billing-reports | GET | `/api/v1/superadmin/analytics/billing-reports` |
| analytics-platform-reports | POST | `/api/v1/superadmin/analytics/platform-reports` |
| analytics-platform-reports | POST | `/api/v1/superadmin/analytics/platform-reports/export` |
| analytics-platform-reports | GET | `/api/v1/superadmin/analytics/platform-reports` |
| analytics-security-reports | POST | `/api/v1/superadmin/analytics/security-reports/overview` |
| analytics-security-reports | POST | `/api/v1/superadmin/analytics/security-reports/export` |
| analytics-security-reports | GET | `/api/v1/superadmin/analytics/security-reports` |
| analytics-security-reports | GET | `/api/v1/superadmin/analytics/security-reports/overview` |
| analytics-usage-reports | POST | `/api/v1/superadmin/analytics/usage-reports/overview` |
| analytics-usage-reports | POST | `/api/v1/superadmin/analytics/usage-reports/export` |
| analytics-usage-reports | GET | `/api/v1/superadmin/analytics/usage-reports` |
| analytics-usage-reports | GET | `/api/v1/superadmin/analytics/usage-reports/overview` |

## Edge Cases / AI Warnings
- Sub-modules `analytics-billing-reports`, `analytics-platform-reports`, `analytics-security-reports`, `analytics-usage-reports` are siblings: they MUST NOT import each other; use domain events (Rule 0A.2 item 4, Gate 3).
- Do not add business files to `superadmin-analytics/` root; only the aggregator module, these master documents and the collection/dependencies files may live there (Rule 0G-D, Critical Structure Gate).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
