---
feature: "superadmin-messaging-wallets"
owner_role: "superadmin"
module_version: "1.0.0"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
---

# Superadmin superadmin-messaging-wallets Domain Backend Feature Map

## Domain Purpose
superadmin-messaging-wallets is a Tier-3 aggregator (`superadmin-messaging-wallets.module.ts`) that imports 1 autonomous sub-modules and contains no business code of its own (Domain Quarantine, Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables | Events | Real tests / scaffold tests |
|---|---|---|---|---|
| `messaging-wallets-credit-overview` | 1 | none | none | 0 / 2 |

## Endpoint Inventory
| Sub-module | Method | Path |
|---|---|---|
| messaging-wallets-credit-overview | GET | `/api/v1/superadmin/messaging-wallets/credit-overview` |

## Edge Cases / AI Warnings
- Sub-modules `messaging-wallets-credit-overview` are siblings: they MUST NOT import each other; use domain events (Rule 0A.2 item 4, Gate 3).
- Do not add business files to `superadmin-messaging-wallets/` root; only the aggregator module, these master documents and the collection/dependencies files may live there (Rule 0G-D, Critical Structure Gate).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
