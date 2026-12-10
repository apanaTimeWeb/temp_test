---
feature: "admin-staff"
owner_role: "admin"
module_version: "1.0.0"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
---

# Admin admin-staff Domain Backend Feature Map

## Domain Purpose
admin-staff is a Tier-3 aggregator (`admin-staff.module.ts`) that imports 3 autonomous sub-modules and contains no business code of its own (Domain Quarantine, Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables | Events | Real tests / scaffold tests |
|---|---|---|---|---|
| `staff-attendance` | 8 | `admin_staff`, `admin_staff_attendance`, `admin_staff_roster_slots`, `admin_staff_leave_requests` | `admin.staff.attendance.marked`, `admin.staff.attendance.regularized`, `admin.staff.roster.saved`, `admin.staff.leave.requested` (+1 more) | 1 / 0 |
| `staff-directory` | 5 | `admin_staff`, `branches` | `admin.staff.created`, `admin.staff.updated`, `admin.staff.status_changed`, `admin.staff.deleted` | 1 / 0 |
| `staff-payroll` | 4 | `admin_staff_payrolls`, `branches`, `admin_staff`, `ledger_entries` | `admin.staff.payroll.created`, `admin.staff.payroll.disbursed` | 1 / 0 |

## Endpoint Inventory
| Sub-module | Method | Path |
|---|---|---|
| staff-attendance | POST | `/api/v1/admin/staff_attendance` |
| staff-attendance | POST | `/api/v1/admin/staff_attendance/regularize` |
| staff-attendance | POST | `/api/v1/admin/staff_attendance/roster` |
| staff-attendance | POST | `/api/v1/admin/staff_attendance/leaves` |
| staff-attendance | PATCH | `/api/v1/admin/staff_attendance/leaves/:id/decision` |
| staff-attendance | GET | `/api/v1/admin/staff_attendance` |
| staff-attendance | GET | `/api/v1/admin/staff_attendance/roster` |
| staff-attendance | GET | `/api/v1/admin/staff_attendance/leaves` |
| staff-directory | POST | `/api/v1/admin/staff_users` |
| staff-directory | PATCH | `/api/v1/admin/staff_users/:id` |
| staff-directory | DELETE | `/api/v1/admin/staff_users/:id` |
| staff-directory | GET | `/api/v1/admin/staff_users` |
| staff-directory | GET | `/api/v1/admin/staff_users/:id` |
| staff-payroll | POST | `/api/v1/admin/staff_payroll` |
| staff-payroll | POST | `/api/v1/admin/staff_payroll/disburse` |
| staff-payroll | GET | `/api/v1/admin/staff_payroll` |
| staff-payroll | GET | `/api/v1/admin/staff_payroll/:id/slip` |

## Edge Cases / AI Warnings
- Sub-modules `staff-attendance`, `staff-directory`, `staff-payroll` are siblings: they MUST NOT import each other; use domain events (Rule 0A.2 item 4, Gate 3).
- Do not add business files to `admin-staff/` root; only the aggregator module, these master documents and the collection/dependencies files may live there (Rule 0G-D, Critical Structure Gate).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
