---
feature: "manager-communication"
owner_role: "manager"
module_version: "1.0.0"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
---

# Manager manager-communication Domain Backend Feature Map

## Domain Purpose
manager-communication is a Tier-3 aggregator (`manager-communication.module.ts`) that imports 4 autonomous sub-modules and contains no business code of its own (Domain Quarantine, Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables | Events | Real tests / scaffold tests |
|---|---|---|---|---|
| `communication-complaints` | 3 | `admin_complaints`, `admin_members` | none | 1 / 0 |
| `communication-notification-center` | 3 | `admin_notifications` | none | 1 / 0 |
| `communication-whatsapp-logs` | 3 | `admin_whatsapp_logs`, `admin_members` | none | 1 / 0 |
| `communication-whatsapp-templates` | 2 | `admin_whatsapp_templates` | none | 1 / 0 |

## Endpoint Inventory
| Sub-module | Method | Path |
|---|---|---|
| communication-complaints | POST | `/api/v1/manager/communication/complaints` |
| communication-complaints | PATCH | `/api/v1/manager/communication/complaints/:id/status` |
| communication-complaints | GET | `/api/v1/manager/communication/complaints` |
| communication-notification-center | PATCH | `/api/v1/manager/communication/notifications/:id/read` |
| communication-notification-center | POST | `/api/v1/manager/communication/notifications/clear-all` |
| communication-notification-center | GET | `/api/v1/manager/communication/notifications` |
| communication-whatsapp-logs | POST | `/api/v1/manager/communication/whatsapp-logs/:id/resend` |
| communication-whatsapp-logs | GET | `/api/v1/manager/communication/whatsapp-logs` |
| communication-whatsapp-logs | GET | `/api/v1/manager/communication/whatsapp-logs/export-csv` |
| communication-whatsapp-templates | GET | `/api/v1/manager/communication/whatsapp-templates` |
| communication-whatsapp-templates | GET | `/api/v1/manager/communication/whatsapp-templates/:id/preview` |

## Edge Cases / AI Warnings
- Sub-modules `communication-complaints`, `communication-notification-center`, `communication-whatsapp-logs`, `communication-whatsapp-templates` are siblings: they MUST NOT import each other; use domain events (Rule 0A.2 item 4, Gate 3).
- Do not add business files to `manager-communication/` root; only the aggregator module, these master documents and the collection/dependencies files may live there (Rule 0G-D, Critical Structure Gate).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
