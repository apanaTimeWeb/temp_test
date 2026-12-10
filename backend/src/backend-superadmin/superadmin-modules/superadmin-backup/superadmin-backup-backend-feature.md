---
feature: "superadmin-backup"
owner_role: "superadmin"
module_version: "1.0.0"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
---

# Superadmin superadmin-backup Domain Backend Feature Map

## Domain Purpose
superadmin-backup is a Tier-3 aggregator (`superadmin-backup.module.ts`) that imports 1 autonomous sub-modules and contains no business code of its own (Domain Quarantine, Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables | Events | Real tests / scaffold tests |
|---|---|---|---|---|
| `backup-operations` | 7 | `superadmin_backup_snapshots` | none | 3 / 12 |

## Endpoint Inventory
| Sub-module | Method | Path |
|---|---|---|
| backup-operations | POST | `/api/v1/superadmin/backup/operations` |
| backup-operations | POST | `/api/v1/superadmin/backup/operations/schedules` |
| backup-operations | PATCH | `/api/v1/superadmin/backup/operations/schedules/:id` |
| backup-operations | PATCH | `/api/v1/superadmin/backup/operations/schedules/:id/toggle` |
| backup-operations | POST | `/api/v1/superadmin/backup/operations/full-platform-backup` |
| backup-operations | GET | `/api/v1/superadmin/backup/operations` |
| backup-operations | GET | `/api/v1/superadmin/backup/operations/schedules` |

## Edge Cases / AI Warnings
- Sub-modules `backup-operations` are siblings: they MUST NOT import each other; use domain events (Rule 0A.2 item 4, Gate 3).
- Do not add business files to `superadmin-backup/` root; only the aggregator module, these master documents and the collection/dependencies files may live there (Rule 0G-D, Critical Structure Gate).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
