---
feature: "superadmin-settings"
owner_role: "superadmin"
module_version: "1.0.0"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
---

# Superadmin superadmin-settings Domain Backend Feature Map

## Domain Purpose
superadmin-settings is a Tier-3 aggregator (`superadmin-settings.module.ts`) that imports 3 autonomous sub-modules and contains no business code of its own (Domain Quarantine, Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables | Events | Real tests / scaffold tests |
|---|---|---|---|---|
| `settings-branding` | 2 | none | none | 2 / 8 |
| `settings-general` | 4 | none | none | 2 / 8 |
| `settings-library-configuration` | 2 | none | none | 2 / 8 |

## Endpoint Inventory
| Sub-module | Method | Path |
|---|---|---|
| settings-branding | PUT | `/api/v1/superadmin/settings/branding` |
| settings-branding | GET | `/api/v1/superadmin/settings/branding` |
| settings-general | PUT | `/api/v1/superadmin/settings/general` |
| settings-general | PATCH | `/api/v1/superadmin/settings/general` |
| settings-general | POST | `/api/v1/superadmin/settings/general/reset` |
| settings-general | GET | `/api/v1/superadmin/settings/general` |
| settings-library-configuration | PUT | `/api/v1/superadmin/settings/library-configuration` |
| settings-library-configuration | GET | `/api/v1/superadmin/settings/library-configuration` |

## Edge Cases / AI Warnings
- Sub-modules `settings-branding`, `settings-general`, `settings-library-configuration` are siblings: they MUST NOT import each other; use domain events (Rule 0A.2 item 4, Gate 3).
- Do not add business files to `superadmin-settings/` root; only the aggregator module, these master documents and the collection/dependencies files may live there (Rule 0G-D, Critical Structure Gate).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
