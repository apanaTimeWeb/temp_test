---
feature: "superadmin-integrations"
owner_role: "superadmin"
module_version: "1.0.0"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
---

# Superadmin superadmin-integrations Domain Backend Feature Map

## Domain Purpose
superadmin-integrations is a Tier-3 aggregator (`superadmin-integrations.module.ts`) that imports 3 autonomous sub-modules and contains no business code of its own (Domain Quarantine, Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables | Events | Real tests / scaffold tests |
|---|---|---|---|---|
| `integrations-logs` | 2 | none | none | 1 / 6 |
| `integrations-overview` | 2 | none | none | 1 / 6 |
| `integrations-providers` | 6 | `superadmin_integrations_providers_records` | none | 2 / 9 |

## Endpoint Inventory
| Sub-module | Method | Path |
|---|---|---|
| integrations-logs | GET | `/api/v1/superadmin/integrations/logs` |
| integrations-logs | GET | `/api/v1/superadmin/integrations/logs/:logId` |
| integrations-overview | GET | `/api/v1/superadmin/integrations/overview` |
| integrations-overview | GET | `/api/v1/superadmin/integrations/overview/summary` |
| integrations-providers | PUT | `/api/v1/superadmin/integrations/providers` |
| integrations-providers | PUT | `/api/v1/superadmin/integrations/providers/:id` |
| integrations-providers | PATCH | `/api/v1/superadmin/integrations/providers/:id` |
| integrations-providers | POST | `/api/v1/superadmin/integrations/providers/:id/test` |
| integrations-providers | PATCH | `/api/v1/superadmin/integrations/providers/:id/toggle` |
| integrations-providers | GET | `/api/v1/superadmin/integrations/providers` |

## Edge Cases / AI Warnings
- Sub-modules `integrations-logs`, `integrations-overview`, `integrations-providers` are siblings: they MUST NOT import each other; use domain events (Rule 0A.2 item 4, Gate 3).
- Do not add business files to `superadmin-integrations/` root; only the aggregator module, these master documents and the collection/dependencies files may live there (Rule 0G-D, Critical Structure Gate).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
