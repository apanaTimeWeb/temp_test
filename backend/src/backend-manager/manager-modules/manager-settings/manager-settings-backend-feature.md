---
feature: "manager-settings"
owner_role: "manager"
module_version: "1.0.0"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
---

# Manager manager-settings Domain Backend Feature Map

## Domain Purpose
manager-settings is a Tier-3 aggregator (`manager-settings.module.ts`) that imports 3 autonomous sub-modules and contains no business code of its own (Domain Quarantine, Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables | Events | Real tests / scaffold tests |
|---|---|---|---|---|
| `settings-branch-info` | 2 | `admin_branch_settings`, `branches` | none | 1 / 0 |
| `settings-help-support` | 5 | `admin_support_tickets`, `admin_notices` | none | 1 / 0 |
| `settings-security` | 2 | `admin_security_policies`, `admin_security_fraud_alerts` | none | 1 / 0 |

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
| settings-security | GET | `/api/v1/manager/settings/security` |

## Edge Cases / AI Warnings
- Sub-modules `settings-branch-info`, `settings-help-support`, `settings-security` are siblings: they MUST NOT import each other; use domain events (Rule 0A.2 item 4, Gate 3).
- Do not add business files to `manager-settings/` root; only the aggregator module, these master documents and the collection/dependencies files may live there (Rule 0G-D, Critical Structure Gate).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
