# Manager manager-accounting Domain Contract Index

Synced from live controller source and `src/core/event-registry.constants.ts` on `2026-12-21`.
Each sub-module owns its frozen contract; this file indexes them.

## accounting-daily-settlement
- Contract file: `accounting-daily-settlement/accounting-daily-settlement-backend-contract.md`
- Routes (4): `POST /api/v1/manager/accounts/daily-settlements/:shift/settle`, `GET /api/v1/manager/accounts/daily-settlements`, `GET /api/v1/manager/accounts/daily-settlements/kpis`, `GET /api/v1/manager/accounts/daily-settlements/export-csv`
- Registered emitted events: `ACCOUNTING.DAILY_SETTLEMENT.CREATED`, `ACCOUNTING.DAILY_SETTLEMENT.DISCREPANCY_FLAGGED`

## accounting-expenses
- Contract file: `accounting-expenses/accounting-expenses-backend-contract.md`
- Routes (5): `POST /api/v1/manager/accounts/expenses`, `DELETE /api/v1/manager/accounts/expenses/:id`, `GET /api/v1/manager/accounts/expenses`, `GET /api/v1/manager/accounts/expenses/branch-context`, `GET /api/v1/manager/accounts/expenses/export-csv`
- Registered emitted events: `ACCOUNTING.EXPENSE.CREATED`, `ACCOUNTING.EXPENSE.DELETED`

## accounting-seat-gap-report
- Contract file: `accounting-seat-gap-report/accounting-seat-gap-report-backend-contract.md`
- Routes (4): `PATCH /api/v1/manager/accounts/seat-gap-report/:id/status`, `GET /api/v1/manager/accounts/seat-gap-report`, `GET /api/v1/manager/accounts/seat-gap-report/matching-leads`, `GET /api/v1/manager/accounts/seat-gap-report/export-csv`
- Registered emitted events: `ADMIN.SEATS_MATRIX.SHIFT_UPDATED`, `ADMIN.SEATS_MATRIX.STATUS_UPDATED`
