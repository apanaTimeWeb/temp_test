---
feature: "manager-assets"
owner_role: "manager"
module_version: "1.0.0"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
---

# Manager manager-assets Domain Backend Feature Map

## Domain Purpose
manager-assets is a Tier-3 aggregator (`manager-assets.module.ts`) that imports 2 autonomous sub-modules and contains no business code of its own (Domain Quarantine, Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables | Events | Real tests / scaffold tests |
|---|---|---|---|---|
| `assets-maintenance` | 4 | `manager_asset_maintenance_logs`, `admin_assets`, `admin_expenses` | none | 1 / 0 |
| `assets-register` | 5 | `admin_assets` | `manager.assets.register.created`, `manager.assets.register.updated`, `manager.assets.register.deleted` | 1 / 0 |

## Endpoint Inventory
| Sub-module | Method | Path |
|---|---|---|
| assets-maintenance | POST | `/api/v1/manager/assets/maintenance` |
| assets-maintenance | PATCH | `/api/v1/manager/assets/maintenance/:id/status` |
| assets-maintenance | GET | `/api/v1/manager/assets/maintenance` |
| assets-maintenance | GET | `/api/v1/manager/assets/maintenance/export-csv` |
| assets-register | POST | `/api/v1/manager/assets/register` |
| assets-register | PATCH | `/api/v1/manager/assets/register/:id` |
| assets-register | DELETE | `/api/v1/manager/assets/register/:id` |
| assets-register | GET | `/api/v1/manager/assets/register` |
| assets-register | GET | `/api/v1/manager/assets/register/export-csv` |

## Edge Cases / AI Warnings
- Sub-modules `assets-maintenance`, `assets-register` are siblings: they MUST NOT import each other; use domain events (Rule 0A.2 item 4, Gate 3).
- Do not add business files to `manager-assets/` root; only the aggregator module, these master documents and the collection/dependencies files may live there (Rule 0G-D, Critical Structure Gate).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
