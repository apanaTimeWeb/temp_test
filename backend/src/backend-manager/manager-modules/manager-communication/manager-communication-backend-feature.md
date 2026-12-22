---
feature: "manager-communication"
owner_role: "manager"
module_version: "1.1.0"
last_verified_date: "2026-12-21"
last_verified_commit: "WORKING_TREE"
documentation_status: "SYNCED_FROM_LIVE_SOURCE"
---

# Manager manager-communication Domain Backend Feature Map

## Domain Purpose
manager-communication is a Tier-3 aggregator (`manager-communication.module.ts`) that imports 4 autonomous sub-module(s) and contains no business code of its own (Domain Quarantine, Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables | Registered Events | Unit / Integration tests |
|---|---|---|---|---|
| `communication-complaints` | 4 | `admin_complaints`, `admin_members`, `admin_seats`, `admin_shifts`, `audit_logs`, `branches`, `libraries`, `outbox_events` | `COMMUNICATION.COMPLAINT.STATUS_UPDATED`, `COMMUNICATION.COMPLAINT.SUBMITTED` | 1 / 1 |
| `communication-notification-center` | 7 | `admin_members`, `admin_notifications`, `admin_seats`, `admin_whatsapp_templates`, `audit_logs`, `branches`, `outbox_events` | `COMMUNICATION.NOTIFICATION.ALL_READ`, `COMMUNICATION.NOTIFICATION.CREATED`, `COMMUNICATION.NOTIFICATION.DISMISSED`, `COMMUNICATION.NOTIFICATION.READ` | 1 / 1 |
| `communication-whatsapp-logs` | 3 | `admin_members`, `admin_whatsapp_logs`, `audit_logs`, `branches`, `libraries`, `outbox_events` | `COMMUNICATION.WHATSAPP_LOG.DISPATCHED` | 1 / 1 |
| `communication-whatsapp-templates` | 4 | `admin_whatsapp_logs`, `admin_whatsapp_templates`, `audit_logs`, `branches`, `outbox_events` | `COMMUNICATION.WHATSAPP_LOG.DISPATCHED`, `COMMUNICATION.WHATSAPP_TEMPLATE.UPDATED` | 1 / 1 |

## Endpoint Inventory
| Sub-module | Method | Path |
|---|---|---|
| communication-complaints | POST | `/api/v1/manager/communication/complaints` |
| communication-complaints | PATCH | `/api/v1/manager/communication/complaints/:id/status` |
| communication-complaints | GET | `/api/v1/manager/communication/complaints` |
| communication-complaints | GET | `/api/v1/manager/communication/complaints/member-options` |
| communication-notification-center | POST | `/api/v1/manager/communication/notifications` |
| communication-notification-center | PATCH | `/api/v1/manager/communication/notifications/:id/read` |
| communication-notification-center | POST | `/api/v1/manager/communication/notifications/clear-all` |
| communication-notification-center | DELETE | `/api/v1/manager/communication/notifications/:id` |
| communication-notification-center | GET | `/api/v1/manager/communication/notifications` |
| communication-notification-center | GET | `/api/v1/manager/communication/notifications/member-options` |
| communication-notification-center | GET | `/api/v1/manager/communication/notifications/quick-templates` |
| communication-whatsapp-logs | POST | `/api/v1/manager/communication/whatsapp-logs/:id/resend` |
| communication-whatsapp-logs | GET | `/api/v1/manager/communication/whatsapp-logs` |
| communication-whatsapp-logs | GET | `/api/v1/manager/communication/whatsapp-logs/export-csv` |
| communication-whatsapp-templates | PATCH | `/api/v1/manager/communication/whatsapp-templates/:id` |
| communication-whatsapp-templates | POST | `/api/v1/manager/communication/whatsapp-templates/:id/test` |
| communication-whatsapp-templates | GET | `/api/v1/manager/communication/whatsapp-templates` |
| communication-whatsapp-templates | GET | `/api/v1/manager/communication/whatsapp-templates/:id/preview` |

## Edge Cases / AI Warnings
- Sub-modules (`communication-complaints`, `communication-notification-center`, `communication-whatsapp-logs`, `communication-whatsapp-templates`) are siblings: they MUST NOT import each other; use registered domain events via `public.outbox_events` (Rule 0A.2 item 4, Gate 3).
- Do not add business files to `manager-communication/` root; only the aggregator module, master documents, and collection/dependencies files may live there (Rule 0G-D).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
