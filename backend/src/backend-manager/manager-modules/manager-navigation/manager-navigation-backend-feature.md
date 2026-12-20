---
feature: "manager-navigation"
owner_role: "manager"
module_version: "1.1.0"
last_verified_date: "2026-12-21"
last_verified_commit: "WORKING_TREE"
documentation_status: "SYNCED_FROM_LIVE_SOURCE"
---

# Manager manager-navigation Domain Backend Feature Map

## Domain Purpose
manager-navigation is a Tier-3 aggregator (`manager-navigation.module.ts`) that imports 1 autonomous sub-module(s) and contains no business code of its own (Domain Quarantine, Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables | Registered Events | Unit / Integration tests |
|---|---|---|---|---|
| `navigation-shell` | 4 | `admin_notifications`, `branches`, `libraries`, `users` | none | 1 / 0 |

## Endpoint Inventory
| Sub-module | Method | Path |
|---|---|---|
| navigation-shell | GET | `/api/v1/manager/navigation/notifications` |
| navigation-shell | PATCH | `/api/v1/manager/navigation/notifications/:id/read` |
| navigation-shell | POST | `/api/v1/manager/navigation/notifications/clear-all` |
| navigation-shell | GET | `/api/v1/manager/navigation/profile` |

## Edge Cases / AI Warnings
- Sub-modules (`navigation-shell`) are siblings: they MUST NOT import each other; use registered domain events via `public.outbox_events` (Rule 0A.2 item 4, Gate 3).
- Do not add business files to `manager-navigation/` root; only the aggregator module, master documents, and collection/dependencies files may live there (Rule 0G-D).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
