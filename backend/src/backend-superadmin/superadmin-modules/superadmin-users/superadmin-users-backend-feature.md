---
feature: "superadmin-users"
owner_role: "superadmin"
module_version: "1.0.0"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
---

# Superadmin superadmin-users Domain Backend Feature Map

## Domain Purpose
superadmin-users is a Tier-3 aggregator (`superadmin-users.module.ts`) that imports 3 autonomous sub-modules and contains no business code of its own (Domain Quarantine, Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables | Events | Real tests / scaffold tests |
|---|---|---|---|---|
| `users-directory` | 3 | `superadmin_users_directory_records` | `USERS.DIRECTORY.USER_CREATED`, `USERS.DIRECTORY.USER_UPDATED`, `USERS.DIRECTORY.WHATSAPP_DISPATCHED` | 1 / 8 |
| `users-roles-permissions` | 3 | `superadmin_users_roles_records` | none | 1 / 8 |
| `users-security-accounts` | 2 | `superadmin_security_account_locks`, `superadmin_security_account_elevations` | none | 2 / 2 |

## Endpoint Inventory
| Sub-module | Method | Path |
|---|---|---|
| users-directory | POST | `/api/v1/superadmin/users/directory` |
| users-directory | POST | `/api/v1/superadmin/users/directory/whatsapp-dispatch` |
| users-directory | GET | `/api/v1/superadmin/users/directory` |
| users-roles-permissions | POST | `/api/v1/superadmin/users/roles-permissions` |
| users-roles-permissions | PUT | `/api/v1/superadmin/users/roles-permissions/matrix` |
| users-roles-permissions | GET | `/api/v1/superadmin/users/roles-permissions` |
| users-security-accounts | POST | `/api/v1/superadmin/users/security-accounts/lock` |
| users-security-accounts | POST | `/api/v1/superadmin/users/security-accounts/temp-elevation` |

## Edge Cases / AI Warnings
- Sub-modules `users-directory`, `users-roles-permissions`, `users-security-accounts` are siblings: they MUST NOT import each other; use domain events (Rule 0A.2 item 4, Gate 3).
- Do not add business files to `superadmin-users/` root; only the aggregator module, these master documents and the collection/dependencies files may live there (Rule 0G-D, Critical Structure Gate).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
