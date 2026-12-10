---
feature: "superadmin-export"
owner_role: "superadmin"
module_version: "1.0.0"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
---

# Superadmin superadmin-export Domain Backend Feature Map

## Domain Purpose
superadmin-export is a Tier-3 aggregator (`superadmin-export.module.ts`) that imports 1 autonomous sub-modules and contains no business code of its own (Domain Quarantine, Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables | Events | Real tests / scaffold tests |
|---|---|---|---|---|
| `export-management` | 9 | none | none | 3 / 12 |

## Endpoint Inventory
| Sub-module | Method | Path |
|---|---|---|
| export-management | POST | `/api/v1/superadmin/export/management` |
| export-management | POST | `/api/v1/superadmin/export/management/trigger` |
| export-management | POST | `/api/v1/superadmin/export/management/jobs/:id/cancel` |
| export-management | GET | `/api/v1/superadmin/export/management` |
| export-management | GET | `/api/v1/superadmin/export/management/overview` |
| export-management | GET | `/api/v1/superadmin/export/management/jobs` |
| export-management | GET | `/api/v1/superadmin/export/management/tenants` |
| export-management | GET | `/api/v1/superadmin/export/management/branches` |
| export-management | GET | `/api/v1/superadmin/export/management/jobs/:id/download` |

## Edge Cases / AI Warnings
- Sub-modules `export-management` are siblings: they MUST NOT import each other; use domain events (Rule 0A.2 item 4, Gate 3).
- Do not add business files to `superadmin-export/` root; only the aggregator module, these master documents and the collection/dependencies files may live there (Rule 0G-D, Critical Structure Gate).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
