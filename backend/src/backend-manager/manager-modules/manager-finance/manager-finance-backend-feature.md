---
feature: "manager-finance"
owner_role: "manager"
module_version: "1.0.0"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
---

# Manager manager-finance Domain Backend Feature Map

## Domain Purpose
manager-finance is a Tier-3 aggregator (`manager-finance.module.ts`) that imports 8 autonomous sub-modules and contains no business code of its own (Domain Quarantine, Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables | Events | Real tests / scaffold tests |
|---|---|---|---|---|
| `finance-auto-suspend` | 4 | `admin_members`, `admin_seats`, `admin_auto_suspend_rules`, `manager_seat_allocation_history` | `manager.finance.auto_suspend.suspended`, `manager.finance.auto_suspend.reinstated` | 1 / 0 |
| `finance-collect-fee` | 4 | `admin_members`, `admin_membership_plans`, `admin_payments`, `manager_member_subscriptions` | none | 1 / 0 |
| `finance-fines-payments` | 4 | `manager_fines`, `admin_members`, `admin_payments` | `manager.finance.fines.waived`, `manager.finance.fines.collected` | 1 / 0 |
| `finance-payment-promises` | 5 | `manager_payment_promises`, `admin_members`, `admin_payments` | `manager.finance.payment_promises.created`, `manager.finance.payment_promises.updated`, `manager.finance.payment_promises.marked_paid` | 1 / 0 |
| `finance-renewals` | 4 | `admin_members`, `admin_membership_plans`, `admin_shifts`, `admin_seats` (+3 more) | `manager.finance.renewals.renewed`, `manager.finance.renewals.reminder_sent` | 1 / 0 |
| `finance-security-deposits` | 4 | `admin_security_deposits`, `admin_members`, `admin_refunds` | `manager.finance.security_deposits.refunded`, `manager.finance.security_deposits.deducted` | 1 / 0 |
| `finance-subscriptions` | 4 | `manager_member_subscriptions`, `admin_members`, `admin_membership_plans`, `admin_shifts` | `manager.finance.subscriptions.cancelled` | 1 / 0 |
| `finance-trust-scores` | 3 | `manager_member_trust_scores`, `admin_members` | none | 1 / 0 |

## Endpoint Inventory
| Sub-module | Method | Path |
|---|---|---|
| finance-auto-suspend | POST | `/api/v1/manager/finance/auto-suspend/:id/suspend` |
| finance-auto-suspend | POST | `/api/v1/manager/finance/auto-suspend/:id/reinstate` |
| finance-auto-suspend | GET | `/api/v1/manager/finance/auto-suspend` |
| finance-auto-suspend | GET | `/api/v1/manager/finance/auto-suspend/export-csv` |
| finance-collect-fee | POST | `/api/v1/manager/finance/collect-fee` |
| finance-collect-fee | GET | `/api/v1/manager/finance/collect-fee/lookup` |
| finance-collect-fee | GET | `/api/v1/manager/finance/collect-fee/student/:studentId/plan` |
| finance-collect-fee | GET | `/api/v1/manager/finance/collect-fee/payment-modes` |
| finance-fines-payments | PATCH | `/api/v1/manager/finance/fines-payments/:id/waive` |
| finance-fines-payments | POST | `/api/v1/manager/finance/fines-payments/:id/collect` |
| finance-fines-payments | GET | `/api/v1/manager/finance/fines-payments` |
| finance-fines-payments | GET | `/api/v1/manager/finance/fines-payments/export-csv` |
| finance-payment-promises | POST | `/api/v1/manager/finance/payment-promises` |
| finance-payment-promises | PATCH | `/api/v1/manager/finance/payment-promises/:id` |
| finance-payment-promises | POST | `/api/v1/manager/finance/payment-promises/:id/mark-paid` |
| finance-payment-promises | GET | `/api/v1/manager/finance/payment-promises` |
| finance-payment-promises | GET | `/api/v1/manager/finance/payment-promises/export-csv` |
| finance-renewals | POST | `/api/v1/manager/finance/renewals/:id/renew` |
| finance-renewals | POST | `/api/v1/manager/finance/renewals/:id/reminder` |
| finance-renewals | GET | `/api/v1/manager/finance/renewals` |
| finance-renewals | GET | `/api/v1/manager/finance/renewals/export-csv` |
| finance-security-deposits | POST | `/api/v1/manager/finance/security-deposits/:id/deduct` |
| finance-security-deposits | POST | `/api/v1/manager/finance/security-deposits/:id/refund` |
| finance-security-deposits | GET | `/api/v1/manager/finance/security-deposits` |
| finance-security-deposits | GET | `/api/v1/manager/finance/security-deposits/export-csv` |
| finance-subscriptions | PATCH | `/api/v1/manager/finance/subscriptions/:id/cancel` |
| finance-subscriptions | GET | `/api/v1/manager/finance/subscriptions` |
| finance-subscriptions | GET | `/api/v1/manager/finance/subscriptions/export-csv` |
| finance-subscriptions | GET | `/api/v1/manager/finance/subscriptions/:id` |
| finance-trust-scores | GET | `/api/v1/manager/finance/trust-scores` |
| finance-trust-scores | GET | `/api/v1/manager/finance/trust-scores/export-csv` |
| finance-trust-scores | GET | `/api/v1/manager/finance/trust-scores/:smartId` |

## Edge Cases / AI Warnings
- Sub-modules `finance-auto-suspend`, `finance-collect-fee`, `finance-fines-payments`, `finance-payment-promises`, `finance-renewals`, `finance-security-deposits`, `finance-subscriptions`, `finance-trust-scores` are siblings: they MUST NOT import each other; use domain events (Rule 0A.2 item 4, Gate 3).
- Do not add business files to `manager-finance/` root; only the aggregator module, these master documents and the collection/dependencies files may live there (Rule 0G-D, Critical Structure Gate).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
