# Manager manager-attendance Domain Contract Index

Each sub-module owns its frozen contract; this file indexes them.

## attendance-absentee-report
- Contract file: `attendance-absentee-report/attendance-absentee-report-backend-contract.md`
- Routes: `POST /api/v1/manager/attendance/absentee-report/send-alerts`, `POST /api/v1/manager/attendance/absentee-report/:memberId/notify-parent`, `GET /api/v1/manager/attendance/absentee-report`, `GET /api/v1/manager/attendance/absentee-report/export-csv`
- Emitted events: `manager.attendance.absentee.parent_notified`

## attendance-daily
- Contract file: `attendance-daily/attendance-daily-backend-contract.md`
- Routes: `POST /api/v1/manager/attendance/daily/mark`, `POST /api/v1/manager/attendance/daily/bulk-mark`, `GET /api/v1/manager/attendance/daily`, `GET /api/v1/manager/attendance/daily/export-csv`
- Emitted events: `manager.attendance.daily.marked`, `manager.attendance.daily.bulk_marked`

## attendance-monthly-history
- Contract file: `attendance-monthly-history/attendance-monthly-history-backend-contract.md`
- Routes: `GET /api/v1/manager/attendance/monthly-history`, `GET /api/v1/manager/attendance/monthly-history/export-csv`
- Emitted events: none

## attendance-qr-scanner
- Contract file: `attendance-qr-scanner/attendance-qr-scanner-backend-contract.md`
- Routes: `POST /api/v1/manager/attendance/qr-scanner/scan`, `POST /api/v1/manager/attendance/qr-scanner/verify`, `GET /api/v1/manager/attendance/qr-scanner/recent`
- Emitted events: `manager.attendance.qr.checked_in`, `manager.attendance.qr.checked_out`
