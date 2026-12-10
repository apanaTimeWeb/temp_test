---
feature: "admin-members"
owner_role: "admin"
module_version: "1.0.0"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
---

# Admin admin-members Domain Backend Feature Map

## Domain Purpose
admin-members is a Tier-3 aggregator (`admin-members.module.ts`) that imports 5 autonomous sub-modules and contains no business code of its own (Domain Quarantine, Rule 0A.2).

## Sub-Module Inventory
| Sub-module | Routes | Tables | Events | Real tests / scaffold tests |
|---|---|---|---|---|
| `members-blacklist` | 3 | `admin_blacklist_entries`, `admin_members` | none | 1 / 0 |
| `members-coupons` | 4 | `admin_coupons` | none | 1 / 0 |
| `members-directory` | 5 | `admin_members`, `branches`, `admin_seats`, `admin_lockers` (+2 more) | none | 1 / 0 |
| `members-enquiries` | 5 | `admin_enquiries`, `admin_enquiry_follow_ups`, `branches` | none | 1 / 0 |
| `members-plans` | 4 | `admin_membership_plans` | `ADMIN.MEMBERS_PLANS.CREATED`, `ADMIN.MEMBERS_PLANS.UPDATED`, `ADMIN.MEMBERS_PLANS.DELETED` | 1 / 0 |

## Endpoint Inventory
| Sub-module | Method | Path |
|---|---|---|
| members-blacklist | POST | `/api/v1/admin/members/blacklist` |
| members-blacklist | PATCH | `/api/v1/admin/members/blacklist/:id/revoke` |
| members-blacklist | GET | `/api/v1/admin/members/blacklist` |
| members-coupons | POST | `/api/v1/admin/members/coupons` |
| members-coupons | PATCH | `/api/v1/admin/members/coupons/:id` |
| members-coupons | DELETE | `/api/v1/admin/members/coupons/:id` |
| members-coupons | GET | `/api/v1/admin/members/coupons` |
| members-directory | POST | `/api/v1/admin/members` |
| members-directory | PATCH | `/api/v1/admin/members/:id` |
| members-directory | DELETE | `/api/v1/admin/members/:id` |
| members-directory | GET | `/api/v1/admin/members` |
| members-directory | GET | `/api/v1/admin/members/:id` |
| members-enquiries | POST | `/api/v1/admin/crm` |
| members-enquiries | PATCH | `/api/v1/admin/crm/:id/status` |
| members-enquiries | POST | `/api/v1/admin/crm/:id/follow-ups` |
| members-enquiries | GET | `/api/v1/admin/crm` |
| members-enquiries | GET | `/api/v1/admin/crm/:id` |
| members-plans | POST | `/api/v1/admin/members/plans` |
| members-plans | PATCH | `/api/v1/admin/members/plans/:id` |
| members-plans | DELETE | `/api/v1/admin/members/plans/:id` |
| members-plans | GET | `/api/v1/admin/members/plans` |

## Edge Cases / AI Warnings
- Sub-modules `members-blacklist`, `members-coupons`, `members-directory`, `members-enquiries`, `members-plans` are siblings: they MUST NOT import each other; use domain events (Rule 0A.2 item 4, Gate 3).
- Do not add business files to `admin-members/` root; only the aggregator module, these master documents and the collection/dependencies files may live there (Rule 0G-D, Critical Structure Gate).
- Per-sub-module detail (22 sections) lives in each `{sub-module}-backend-feature.md`; update it in the same change as code (Documentation Freshness Rule).
