---
feature: "manager-finance"
owner_role: "manager"
module_version: "1.1.0"
last_verified_date: "2026-12-21"
last_verified_commit: "WORKING_TREE"
documentation_status: "SYNCED_FROM_LIVE_SOURCE"
---

# Manager manager-finance Domain Backend Feature Map

## Domain Purpose
manager-finance is a Tier-3 aggregator (`manager-finance.module.ts`) that imports 8 autonomous sub-module(s) and contains no business code of its own (Domain Quarantine, Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables | Registered Events | Unit / Integration tests |
|---|---|---|---|---|
| `finance-auto-suspend` | 4 | `admin_auto_suspend_rules`, `admin_members`, `admin_payments`, `admin_seats`, `admin_shifts`, `audit_logs`, `branches`, `libraries`, `manager_seat_allocation_history`, `outbox_events` | `FINANCE.AUTO_SUSPEND.EXECUTED`, `FINANCE.AUTO_SUSPEND.MEMBER_RESTORED` | 1 / 1 |
| `finance-collect-fee` | 5 | `admin_coupons`, `admin_members`, `admin_membership_plans`, `admin_payments`, `admin_seats`, `admin_shifts`, `audit_logs`, `branches`, `libraries`, `manager_member_subscriptions`, `outbox_events` | `FINANCE.PAYMENT.CREATED` | 1 / 1 |
| `finance-fines-payments` | 4 | `admin_members`, `admin_membership_plans`, `admin_payments`, `audit_logs`, `branches`, `libraries`, `manager_fines`, `outbox_events` | `FINANCE.PAYMENT.CREATED` | 1 / 1 |
| `finance-payment-promises` | 6 | `admin_members`, `admin_payments`, `admin_seats`, `audit_logs`, `branches`, `libraries`, `manager_payment_promises`, `outbox_events` | `FINANCE.PAYMENT.CREATED` | 1 / 1 |
| `finance-renewals` | 6 | `admin_members`, `admin_membership_plans`, `admin_notifications`, `admin_payments`, `admin_seats`, `admin_shifts`, `audit_logs`, `branches`, `libraries`, `manager_member_subscriptions`, `outbox_events` | `COMMUNICATION.NOTIFICATION.CREATED`, `FINANCE.PAYMENT.CREATED`, `SUBSCRIPTIONS.SUBSCRIPTION.RENEWED` | 1 / 1 |
| `finance-security-deposits` | 4 | `admin_members`, `admin_refunds`, `admin_security_deposits`, `audit_logs`, `branches`, `libraries`, `outbox_events` | `FINANCE.REFUND.CREATED`, `FINANCE.SECURITY_DEPOSIT.SETTLED` | 1 / 1 |
| `finance-subscriptions` | 6 | `admin_members`, `admin_membership_plans`, `admin_payments`, `admin_shifts`, `audit_logs`, `branches`, `libraries`, `manager_member_subscriptions`, `outbox_events` | `FINANCE.PAYMENT.CREATED`, `SUBSCRIPTIONS.SUBSCRIPTION.CANCELLED`, `SUBSCRIPTIONS.SUBSCRIPTION.RENEWED`, `SUBSCRIPTIONS.SUBSCRIPTION.UPDATED` | 1 / 1 |
| `finance-trust-scores` | 3 | `admin_members`, `admin_shifts`, `branches`, `libraries`, `manager_member_trust_scores` | none | 1 / 1 |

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
| finance-collect-fee | GET | `/api/v1/manager/finance/collect-fee/coupons/validate` |
| finance-fines-payments | PATCH | `/api/v1/manager/finance/fines-payments/:id/waive` |
| finance-fines-payments | POST | `/api/v1/manager/finance/fines-payments/:id/collect` |
| finance-fines-payments | GET | `/api/v1/manager/finance/fines-payments` |
| finance-fines-payments | GET | `/api/v1/manager/finance/fines-payments/export-csv` |
| finance-payment-promises | POST | `/api/v1/manager/finance/payment-promises` |
| finance-payment-promises | PATCH | `/api/v1/manager/finance/payment-promises/:id` |
| finance-payment-promises | POST | `/api/v1/manager/finance/payment-promises/:id/mark-paid` |
| finance-payment-promises | GET | `/api/v1/manager/finance/payment-promises` |
| finance-payment-promises | GET | `/api/v1/manager/finance/payment-promises/members` |
| finance-payment-promises | GET | `/api/v1/manager/finance/payment-promises/export-csv` |
| finance-renewals | POST | `/api/v1/manager/finance/renewals/:id/renew` |
| finance-renewals | POST | `/api/v1/manager/finance/renewals/release-seats/auto` |
| finance-renewals | POST | `/api/v1/manager/finance/renewals/:id/release-seat` |
| finance-renewals | POST | `/api/v1/manager/finance/renewals/:id/reminder` |
| finance-renewals | GET | `/api/v1/manager/finance/renewals` |
| finance-renewals | GET | `/api/v1/manager/finance/renewals/export-csv` |
| finance-security-deposits | POST | `/api/v1/manager/finance/security-deposits/:id/deduct` |
| finance-security-deposits | POST | `/api/v1/manager/finance/security-deposits/:id/refund` |
| finance-security-deposits | GET | `/api/v1/manager/finance/security-deposits` |
| finance-security-deposits | GET | `/api/v1/manager/finance/security-deposits/export-csv` |
| finance-subscriptions | PATCH | `/api/v1/manager/finance/subscriptions/:id/cancel` |
| finance-subscriptions | POST | `/api/v1/manager/finance/subscriptions/:id/renew` |
| finance-subscriptions | POST | `/api/v1/manager/finance/subscriptions/:id/upgrade` |
| finance-subscriptions | GET | `/api/v1/manager/finance/subscriptions` |
| finance-subscriptions | GET | `/api/v1/manager/finance/subscriptions/export-csv` |
| finance-subscriptions | GET | `/api/v1/manager/finance/subscriptions/:id` |
| finance-trust-scores | GET | `/api/v1/manager/finance/trust-scores` |
| finance-trust-scores | GET | `/api/v1/manager/finance/trust-scores/export-csv` |
| finance-trust-scores | GET | `/api/v1/manager/finance/trust-scores/:smartId` |

## Edge Cases / AI Warnings
- Sub-modules (`finance-auto-suspend`, `finance-collect-fee`, `finance-fines-payments`, `finance-payment-promises`, `finance-renewals`, `finance-security-deposits`, `finance-subscriptions`, `finance-trust-scores`) are siblings: they MUST NOT import each other; use registered domain events via `public.outbox_events` (Rule 0A.2 item 4, Gate 3).
- Do not add business files to `manager-finance/` root; only the aggregator module, master documents, and collection/dependencies files may live there (Rule 0G-D).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
