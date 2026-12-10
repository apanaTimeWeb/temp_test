---
feature: "superadmin-restore"
owner_role: "superadmin"
module_version: "1.0.0"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
---

# Superadmin superadmin-restore Domain Backend Feature Map

## Domain Purpose
superadmin-restore is a Tier-3 aggregator (`superadmin-restore.module.ts`) that imports 1 autonomous sub-modules and contains no business code of its own (Domain Quarantine, Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables | Events | Real tests / scaffold tests |
|---|---|---|---|---|
| `restore-operations` | 8 | `superadmin_restore_executions` | none | 3 / 12 |

## Endpoint Inventory
| Sub-module | Method | Path |
|---|---|---|
| restore-operations | POST | `/api/v1/superadmin/restore/operations` |
| restore-operations | POST | `/api/v1/superadmin/restore/operations/restore` |
| restore-operations | POST | `/api/v1/superadmin/restore/operations/sandbox-drill` |
| restore-operations | POST | `/api/v1/superadmin/restore/operations/snapshots/:id/verify-checksum` |
| restore-operations | GET | `/api/v1/superadmin/restore/operations` |
| restore-operations | GET | `/api/v1/superadmin/restore/operations/overview` |
| restore-operations | GET | `/api/v1/superadmin/restore/operations/snapshots` |
| restore-operations | GET | `/api/v1/superadmin/restore/operations/drills` |

## Edge Cases / AI Warnings
- Sub-modules `restore-operations` are siblings: they MUST NOT import each other; use domain events (Rule 0A.2 item 4, Gate 3).
- Do not add business files to `superadmin-restore/` root; only the aggregator module, these master documents and the collection/dependencies files may live there (Rule 0G-D, Critical Structure Gate).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
