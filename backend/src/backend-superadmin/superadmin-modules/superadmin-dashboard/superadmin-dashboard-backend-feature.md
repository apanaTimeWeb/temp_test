---
feature: "superadmin-dashboard"
owner_role: "superadmin"
module_version: "1.0.0"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
---

# Superadmin superadmin-dashboard Domain Backend Feature Map

## Domain Purpose
superadmin-dashboard is a Tier-3 aggregator (`superadmin-dashboard.module.ts`) that imports 1 autonomous sub-modules and contains no business code of its own (Domain Quarantine, Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables | Events | Real tests / scaffold tests |
|---|---|---|---|---|
| `dashboard-overview` | 1 | `libraries`, `branches`, `role_user_assignments`, `roles` (+5 more) | none | 1 / 6 |

## Endpoint Inventory
| Sub-module | Method | Path |
|---|---|---|
| dashboard-overview | GET | `/api/v1/superadmin/dashboard/overview` |

## Edge Cases / AI Warnings
- Sub-modules `dashboard-overview` are siblings: they MUST NOT import each other; use domain events (Rule 0A.2 item 4, Gate 3).
- Do not add business files to `superadmin-dashboard/` root; only the aggregator module, these master documents and the collection/dependencies files may live there (Rule 0G-D, Critical Structure Gate).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
