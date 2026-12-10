---
feature: "admin-communication"
owner_role: "admin"
module_version: "1.0.0"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
---

# Admin admin-communication Domain Backend Feature Map

## Domain Purpose
admin-communication is a Tier-3 aggregator (`admin-communication.module.ts`) that imports 5 autonomous sub-modules and contains no business code of its own (Domain Quarantine, Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables | Events | Real tests / scaffold tests |
|---|---|---|---|---|
| `communication-complaints` | 3 | `admin_complaints`, `branches` | `admin.communication.complaint.submitted`, `admin.communication.complaint.status_updated` | 1 / 0 |
| `communication-notices` | 3 | `admin_notices`, `branches` | `admin.communication.notice.created`, `admin.communication.notice.deleted` | 1 / 0 |
| `communication-notification-center` | 4 | `admin_notifications`, `branches` | `admin.communication.notification.created`, `admin.communication.notification.read`, `admin.communication.notification.all_read` | 1 / 0 |
| `communication-whatsapp-logs` | 3 | `admin_whatsapp_logs`, `branches` | `admin.communication.whatsapp_log.dispatched`, `admin.communication.whatsapp_log.status_updated` | 1 / 0 |
| `communication-whatsapp-templates` | 4 | `admin_whatsapp_templates` | `admin.communication.whatsapp_template.created`, `admin.communication.whatsapp_template.updated`, `admin.communication.whatsapp_template.deleted` | 1 / 0 |

## Endpoint Inventory
| Sub-module | Method | Path |
|---|---|---|
| communication-complaints | POST | `/api/v1/admin/communication/complaints` |
| communication-complaints | PATCH | `/api/v1/admin/communication/complaints/:id/status` |
| communication-complaints | GET | `/api/v1/admin/communication/complaints` |
| communication-notices | POST | `/api/v1/admin/communication/notices` |
| communication-notices | DELETE | `/api/v1/admin/communication/notices/:id` |
| communication-notices | GET | `/api/v1/admin/communication/notices` |
| communication-notification-center | POST | `/api/v1/admin/communication/notifications` |
| communication-notification-center | PATCH | `/api/v1/admin/communication/notifications/mark-all-read` |
| communication-notification-center | PATCH | `/api/v1/admin/communication/notifications/:id/read` |
| communication-notification-center | GET | `/api/v1/admin/communication/notifications` |
| communication-whatsapp-logs | POST | `/api/v1/admin/communication/whatsapp/logs` |
| communication-whatsapp-logs | PATCH | `/api/v1/admin/communication/whatsapp/logs/:id/status` |
| communication-whatsapp-logs | GET | `/api/v1/admin/communication/whatsapp/logs` |
| communication-whatsapp-templates | POST | `/api/v1/admin/communication/whatsapp/templates` |
| communication-whatsapp-templates | PATCH | `/api/v1/admin/communication/whatsapp/templates/:id` |
| communication-whatsapp-templates | DELETE | `/api/v1/admin/communication/whatsapp/templates/:id` |
| communication-whatsapp-templates | GET | `/api/v1/admin/communication/whatsapp/templates` |

## Edge Cases / AI Warnings
- Sub-modules `communication-complaints`, `communication-notices`, `communication-notification-center`, `communication-whatsapp-logs`, `communication-whatsapp-templates` are siblings: they MUST NOT import each other; use domain events (Rule 0A.2 item 4, Gate 3).
- Do not add business files to `admin-communication/` root; only the aggregator module, these master documents and the collection/dependencies files may live there (Rule 0G-D, Critical Structure Gate).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
