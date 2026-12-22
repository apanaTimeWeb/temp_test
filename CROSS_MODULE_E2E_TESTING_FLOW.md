# Cross-Module End-to-End Testing Flow (`Superadmin ↔ Admin ↔ Manager`)

> **Purpose:** Single, chronological, baton-relay **cross-module testing playbook** verifying that every record created, updated, approved, rejected, suspended, locked, or soft-deleted in one portal/module **propagates accurately with exact field-by-field parity** to every consuming portal/module across PostgreSQL, APIs, UI, `public.audit_logs`, and `public.outbox_events`.
>
> **⛔ MANDATORY EXECUTION POLICY (ZERO OPTIONAL CHAINS — DO NOT STOP EARLY):**
> - **Run Order:** Execute **last**, after [SUPERADMIN_E2E_TESTING_FLOW.md](file:///c:/Users/satya/Desktop/PojectsToWork/temp_test/SUPERADMIN_E2E_TESTING_FLOW.md), [ADMIN_E2E_TESTING_FLOW.md](file:///c:/Users/satya/Desktop/PojectsToWork/temp_test/ADMIN_E2E_TESTING_FLOW.md), and [MANAGER_E2E_TESTING_FLOW.md](file:///c:/Users/satya/Desktop/PojectsToWork/temp_test/MANAGER_E2E_TESTING_FLOW.md) each pass standalone E2E.
> - **ALL Chains `1 → 9` Are STRICTLY MANDATORY (NON-OPTIONAL):** Never skip heavy write/race chains (`Chain 2.4` 3-hop MFA, `Chain 4` full Member Admission → Fine → Renewal → Alumni, `Chain 5.2–5.9` fine-reversal / settlement / Wi-Fi QR `no-store`, `Chain 6.1` `SA→AD→MA` notice sync + delete cascade, `Chain 6.4/6.5` `MA→AD→SA` 3-hop ticket, `Chain 7.5` Library B suspend/delete ripple, `Chain 8.4/8.5` `max_uses=1` coupon & last-seat `FOR UPDATE` races).
> - **NO-EARLY-STOP / AUTO-CONTINUE LAW:** NEVER stop after fast API spot-checks and wait for the user to ask *"kuch miss hua?"* or *"complete?"*. Execute **both** real Chrome UI relays **AND** live API/DB checks continuously in ONE pass (`Chain 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8 → 9`), fix every bug found in source, rebuild/restart, and re-verify live immediately.
> - **Mandatory Pre-Signoff Regression Lessons (Added `2026-12-22`):**
>   1. **Full-Repo SQL `$1..$N` Param-Mismatch Scan:** Always scan all `backend/src/**/*.ts` `.query()` calls to ensure placeholder counts match parameter arrays (catches silent `500` crashes like the 8 `public.ledger_entries` missing-`$7` bugs caught on `Chain 8.5`!).
>   2. **Live Money-Flow UI Submit Checks:** Must actually click/validate money & approval UIs in Chrome (`MA` `members_new_admission`, `finance_collect_fee`, `finance_renewals`, `accounts_expenses`; `AD` `finance_payments`, `accounts_daily_settlement`, `accounts_expenses`; `SA` `communication_notices` create + delete cascade) — API checks alone NEVER substitute for live UI verification.
>   3. **File Upload & CSV Checks:** Verify all `13/13` `<input type="file">` controls reject 0-byte, `.exe`, spoofed magic-bytes & dangerous double-extensions (`shell.php.csv`), and verify CSV/Excel formula-injection neutralization (`=`, `+`, `-`, `@`).
> - **ZERO-OMISSION SELF-AUDIT GATE (BEFORE REPORTING DONE):** Before saying "complete", cross-check every single row of `Chain 1–9` yourself with exact live evidence (`HTTP` status + UI visibility + PostgreSQL row + `ledger_entries` delta + cleanup). If ANY row is unexecuted, **execute it BEFORE replying**.
> - **Only 2 Deferred Exceptions (Report Once at the End):** Skip **ONLY** (1) **OTP / Forgot / Reset Password / email flows** (SMTP not configured) and (2) **`REDIS_ENABLED=true` outbox worker drain** (`REDIS_ENABLED=false` locally). List them once at the very end under `Deferred (Pending External Infra)`.
>
> **Companion Single-Portal Playbooks (Keep Intact — Do NOT Replace):**
> - [SUPERADMIN_E2E_TESTING_FLOW.md](file:///c:/Users/satya/Desktop/PojectsToWork/temp_test/SUPERADMIN_E2E_TESTING_FLOW.md) — deep Superadmin-only functional + edge cases
> - [ADMIN_E2E_TESTING_FLOW.md](file:///c:/Users/satya/Desktop/PojectsToWork/temp_test/ADMIN_E2E_TESTING_FLOW.md) — deep Admin-only functional + edge cases
> - [MANAGER_E2E_TESTING_FLOW.md](file:///c:/Users/satya/Desktop/PojectsToWork/temp_test/MANAGER_E2E_TESTING_FLOW.md) — deep Manager-only functional + edge cases
>
> **Explicitly OUT OF SCOPE (`DEFERRED — Email Setup Pending`):**
> - `public_auth` email-dependent flows (`Auth ↔ All 3 Portals` signup verification, forgot-password email link/OTP, email-driven reset-password, welcome email delivery) are **excluded** from this run because email transport is not configured yet.
> - Only direct credential sign-in using already-provisioned/seeded accounts (in-portal Admin/Superadmin password provisioning or reset without email) is assumed as a prerequisite to open each portal.
>
> **Verified URL Prefix Baseline:**
> - **Superadmin:** `/superadmin/...` (`0` `/frontend_superadmin/` strings)
> - **Admin:** `/admin/...` (`0` `/frontend_admin/` strings)
> - **Manager:** Both `/manager/...` and `/frontend_manager/...` resolve via `next.config.mjs`, **but all `37` Manager `url_config.ts` files & domain redirects currently land on `/frontend_manager/...`**.

---

## Pre-Flight & Execution Laws (Mandatory Before Chain 1)

1. **4-Layer Cross-Module Proof (Enforced on Every Step):**
   - **Layer 1 — Source UI + HTTP:** Producer action returns expected `2xx` (`POST 201` / `PATCH 200` / `DELETE 200`) with zero `[role="alert"]`, error toasts, or console errors.
   - **Layer 2 — Target UI After Hard Reload (`F5`):** Consumer portal/module displays **exact field-by-field parity** (never just "a row appeared" — check name, phone, email, timezone, currency, GST, `planId`, `branchId`, `max_uses`, `used_count`, minor-unit INR amounts, and status enum!).
   - **Layer 3 — Shared PostgreSQL State:** Confirm exact row in the shared `public.*` table (not client RAM, MSW mock, or `@/lib/browserStorage`).
   - **Layer 4 — Audit & Outbox Trace:** Critical writes insert real `actor_id` in `public.audit_logs` and registered `event_type` in `public.outbox_events` (`backend/src/core/event-registry.constants.ts`).
2. **Test Data Protection Policy (`XM-PRIMARY-*` vs `XM-SCRATCH-*`):**
   - Prefix long-lived chain records **`XM-PRIMARY-*`** (never delete them until Chain 7 finishes, or downstream chains break!).
   - Always create separate **`XM-SCRATCH-*`** records before testing any destructive action (delete, deactivate, reject, close, blacklist, cancel).
3. **Browser Isolation for 3 Simultaneous Portals:**
   - Open Superadmin, Admin, and Manager in one browser (isolated `localStorage` keys: `auth_token_superadmin`, `auth_token_admin`, `auth_token_manager`) OR 3 browser profiles so you can trigger Producer → immediately `F5` Consumer.
4. **Database & Runtime Safety:**
   - Use an **isolated disposable PostgreSQL DB** synced via `db:migrate` (`177` `.ts/.sql` migration files inside `*migrations*` folders across `backend/src`; check applied count via `db:migrate:list`; `run-master-migrations.ts` supports both `DB_USERNAME` and legacy `DB_USER`).
   - **`REDIS_ENABLED=false` local baseline:** DB sync tests work without Redis, but **outbox `XADD` draining & cross-node `SETNX` idempotency lease** require **Redis `5.0+` / `7+`** (legacy Windows Redis `3.0.504` throws `ERR unknown command 'XADD'`).
   - All live DB/browser/API steps below are currently **`DEFERRED_TO_HOST_RUNTIME`** until executed on the target runtime.
5. **Dual-Tenant & Dual-Branch Setup (for Negative Isolation in Chain 8):**
   - Provision **Library A** (`XM-PRIMARY-LIB-A`, **Branch A1** `Main Campus` + **Branch A2** `North Wing`) and **Library B** (`XM-SCRATCH-LIB-B`, **Branch B1** `Other Tenant`) with separate Admin and Manager logins.

---

## Execution Map (Strict Chronological Baton Relay)

```text
Chain 1: SA Plans + Library + Subscription + Branch  ──▶ Admin Profile, Subscription & Branches
Chain 2: SA/AD Users + Staff + Lock + 2FA Reset MFA  ──▶ Admin Staff Directory ◀──▶ Manager Access
Chain 3: AD Floor, Pricing, Lockers, Coupons, Rules  ──▶ Manager Dropdowns, Pricing & Validation
Chain 4: Manager Intra-Portal Desk Lifecycle         ──▶ 7 Shared manager_* + admin_* Tables
Chain 5: Manager ──▶ Admin Reverse Sync & Approvals  ──▶ Settlement, Expense, Deposit, Complaint, Wi-Fi
Chain 6: Notices, Notifications & Support Tickets    ──▶ 2-Hop / 3-Hop (incl. Verified Gaps!)
Chain 7: Bidirectional Edit / Suspend / Delete       ──▶ Full Reverse Ripple Across All 3 Portals
Chain 8: Cross-Tenant, Cross-Branch, RBAC & Races    ──▶ Zero-Leak + Quota/Flag Gap Probes
Chain 9: Audit Logs, Outbox Events & ?format=rag     ──▶ Exact Event Registry & PII Redaction
```

---

## Chain 1: `Superadmin → Admin` Platform Foundation (Plans, Library, Subscription, Branches)

> **Why first:** Every Admin and Manager record belongs to a `library_id` + `branch_id` provisioned by Superadmin.

| Step | Producer (Source Portal & Route) | Shared Table(s) / Event | Consumer (Target Portal & Route) | Exact Field-by-Field Parity & Expected Result | Status |
|---|---|---|---|---|---|
| 1.1 | **SA Creates SaaS Plan** `/superadmin/superadmin_plans/plans_pricing_catalog` (`POST /api/v1/superadmin/plans/catalog`) | `public.superadmin_saas_plans`<br>`PLANS.PRICING_PLAN.CREATED` | **SA Onboarding / Subscriptions** (consumed by **AD** in Step 1.3) | Create **`XM-PRIMARY-PLAN`** with known values: `name`, `branch_limit = 2`, `member_limit = 10`, `staff_limit = 3`, `sms_credits = 100`, `whatsapp_credits = 200`, `support_level`, `api_access = true`, `export_access = true`, `advanced_reports = true`, `backup_policy`. Confirm exact integer/boolean DB row. | [ ] |
| 1.2 | **SA Creates Library A (`XM-PRIMARY-LIB-A`) + Library B (`XM-SCRATCH-LIB-B`)** `/superadmin/superadmin_libraries/libraries_overview` or `libraries_onboarding_setup` | `public.libraries`<br>`public.superadmin_saas_subscriptions`<br>`LIBRARIES.LIBRARY.CREATED`<br>`SUBSCRIPTIONS.SUBSCRIPTION.CREATED` | **AD** `/admin/admin_settings/settings_profile` (`GET /api/v1/admin/settings/profile`) | **Exact Parity Check:** Log in as Library A Admin → verify `library_name`, `contact_email`, `contact_phone`, `business_timezone` (`Asia/Kolkata`), `currency_code` (`INR`), `license_key`, `saas_subscription_status`, `saas_plan_id`, `saas_subscription_id` match what Superadmin entered. *(Note `gstNumber` is stored on `libraries` via SA DTO — confirm whether Admin exposes it.)* | [ ] |
| 1.3 | **SA Plan / Subscription Parity in Admin** `/superadmin/superadmin_subscriptions/subscriptions_overview` | `public.superadmin_saas_subscriptions`<br>`public.superadmin_saas_plans` | **AD** `/admin/admin_settings/settings_profile?view=subscription` | Verify `admin-settings-profile-subscription.repository.ts` exact mapping: `plan_name` → `planName`, `billing_cycle`, `status`, `starts_at`, `expires_at`, `recurring_amount_minor`, `currency`, `auto_renewal`, `branch_limit` → `quotas.branches.total`, **`member_limit` → `quotas.seats.total`**, `staff_limit` → `quotas.staff.total`, **`sms_credits + whatsapp_credits` → `quotas.messages.total`**, plus feature badges (`Reports & CSV Export`, `Advanced Analytics`, `Platform API Access`, `{backup_policy} Backups`). | [ ] |
| 1.4 | **SA Edits Library Metadata AFTER Admin Profile Init** (`PATCH .../libraries/directory/:id` — name/phone/email/timezone) | `public.libraries` vs `public.admin_profile_settings` | **AD** `/admin/admin_settings/settings_profile` | **Critical Snapshot Check (Verified in SQL):** `findLibraryFallback()` reads `public.libraries` **only when `admin_profile_settings` does not exist yet**. Once initialized, Admin reads `public.admin_profile_settings` — verify after SA edit whether updated `name`/`contact_email`/`contact_phone` sync or stay stale on Admin Profile (log exact result!). | [ ] |
| 1.5 | **SA Updates Subscription Status / Plan Upgrade** (`Pause` / `Upgrade` / `Renew` in `subscriptions_overview`) | `public.superadmin_saas_subscriptions`<br>`SUBSCRIPTIONS.SUBSCRIPTION.UPDATED` | **AD** `/admin/admin_settings/settings_profile?view=subscription` | Hard-reload Admin Subscription card → updated `planName`, `status`, `expiresAt`, `recurringAmountMinor`, and quota totals reflect immediately from PostgreSQL. | [ ] |
| 1.6 | **SA Creates / Updates Branches (`A1` Main Campus, `A2` North Wing)** `/superadmin/superadmin_branches/branches_overview` | `public.branches`<br>`BRANCHES.BRANCH.CREATED` / `UPDATED` | **AD** `/admin/admin_settings/settings_branches` & **MA** `/frontend_manager/manager_settings/settings_branch_info` | Verify `name`, `code`, `city`, `status` (`active`), and count match across SA → AD → MA (Branch A1 Manager sees only A1!). | [ ] |
| 1.7 | **SA Suspends & Reactivates Branch (`A2` — scratch only)** `/superadmin/superadmin_branches/branches_overview` | `public.branches`<br>`BRANCHES.BRANCH.STATUS_CHANGED` | **AD** `settings_branches` & **MA** `settings_branch_info` | After SA suspends `A2`, hard-reload AD `settings_branches` → `suspended` status shown; reactivate → `active` restored cleanly across SA, AD, and MA. | [ ] |

---

## Chain 2: `Superadmin ↔ Admin ↔ Manager` Identity, Staff Provisioning, Lockout & 3-Hop MFA

> **Note:** Uses in-portal Admin/Superadmin password creation & reset only — **NO email reset/OTP flows**.

| Step | Producer (Source Portal & Route) | Shared Table(s) / Event | Consumer (Target Portal & Route) | Exact Field-by-Field Parity & Expected Result | Status |
|---|---|---|---|---|---|
| 2.1 | **SA Creates / Updates a Branch Manager User** `/superadmin/superadmin_users/users_directory` (`POST` / `PATCH`) | `public.users`<br>`public.role_user_assignments`<br>`public.branch_manager_assignments`<br>`public.admin_staff`<br>`USERS.DIRECTORY.USER_CREATED` | **AD** `/admin/admin_staff/staff_directory` + **MA** Login | Hard-reload Admin **Staff & Managers** → Manager appears in `public.admin_staff` with synced `name`, `email`, `phone`, `branchId` (`A1`), and `status` (`ACTIVE`). Confirm Manager can sign in to `/manager/manager_dashboard/dashboard_overview`. | [ ] |
| 2.2 | **AD Provisions Branch Manager (`?view=add` — Auto Temp & Manual Password)** `/admin/admin_staff/staff_directory?view=add` (`POST /api/v1/admin/staff_users`) | `public.admin_staff`<br>`public.users`<br>`public.role_user_assignments`<br>`ADMIN.STAFF_DIRECTORY.CREATED` | **MA** `/auth/login` → `/frontend_manager/manager_dashboard/dashboard_overview` + **SA** `users_directory` | Verify both modes: (a) temp password (`mustChangePassword: true` → forced in-portal password change `PATCH /api/v1/manager/settings/security/password`, **no email**), (b) manual password (`>= 8` chars) → direct Manager login. Header displays **exact Manager name, email, and Branch A1** (never `"Ram"` / `"Main Branch"`). Verify Admin `staff_directory` `usedStaff` count increments by `+1`. | [ ] |
| 2.3 | **AD Edits Profile → SA Directory Sync** `/admin/admin_settings/settings_profile?view=edit` (`PATCH /api/v1/admin/settings/profile`) | `public.superadmin_users_directory_records`<br>`public.admin_profile_settings`<br>`ADMIN.SETTINGS_PROFILE.UPDATED` | **SA** `/superadmin/superadmin_users/users_directory` | Admin changes display name / phone / email → hard-reload SA `users_directory` → confirm updated fields match exactly. | [ ] |
| 2.4 | **3-Hop MFA Chain: `MA` Enable → `SA` Verify → `SA` Reset → `MA` Reverted** | `public.user_mfa_enrollments`<br>`USERS.SECURITY_ACCOUNT.MFA_RESET` | **MA** `settings_security?tab=2fa` → **SA** `users_roles_permissions` (**User Security & Sessions**) / `security_mfa` → **MA** | (1) Manager enrolls & verifies TOTP 2FA → (2) SA hard-reloads and sees **`Enrolled & Verified`** (not `Pending Enrollment`) → (3) SA clicks **Reset MFA Token** (`POST .../security-accounts/reset-mfa` `201`) → (4) Manager hard-reloads `settings_security?tab=2fa` → confirms MFA reverted to **OFF** (`mfaEnabled: false`, even if library `mfaRequired` policy is enabled!). | [ ] |
| 2.5 | **AD Resets Manager Password / Suspends Manager / Revokes Session** `/admin/admin_staff/staff_directory` (`POST .../:id/reset-password`, status toggle) | `public.users`<br>`public.admin_staff`<br>`public.user_sessions`<br>`ADMIN.STAFF_DIRECTORY.PASSWORD_RESET` / `STATUS_CHANGED` | **MA** Active Browser Tab + `/auth/login` | With Manager already signed in on Tab 2: (a) AD resets password → Tab 2 next API call returns **`401`**, old password fails login, new password succeeds; (b) AD suspends Manager → Tab 2 returns **`401`/`403`**, login blocked; (c) AD reactivates → login succeeds again. | [ ] |
| 2.6 | **SA Locks / Deactivates / Revokes All Sessions (Admin or Manager)** `/superadmin/superadmin_users/users_directory` or `users_roles_permissions` | `public.users`<br>`public.admin_staff` (`status='DEACTIVATED'`, `deleted_at`)<br>`public.user_sessions`<br>`USERS.SECURITY_ACCOUNT.LOCKED` / `ALL_SESSIONS_REVOKED` | Active **AD** & **MA** tabs + **AD** `staff_directory` | SA locks/deactivates **`XM-SCRATCH-*`** Manager → verify `public.admin_staff` flips to `DEACTIVATED` (`superadmin-users-directory-provisioning.helpers.ts:112`), active Manager session instantly fails **`401`**, and AD `staff_directory` reflects status after `F5`. SA unlocks/reactivates → login works again. | [ ] |
| 2.7 | **Failed Login Attempts Visibility** (`user_login_attempts`) | `public.user_login_attempts` | **SA** `security_login_security`, **AD** `settings_security`, **MA** `settings_security?tab=history` | Trigger 2–3 wrong passwords on Manager account → confirm failed login rows appear consistently in `user_login_attempts` / History views across portals (and 5 consecutive failures trigger lockout if enabled, unlockable from SA). | [ ] |

---

## Chain 3: `Admin → Manager` Branch Floor, Pricing Rules, Lockers, Coupons & Operational Policies

> **Why before Chain 4:** Manager Admission, Fee Collection, Seats, Lockers, Expenses, Assets, Auto-Suspend, and Communication all consume these Admin-owned catalogs live from PostgreSQL.

| Step | Producer (`Admin` Screen & Endpoint) | Shared Table(s) / Event | Consumer (`Manager` Screen & Endpoint) | Exact Field-by-Field Parity & Expected Result | Status |
|---|---|---|---|---|---|
| 3.1 | **Shifts & Seats Setup** `shifts_management`, `seats_management`, `seats_matrix` (`Morning`, `Evening`, Seats `1–5` in Branch `A1`) | `public.admin_shifts`<br>`public.admin_seats`<br>`ADMIN.SHIFTS_MANAGEMENT.CREATED`<br>`ADMIN.SEATS_MANAGEMENT.CREATED` | **MA** `seats_matrix`, `members_new_admission` (`/options`), `members_group_admission` (`/options`) | Confirm exact Shift names/timings and Seat codes (`1–5`) load live in Manager `SearchableCombobox` dropdowns (zero hardcoded preset seats/shifts); seats created for **Branch A2** must **NOT** appear in **Branch A1** Manager! | [ ] |
| 3.2 | **Lockers Bulk Create & Locker Policy** `/admin/admin_lockers/lockers_matrix` (`L-01`..`L-05` + fee/deposit/lost-key policy) | `public.admin_lockers`<br>`public.admin_locker_policies`<br>`ADMIN.LOCKERS_MATRIX.BULK_CREATED` / `POLICY_UPDATED` | **MA** `lockers_management`, `members_new_admission` (`/options`) | Exact locker codes (`L-01`..`L-05`), monthly fee, deposit amount (minor-unit INR), and lost-key penalty match in Manager Locker matrix & Admission Locker dropdown. | [ ] |
| 3.3 | **Membership Plans & Pricing Rules** `/admin/admin_members/members_plans` (`Full Day AC` + multi-shift discount, duration tier %, reserved-seat surcharge) | `public.admin_membership_plans`<br>`public.admin_library_pricing_rules`<br>`ADMIN.MEMBERS_PLANS.CREATED` / `PRICING_RULES_UPDATED` | **MA** `members_new_admission` (`/options`), `members_group_admission` (`/options`), `finance_collect_fee` | Exact plan name, duration, base price (minor-unit INR), and dynamic `pricingRules` adjustments compute **identical Net Payable** in Manager New Admission summary! | [ ] |
| 3.4 | **Coupons (`XM-PRIMARY-FLAT` `₹100`, `XM-PRIMARY-PCT` `10%`, `XM-SCRATCH-EXP` expired, `XM-SCRATCH-B2` Branch A2-only, `XM-SCRATCH-MAX` `max_uses=1`)** `/admin/admin_members/members_coupons` | `public.admin_coupons` (`used_count`, `max_uses`, `discount_value`, `valid_until`, `branch_applicability`, `revision`)<br>`MEMBER.COUPON.CREATED` | **MA** `members_new_admission` (`GET .../coupons/validate`) & `finance_collect_fee` (`GET .../coupons/validate`) | Valid Branch A1 coupons return `200` with exact discount (`-₹100.00` / `10%`, `FLAT` floored at `₹0.00`!). Expired, wrong-branch (`A2`), disabled, or `max_uses` reached coupons return **`400`/`404`** (₹0 applied). | [ ] |
| 3.5 | **Auto-Suspend Rules** `/admin/admin_finance/finance_auto_suspend` (change grace days, e.g., `5` → `7`) | `public.admin_auto_suspend_rules`<br>`FINANCE.AUTO_SUSPEND.RULE_UPDATED` | **MA** `finance_auto_suspend` | Hard-reload Manager `finance_auto_suspend` → updated grace days/thresholds reflect verbatim, and Manager Policy **Edit** remains disabled (read-only consumer of Admin rule). | [ ] |
| 3.6 | **Security Policy & Fraud Alerts** `/admin/admin_settings/settings_security` | `public.admin_security_policies`<br>`public.admin_security_fraud_alerts`<br>`ADMIN.SETTINGS_SECURITY.POLICY_UPDATED` | **MA** `settings_security` | Policy updates (session timeout, MFA requirement, lockout policy) and fraud alerts match identically between Admin and Manager after `F5`. **RBAC Negative (`2026-12-22`):** Manager/Branch Manager JWT calling `PATCH /api/v1/manager/settings/security` MUST return **`403 Forbidden`** (library-wide policy edits are `ADMIN`-only!). | [ ] |
| 3.7 | **Admin Notices (`STANDARD` / `URGENT` / `EMERGENCY`)** `/admin/admin_communication/communication_notices` | `public.admin_notices`<br>`COMMUNICATION.NOTICE.BROADCASTED` | **MA** `settings_help_support` (**Announcements** tab) | Notice created in Admin appears in Manager **Announcements** with exact title, body, real PG priority enum (`STANDARD`/`URGENT`/`EMERGENCY`, never `HIGH`/`LOW`), and tenant `businessDate` visibility! | [ ] |
| 3.8 | **WhatsApp Templates** `/admin/admin_communication/communication_whatsapp_templates` | `public.admin_whatsapp_templates`<br>`COMMUNICATION.WHATSAPP_TEMPLATE.CREATED` | **MA** `communication_whatsapp_templates` & `communication_notification_center` (`GET .../quick-templates`) | Template created in Admin appears identically in **both** Manager WhatsApp Templates **and** Notification Center Quick Templates! | [ ] |
| 3.9 | **Assets & Expense Categories** `/admin/admin_assets/assets_register` (`XM-PRIMARY-ASSET` `Dell Monitor`) & `accounts_expenses` categories | `public.admin_assets`<br>`public.admin_expense_categories`<br>`ASSETS.REGISTER.CREATED` | **MA** `assets_register`, `assets_maintenance` (`/asset-options`), `accounts_expenses` | Exact asset name, code, category, location, purchase cost (minor-unit INR), and status appear in Manager Asset Register and Maintenance dropdown; expense categories match in Add Expense modal. | [ ] |

---

## Chain 4: `Manager` Intra-Portal Cross-Module Chain (Desk Lifecycle & `7` Shared `manager_*` Tables)

> **Why this chain exists:** Even inside Manager alone, one desk action feeds 5–8 downstream Manager submodules via shared PostgreSQL tables. Execute strictly in order:

| Step | Action (`Manager` Screen) | Writes / Updates (Verified Shared Tables) | Downstream Manager Screens That MUST Reflect It Immediately After `F5` | Status |
|---|---|---|---|---|
| 4.1 | **Walk-In Enquiry → Follow-Up** (`members_enquiries`) | `admin_enquiries`, `admin_enquiry_follow_ups` | `accounts_seat_gap_report` (`/matching-leads`), `dashboard_overview`, `dashboard_reports` | [ ] |
| 4.2 | **New Admission (`Rohan Mehta`, converted from Enquiry via `?enquiryId=<uuid>` hydrated from `GET .../new-admission/enquiries/:enquiryId` — zero `sessionStorage` PII, Partial Payment + Deposit + Locker `L-01` + Seat `2` + Coupon `XM-PRIMARY-FLAT` + Referrer)** (`members_new_admission`) | `admin_members`, `admin_seats`, `admin_lockers`, `admin_payments`, `admin_security_deposits`, `admin_referrals`, **`admin_coupons`** (`used_count+1`, `revision+1` `FOR UPDATE`), **`admin_enquiries`** (`status='CONVERTED'`, `converted_member_id`, emits `MEMBER.ENQUIRY.STATUS_UPDATED`), **`manager_member_subscriptions`**, **`manager_seat_allocation_history`**, **`manager_payment_promises`** | (1) `members_directory` (new member + masked phone), (2) `members_enquiries` (source enquiry flipped to **`CONVERTED`**), (3) `seats_matrix` (Seat `2` OCCUPIED) & `seats_history`, (4) `lockers_management` (`L-01` ALLOTTED), (5) `finance_subscriptions`, (6) `finance_payment_promises` (exact balance due), (7) `finance_security_deposits` (exact held deposit), (8) `members_referral_bonus` (`PENDING`), (9) `members_id_card_generator` (`/candidates`), (10) `dashboard_overview` KPIs & Cash Drawer! | [ ] |
| 4.3 | **Group Admission (`2+` members, Manual + CSV)** (`members_group_admission`) | `admin_members`, `admin_seats`, `admin_lockers`, `admin_payments`, `manager_member_subscriptions`, `manager_seat_allocation_history` | `members_directory`, `seats_matrix`, `seats_history`, `finance_subscriptions`, `dashboard_overview`. | [ ] |
| 4.4 | **ID Card Generate & Print** (`members_id_card_generator`) | `admin_id_cards` / `MEMBER.ID_CARD.GENERATED` & `PRINTED` | `attendance_qr_scanner` recognizes generated Smart ID / QR payload! | [ ] |
| 4.5 | **Daily Attendance / QR Scan → Monthly History → Absentee** (`attendance_daily`, `attendance_qr_scanner`) | **`manager_member_attendances`**, `admin_members` | (1) `attendance_qr_scanner/recent` updates, (2) `attendance_monthly_history` reflects Present count, (3) `attendance_absentee_report` **excludes** scanned member (and lists unscanned active member!), (4) `dashboard_overview` & `dashboard_reports` update. | [ ] |
| 4.6 | **Locker Lost Key → Fines Ledger** (`lockers_management` `PATCH .../report-lost-key`) | `admin_lockers`, `admin_security_deposits`, **`manager_fines`**, `admin_payments`, `admin_members`, **`ledger_entries`** | `finance_fines_payments` displays the generated lost-key fine matching `admin_locker_policies` penalty amount! Test partial waive (`waived_minor` accumulates → **`'PARTIAL'`** → **`'WAIVED'`** `#10`), collect remaining fine → `admin_payments`, `admin_members.total_paid_minor` (`#3`), balanced `ledger_entries` (`#2`), `GET .../fines-payments/payments` (`#8`) & `dashboard_overview` update. | [ ] |
| 4.7 | **Payment Promise Mark Paid + Collect Fee (w/ Coupon `XM-PRIMARY-PCT`)** (`finance_payment_promises`, `finance_collect_fee`) | **`manager_payment_promises`**, **`manager_member_trust_scores`**, **`manager_member_subscriptions`**, `admin_payments`, `admin_members`, `admin_coupons` (`used_count+1`, `revision+1`), **`ledger_entries`** | `members_directory` `due_fee_minor` reduced by exact `paid + couponDiscount`, `finance_renewals` preserves prior unpaid `due_fee_minor` & expires old `ACTIVE` sub (`#1`), `finance_trust_scores` reflects auto-upserted score from `create/update/markPaid` (`#9`), balanced `ledger_entries` posted (`#2`), `accounts_daily_settlement` separates `UPI` vs Card/Bank & counts only `APPROVED` expenses (`#4`), `dashboard_overview`. | [ ] |
| 4.8 | **Renewals / Subscriptions Upgrade / Auto-Suspend → Reinstate** (`finance_renewals`, `finance_subscriptions`, `finance_auto_suspend`) | `manager_member_subscriptions`, `admin_payments`, `admin_seats`, `admin_members`, `manager_seat_allocation_history` | `seats_matrix` + `seats_history` reflect seat release/re-allocation; `members_directory` status reflects `SUSPENDED` ↔ `ACTIVE`. | [ ] |
| 4.9 | **Graduate Scratch Member → Alumni & Release Seat/Locker** (`members_directory` `POST .../:id/graduate` on `XM-SCRATCH-*`) | **`manager_alumni_records`**, `admin_members`, `admin_seats`, `admin_lockers`, `manager_seat_allocation_history` | `members_alumni` shows graduated record; `seats_matrix` frees seat (`COMPLETED`, never ghost `TRANSFERRED`); `lockers_management` releases locker. | [ ] |
| 4.10 | **Asset Maintenance Ticket (`XM-PRIMARY-ASSET`) & Daily Settlement** (`assets_maintenance`, `accounts_daily_settlement`) | **`manager_asset_maintenance_logs`**, `admin_assets`, `admin_expenses`, `admin_daily_settlements` | `dashboard_reports` reflects maintenance cost & asset status; `accounts_daily_settlement` KPIs match Phase 4.2/4.6/4.7 cash collected! | [ ] |

---

## Chain 5: `Manager → Admin` Reverse Operational Sync & Approval Round-Trips

> **Goal:** Prove every Manager write appears in Admin with **exact minor-unit INR, status, branch, and actor parity**, and every Admin decision (`Approve` / `Reject` / `Flag Discrepancy` / `Resolve` / `Issue Voucher`) reflects **back in Manager after `F5`**.

| Step | Origin (`Manager` Action) | Shared Table(s) / Event | Admin Action (`Admin` Route) | Reverse Verification Back in `Manager` (After `F5`) | Status |
|---|---|---|---|---|---|
| 5.1 | **Enquiry + Follow-Up + Conversion (`?enquiryId=`)** (`XM-PRIMARY-ENQ`) | `admin_enquiries`<br>`admin_enquiry_follow_ups`<br>`MEMBER.ENQUIRY.STATUS_UPDATED` | Inspect in `/admin/admin_members/members_enquiries` — verify name, phone, shift, follow-up notes, branch `A1`, AND **`status='CONVERTED'` + `converted_member_id`** pointing to `Rohan Mehta` from Chain `4.2`. Edit status on a scratch enquiry in Admin. | Hard-reload Manager `members_enquiries` → updated status synced. | [ ] |
| 5.2 | **Members, Seats, Lockers, Payments, Fines Audit & Reversal Chain** (Chain 4.2–4.3, 4.6–4.7) | `admin_members`, `admin_seats`, `admin_lockers`, `admin_payments`, `admin_coupons`, `manager_fines`, **`ledger_entries`** | Inspect `members_directory`, `seats_matrix`, `lockers_matrix`, `finance_payments` (both **Payments Ledger** & **Fines & Waivers Audit** tab `GET .../fines-waivers` `#7`), `members_coupons` → **exact check:** `XM-PRIMARY-FLAT` & `XM-PRIMARY-PCT` `used_count` incremented (`+1`), payment rows match exact minor-unit INR + `coupon_id`, balanced `ledger_entries` (`DR`/`CR`) exist for every money action (`#2`). **Cross-Portal Fine Reversal Regression (`#3`/`#7`/`#10`):** Manager issues fine → Partial Waive (`PARTIAL`) → Admin verifies in **Fines & Waivers Audit** → Manager collects remaining fine (`total_paid_minor` incremented + `ledger_entries`) → Admin reverses that payment (`PATCH .../:id/reverse`). | Hard-reload Manager `finance_fines_payments` & `members_directory`: linked `manager_fines` row is **reopened** (`PENDING`/`PARTIAL`), and `total_paid_minor` deducted `amount_minor + COALESCE(late_fee_minor, 0)`! | [ ] |
| 5.3 | **Daily Settlement Submit (`Morning` & `Evening` shifts)** (`accounts_daily_settlement`) | `admin_daily_settlements`<br>`ACCOUNTING.DAILY_SETTLEMENT.APPROVED` / `DISCREPANCY_FLAGGED` | In `/admin/admin_accounting/accounts_daily_settlement`: verify `PENDING_APPROVAL` rows & exact cash/opening/handover figures → **Approve** `Morning` (`PATCH .../approve`) and **Flag Discrepancy** on `Evening` (`PATCH .../flag-discrepancy`). | Hard-reload Manager `accounts_daily_settlement` → `Morning` shows **`APPROVED`**, `Evening` shows **`DISCREPANCY_FLAGGED`** with Admin note! | [ ] |
| 5.4 | **Branch Expense Submit (`XM-PRIMARY-EXP` + `XM-SCRATCH-EXP`)** (`accounts_expenses`) | `admin_expenses`<br>`ACCOUNTING.EXPENSE.APPROVED` / `REJECTED` / `DELETED` | In `/admin/admin_accounting/accounts_expenses`: verify `PENDING_APPROVAL`, exact `categoryName`, `description`, `vendorName`, `amountMinor` → **Approve** `XM-PRIMARY-EXP`, **Reject** `XM-SCRATCH-EXP-1`, **Delete** `XM-SCRATCH-EXP-2`. | Hard-reload Manager `accounts_expenses` → exact `APPROVED` / `REJECTED` / deleted state synced! *(Note `ADR-B8 #4`: Manager soft-delete of `APPROVED` expense is currently permitted by contract.)* | [ ] |
| 5.5 | **Security Deposit Deduct & Exit Refund** (`finance_security_deposits`) | `admin_security_deposits`<br>`admin_refunds`<br>`FINANCE.SECURITY_DEPOSIT.SETTLED` / `REFUND.CREATED` | Check `/admin/admin_finance/finance_security_deposits` & `finance_refunds` → exact `deduction` + `refund` minor-unit INR parity and status (`HELD` after partial deduct, `REFUNDED` after 5-item exit clearance). | Admin settles/updates refund status → reload Manager `finance_security_deposits` → synced. | [ ] |
| 5.6 | **Referral Create & Approve + Payout Voucher** (`members_referral_bonus`) | `admin_referrals`<br>`admin_referral_payout_vouchers`<br>`FINANCE.REFERRAL.VOUCHER_ISSUED` | Check `/admin/admin_finance/finance_referrals` → exact referrer/referred/bonus amount → issue payout voucher in Admin. | Hard-reload Manager `members_referral_bonus` → voucher status reflected back. | [ ] |
| 5.7 | **Asset Create/Edit & Maintenance Cost** (`assets_register`, `assets_maintenance`) | `admin_assets` | Check `/admin/admin_assets/assets_register` → exact `name`, `code`, `category`, `status`, `locationWithinBranch`, purchase cost match. Edit/delete `XM-SCRATCH-ASSET` in Admin. | Hard-reload Manager `assets_register` → synced. | [ ] |
| 5.8 | **Student Complaint Submit (`OPEN`)** (`communication_complaints`) | `admin_complaints`<br>`COMMUNICATION.COMPLAINT.STATUS_UPDATED` | In `/admin/admin_communication/communication_complaints`: verify student, subject, description, location, priority → transition `OPEN` → `IN_PROGRESS` → **`RESOLVED`**. | Hard-reload Manager `communication_complaints` → displays **`RESOLVED`** with resolution note. | [ ] |
| 5.9 | **Branch Info / Wi-Fi QR Edit** (`settings_branch_info`) | `admin_branch_settings`<br>`ADMIN.SETTINGS_BRANCHES.UPDATED` | Update `timing_label`, `support_phone`, `support_email`, `wifi_ssid`, `wifi_password` in Manager → hard-reload Admin `/admin/admin_settings/settings_branches` → verify exact operational fields match! | Confirm default `GET`/`PATCH /branch-info` returns **`wifiPassword: null`** + `hasWifiPassword: true`, QR standee uses `GET /branch-info/wifi-credentials` (`Cache-Control: no-store`), `audit_logs` records only `wifiPasswordChanged: boolean`, and `?format=rag` strips `wifiPassword`. | [ ] |
| 5.10 | **WhatsApp Test/Alert Logs & Template Edit** (`communication_whatsapp_templates`, `communication_whatsapp_logs`) | `admin_whatsapp_templates`<br>`admin_whatsapp_logs` | Check Admin `communication_whatsapp_logs` (verify Manager test/reminder log appears + Retry works) & `communication_whatsapp_templates` (verify Manager edit synced). Soft-delete a scratch template in Admin. | Hard-reload Manager `communication_whatsapp_templates` → deleted scratch template removed cleanly. | [ ] |
| 5.11 | **Dashboard & Financial Reports Roll-Up Parity** | `admin_payments`, `admin_expenses`, `admin_refunds`, `admin_members`, `admin_seats`, `admin_lockers`, `admin_daily_settlements`, `ledger_entries` | Compare **Admin** `dashboard_overview`, `dashboard_reports`, & `accounts_financial_reports` (`COMPLETED` payments, `DISBURSED` refunds, `monthly[].netMinor` minus refunds `#5`) against **Manager** `dashboard_overview`, `dashboard_reports` (real `admin_payments` per shift `#6`), & `accounts_daily_settlement` (`UPI` separate from Card/Bank, `APPROVED` expenses only `#4`) for Branch `A1` + same date range. | Active members, occupied seats, revenue, expenses, cash drawer, and refunds reconcile with **₹0.00 drift**! | [ ] |

---

## Chain 6: Notices, Notifications & Support Tickets (`2-Hop` & `3-Hop`)

> [!NOTE]
> **Updated Live Sync Status (`2026-12-22`):**
> 1. **Notices (`SA → AD/MA`):** `SA` owns `public.superadmin_communication_notices_records`, and active `IN_APP` notices sync into target libraries' `public.admin_notices` (`superadmin_notice_id`).
> 2. **Support Tickets (`MA/AD → SA`):** Both `Manager → Admin` (`public.admin_support_tickets`) AND `Admin/Manager → Superadmin` (`superadmin_ticket_id` → `public.superadmin_support_tickets_records`) are **LIVE**. Note internal SA dashboard discrepancy: `superadmin-dashboard-overview-read.repository.ts:145` still queries `public.superadmin_support_tickets` while the inbox reads `public.superadmin_support_tickets_records`.

| Step | Source Action | Shared Table(s) | Target Portal Verification | Expected Result (Verified Code Behavior) | Status |
|---|---|---|---|---|---|
| 6.1 | **SA Platform Notice → Admin & Manager Sync (`LIVE`)** (`SA` `communication_notices` — Create, Edit, Audience, Soft-Delete) | `public.superadmin_communication_notices_records` → `public.admin_notices` (`superadmin_notice_id`) | **AD** `/admin/admin_settings/settings_support` & **MA** `/frontend_manager/manager_settings/settings_help_support` (**Announcements** tabs) | Active `IN_APP` notice syncs into target libraries' `public.admin_notices` (respecting `audience_scope` & `target_library_ids`!) and appears in **both** Admin & Manager Announcements; non-targeted library sees **0** leak; edit updates title/message; soft-delete removes from all 3 portals after `F5`. | [ ] |
| 6.2 | **AD Branch/Library Notice** (`AD` `communication_notices` — Create, Edit, Soft-Delete) | `public.admin_notices` | **MA** `/frontend_manager/manager_settings/settings_help_support` (**Announcements** tab) | Created notice (`STANDARD`/`URGENT`/`EMERGENCY`) appears in Manager filtered by tenant `businessDate`; edits update; soft-delete removes cleanly. | [ ] |
| 6.3 | **3-Portal Notification Bell & Center Sync** (`SA` dispatch `GLOBAL` / `ACCOUNT_SPECIFIC` / `BRANCH_SPECIFIC`, `AD` send, `MA` send) | `public.admin_notifications`<br>`COMMUNICATION.NOTIFICATION.CREATED` / `READ` / `DISMISSED` | **SA**, **AD**, & **MA** `communication_notification_center` + Header Bell | SA dispatched notification arrives in **both** Admin & Manager Notification Center + Bell! Test **Mark Read** (`PATCH .../:id/read`), **Dismiss/Delete** (`DELETE .../:id` on `XM-SCRATCH-*` only), and reload across portals → state persists in PostgreSQL (zero ghost unread badge!). | [ ] |
| 6.4 | **Manager Support Ticket → Admin Support Inbox (`LIVE`)** | `public.admin_support_tickets` | **MA** `settings_help_support` (`POST .../tickets`) → **AD** `/admin/admin_settings/settings_support` | Manager creates **`XM-PRIMARY-TKT`** with subject, category, description, priority → **hard-reload Admin `settings_support`** → ticket appears immediately with exact `ticket_code`, `subject`, `description`, `priority`, `status: 'OPEN'`, `branch_id: A1`! Cross-branch Manager (`A2`) attempting `GET .../tickets/:id` receives **`403`**. | [ ] |
| 6.5 | **Admin & Manager Support Ticket → Superadmin Inbox (`LIVE`)** | `public.admin_support_tickets` (`superadmin_ticket_id`) → `public.superadmin_support_tickets_records` | **AD** `settings_support` & **MA** `settings_help_support` (`POST`) → **SA** `support_tickets` | Ticket created in Admin **or** Manager populates `superadmin_ticket_id` and immediately appears in Superadmin `support_tickets` (`has_attachment=true` + `attachments_list` when Manager uploads PNG/JPG/WEBP/PDF attachment). | [ ] |

---

## Chain 7: Bidirectional Edit, Suspend, Blacklist, Restore & Soft-Delete Ripple (`XM-SCRATCH-*` Only!)

| Step | Destructive / State Action (Source Portal) | Consuming Portals to Hard-Reload (`F5`) | Expected Propagation Result | Status |
|---|---|---|---|---|
| 7.1 | **AD Soft-Deletes `XM-SCRATCH-*` Shift / Seat / Locker / Plan / Coupon** | **MA** `seats_matrix`, `lockers_management`, `members_new_admission` (`/options` & `/coupons/validate`), `members_group_admission` | Deleted entities vanish from ALL Manager dropdowns/matrices; validating deleted coupon returns `400`/`404`. | [ ] |
| 7.2 | **AD Edits, Blacklists, Pardons & Soft-Deletes `XM-SCRATCH-*` Member** | **MA** `members_directory`, `seats_matrix`, `attendance_qr_scanner`, `finance_auto_suspend` | Profile edit updates; blacklisted member status reflects & QR/desk flagged; pardon restores; soft-deleted member disappears from active directory & frees resources cleanly. | [ ] |
| 7.3 | **AD Auto-Suspends & Restores `XM-SCRATCH-*` Member** (`finance_auto_suspend`) | **MA** `finance_auto_suspend`, `members_directory`, `seats_matrix` | Status switches `ACTIVE` → `SUSPENDED` → `ACTIVE` with synced seat/history records after reload. | [ ] |
| 7.4 | **AD Soft-Deletes `XM-SCRATCH-*` Notice / Asset / Expense / Branch Manager** | **MA** `settings_help_support`, `assets_register`, `accounts_expenses`, active Manager tab + `/auth/login` | Deleted notice/asset/expense vanish; deleted Manager immediately gets `401`/`403` and cannot log in. | [ ] |
| 7.5 | **SA Suspends & Soft-Deletes `XM-SCRATCH-LIB-B` (Whole Tenant!)** | **AD** (Library B Admin) & **MA** (Library B Manager) active tabs + `/auth/login` | Active sessions fail protected endpoints cleanly (`401`/`403`), fresh logins blocked, Library B vanishes from SA active directory (`deleted_at IS NOT NULL`). **Confirm Library A (`XM-PRIMARY-LIB-A`) is 100% unaffected!** | [ ] |
| 7.6 | **Cleanup Check** | All 3 Portals | Remove remaining `XM-SCRATCH-*` rows, reset temporary MFA test enrollments, restore locale `en` / light theme, and run final check on `XM-PRIMARY-*` integrity. | [ ] |

---

## Chain 8: Negative Cross-Module Isolation, Quota Gaps, Concurrency & Security Probes

| Step | Probe / Adversarial Cross-Module Scenario | Expected Result / Honest Verified Status | Status |
|---|---|---|---|
| 8.1 | **Cross-Tenant Leakage (`Library A` ↔ `Library B`)** | Using Library A Admin/Manager JWT, pass Library B `id` / `branchId` / `x-library-id` header across members, seats, lockers, coupons, tickets, settlements, expenses, assets, notifications → **`403 AUTH.TENANT_CONTEXT.MISMATCH`** (header) or `403`/`404` / zero Library B rows leaked (never `200` with foreign tenant data!). | [ ] |
| 8.2 | **Cross-Branch Leakage (`Branch A1` ↔ `Branch A2`)** | Branch A1 Manager sends Branch A2 `branchId` in **`query.branchId` OR `body.branchId`** (directory, collect-fee, tickets, expenses, settlements, assets) OR sends Branch A2 **`enquiryId`** in `POST /new-admission` → strictly **`403 AUTH.BRANCH_SCOPE.FORBIDDEN`** / `403` (`Enquiry belongs to another branch`). | [ ] |
| 8.3 | **Cross-Role RBAC Matrix** | (a) Unauth → `401`; (b) `MANAGER` JWT → Admin/Superadmin API → **`403`**; (c) `ADMIN` JWT → Superadmin API → **`403`**; (d) Same-tenant `ADMIN` JWT → Manager API → **`200` intentionally allowed** (`@Roles(MANAGER, BRANCH_MANAGER, ADMIN)` on all `68/68` Manager controllers); (e) **`MANAGER`/`BRANCH_MANAGER` JWT → `PATCH /api/v1/manager/settings/security` → `403 Forbidden`** (method-level `@Roles(ADMIN)` for library-wide policy); (f) Cross-tenant `ADMIN` JWT → Manager API → **`403 AUTH.TENANT_CONTEXT.MISMATCH`**. | [ ] |
| 8.4 | **Cross-Portal Coupon `max_uses=1` Race (`FOR UPDATE`)** | Open `members_new_admission` & `finance_collect_fee` in 2 tabs (or 2 Manager desks) with `XM-SCRATCH-MAX` (`max_uses=1`) and click Submit simultaneously → PostgreSQL `FOR UPDATE` row lock lets **exactly 1** commit (`used_count = 1`), 2nd fails cleanly (`400`/`409`)! | [ ] |
| 8.5 | **Cross-Portal Last-Seat Race (`AD` `seats_matrix` vs `MA` `members_new_admission`)** | Allocate the last free seat simultaneously from Admin `seats_matrix` AND Manager `members_new_admission` → strictly **1** succeeds, 2nd fails cleanly (`409`, zero double-booked seat). | [ ] |
| 8.6 | **SaaS Plan Quota Breach Probe (`GAP_VERIFIED`)** | With `branch_limit = 2`, `member_limit = 10`, `staff_limit = 3`, attempt creating the 3rd branch / 11th seat / 4th staff in Admin → **Verified SQL fact:** `branch_limit`/`member_limit`/`staff_limit` currently have **0 enforcement hits** in `backend-admin` write repos, AND `Math.max(used, limit)` in `admin-settings-profile-subscription.repository.ts:95-98` masks overruns in UI! Record actual behavior honestly as product gap. | [ ] |
| 8.7 | **SA Feature Flags & Usage Quota Requests Probe (`GAP_VERIFIED`)** | Toggle a flag in SA `features_overview` / `tenant_overrides` or approve a quota request in `usage_quota_requests` → **Verified SQL fact:** `backend-admin` and `backend-manager` do not query those tables yet — document exact non-propagation instead of assuming live gating. | [ ] |
| 8.8 | **Dual Idempotency Table & Header Policy Check** | Replay mutations on SA/AD (`public.idempotency_keys`, rejects mismatched dual headers `400 IDEMPOTENCY.KEY_CONFLICT`) vs MA (`public.manager_idempotency_keys`, `POST/PUT/PATCH/DELETE`, `idempotency-key ?? x-idempotency-key` precedence — does NOT reject mismatched dual headers). Confirm zero collisions between portals and `X-Cache: IDEMPOTENCY_HIT` on exact replay! | [ ] |

---

## Chain 9: Cross-Module `public.audit_logs`, `public.outbox_events` & `?format=rag` Redaction Gate

Verify these **registered event types** (`backend/src/core/event-registry.constants.ts`) actually persist in `public.outbox_events` (`status = 'PENDING'` when `REDIS_ENABLED=false`, drained to `PUBLISHED` on Redis `5.0+/7+`; zero `DEAD_LETTER` rows!) and matching `public.audit_logs` rows carry real `actor_id` (never nil UUID):

| Cross-Module Flow | Verified Registered `event_type` | Table | `?format=rag` Redaction Check |
|---|---|---|---|
| Library / Branch / Plan / Subscription | `LIBRARIES.LIBRARY.CREATED` / `UPDATED` / `DELETED`, `BRANCHES.BRANCH.CREATED` / `STATUS_CHANGED`, `PLANS.PRICING_PLAN.CREATED`, `SUBSCRIPTIONS.SUBSCRIPTION.CREATED` / `UPDATED` | `outbox_events` + `audit_logs` | Omit `email`, `phone`, `gstNumber`. |
| Users / Staff / Lock / MFA Reset | `USERS.DIRECTORY.USER_CREATED` / `UPDATED`, `USERS.SECURITY_ACCOUNT.LOCKED` / `MFA_RESET` / `ALL_SESSIONS_REVOKED`, `ADMIN.STAFF_DIRECTORY.CREATED` / `PASSWORD_RESET` / `STATUS_CHANGED` | `outbox_events` + `audit_logs` | Omit `passwordHash`, `secretRef`, `twoFactor`, `activeSessions`, `loginHistory`. |
| Floor, Pricing, Lockers, Coupons | `ADMIN.SHIFTS_MANAGEMENT.CREATED`, `ADMIN.SEATS_MANAGEMENT.CREATED`, `ADMIN.LOCKERS_MATRIX.BULK_CREATED` / `POLICY_UPDATED`, `ADMIN.MEMBERS_PLANS.PRICING_RULES_UPDATED`, `MEMBER.COUPON.CREATED` / `UPDATED` / `DELETED` | `outbox_events` + `audit_logs` | Omit internal `libraryId` / staff contact PII where required. |
| Admission, ID Card, Payments, Deposits, Referrals | `ADMIN.MEMBERS_DIRECTORY.CREATED` / `UPDATED`, `MEMBER.ID_CARD.GENERATED` / `PRINTED`, `FINANCE.PAYMENT.CREATED`, `FINANCE.SECURITY_DEPOSIT.SETTLED`, `FINANCE.REFUND.CREATED`, `FINANCE.REFERRAL.CREATED` / `VOUCHER_ISSUED` / `DELETED` | `outbox_events` + `audit_logs` | Omit `phone`, `email`, `student`, `studentName`, `qrPayload`, `bankDetails`, `ifsc`, `transactionRef`. |
| Settlement, Expense, Assets, Branch Wi-Fi | `ACCOUNTING.DAILY_SETTLEMENT.APPROVED` / `DISCREPANCY_FLAGGED`, `ACCOUNTING.EXPENSE.APPROVED` / `REJECTED` / `DELETED`, `ASSETS.REGISTER.CREATED` / `UPDATED` / `DELETED`, `ADMIN.SETTINGS_BRANCHES.UPDATED` | `outbox_events` + `audit_logs` | `wifiPassword` stripped from RAG/outbox; `audit_logs` stores `wifiPasswordChanged: boolean` only! |
| Notices, Notifications, Complaints, Support, WhatsApp | `COMMUNICATION.NOTICE.CREATED` / `BROADCASTED` / `DELETED`, `COMMUNICATION.NOTIFICATION.DISPATCHED` / `CREATED` / `READ` / `DISMISSED`, `COMMUNICATION.COMPLAINT.SUBMITTED` / `STATUS_UPDATED`, `ADMIN.SETTINGS_SUPPORT.TICKET_CREATED`, `COMMUNICATION.WHATSAPP_LOG.DISPATCHED` | `outbox_events` + `audit_logs` | Omit recipient `phone`, `email`, raw secrets/API tokens. |

---

## Complete Verified Shared Database Table Graph (`43` Direct Cross-Portal Tables + `4` Key Core/Ref Tables + `7` Intra-Manager Tables)

### A. Shared by ALL 3 Portals (`Superadmin + Admin + Manager` — `9` Core Tables + `users`)
`admin_notifications`, `audit_logs`, `branches`, `libraries`, `outbox_events`, `role_user_assignments`, `roles`, `user_login_attempts`, `user_sessions` *(plus `users`!)*.

### B. Shared by `Superadmin + Admin` (`5` + `3` Ref Tables)
`admin_staff`, `idempotency_keys`, `superadmin_communication_notices_records`, `superadmin_saas_plans`, `superadmin_saas_subscriptions` *(plus `superadmin_users_directory_records`, `branch_manager_assignments`, `superadmin_support_tickets` [logical ref — see Gap #1!])*.

### C. Shared by `Superadmin + Manager` (`1` Table)
`user_mfa_enrollments` *(3-hop MFA enable ↔ Reset MFA!)*.

### D. Shared by `Admin + Manager` (`28` Tables)
`admin_assets`, `admin_auto_suspend_rules`, `admin_branch_settings`, `admin_complaints`, `admin_coupons`, `admin_daily_settlements`, `admin_enquiries`, `admin_enquiry_follow_ups`, `admin_expense_categories`, `admin_expenses`, `admin_library_pricing_rules`, `admin_locker_policies`, `admin_lockers`, `admin_members`, `admin_membership_plans`, `admin_notices`, `admin_payments`, `admin_referral_payout_vouchers`, `admin_referrals`, `admin_refunds`, `admin_seats`, `admin_security_deposits`, `admin_security_fraud_alerts`, `admin_security_policies`, `admin_shifts`, `admin_support_tickets`, `admin_whatsapp_logs`, `admin_whatsapp_templates`.

### E. Shared Intra-Manager (`7` Tables Connecting 2+ Manager Submodules)
`manager_alumni_records`, `manager_asset_maintenance_logs`, `manager_fines`, `manager_member_attendances`, `manager_member_subscriptions`, `manager_payment_promises`, `manager_seat_allocation_history`.

---

## Verified Cross-Module Gaps Appendix (Honest Static Findings — Source Untouched)

1. **Support Ticket Sync — CLOSED (`2026-12-22`):** Both `Manager → Admin` (`public.admin_support_tickets`) AND `Admin/Manager → Superadmin` (`superadmin_ticket_id` → `public.superadmin_support_tickets_records`) are **LIVE** (tested in Chain `6.4`–`6.5`). Note residual internal SA dashboard discrepancy: `superadmin-support-tickets-search.repository.ts` reads `public.superadmin_support_tickets_records`, whereas `superadmin-dashboard-overview-read.repository.ts:145` still queries `public.superadmin_support_tickets`.
2. **Notices Table Sync — CLOSED (`2026-12-22`):** `SA` owns `public.superadmin_communication_notices_records`, and active `IN_APP` notices sync into target libraries' `public.admin_notices` via `superadmin_notice_id` (respecting `audience_scope` & `target_library_ids`, tested in Chain `6.1`).
3. **SaaS Quota Enforcement & Display Masking (`P1`):** `admin-settings-profile-subscription.repository.ts` reads real `branch_limit`/`member_limit`/`staff_limit` from `superadmin_saas_plans`, **but** write repos in `backend-admin` show `0` enforcement checks, and `Math.max(used, limit)` masks overruns in UI.
4. **Admin Profile Snapshot vs `public.libraries` Fallback (`P1` check):** `findLibraryFallback()` reads `public.libraries` only when `admin_profile_settings` does not exist yet — verify SA post-onboarding edits sync back to `admin_profile_settings`.
5. **Feature Flags & Quota Requests Not Consumed (`P2` roadmap gap):** `superadmin_feature_flags`, `superadmin_feature_tenant_overrides`, and `superadmin_usage_quota_requests` are not queried in `backend-admin` or `backend-manager`.
6. **Manager URL-Prefix Divergence & Storage Hygiene (`P1`):** Manager routes/redirects use `/frontend_manager/...` (`141` strings vs `0` `/manager/`). `members_enquiries` → `members_new_admission` `sessionStorage` PII handoff is **CLOSED (`2026-12-22`)** via `?enquiryId=<uuid>` + `GET /api/v1/manager/members/new-admission/enquiries/:enquiryId`; always verify other records with `F5` + SQL.
7. **Duplicate Enquiry-Conversion Guard — CLOSED (`2026-12-22`):** `SQL_CHECK_ENQUIRY` checks `status::text AS status` (`409 Conflict` when already `'CONVERTED'`) and `SQL_CONVERT_ENQUIRY` guards `AND status::text <> 'CONVERTED'`.
8. **`dashboard-reports` Date-Range Filter — CLOSED (`2026-12-22`):** `buildSqlQuery2` now receives `rangeParams` (`rangedBranchFilterAliasSh`) and filters `AND p.payment_date BETWEEN $2::date AND $3::date` on `actual_collected_minor`.

---

## Master Cross-Module `GO / NO-GO` Sign-Off Sheet

| Chain | Scope | Status (`PASS` / `FAIL` / `GAP`) | Evidence / Reviewer Notes | Date |
|---|---|---|---|---|
| Chain 1 | `SA → AD` Plans, Library, Subscription, Branches (`1.1`–`1.7`) | `[ ] PASS  [ ] FAIL  [ ] GAP` | | |
| Chain 2 | `SA ↔ AD ↔ MA` Users, Staff, Lockout & 3-Hop MFA (`2.1`–`2.7`) | `[ ] PASS  [ ] FAIL  [ ] GAP` | | |
| Chain 3 | `AD → MA` Floor, Pricing, Lockers, Coupons, Rules (`3.1`–`3.9`) | `[ ] PASS  [ ] FAIL  [ ] GAP` | | |
| Chain 4 | `MA` Intra-Portal Lifecycle (`7` Shared Tables) (`4.1`–`4.10`) | `[ ] PASS  [ ] FAIL  [ ] GAP` | | |
| Chain 5 | `MA → AD` Reverse Sync & Approvals (`5.1`–`5.11`) | `[ ] PASS  [ ] FAIL  [ ] GAP` | | |
| Chain 6 | Notices, Notifications & Support Tickets (`6.1`–`6.5`) | `[ ] PASS  [ ] FAIL  [ ] GAP` | | |
| Chain 7 | Bidirectional Edit / Suspend / Delete Ripple (`7.1`–`7.6`) | `[ ] PASS  [ ] FAIL  [ ] GAP` | | |
| Chain 8 | Cross-Tenant, Cross-Branch, RBAC, Races & Quota (`8.1`–`8.8`) | `[ ] PASS  [ ] FAIL  [ ] GAP` | | |
| Chain 9 | `audit_logs`, `outbox_events` & `?format=rag` Redaction | `[ ] PASS  [ ] FAIL  [ ] GAP` | | |
| **Release Recommendation** | *(Email-based `public_auth` flows deferred until SMTP setup)* | **`[ ] GO  [ ] NO-GO`** | **Tester / Approver:** | |
