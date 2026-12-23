---
feature: "superadmin-subscriptions"
owner_role: "superadmin"
module_version: "1.0.0"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
---

# Superadmin superadmin-subscriptions Domain Backend Feature Map

## Domain Purpose
superadmin-subscriptions is a Tier-3 aggregator (`superadmin-subscriptions.module.ts`) that imports 1 autonomous sub-module (`subscriptions-overview`) and contains no business code of its own (Domain Quarantine, Rule 0A.2). *(Legacy duplicate `subscriptions-active-subscribers` merged into `subscriptions-overview` and removed.)*

## Sub-Module Inventory
| Sub-module | Routes | Tables | Events | Real tests / scaffold tests |
|---|---|---|---|---|
| `subscriptions-overview` | 11 | `superadmin_saas_subscriptions`, `libraries`, `superadmin_saas_plans`, `superadmin_subscriptions_overview_history` | `SUBSCRIPTIONS.SUBSCRIPTION.CREATED`, `SUBSCRIPTIONS.SUBSCRIPTION.UPDATED`, `SUBSCRIPTIONS.SUBSCRIPTION.ACTION_APPLIED`, `SUBSCRIPTIONS.SUBSCRIPTION.RENEWED`, `SUBSCRIPTIONS.SUBSCRIPTION.SUSPENDED`, `SUBSCRIPTIONS.SUBSCRIPTION.CANCELLED`, `SUBSCRIPTIONS.SUBSCRIPTION.WHATSAPP_DISPATCHED` | 2 / 8 |

## Endpoint Inventory
| Sub-module | Method | Path |
|---|---|---|
| subscriptions-overview | POST | `/api/v1/superadmin/subscriptions/overview` |
| subscriptions-overview | PATCH | `/api/v1/superadmin/subscriptions/overview/:subscriptionId` |
| subscriptions-overview | POST | `/api/v1/superadmin/subscriptions/overview/actions` |
| subscriptions-overview | POST | `/api/v1/superadmin/subscriptions/overview/whatsapp-dispatch` |
| subscriptions-overview | GET | `/api/v1/superadmin/subscriptions/overview` |
| subscriptions-overview | GET | `/api/v1/superadmin/subscriptions/overview/summary` |
| subscriptions-overview | GET | `/api/v1/superadmin/subscriptions/overview/plans` |
| subscriptions-overview | GET | `/api/v1/superadmin/subscriptions/overview/libraries` |
| subscriptions-overview | GET | `/api/v1/superadmin/subscriptions/overview/promotions/validate` |
| subscriptions-overview | GET | `/api/v1/superadmin/subscriptions/overview/:subscriptionId` |
| subscriptions-overview | GET | `/api/v1/superadmin/subscriptions/overview/:subscriptionId/history` |

## Edge Cases / AI Warnings
- Do not add business files to `superadmin-subscriptions/` root; only the aggregator module, these master documents and the collection/dependencies files may live there (Rule 0G-D, Critical Structure Gate).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
