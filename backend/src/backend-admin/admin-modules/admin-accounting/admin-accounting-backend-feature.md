---
feature: "admin-accounting"
owner_role: "admin"
module_version: "1.0.0"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
---

# Admin admin-accounting Domain Backend Feature Map

## Domain Purpose
admin-accounting is a Tier-3 aggregator (`admin-accounting.module.ts`) that imports 4 autonomous sub-modules and contains no business code of its own (Domain Quarantine, Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables | Events | Real tests / scaffold tests |
|---|---|---|---|---|
| `accounting-daily-settlement` | 7 | `admin_daily_settlements` | none | 1 / 0 |
| `accounting-expenses` | 4 | `branches`, `admin_expense_categories`, `admin_expenses` | none | 1 / 0 |
| `accounting-financial-reports` | 1 | `admin_payments`, `admin_expenses`, `admin_refunds`, `income_m` (+1 more) | `admin.accounting.financial_report.generated` | 1 / 0 |
| `accounting-seat-gap-report` | 1 | `admin_members`, `admin_seats`, `branches`, `admin_shifts` | `admin.accounting.seat_gap_report.generated` | 1 / 0 |

## Endpoint Inventory
| Sub-module | Method | Path |
|---|---|---|
| accounting-daily-settlement | POST | `/api/v1/admin/accounting/daily-settlement` |
| accounting-daily-settlement | PATCH | `/api/v1/admin/accounting/daily-settlement/:id/verify` |
| accounting-daily-settlement | PATCH | `/api/v1/admin/accounting/daily-settlement/:id/approve` |
| accounting-daily-settlement | PATCH | `/api/v1/admin/accounting/daily-settlement/:id/flag-discrepancy` |
| accounting-daily-settlement | GET | `/api/v1/admin/accounting/daily-settlement` |
| accounting-daily-settlement | GET | `/api/v1/admin/accounting/daily-settlement/kpis` |
| accounting-daily-settlement | GET | `/api/v1/admin/accounting/daily-settlement/:id` |
| accounting-expenses | POST | `/api/v1/admin/accounting/expenses` |
| accounting-expenses | PATCH | `/api/v1/admin/accounting/expenses/:id/approval` |
| accounting-expenses | GET | `/api/v1/admin/accounting/expenses` |
| accounting-expenses | GET | `/api/v1/admin/accounting/expenses/categories` |
| accounting-financial-reports | GET | `/api/v1/admin/accounting/reports/financial` |
| accounting-seat-gap-report | GET | `/api/v1/admin/accounting/reports/seat-gap` |

## Edge Cases / AI Warnings
- Sub-modules `accounting-daily-settlement`, `accounting-expenses`, `accounting-financial-reports`, `accounting-seat-gap-report` are siblings: they MUST NOT import each other; use domain events (Rule 0A.2 item 4, Gate 3).
- Do not add business files to `admin-accounting/` root; only the aggregator module, these master documents and the collection/dependencies files may live there (Rule 0G-D, Critical Structure Gate).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
