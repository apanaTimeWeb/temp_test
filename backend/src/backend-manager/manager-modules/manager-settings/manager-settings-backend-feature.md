---
feature: "manager-settings"
owner_role: "manager"
module_version: "1.1.0"
last_verified_date: "2026-12-21"
last_verified_commit: "WORKING_TREE"
documentation_status: "SYNCED_FROM_LIVE_SOURCE"
---

# Manager manager-settings Domain Backend Feature Map

## Domain Purpose
manager-settings is a Tier-3 aggregator (`manager-settings.module.ts`) that imports 3 autonomous sub-module(s) and contains no business code of its own (Domain Quarantine, Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables | Registered Events | Unit / Integration tests |
|---|---|---|---|---|
| `settings-branch-info` | 2 | `admin_branch_settings`, `audit_logs`, `branches`, `libraries`, `outbox_events` | `ADMIN.SETTINGS_BRANCHES.UPDATED` | 1 / 1 |
| `settings-help-support` | 5 | `admin_branch_settings`, `admin_notices`, `admin_support_tickets`, `audit_logs`, `branches`, `libraries`, `outbox_events` | `ADMIN.SETTINGS_SUPPORT.TICKET_CREATED` | 1 / 1 |
| `settings-security` | 5 | `admin_security_fraud_alerts`, `admin_security_policies`, `audit_logs`, `branches`, `libraries`, `outbox_events`, `role_user_assignments`, `roles`, `user_login_attempts`, `user_mfa_enrollments`, `user_sessions`, `users` | `ADMIN.SETTINGS_PROFILE.PASSWORD_CHANGED`, `ADMIN.SETTINGS_SECURITY.OTHER_SESSIONS_REVOKED`, `ADMIN.SETTINGS_SECURITY.POLICY_UPDATED`, `ADMIN.SETTINGS_SECURITY.SESSION_REVOKED` | 1 / 1 |

## Endpoint Inventory
| Sub-module | Method | Path |
|---|---|---|
| settings-branch-info | PATCH | `/api/v1/manager/settings/branch-info` |
| settings-branch-info | GET | `/api/v1/manager/settings/branch-info` |
| settings-help-support | POST | `/api/v1/manager/settings/help-support/tickets` |
| settings-help-support | GET | `/api/v1/manager/settings/help-support/tickets` |
| settings-help-support | GET | `/api/v1/manager/settings/help-support/tickets/:id` |
| settings-help-support | GET | `/api/v1/manager/settings/help-support/announcements` |
| settings-help-support | GET | `/api/v1/manager/settings/help-support/system-status` |
| settings-security | PATCH | `/api/v1/manager/settings/security` |
| settings-security | PATCH | `/api/v1/manager/settings/security/password` |
| settings-security | DELETE | `/api/v1/manager/settings/security/sessions/:sessionId` |
| settings-security | POST | `/api/v1/manager/settings/security/sessions/revoke-others` |
| settings-security | GET | `/api/v1/manager/settings/security` |

## Edge Cases / AI Warnings
- Sub-modules (`settings-branch-info`, `settings-help-support`, `settings-security`) are siblings: they MUST NOT import each other; use registered domain events via `public.outbox_events` (Rule 0A.2 item 4, Gate 3).
- Do not add business files to `manager-settings/` root; only the aggregator module, master documents, and collection/dependencies files may live there (Rule 0G-D).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
