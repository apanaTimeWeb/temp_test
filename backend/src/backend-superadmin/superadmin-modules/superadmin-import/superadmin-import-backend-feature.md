---
feature: "superadmin-import"
owner_role: "superadmin"
module_version: "1.0.0"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
---

# Superadmin superadmin-import Domain Backend Feature Map

## Domain Purpose
superadmin-import is a Tier-3 aggregator (`superadmin-import.module.ts`) that imports 1 autonomous sub-modules and contains no business code of its own (Domain Quarantine, Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables | Events | Real tests / scaffold tests |
|---|---|---|---|---|
| `import-migration` | 9 | `superadmin_import_batches` | none | 4 / 11 |

## Endpoint Inventory
| Sub-module | Method | Path |
|---|---|---|
| import-migration | POST | `/api/v1/superadmin/import/migration` |
| import-migration | POST | `/api/v1/superadmin/import/migration/validate` |
| import-migration | POST | `/api/v1/superadmin/import/migration/commit` |
| import-migration | POST | `/api/v1/superadmin/import/migration/batches/:batchId/rollback` |
| import-migration | GET | `/api/v1/superadmin/import/migration` |
| import-migration | GET | `/api/v1/superadmin/import/migration/overview` |
| import-migration | GET | `/api/v1/superadmin/import/migration/batches` |
| import-migration | GET | `/api/v1/superadmin/import/migration/batches/errors.csv` |
| import-migration | GET | `/api/v1/superadmin/import/migration/batches/:batchId/errors.csv` |

## Edge Cases / AI Warnings
- Sub-modules `import-migration` are siblings: they MUST NOT import each other; use domain events (Rule 0A.2 item 4, Gate 3).
- Do not add business files to `superadmin-import/` root; only the aggregator module, these master documents and the collection/dependencies files may live there (Rule 0G-D, Critical Structure Gate).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
