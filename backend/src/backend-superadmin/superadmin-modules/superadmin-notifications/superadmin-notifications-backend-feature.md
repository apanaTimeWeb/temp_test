---
feature: "superadmin-notifications"
owner_role: "superadmin"
module_version: "1.0.0"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
---

# Superadmin superadmin-notifications Domain Backend Feature Map

## Domain Purpose
superadmin-notifications is a Tier-3 aggregator (`superadmin-notifications.module.ts`) that imports 4 autonomous sub-modules and contains no business code of its own (Domain Quarantine, Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables | Events | Real tests / scaffold tests |
|---|---|---|---|---|
| `notifications-delivery-logs` | 1 | none | none | 3 / 3 |
| `notifications-overview-dispatch` | 4 | `superadmin_notifications_dispatch_records` | none | 3 / 11 |
| `notifications-templates` | 4 | `superadmin_notifications_templates_records` | none | 3 / 2 |
| `notifications-usage` | 1 | none | none | 1 / 2 |

## Endpoint Inventory
| Sub-module | Method | Path |
|---|---|---|
| notifications-delivery-logs | GET | `/api/v1/superadmin/notifications/delivery-logs` |
| notifications-overview-dispatch | POST | `/api/v1/superadmin/notifications/overview-dispatch` |
| notifications-overview-dispatch | POST | `/api/v1/superadmin/notifications/overview-dispatch/dispatch` |
| notifications-overview-dispatch | POST | `/api/v1/superadmin/notifications/overview-dispatch/:id/retry` |
| notifications-overview-dispatch | GET | `/api/v1/superadmin/notifications/overview-dispatch` |
| notifications-templates | PUT | `/api/v1/superadmin/notifications/templates` |
| notifications-templates | PUT | `/api/v1/superadmin/notifications/templates/:id` |
| notifications-templates | PATCH | `/api/v1/superadmin/notifications/templates/:id` |
| notifications-templates | GET | `/api/v1/superadmin/notifications/templates` |
| notifications-usage | GET | `/api/v1/superadmin/notifications/usage` |

## Edge Cases / AI Warnings
- Sub-modules `notifications-delivery-logs`, `notifications-overview-dispatch`, `notifications-templates`, `notifications-usage` are siblings: they MUST NOT import each other; use domain events (Rule 0A.2 item 4, Gate 3).
- Do not add business files to `superadmin-notifications/` root; only the aggregator module, these master documents and the collection/dependencies files may live there (Rule 0G-D, Critical Structure Gate).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
