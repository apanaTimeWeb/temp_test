# Manager manager-accounting Domain Contract Index

Each sub-module owns its frozen contract; this file indexes them.

## accounting-daily-settlement
- Contract file: `accounting-daily-settlement/accounting-daily-settlement-backend-contract.md`
- Routes: `POST /api/v1/manager/accounts/daily-settlements/:shift/settle`, `GET /api/v1/manager/accounts/daily-settlements`, `GET /api/v1/manager/accounts/daily-settlements/kpis`, `GET /api/v1/manager/accounts/daily-settlements/export-csv`
- Emitted events: `manager.accounting.daily_settlement.settled`

## accounting-expenses
- Contract file: `accounting-expenses/accounting-expenses-backend-contract.md`
- Routes: `POST /api/v1/manager/accounts/expenses`, `DELETE /api/v1/manager/accounts/expenses/:id`, `GET /api/v1/manager/accounts/expenses`, `GET /api/v1/manager/accounts/expenses/export-csv`
- Emitted events: `manager.accounting.expenses.created`, `manager.accounting.expenses.deleted`

## accounting-seat-gap-report
- Contract file: `accounting-seat-gap-report/accounting-seat-gap-report-backend-contract.md`
- Routes: `GET /api/v1/manager/accounts/seat-gap-report`, `GET /api/v1/manager/accounts/seat-gap-report/export-csv`
- Emitted events: none
