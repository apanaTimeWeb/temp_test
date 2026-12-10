---
feature: "manager-attendance"
owner_role: "manager"
module_version: "1.0.0"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
---

# Manager manager-attendance Domain Backend Feature Map

## Domain Purpose
manager-attendance is a Tier-3 aggregator (`manager-attendance.module.ts`) that imports 4 autonomous sub-modules and contains no business code of its own (Domain Quarantine, Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables | Events | Real tests / scaffold tests |
|---|---|---|---|---|
| `attendance-absentee-report` | 4 | `manager_member_attendances`, `admin_members`, `admin_shifts` | `manager.attendance.absentee.parent_notified` | 1 / 0 |
| `attendance-daily` | 4 | `manager_member_attendances`, `admin_members`, `admin_shifts`, `admin_seats` | `manager.attendance.daily.marked`, `manager.attendance.daily.bulk_marked` | 1 / 0 |
| `attendance-monthly-history` | 2 | `admin_members`, `admin_shifts`, `admin_seats`, `manager_member_attendances` | none | 1 / 0 |
| `attendance-qr-scanner` | 3 | `manager_member_attendances`, `admin_members`, `admin_shifts`, `admin_seats` | `manager.attendance.qr.checked_in`, `manager.attendance.qr.checked_out` | 1 / 0 |

## Endpoint Inventory
| Sub-module | Method | Path |
|---|---|---|
| attendance-absentee-report | POST | `/api/v1/manager/attendance/absentee-report/send-alerts` |
| attendance-absentee-report | POST | `/api/v1/manager/attendance/absentee-report/:memberId/notify-parent` |
| attendance-absentee-report | GET | `/api/v1/manager/attendance/absentee-report` |
| attendance-absentee-report | GET | `/api/v1/manager/attendance/absentee-report/export-csv` |
| attendance-daily | POST | `/api/v1/manager/attendance/daily/mark` |
| attendance-daily | POST | `/api/v1/manager/attendance/daily/bulk-mark` |
| attendance-daily | GET | `/api/v1/manager/attendance/daily` |
| attendance-daily | GET | `/api/v1/manager/attendance/daily/export-csv` |
| attendance-monthly-history | GET | `/api/v1/manager/attendance/monthly-history` |
| attendance-monthly-history | GET | `/api/v1/manager/attendance/monthly-history/export-csv` |
| attendance-qr-scanner | POST | `/api/v1/manager/attendance/qr-scanner/scan` |
| attendance-qr-scanner | POST | `/api/v1/manager/attendance/qr-scanner/verify` |
| attendance-qr-scanner | GET | `/api/v1/manager/attendance/qr-scanner/recent` |

## Edge Cases / AI Warnings
- Sub-modules `attendance-absentee-report`, `attendance-daily`, `attendance-monthly-history`, `attendance-qr-scanner` are siblings: they MUST NOT import each other; use domain events (Rule 0A.2 item 4, Gate 3).
- Do not add business files to `manager-attendance/` root; only the aggregator module, these master documents and the collection/dependencies files may live there (Rule 0G-D, Critical Structure Gate).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
