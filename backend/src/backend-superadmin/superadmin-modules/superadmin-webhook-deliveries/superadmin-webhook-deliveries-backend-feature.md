---
feature: "superadmin-webhook-deliveries"
owner_role: "superadmin"
module_version: "1.0.0"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
---

# Superadmin superadmin-webhook-deliveries Domain Backend Feature Map

## Domain Purpose
superadmin-webhook-deliveries is a Tier-3 aggregator (`superadmin-webhook-deliveries.module.ts`) that imports 1 autonomous sub-modules and contains no business code of its own (Domain Quarantine, Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables | Events | Real tests / scaffold tests |
|---|---|---|---|---|
| `webhook-deliveries-retries` | 3 | `superadmin_webhook_deliveries_records` | none | 2 / 3 |

## Endpoint Inventory
| Sub-module | Method | Path |
|---|---|---|
| webhook-deliveries-retries | POST | `/api/v1/superadmin/webhook-deliveries/retries/:deliveryId` |
| webhook-deliveries-retries | POST | `/api/v1/superadmin/webhook-deliveries/retries/:deliveryId/retry` |
| webhook-deliveries-retries | GET | `/api/v1/superadmin/webhook-deliveries/retries` |

## Edge Cases / AI Warnings
- Sub-modules `webhook-deliveries-retries` are siblings: they MUST NOT import each other; use domain events (Rule 0A.2 item 4, Gate 3).
- Do not add business files to `superadmin-webhook-deliveries/` root; only the aggregator module, these master documents and the collection/dependencies files may live there (Rule 0G-D, Critical Structure Gate).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
