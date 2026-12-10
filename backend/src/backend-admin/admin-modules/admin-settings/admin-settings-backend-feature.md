---
feature: "admin-settings"
owner_role: "admin"
module_version: "1.0.0"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
---

# Admin admin-settings Domain Backend Feature Map

## Domain Purpose
admin-settings is a Tier-3 aggregator (`admin-settings.module.ts`) that imports 4 autonomous sub-modules and contains no business code of its own (Domain Quarantine, Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables | Events | Real tests / scaffold tests |
|---|---|---|---|---|
| `settings-branches` | 2 | `admin_branch_settings`, `branches` | `ADMIN.SETTINGS_BRANCHES.UPDATED` | 1 / 0 |
| `settings-profile` | 2 | `admin_profile_settings` | `ADMIN.SETTINGS_PROFILE.UPDATED` | 1 / 0 |
| `settings-security` | 3 | `admin_security_policies`, `admin_security_fraud_alerts` | `ADMIN.SETTINGS_SECURITY.POLICY_UPDATED` | 1 / 0 |
| `settings-support` | 3 | `admin_support_tickets`, `branches` | `ADMIN.SETTINGS_SUPPORT.TICKET_CREATED` | 1 / 0 |

## Endpoint Inventory
| Sub-module | Method | Path |
|---|---|---|
| settings-branches | PUT | `/api/v1/admin/settings/branches/:branchId` |
| settings-branches | GET | `/api/v1/admin/settings/branches` |
| settings-profile | PATCH | `/api/v1/admin/settings/profile` |
| settings-profile | GET | `/api/v1/admin/settings/profile` |
| settings-security | PUT | `/api/v1/admin/settings/security/policy` |
| settings-security | GET | `/api/v1/admin/settings/security/policy` |
| settings-security | GET | `/api/v1/admin/settings/security/fraud-alerts` |
| settings-support | POST | `/api/v1/admin/support` |
| settings-support | GET | `/api/v1/admin/support` |
| settings-support | GET | `/api/v1/admin/support/:id` |

## Edge Cases / AI Warnings
- Sub-modules `settings-branches`, `settings-profile`, `settings-security`, `settings-support` are siblings: they MUST NOT import each other; use domain events (Rule 0A.2 item 4, Gate 3).
- Do not add business files to `admin-settings/` root; only the aggregator module, these master documents and the collection/dependencies files may live there (Rule 0G-D, Critical Structure Gate).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
