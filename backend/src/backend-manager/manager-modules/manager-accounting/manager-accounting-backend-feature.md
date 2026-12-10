---
feature: "manager-accounting"
owner_role: "manager"
module_version: "1.0.0"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
---

# Manager manager-accounting Domain Backend Feature Map

## Domain Purpose
manager-accounting is a Tier-3 aggregator (`manager-accounting.module.ts`) that imports 3 autonomous sub-modules and contains no business code of its own (Domain Quarantine, Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables | Events | Real tests / scaffold tests |
|---|---|---|---|---|
| `accounting-daily-settlement` | 4 | `admin_daily_settlements`, `admin_payments`, `admin_expenses` | `manager.accounting.daily_settlement.settled` | 1 / 0 |
| `accounting-expenses` | 4 | `admin_expenses` | `manager.accounting.expenses.created`, `manager.accounting.expenses.deleted` | 1 / 0 |
| `accounting-seat-gap-report` | 2 | `admin_shifts`, `admin_members` | none | 1 / 0 |

## Endpoint Inventory
| Sub-module | Method | Path |
|---|---|---|
| accounting-daily-settlement | POST | `/api/v1/manager/accounts/daily-settlements/:shift/settle` |
| accounting-daily-settlement | GET | `/api/v1/manager/accounts/daily-settlements` |
| accounting-daily-settlement | GET | `/api/v1/manager/accounts/daily-settlements/kpis` |
| accounting-daily-settlement | GET | `/api/v1/manager/accounts/daily-settlements/export-csv` |
| accounting-expenses | POST | `/api/v1/manager/accounts/expenses` |
| accounting-expenses | DELETE | `/api/v1/manager/accounts/expenses/:id` |
| accounting-expenses | GET | `/api/v1/manager/accounts/expenses` |
| accounting-expenses | GET | `/api/v1/manager/accounts/expenses/export-csv` |
| accounting-seat-gap-report | GET | `/api/v1/manager/accounts/seat-gap-report` |
| accounting-seat-gap-report | GET | `/api/v1/manager/accounts/seat-gap-report/export-csv` |

## Edge Cases / AI Warnings
- Sub-modules `accounting-daily-settlement`, `accounting-expenses`, `accounting-seat-gap-report` are siblings: they MUST NOT import each other; use domain events (Rule 0A.2 item 4, Gate 3).
- Do not add business files to `manager-accounting/` root; only the aggregator module, these master documents and the collection/dependencies files may live there (Rule 0G-D, Critical Structure Gate).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
