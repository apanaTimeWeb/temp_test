---
feature: "manager-assets"
owner_role: "manager"
module_version: "1.1.0"
last_verified_date: "2026-12-21"
last_verified_commit: "WORKING_TREE"
documentation_status: "SYNCED_FROM_LIVE_SOURCE"
---

# Manager manager-assets Domain Backend Feature Map

## Domain Purpose
manager-assets is a Tier-3 aggregator (`manager-assets.module.ts`) that imports 2 autonomous sub-module(s) and contains no business code of its own (Domain Quarantine, Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables | Registered Events | Unit / Integration tests |
|---|---|---|---|---|
| `assets-maintenance` | 6 | `admin_assets`, `admin_expenses`, `audit_logs`, `libraries`, `manager_asset_maintenance_logs`, `outbox_events` | `ACCOUNTING.EXPENSE.CREATED`, `ASSETS.REGISTER.UPDATED` | 1 / 1 |
| `assets-register` | 5 | `admin_assets`, `admin_branch_settings`, `audit_logs`, `branches`, `libraries`, `outbox_events` | `ASSETS.REGISTER.CREATED`, `ASSETS.REGISTER.DELETED`, `ASSETS.REGISTER.UPDATED` | 1 / 1 |

## Endpoint Inventory
| Sub-module | Method | Path |
|---|---|---|
| assets-maintenance | POST | `/api/v1/manager/assets/maintenance` |
| assets-maintenance | PATCH | `/api/v1/manager/assets/maintenance/:id/status` |
| assets-maintenance | DELETE | `/api/v1/manager/assets/maintenance/:id` |
| assets-maintenance | GET | `/api/v1/manager/assets/maintenance` |
| assets-maintenance | GET | `/api/v1/manager/assets/maintenance/asset-options` |
| assets-maintenance | GET | `/api/v1/manager/assets/maintenance/export-csv` |
| assets-register | POST | `/api/v1/manager/assets/register` |
| assets-register | PATCH | `/api/v1/manager/assets/register/:id` |
| assets-register | DELETE | `/api/v1/manager/assets/register/:id` |
| assets-register | GET | `/api/v1/manager/assets/register` |
| assets-register | GET | `/api/v1/manager/assets/register/export-csv` |

## Edge Cases / AI Warnings
- Sub-modules (`assets-maintenance`, `assets-register`) are siblings: they MUST NOT import each other; use registered domain events via `public.outbox_events` (Rule 0A.2 item 4, Gate 3).
- Do not add business files to `manager-assets/` root; only the aggregator module, master documents, and collection/dependencies files may live there (Rule 0G-D).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
