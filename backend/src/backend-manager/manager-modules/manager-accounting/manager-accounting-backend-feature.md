---
feature: "manager-accounting"
owner_role: "manager"
module_version: "1.1.0"
last_verified_date: "2026-12-21"
last_verified_commit: "WORKING_TREE"
documentation_status: "SYNCED_FROM_LIVE_SOURCE"
---

# Manager manager-accounting Domain Backend Feature Map

## Domain Purpose
manager-accounting is a Tier-3 aggregator (`manager-accounting.module.ts`) that imports 3 autonomous sub-module(s) and contains no business code of its own (Domain Quarantine, Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables | Registered Events | Unit / Integration tests |
|---|---|---|---|---|
| `accounting-daily-settlement` | 4 | `admin_daily_settlements`, `admin_expenses`, `admin_payments`, `audit_logs`, `branches`, `libraries`, `outbox_events` | `ACCOUNTING.DAILY_SETTLEMENT.CREATED`, `ACCOUNTING.DAILY_SETTLEMENT.DISCREPANCY_FLAGGED` | 1 / 1 |
| `accounting-expenses` | 5 | `admin_branch_settings`, `admin_expense_categories`, `admin_expenses`, `audit_logs`, `branches`, `libraries`, `outbox_events` | `ACCOUNTING.EXPENSE.CREATED`, `ACCOUNTING.EXPENSE.DELETED` | 1 / 1 |
| `accounting-seat-gap-report` | 4 | `admin_enquiries`, `admin_members`, `admin_seats`, `admin_shifts`, `audit_logs`, `libraries`, `outbox_events` | `ADMIN.SEATS_MATRIX.SHIFT_UPDATED`, `ADMIN.SEATS_MATRIX.STATUS_UPDATED` | 1 / 1 |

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
| accounting-expenses | GET | `/api/v1/manager/accounts/expenses/branch-context` |
| accounting-expenses | GET | `/api/v1/manager/accounts/expenses/export-csv` |
| accounting-seat-gap-report | PATCH | `/api/v1/manager/accounts/seat-gap-report/:id/status` |
| accounting-seat-gap-report | GET | `/api/v1/manager/accounts/seat-gap-report` |
| accounting-seat-gap-report | GET | `/api/v1/manager/accounts/seat-gap-report/matching-leads` |
| accounting-seat-gap-report | GET | `/api/v1/manager/accounts/seat-gap-report/export-csv` |

## Edge Cases / AI Warnings
- Sub-modules (`accounting-daily-settlement`, `accounting-expenses`, `accounting-seat-gap-report`) are siblings: they MUST NOT import each other; use registered domain events via `public.outbox_events` (Rule 0A.2 item 4, Gate 3).
- Do not add business files to `manager-accounting/` root; only the aggregator module, master documents, and collection/dependencies files may live there (Rule 0G-D).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
