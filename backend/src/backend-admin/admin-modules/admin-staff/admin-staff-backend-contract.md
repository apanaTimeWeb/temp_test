# Admin admin-staff Domain Contract Index

Each sub-module owns its frozen contract; this file indexes them.

## staff-attendance
- Contract file: `staff-attendance/staff-attendance-backend-contract.md`
- Routes: `POST /api/v1/admin/staff_attendance`, `POST /api/v1/admin/staff_attendance/regularize`, `POST /api/v1/admin/staff_attendance/roster`, `POST /api/v1/admin/staff_attendance/leaves`, `PATCH /api/v1/admin/staff_attendance/leaves/:id/decision`, `GET /api/v1/admin/staff_attendance`, `GET /api/v1/admin/staff_attendance/roster`, `GET /api/v1/admin/staff_attendance/leaves`
- Emitted events: `admin.staff.attendance.marked`, `admin.staff.attendance.regularized`, `admin.staff.roster.saved`, `admin.staff.leave.requested`, `admin.staff.leave.decided`

## staff-directory
- Contract file: `staff-directory/staff-directory-backend-contract.md`
- Routes: `POST /api/v1/admin/staff_users`, `PATCH /api/v1/admin/staff_users/:id`, `DELETE /api/v1/admin/staff_users/:id`, `GET /api/v1/admin/staff_users`, `GET /api/v1/admin/staff_users/:id`
- Emitted events: `admin.staff.created`, `admin.staff.updated`, `admin.staff.status_changed`, `admin.staff.deleted`

## staff-payroll
- Contract file: `staff-payroll/staff-payroll-backend-contract.md`
- Routes: `POST /api/v1/admin/staff_payroll`, `POST /api/v1/admin/staff_payroll/disburse`, `GET /api/v1/admin/staff_payroll`, `GET /api/v1/admin/staff_payroll/:id/slip`
- Emitted events: `admin.staff.payroll.created`, `admin.staff.payroll.disbursed`
