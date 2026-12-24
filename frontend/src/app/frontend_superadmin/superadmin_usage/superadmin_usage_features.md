---
feature: "superadmin_usage"
owner_role: "superadmin"
module_version: 2
api_contract_source: "verified-live-source"
last_verified_date: "2026-12-24"
last_verified_commit: "WORKING_TREE"
documentation_status: "current"
portability_score: "8/8"
---

# SuperAdmin Usage & Limit Monitoring — Domain Architecture Map

## 1. Scope and System Context
The SuperAdmin Usage domain (`src/app/frontend_superadmin/superadmin_usage/`) provides multi-tenant live resource consumption tracking against SaaS plan quotas across all registered library accounts.

### Active Sub-Module (Tier 3 -> Tier 4)
- `usage_overview/` — Live PostgreSQL counts vs plan limits for enforced resources (`Branches`, `Members`, `Staff`, `Seats`, `Lockers`) plus `Admins` (live count, unenforced) and honest plan-quota-only display for unmetered resources (`Storage`, `Files`, `SMS`, `WhatsApp`, `Email`, `Exports`, `Backups`, `Audit Events (30d)`). Includes working category tab column filtering, dynamic plan tier dropdown, and detail inspection modal.

## 2. Quota Enforcement Matrix
| Resource | Source | Enforcement |
|---|---|---|
| Branches | `public.branches` | Hard-stop via `CoreQuotaPolicyService` (`BRANCHES`) |
| Members | `public.admin_members` | Hard-stop via `CoreQuotaPolicyService` (`MEMBERS`) |
| Staff | `public.admin_staff` | Hard-stop via `CoreQuotaPolicyService` (`STAFF`) |
| Seats | `public.admin_seats` | Hard-stop via `CoreQuotaPolicyService` (`SEATS`) |
| Lockers | `public.admin_lockers` | Hard-stop via `CoreQuotaPolicyService` (`LOCKERS`) |
| Admins | `public.role_user_assignments` | Live count shown; creation guard not yet wired |
| Storage, Files, SMS, WhatsApp, Email, Exports, Backups, HTTP APIs | Plan quotas | Displayed honestly as `Plan quota only — not metered yet` |

## 3. Plan Upgrade & Retirement Note
- `usage_quota_requests` was cleanly retired on `2026-12-24` (redirects to `/superadmin/superadmin_usage/usage_overview`). Plan upgrades are executed directly via `superadmin_subscriptions/subscriptions_overview` and `superadmin_plans/plans_pricing_catalog`.
