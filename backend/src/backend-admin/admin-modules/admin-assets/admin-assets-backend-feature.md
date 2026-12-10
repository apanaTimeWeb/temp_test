---
feature: "admin-assets"
owner_role: "admin"
module_version: "1.0.0"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
---

# Admin admin-assets Domain Backend Feature Map

## Domain Purpose
admin-assets is a Tier-3 aggregator (`admin-assets.module.ts`) that imports 1 autonomous sub-modules and contains no business code of its own (Domain Quarantine, Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables | Events | Real tests / scaffold tests |
|---|---|---|---|---|
| `assets-register` | 7 | `admin_assets`, `branches` | `admin.assets.created`, `admin.assets.updated`, `admin.assets.amc_updated`, `admin.assets.deleted` | 1 / 0 |

## Endpoint Inventory
| Sub-module | Method | Path |
|---|---|---|
| assets-register | POST | `/api/v1/admin/assets` |
| assets-register | PATCH | `/api/v1/admin/assets/:id` |
| assets-register | PATCH | `/api/v1/admin/assets/:id/amc` |
| assets-register | DELETE | `/api/v1/admin/assets/:id` |
| assets-register | GET | `/api/v1/admin/assets` |
| assets-register | GET | `/api/v1/admin/assets/kpis` |
| assets-register | GET | `/api/v1/admin/assets/:id` |

## Edge Cases / AI Warnings
- Sub-modules `assets-register` are siblings: they MUST NOT import each other; use domain events (Rule 0A.2 item 4, Gate 3).
- Do not add business files to `admin-assets/` root; only the aggregator module, these master documents and the collection/dependencies files may live there (Rule 0G-D, Critical Structure Gate).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
