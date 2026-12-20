---
feature: "manager-members"
owner_role: "manager"
module_version: "1.1.0"
last_verified_date: "2026-12-21"
last_verified_commit: "WORKING_TREE"
documentation_status: "SYNCED_FROM_LIVE_SOURCE"
---

# Manager manager-members Domain Backend Feature Map

## Domain Purpose
manager-members is a Tier-3 aggregator (`manager-members.module.ts`) that imports 7 autonomous sub-module(s) and contains no business code of its own (Domain Quarantine, Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables | Registered Events | Unit / Integration tests |
|---|---|---|---|---|
| `members-alumni` | 4 | `admin_lockers`, `admin_members`, `admin_seats`, `admin_security_deposits`, `audit_logs`, `branches`, `manager_alumni_records`, `manager_seat_allocation_history`, `outbox_events` | `ADMIN.LOCKERS_MATRIX.UPDATED`, `ADMIN.MEMBERS_DIRECTORY.UPDATED`, `FINANCE.SECURITY_DEPOSIT.SETTLED` | 1 / 1 |
| `members-directory` | 7 | `admin_lockers`, `admin_members`, `admin_membership_plans`, `admin_seats`, `admin_security_deposits`, `admin_shifts`, `audit_logs`, `branches`, `libraries`, `manager_alumni_records`, `manager_seat_allocation_history`, `outbox_events` | `ADMIN.LOCKERS_MATRIX.UPDATED`, `ADMIN.MEMBERS_DIRECTORY.UPDATED`, `ADMIN.SEATS_MATRIX.STATUS_UPDATED`, `FINANCE.SECURITY_DEPOSIT.SETTLED` | 1 / 1 |
| `members-enquiries` | 8 | `admin_branch_settings`, `admin_enquiries`, `admin_enquiry_follow_ups`, `audit_logs`, `branches`, `libraries`, `outbox_events` | `MEMBER.ENQUIRY.CREATED`, `MEMBER.ENQUIRY.FOLLOW_UP_ADDED`, `MEMBER.ENQUIRY.STATUS_UPDATED` | 1 / 1 |
| `members-group-admission` | 5 | `admin_branch_settings`, `admin_lockers`, `admin_members`, `admin_membership_plans`, `admin_payments`, `admin_seats`, `admin_shifts`, `audit_logs`, `branches`, `libraries`, `manager_admission_groups`, `manager_member_subscriptions`, `manager_seat_allocation_history`, `outbox_events` | `ADMIN.LOCKERS_MATRIX.UPDATED`, `ADMIN.MEMBERS_DIRECTORY.CREATED`, `ADMIN.SEATS_MATRIX.SEAT_ALLOCATED`, `FINANCE.PAYMENT.CREATED` | 1 / 1 |
| `members-id-card-generator` | 5 | `admin_branch_settings`, `admin_lockers`, `admin_members`, `admin_membership_plans`, `admin_seats`, `admin_shifts`, `audit_logs`, `branches`, `libraries`, `manager_member_id_cards`, `manager_member_subscriptions`, `outbox_events` | `MEMBER.ID_CARD.GENERATED`, `MEMBER.ID_CARD.PRINTED` | 1 / 1 |
| `members-new-admission` | 4 | `admin_branch_settings`, `admin_coupons`, `admin_enquiries`, `admin_library_pricing_rules`, `admin_locker_policies`, `admin_lockers`, `admin_members`, `admin_membership_plans`, `admin_payments`, `admin_seats`, `admin_security_deposits`, `admin_shifts`, `audit_logs`, `branches`, `libraries`, `manager_member_subscriptions`, `manager_payment_promises`, `manager_seat_allocation_history`, `outbox_events` | `ADMIN.LOCKERS_MATRIX.UPDATED`, `ADMIN.MEMBERS_DIRECTORY.CREATED`, `ADMIN.SEATS_MATRIX.SEAT_ALLOCATED`, `FINANCE.PAYMENT.CREATED`, `FINANCE.SECURITY_DEPOSIT.CREATED`, `MEMBER.COUPON.UPDATED`, `MEMBER.ENQUIRY.STATUS_UPDATED` | 1 / 1 |
| `members-referral-bonus` | 6 | `admin_members`, `admin_referral_payout_vouchers`, `admin_referrals`, `admin_seats`, `audit_logs`, `branches`, `libraries`, `outbox_events` | `ADMIN.MEMBERS_DIRECTORY.UPDATED`, `FINANCE.REFERRAL.CREATED`, `FINANCE.REFERRAL.DELETED`, `FINANCE.REFERRAL.VOUCHER_ISSUED` | 1 / 1 |

## Endpoint Inventory
| Sub-module | Method | Path |
|---|---|---|
| members-alumni | POST | `/api/v1/manager/members/alumni` |
| members-alumni | DELETE | `/api/v1/manager/members/alumni/:id` |
| members-alumni | GET | `/api/v1/manager/members/alumni` |
| members-alumni | GET | `/api/v1/manager/members/alumni/active-members` |
| members-directory | PATCH | `/api/v1/manager/members/directory/:id/status` |
| members-directory | POST | `/api/v1/manager/members/directory/:id/graduate` |
| members-directory | PATCH | `/api/v1/manager/members/directory/:id` |
| members-directory | GET | `/api/v1/manager/members/directory` |
| members-directory | GET | `/api/v1/manager/members/directory/edit-options` |
| members-directory | GET | `/api/v1/manager/members/directory/export-csv` |
| members-directory | GET | `/api/v1/manager/members/directory/:id` |
| members-enquiries | POST | `/api/v1/manager/members/enquiries` |
| members-enquiries | POST | `/api/v1/manager/members/enquiries/:id/follow-ups` |
| members-enquiries | PATCH | `/api/v1/manager/members/enquiries/:id/status` |
| members-enquiries | POST | `/api/v1/manager/members/enquiries/bulk-delete` |
| members-enquiries | DELETE | `/api/v1/manager/members/enquiries/:id` |
| members-enquiries | GET | `/api/v1/manager/members/enquiries` |
| members-enquiries | GET | `/api/v1/manager/members/enquiries/branch-context` |
| members-enquiries | GET | `/api/v1/manager/members/enquiries/:id` |
| members-group-admission | POST | `/api/v1/manager/members/group-admission` |
| members-group-admission | GET | `/api/v1/manager/members/group-admission` |
| members-group-admission | GET | `/api/v1/manager/members/group-admission/branch-context` |
| members-group-admission | GET | `/api/v1/manager/members/group-admission/options` |
| members-group-admission | GET | `/api/v1/manager/members/group-admission/:id` |
| members-id-card-generator | POST | `/api/v1/manager/members/id-cards` |
| members-id-card-generator | PATCH | `/api/v1/manager/members/id-cards/:id/print` |
| members-id-card-generator | GET | `/api/v1/manager/members/id-cards` |
| members-id-card-generator | GET | `/api/v1/manager/members/id-cards/candidates` |
| members-id-card-generator | GET | `/api/v1/manager/members/id-cards/:id` |
| members-new-admission | POST | `/api/v1/manager/members/new-admission` |
| members-new-admission | GET | `/api/v1/manager/members/new-admission/branch-context` |
| members-new-admission | GET | `/api/v1/manager/members/new-admission/options` |
| members-new-admission | GET | `/api/v1/manager/members/new-admission/coupons/validate` |
| members-referral-bonus | POST | `/api/v1/manager/members/referral-bonus` |
| members-referral-bonus | PATCH | `/api/v1/manager/members/referral-bonus/:id/approve` |
| members-referral-bonus | DELETE | `/api/v1/manager/members/referral-bonus/:id` |
| members-referral-bonus | GET | `/api/v1/manager/members/referral-bonus` |
| members-referral-bonus | GET | `/api/v1/manager/members/referral-bonus/member-options` |
| members-referral-bonus | GET | `/api/v1/manager/members/referral-bonus/export-csv` |

## Edge Cases / AI Warnings
- Sub-modules (`members-alumni`, `members-directory`, `members-enquiries`, `members-group-admission`, `members-id-card-generator`, `members-new-admission`, `members-referral-bonus`) are siblings: they MUST NOT import each other; use registered domain events via `public.outbox_events` (Rule 0A.2 item 4, Gate 3).
- Do not add business files to `manager-members/` root; only the aggregator module, master documents, and collection/dependencies files may live there (Rule 0G-D).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
