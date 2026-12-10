---
feature: "superadmin-plans"
owner_role: "superadmin"
module_version: "1.0.0"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
---

# Superadmin superadmin-plans Domain Backend Feature Map

## Domain Purpose
superadmin-plans is a Tier-3 aggregator (`superadmin-plans.module.ts`) that imports 2 autonomous sub-modules and contains no business code of its own (Domain Quarantine, Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables | Events | Real tests / scaffold tests |
|---|---|---|---|---|
| `plans-pricing-catalog` | 4 | `superadmin_saas_plans`, `inserted`, `changed` | `PLANS.PLAN.CREATED`, `PLANS.PLAN.UPDATED`, `PLANS.PLAN.ARCHIVED`, `PLANS.PLAN.ACTIVATED` | 3 / 8 |
| `plans-promotions` | 4 | `superadmin_plans_promotion_redemptions`, `superadmin_saas_promotions`, `inserted`, `changed` | `PLANS.PROMOTION.CREATED`, `PLANS.PROMOTION.UPDATED`, `PLANS.PROMOTION.REDEEMED`, `PLANS.PROMOTION.EXPIRED` | 4 / 8 |

## Endpoint Inventory
| Sub-module | Method | Path |
|---|---|---|
| plans-pricing-catalog | POST | `/api/v1/superadmin/plans/catalog` |
| plans-pricing-catalog | PUT | `/api/v1/superadmin/plans/catalog/:id` |
| plans-pricing-catalog | GET | `/api/v1/superadmin/plans/catalog` |
| plans-pricing-catalog | GET | `/api/v1/superadmin/plans/catalog/:id` |
| plans-promotions | POST | `/api/v1/superadmin/plans/promotions` |
| plans-promotions | PUT | `/api/v1/superadmin/plans/promotions/:id` |
| plans-promotions | GET | `/api/v1/superadmin/plans/promotions` |
| plans-promotions | GET | `/api/v1/superadmin/plans/promotions/:id` |

## Edge Cases / AI Warnings
- Sub-modules `plans-pricing-catalog`, `plans-promotions` are siblings: they MUST NOT import each other; use domain events (Rule 0A.2 item 4, Gate 3).
- Do not add business files to `superadmin-plans/` root; only the aggregator module, these master documents and the collection/dependencies files may live there (Rule 0G-D, Critical Structure Gate).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
