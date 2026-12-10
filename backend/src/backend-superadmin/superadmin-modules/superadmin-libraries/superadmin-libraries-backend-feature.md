---
feature: "superadmin-libraries"
owner_role: "superadmin"
module_version: "1.0.0"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
---

# Superadmin superadmin-libraries Domain Backend Feature Map

## Domain Purpose
superadmin-libraries is a Tier-3 aggregator (`superadmin-libraries.module.ts`) that imports 3 autonomous sub-modules and contains no business code of its own (Domain Quarantine, Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables | Events | Real tests / scaffold tests |
|---|---|---|---|---|
| `libraries-onboarding-setup` | 2 | `superadmin_libraries_onboarding_setups`, `changed`, `libraries` | `LIBRARIES.ONBOARDING.SAVED`, `LIBRARIES.ONBOARDING.COMPLETED`, `LIBRARIES.ONBOARDING.SKIPPED` | 3 / 9 |
| `libraries-overview` | 7 | `libraries`, `superadmin_saas_subscriptions`, `superadmin_saas_plans` | `LIBRARIES.LIBRARY.CREATED`, `LIBRARIES.LIBRARY.UPDATED`, `LIBRARIES.LIBRARY.STATUS_CHANGED`, `LIBRARIES.ACCOUNT.CREATED` (+1 more) | 3 / 8 |
| `libraries-profile-configuration` | 3 | none | `LIBRARIES.PROFILE.UPDATED` | 1 / 8 |

## Endpoint Inventory
| Sub-module | Method | Path |
|---|---|---|
| libraries-onboarding-setup | POST | `/api/v1/superadmin/libraries/onboarding/save` |
| libraries-onboarding-setup | GET | `/api/v1/superadmin/libraries/onboarding/:libraryId` |
| libraries-overview | POST | `/api/v1/superadmin/libraries/directory` |
| libraries-overview | PUT | `/api/v1/superadmin/libraries/directory/:id` |
| libraries-overview | PUT | `/api/v1/superadmin/libraries/directory/:id/status` |
| libraries-overview | PUT | `/api/v1/superadmin/libraries/directory/:id/settings` |
| libraries-overview | GET | `/api/v1/superadmin/libraries/directory/plans` |
| libraries-overview | GET | `/api/v1/superadmin/libraries/directory/:libraryId/organization` |
| libraries-overview | GET | `/api/v1/superadmin/libraries/directory` |
| libraries-profile-configuration | PATCH | `/api/v1/superadmin/libraries/profile` |
| libraries-profile-configuration | PUT | `/api/v1/superadmin/libraries/profile` |
| libraries-profile-configuration | GET | `/api/v1/superadmin/libraries/profile` |

## Edge Cases / AI Warnings
- Sub-modules `libraries-onboarding-setup`, `libraries-overview`, `libraries-profile-configuration` are siblings: they MUST NOT import each other; use domain events (Rule 0A.2 item 4, Gate 3).
- Do not add business files to `superadmin-libraries/` root; only the aggregator module, these master documents and the collection/dependencies files may live there (Rule 0G-D, Critical Structure Gate).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
