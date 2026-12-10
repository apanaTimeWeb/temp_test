---
feature: "superadmin-features"
owner_role: "superadmin"
module_version: "1.0.0"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
---

# Superadmin superadmin-features Domain Backend Feature Map

## Domain Purpose
superadmin-features is a Tier-3 aggregator (`superadmin-features.module.ts`) that imports 2 autonomous sub-modules and contains no business code of its own (Domain Quarantine, Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables | Events | Real tests / scaffold tests |
|---|---|---|---|---|
| `features-overview` | 4 | `superadmin_features_overview_records`, `libraries`, `superadmin_saas_subscriptions`, `superadmin_saas_plans` (+4 more) | `FEATURES.PLATFORM_DEFAULT.TOGGLED`, `FEATURES.PLAN_ENTITLEMENT.UPDATED` | 7 / 8 |
| `features-tenant-overrides` | 3 | `superadmin_features_tenant_overrides_records` | none | 2 / 2 |

## Endpoint Inventory
| Sub-module | Method | Path |
|---|---|---|
| features-overview | POST | `/api/v1/superadmin/features/overview/toggle` |
| features-overview | PUT | `/api/v1/superadmin/features/overview/plan-entitlements` |
| features-overview | POST | `/api/v1/superadmin/features/overview/simulate-guard` |
| features-overview | GET | `/api/v1/superadmin/features/overview` |
| features-tenant-overrides | POST | `/api/v1/superadmin/features/tenant-overrides` |
| features-tenant-overrides | DELETE | `/api/v1/superadmin/features/tenant-overrides/:overrideId` |
| features-tenant-overrides | GET | `/api/v1/superadmin/features/tenant-overrides` |

## Edge Cases / AI Warnings
- Sub-modules `features-overview`, `features-tenant-overrides` are siblings: they MUST NOT import each other; use domain events (Rule 0A.2 item 4, Gate 3).
- Do not add business files to `superadmin-features/` root; only the aggregator module, these master documents and the collection/dependencies files may live there (Rule 0G-D, Critical Structure Gate).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
