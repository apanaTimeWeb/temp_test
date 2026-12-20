# Manager manager-attendance Domain Contract Index

Synced from live controller source and `src/core/event-registry.constants.ts` on `2026-12-21`.
Each sub-module owns its frozen contract; this file indexes them.

## attendance-absentee-report
- Contract file: `attendance-absentee-report/attendance-absentee-report-backend-contract.md`
- Routes (5): `POST /api/v1/manager/attendance/absentee-report/send-alerts`, `POST /api/v1/manager/attendance/absentee-report/:memberId/notify-parent`, `PATCH /api/v1/manager/attendance/absentee-report/:memberId/excused-leave`, `GET /api/v1/manager/attendance/absentee-report`, `GET /api/v1/manager/attendance/absentee-report/export-csv`
- Registered emitted events: `COMMUNICATION.NOTIFICATION.DISPATCHED`

## attendance-daily
- Contract file: `attendance-daily/attendance-daily-backend-contract.md`
- Routes (4): `POST /api/v1/manager/attendance/daily/mark`, `POST /api/v1/manager/attendance/daily/bulk-mark`, `GET /api/v1/manager/attendance/daily`, `GET /api/v1/manager/attendance/daily/export-csv`
- Registered emitted events: none

## attendance-monthly-history
- Contract file: `attendance-monthly-history/attendance-monthly-history-backend-contract.md`
- Routes (2): `GET /api/v1/manager/attendance/monthly-history`, `GET /api/v1/manager/attendance/monthly-history/export-csv`
- Registered emitted events: none

## attendance-qr-scanner
- Contract file: `attendance-qr-scanner/attendance-qr-scanner-backend-contract.md`
- Routes (3): `POST /api/v1/manager/attendance/qr-scanner/scan`, `POST /api/v1/manager/attendance/qr-scanner/verify`, `GET /api/v1/manager/attendance/qr-scanner/recent`
- Registered emitted events: none
