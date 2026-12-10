# Admin admin-accounting Domain Contract Index

Each sub-module owns its frozen contract; this file indexes them.

## accounting-daily-settlement
- Contract file: `accounting-daily-settlement/accounting-daily-settlement-backend-contract.md`
- Routes: `POST /api/v1/admin/accounting/daily-settlement`, `PATCH /api/v1/admin/accounting/daily-settlement/:id/verify`, `PATCH /api/v1/admin/accounting/daily-settlement/:id/approve`, `PATCH /api/v1/admin/accounting/daily-settlement/:id/flag-discrepancy`, `GET /api/v1/admin/accounting/daily-settlement`, `GET /api/v1/admin/accounting/daily-settlement/kpis`, `GET /api/v1/admin/accounting/daily-settlement/:id`
- Emitted events: none

## accounting-expenses
- Contract file: `accounting-expenses/accounting-expenses-backend-contract.md`
- Routes: `POST /api/v1/admin/accounting/expenses`, `PATCH /api/v1/admin/accounting/expenses/:id/approval`, `GET /api/v1/admin/accounting/expenses`, `GET /api/v1/admin/accounting/expenses/categories`
- Emitted events: none

## accounting-financial-reports
- Contract file: `accounting-financial-reports/accounting-financial-reports-backend-contract.md`
- Routes: `GET /api/v1/admin/accounting/reports/financial`
- Emitted events: `admin.accounting.financial_report.generated`

## accounting-seat-gap-report
- Contract file: `accounting-seat-gap-report/accounting-seat-gap-report-backend-contract.md`
- Routes: `GET /api/v1/admin/accounting/reports/seat-gap`
- Emitted events: `admin.accounting.seat_gap_report.generated`
