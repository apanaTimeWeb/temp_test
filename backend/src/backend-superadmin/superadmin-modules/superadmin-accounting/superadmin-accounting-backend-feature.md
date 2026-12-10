---
feature: "superadmin-accounting"
owner_role: "superadmin"
module_version: "1.0.0"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
---

# Superadmin superadmin-accounting Domain Backend Feature Map

## Domain Purpose
superadmin-accounting is a Tier-3 aggregator (`superadmin-accounting.module.ts`) that imports 1 autonomous sub-modules and contains no business code of its own (Domain Quarantine, Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables | Events | Real tests / scaffold tests |
|---|---|---|---|---|
| `accounting-financial-ledger` | 1 | `libraries`, `superadmin_accounting_ledger_journals`, `superadmin_accounting_ledger_entries` | none | 2 / 0 |

## Endpoint Inventory
| Sub-module | Method | Path |
|---|---|---|
| accounting-financial-ledger | GET | `/api/v1/superadmin/accounting/financial-ledger/journals` |

## Edge Cases / AI Warnings
- Sub-modules `accounting-financial-ledger` are siblings: they MUST NOT import each other; use domain events (Rule 0A.2 item 4, Gate 3).
- Do not add business files to `superadmin-accounting/` root; only the aggregator module, these master documents and the collection/dependencies files may live there (Rule 0G-D, Critical Structure Gate).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
