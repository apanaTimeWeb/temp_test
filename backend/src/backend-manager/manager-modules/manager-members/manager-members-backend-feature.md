---
feature: "manager-members"
owner_role: "manager"
module_version: "1.0.0"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
---

# Manager manager-members Domain Backend Feature Map

## Domain Purpose
manager-members is a Tier-3 aggregator (`manager-members.module.ts`) that imports 7 autonomous sub-modules and contains no business code of its own (Domain Quarantine, Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables | Events | Real tests / scaffold tests |
|---|---|---|---|---|
| `members-alumni` | 2 | `manager_alumni_records`, `admin_members`, `admin_seats`, `manager_seat_allocation_history` | `manager.members.alumni.recorded` | 1 / 0 |
| `members-directory` | 5 | `admin_members`, `admin_seats`, `admin_shifts`, `admin_lockers` | `manager.members.directory.status_updated`, `manager.members.directory.profile_updated` | 1 / 0 |
| `members-enquiries` | 5 | `admin_enquiries`, `admin_enquiry_follow_ups` | `manager.members.enquiries.created`, `manager.members.enquiries.follow_up_added`, `manager.members.enquiries.status_updated` | 1 / 0 |
| `members-group-admission` | 3 | `admin_membership_plans`, `admin_seats`, `manager_seat_allocation_history` | `manager.members.group_admission.created` | 1 / 0 |
| `members-id-card-generator` | 3 | `manager_member_id_cards`, `admin_members`, `admin_shifts`, `admin_seats` | `manager.members.id_card.generated`, `manager.members.id_card.printed` | 1 / 0 |
| `members-new-admission` | 2 | `admin_membership_plans`, `admin_shifts`, `admin_seats`, `admin_lockers` (+3 more) | `manager.members.new_admission.created` | 1 / 0 |
| `members-referral-bonus` | 4 | `admin_referral_payout_vouchers`, `admin_referrals`, `admin_members` | `manager.members.referral_bonus.created`, `manager.members.referral_bonus.approved` | 1 / 0 |

## Endpoint Inventory
| Sub-module | Method | Path |
|---|---|---|
| members-alumni | POST | `/api/v1/manager/members/alumni` |
| members-alumni | GET | `/api/v1/manager/members/alumni` |
| members-directory | PATCH | `/api/v1/manager/members/directory/:id/status` |
| members-directory | PATCH | `/api/v1/manager/members/directory/:id` |
| members-directory | GET | `/api/v1/manager/members/directory` |
| members-directory | GET | `/api/v1/manager/members/directory/export-csv` |
| members-directory | GET | `/api/v1/manager/members/directory/:id` |
| members-enquiries | POST | `/api/v1/manager/members/enquiries` |
| members-enquiries | POST | `/api/v1/manager/members/enquiries/:id/follow-ups` |
| members-enquiries | PATCH | `/api/v1/manager/members/enquiries/:id/status` |
| members-enquiries | GET | `/api/v1/manager/members/enquiries` |
| members-enquiries | GET | `/api/v1/manager/members/enquiries/:id` |
| members-group-admission | POST | `/api/v1/manager/members/group-admission` |
| members-group-admission | GET | `/api/v1/manager/members/group-admission` |
| members-group-admission | GET | `/api/v1/manager/members/group-admission/:id` |
| members-id-card-generator | POST | `/api/v1/manager/members/id-cards` |
| members-id-card-generator | PATCH | `/api/v1/manager/members/id-cards/:id/print` |
| members-id-card-generator | GET | `/api/v1/manager/members/id-cards` |
| members-new-admission | POST | `/api/v1/manager/members/new-admission` |
| members-new-admission | GET | `/api/v1/manager/members/new-admission/options` |
| members-referral-bonus | POST | `/api/v1/manager/members/referral-bonus` |
| members-referral-bonus | PATCH | `/api/v1/manager/members/referral-bonus/:id/approve` |
| members-referral-bonus | GET | `/api/v1/manager/members/referral-bonus` |
| members-referral-bonus | GET | `/api/v1/manager/members/referral-bonus/export-csv` |

## Edge Cases / AI Warnings
- Sub-modules `members-alumni`, `members-directory`, `members-enquiries`, `members-group-admission`, `members-id-card-generator`, `members-new-admission`, `members-referral-bonus` are siblings: they MUST NOT import each other; use domain events (Rule 0A.2 item 4, Gate 3).
- Do not add business files to `manager-members/` root; only the aggregator module, these master documents and the collection/dependencies files may live there (Rule 0G-D, Critical Structure Gate).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
