---
feature: "superadmin-users"
owner_role: "superadmin"
module_version: "1.1.0"
last_verified_date: "2026-12-23"
last_verified_commit: "WORKING_TREE"
documentation_status: "RECONCILED_WITH_SOURCE"
---

# Superadmin superadmin-users Domain Backend Feature Map

## Domain Purpose
`superadmin-users` is a Tier-3 aggregator (`superadmin-users.module.ts`) that imports the autonomous `users-directory` sub-module and contains no business code of its own (Domain Quarantine, Rule 0A.2). Legacy `users-roles-permissions` and `users-security-accounts` were removed after consolidating account security actions directly into `users-directory`.

## Sub-Module Inventory
| Sub-module | Routes | Primary Tables | Events |
|---|---|---|---|
| `users-directory` | 13 | `public.users` (unified read source), `superadmin_users_directory_records`, `superadmin_security_account_locks`, `user_sessions`, `user_mfa_enrollments`, `user_login_attempts`, `role_user_assignments`, `admin_staff` | `USERS.DIRECTORY.USER_CREATED`, `USERS.DIRECTORY.USER_UPDATED`, `IDENTITY.USER.DELETED`, `USERS.DIRECTORY.WHATSAPP_DISPATCHED`, `USERS.SECURITY_ACCOUNT.LOCKED`, `USERS.SECURITY_ACCOUNT.UNLOCKED`, `USERS.SECURITY_ACCOUNT.PASSWORD_RESET`, `USERS.SECURITY_ACCOUNT.MFA_RESET`, `USERS.SECURITY_ACCOUNT.SESSION_REVOKED`, `USERS.SECURITY_ACCOUNT.ALL_SESSIONS_REVOKED` |

## Endpoint Inventory (13 Routes — 1:1 FE Parity)
| Sub-module | Method | Path |
|---|---|---|
| users-directory | GET | `/api/v1/superadmin/users/directory` |
| users-directory | GET | `/api/v1/superadmin/users/directory/libraries` |
| users-directory | POST | `/api/v1/superadmin/users/directory` |
| users-directory | POST | `/api/v1/superadmin/users/directory/whatsapp-dispatch` |
| users-directory | PATCH | `/api/v1/superadmin/users/directory/:id` |
| users-directory | PATCH | `/api/v1/superadmin/users/directory/:id/status` |
| users-directory | DELETE | `/api/v1/superadmin/users/directory/:id` |
| users-directory | GET | `/api/v1/superadmin/users/directory/:id/security` |
| users-directory | POST | `/api/v1/superadmin/users/directory/:id/lock` |
| users-directory | POST | `/api/v1/superadmin/users/directory/:id/reset-password` |
| users-directory | POST | `/api/v1/superadmin/users/directory/:id/reset-mfa` |
| users-directory | POST | `/api/v1/superadmin/users/directory/:id/sessions/revoke` |
| users-directory | POST | `/api/v1/superadmin/users/directory/:id/sessions/revoke-all` |

## Edge Cases / AI Warnings
- Do not add business files to `superadmin-users/` root; only the aggregator module, master documents, and collection/dependencies files may live there (Rule 0G-D, Critical Structure Gate).
- Per-sub-module detail (22 sections) lives in `users-directory/users-directory-backend-feature.md`; update it in the same change as code.
