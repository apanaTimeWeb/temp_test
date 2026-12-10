---
feature: "admin-finance"
owner_role: "admin"
module_version: "1.0.0"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
---

# Admin admin-finance Domain Backend Feature Map

## Domain Purpose
admin-finance is a Tier-3 aggregator (`admin-finance.module.ts`) that imports 5 autonomous sub-modules and contains no business code of its own (Domain Quarantine, Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables | Events | Real tests / scaffold tests |
|---|---|---|---|---|
| `finance-auto-suspend` | 3 | `admin_auto_suspend_rules`, `admin_members` | none | 1 / 0 |
| `finance-payments` | 3 | `admin_payments`, `admin_members`, `admin_coupons`, `ledger_entries` | none | 1 / 0 |
| `finance-referrals` | 3 | `admin_referrals`, `ledger_entries`, `admin_referral_payout_vouchers` | none | 1 / 0 |
| `finance-refunds` | 3 | `admin_refunds`, `ledger_entries` | none | 1 / 0 |
| `finance-security-deposits` | 3 | `admin_security_deposits`, `admin_members`, `ledger_entries` | none | 1 / 0 |

## Endpoint Inventory
| Sub-module | Method | Path |
|---|---|---|
| finance-auto-suspend | PUT | `/api/v1/admin/finance/auto-suspend/rules` |
| finance-auto-suspend | POST | `/api/v1/admin/finance/auto-suspend/execute/:branchId` |
| finance-auto-suspend | GET | `/api/v1/admin/finance/auto-suspend/rules` |
| finance-payments | POST | `/api/v1/admin/finance/payments` |
| finance-payments | PATCH | `/api/v1/admin/finance/payments/:id/reverse` |
| finance-payments | GET | `/api/v1/admin/finance/payments` |
| finance-referrals | POST | `/api/v1/admin/finance/referrals` |
| finance-referrals | POST | `/api/v1/admin/finance/referrals/:id/vouchers` |
| finance-referrals | GET | `/api/v1/admin/finance/referrals` |
| finance-refunds | POST | `/api/v1/admin/finance/refunds` |
| finance-refunds | PATCH | `/api/v1/admin/finance/refunds/:id/status` |
| finance-refunds | GET | `/api/v1/admin/finance/refunds` |
| finance-security-deposits | POST | `/api/v1/admin/finance/security-deposits` |
| finance-security-deposits | PATCH | `/api/v1/admin/finance/security-deposits/:id/settle` |
| finance-security-deposits | GET | `/api/v1/admin/finance/security-deposits` |

## Edge Cases / AI Warnings
- Sub-modules `finance-auto-suspend`, `finance-payments`, `finance-referrals`, `finance-refunds`, `finance-security-deposits` are siblings: they MUST NOT import each other; use domain events (Rule 0A.2 item 4, Gate 3).
- Do not add business files to `admin-finance/` root; only the aggregator module, these master documents and the collection/dependencies files may live there (Rule 0G-D, Critical Structure Gate).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
