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
superadmin-subscriptions is a Tier-3 aggregator (`superadmin-subscriptions.module.ts`) that imports 2 autonomous sub-modules and contains no business code of its own (Domain Quarantine, Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables | Events | Real tests / scaffold tests |
|---|---|---|---|---|
| `subscriptions-active-subscribers` | 2 | none | none | 1 / 6 |
| `subscriptions-overview` | 7 | `superadmin_saas_subscriptions`, `libraries`, `superadmin_saas_plans`, `superadmin_subscriptions_overview_records` (+2 more) | `SUBSCRIPTIONS.SUBSCRIPTION.CREATED`, `SUBSCRIPTIONS.SUBSCRIPTION.UPDATED`, `SUBSCRIPTIONS.SUBSCRIPTION.ACTION_APPLIED`, `SUBSCRIPTIONS.SUBSCRIPTION.RENEWED` (+2 more) | 1 / 8 |

## Endpoint Inventory
| Sub-module | Method | Path |
|---|---|---|
| subscriptions-active-subscribers | POST | `/api/v1/superadmin/subscriptions/active-subscribers/whatsapp-dispatch` |
| subscriptions-active-subscribers | GET | `/api/v1/superadmin/subscriptions/active-subscribers` |
| subscriptions-overview | POST | `/api/v1/superadmin/subscriptions/overview` |
| subscriptions-overview | PATCH | `/api/v1/superadmin/subscriptions/overview/:subscriptionId` |
| subscriptions-overview | POST | `/api/v1/superadmin/subscriptions/overview/actions` |
| subscriptions-overview | GET | `/api/v1/superadmin/subscriptions/overview` |
| subscriptions-overview | GET | `/api/v1/superadmin/subscriptions/overview/summary` |
| subscriptions-overview | GET | `/api/v1/superadmin/subscriptions/overview/:subscriptionId` |
| subscriptions-overview | GET | `/api/v1/superadmin/subscriptions/overview/:subscriptionId/history` |

## Edge Cases / AI Warnings
- Sub-modules `subscriptions-active-subscribers`, `subscriptions-overview` are siblings: they MUST NOT import each other; use domain events (Rule 0A.2 item 4, Gate 3).
- Do not add business files to `superadmin-subscriptions/` root; only the aggregator module, these master documents and the collection/dependencies files may live there (Rule 0G-D, Critical Structure Gate).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
