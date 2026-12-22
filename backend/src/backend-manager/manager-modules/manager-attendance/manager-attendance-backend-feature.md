---
feature: "manager-attendance"
owner_role: "manager"
module_version: "1.1.0"
last_verified_date: "2026-12-21"
last_verified_commit: "WORKING_TREE"
documentation_status: "SYNCED_FROM_LIVE_SOURCE"
---

# Manager manager-attendance Domain Backend Feature Map

## Domain Purpose
manager-attendance is a Tier-3 aggregator (`manager-attendance.module.ts`) that imports 4 autonomous sub-module(s) and contains no business code of its own (Domain Quarantine, Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables | Registered Events | Unit / Integration tests |
|---|---|---|---|---|
| `attendance-absentee-report` | 5 | `admin_members`, `admin_shifts`, `audit_logs`, `libraries`, `manager_member_attendances`, `outbox_events` | `COMMUNICATION.NOTIFICATION.DISPATCHED` | 1 / 1 |
| `attendance-daily` | 4 | `admin_members`, `admin_seats`, `admin_shifts`, `audit_logs`, `libraries`, `manager_member_attendances`, `outbox_events` | none | 1 / 1 |
| `attendance-monthly-history` | 2 | `admin_members`, `admin_seats`, `admin_shifts`, `libraries`, `manager_member_attendances` | none | 1 / 1 |
| `attendance-qr-scanner` | 3 | `admin_members`, `admin_seats`, `admin_shifts`, `audit_logs`, `libraries`, `manager_member_attendances`, `outbox_events` | none | 1 / 1 |

## Endpoint Inventory
| Sub-module | Method | Path |
|---|---|---|
| attendance-absentee-report | POST | `/api/v1/manager/attendance/absentee-report/send-alerts` |
| attendance-absentee-report | POST | `/api/v1/manager/attendance/absentee-report/:memberId/notify-parent` |
| attendance-absentee-report | PATCH | `/api/v1/manager/attendance/absentee-report/:memberId/excused-leave` |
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
- Sub-modules (`attendance-absentee-report`, `attendance-daily`, `attendance-monthly-history`, `attendance-qr-scanner`) are siblings: they MUST NOT import each other; use registered domain events via `public.outbox_events` (Rule 0A.2 item 4, Gate 3).
- Do not add business files to `manager-attendance/` root; only the aggregator module, master documents, and collection/dependencies files may live there (Rule 0G-D).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
