# Admin End-to-End Testing Flow (Phase-Wise Master Playbook)

> **Purpose:** Complete, zero-optional, dependency-ordered testing guide for **100% of Admin** (all **11 Business Domain Containers** + `admin_navigation` shell, **34 Leaf UI Pages**, **all Modals/Dialogs/Filters/Pagination/Exports**, **Superadmin → Admin Provisioning Handoff**, and **Backend APIs**) — usable by both **Human QA** and **Autonomous AI Agents**.
> **Base URLs:**
> - Frontend: `http://localhost:3000`
> - Backend API: `/api/v1/admin/...` (Auth: `/api/auth/login`)
> - Superadmin Provisioning API: `/api/v1/superadmin/...`

---

## Pre-Flight Checklist (Before Phase 0)
- [ ] Backend (`npm run build:plans-host` + `npm run start:plans-host`) and Frontend (`npm run dev`) running (`http://localhost:3000` reachable, `NEXT_PUBLIC_FRONTEND_DEMO_MODE=false`).
- [ ] `MASTER_DB` has `superadmin` user + roles/permissions seeded.
- [ ] PostgreSQL `admin_*` tables synced in `library_os_master` (including `id DEFAULT gen_random_uuid()` and `revision integer NOT NULL DEFAULT 0`).
- [ ] Browser `localStorage` cleared before starting fresh cross-portal login tests.

## Strict Pass/Fail Gates (Enforced on Every Step)
1. **Network & Silent UI/Envelope Gate:** Zero unexpected `4xx`/`5xx` responses (`400 VALIDATION.DTO.FAILED`, `401`, `403`, `404`, `500 SYSTEM.REQUEST.FAILED`), AND even when HTTP returns `200`/`304`, verify `document.querySelectorAll('[role="alert"]')` and error toasts (`[data-sonner-toast]`) show **zero** `"Failed to load..."`, `"Unexpected response..."`, or `"Service Error"` banners.
2. **Console & Null-Safety Gate:** Zero uncaught JS exceptions, `TypeError`s (including `.toLowerCase()` or `.toLocaleString()` on nullable fields during search/render), or `IntlError: MISSING_MESSAGE` — **re-check console after opening every modal and submitting every mutation**, not just on initial page load.
3. **Reload Persistence & Clean `isDirty` Reset Gate:** Every `POST` / `PUT` / `PATCH` / `DELETE` mutation must be verified after a **full page reload** (`F5`) — confirm no spurious `beforeunload` ("unsaved changes") prompt fires after saving, and the saved value/row renders from PostgreSQL (never reverting to client defaults).
4. **Search, Filter, Sort, Combobox & Pagination Gate:** On every list/table screen, test search typing (including rows with nullable fields), `SearchableCombobox` open/search/select/clear, branch/status filters, and Next/Prev pagination.
5. **Negative & Boundary Validation Gate:** On every form/modal, test empty required submits, invalid formats (bad email, phone, UPI ID, negative/zero price/amount, mismatched passwords), and duplicate codes (`409 Conflict` / `400 Bad Request`) — verify inline/toast errors surface cleanly without crashing.
6. **Currency & Identity Gate:** Monetary amounts must match minor-unit conversion (e.g. `₹2,500` → `₹2,500.00`, never `₹25.00`); header/profile must show the real authenticated user (never `"John"` or `"Demo profile"`).
7. **Live Copy Gate:** No stale `"demo only"`, `"validation is local only"`, or `"contract is not supplied"` banners/buttons when `NEXT_PUBLIC_FRONTEND_DEMO_MODE=false`.
8. **1:1 Ownership & Idempotency Gate:** In browser DevTools Network tab, verify every Admin screen calls **only** its paired 1:1 `/api/v1/admin/...` prefix (zero cross-submodule leakage), every `POST`/`PUT`/`PATCH`/`DELETE` carries an `Idempotency-Key` header, and replaying the same request does not create duplicate rows.
9. **Bilingual (`en` / `hi`) & Localization Gate:** Switch language (`en` ↔ `hi`) across modules; confirm zero raw `SCREAMING_SNAKE_CASE` keys, zero `IntlError: MISSING_MESSAGE`, and properly translated table pagination, status pills, dialogs, and validation errors.
10. **Transactional `public.audit_logs` & `?format=rag` PII Redaction Gate:** Verify mutations write transactional records to `public.audit_logs` (`actor_id`, `operation`, `resource_type`, `resource_id`, `reason`), and spot-checking `?format=rag` strips PII (`email`, `phone`, `username`, `bankDetails`, `accountNoMasked`, `ifsc`, `transactionRef`, `ipAddress`, `staffCode`).

---

## Phase 0: Superadmin Provisioning & Cross-Portal Handoff (Mandatory)

> **Execution Rule:** Every step in Phase 0 is **mandatory** (nothing optional). Admin depends on Library, Branches, Plan, Subscription, Onboarding Shifts/Seats/Plans, and Admin Credentials created in Superadmin.

| Step | Portal / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 0.1 | **Superadmin Sign In** | `http://localhost:3000/auth/login` | `POST /api/auth/login` | Verify login fields start **empty** with placeholders (zero auto-prefill). Sign in with Superadmin credentials and role `superadmin`. Verify `200 OK`, JWT stored, redirect to `/superadmin/superadmin_dashboard`. | [ ] |
| 0.2 | **Create SaaS Plan** | `http://localhost:3000/superadmin/superadmin_plans/plans_pricing_catalog` | `POST /api/v1/superadmin/plans/catalog` | Create a SaaS plan (e.g. `Pro Library Plan`) with monthly/yearly pricing, `maxBranches >= 2`, `maxMembers >= 100`. Verify `201` and persistence on reload. | [ ] |
| 0.3 | **Create Library Account** | `http://localhost:3000/superadmin/superadmin_libraries/libraries_overview` | `POST /api/v1/superadmin/libraries/directory`<br>`POST /api/v1/superadmin/libraries/directory/:id/admin-account` | Create a new Library selecting the Phase 0.2 Plan and State/UT `SearchableCombobox` (optionally setting initial Main Admin credentials directly via `:id/admin-account`). Capture `libraryId`. Verify `201` and reload persistence. | [ ] |
| 0.4 | **Create Branches (Main + Secondary)** | `http://localhost:3000/superadmin/superadmin_branches/branches_overview` | `POST /api/v1/superadmin/branches` | Select the Phase 0.3 Library in `SearchableCombobox`, create **2 branches** (e.g. `Main Branch`, `North Branch`) with valid Indian State/UT `SearchableCombobox`, pincode, and seat capacity. Verify both appear in table. | [ ] |
| 0.5 | **Onboarding Setup Wizard (Shifts, Seats, Plans)** | `http://localhost:3000/superadmin/superadmin_libraries/libraries_onboarding_setup` | `GET /api/v1/superadmin/libraries/onboarding/state`<br>`POST /api/v1/superadmin/libraries/onboarding/save` | Complete Steps 1–4 (Branch Details, Initial Shifts, Initial Seats, Initial Membership Plans) for `?libraryId=<uuid>` and click **Launch Library Setup** on Step 5. | [ ] |
| 0.6 | **Create Library Admin User (Temp Password)** | `http://localhost:3000/superadmin/superadmin_users/users_directory` | `POST /api/v1/superadmin/users/directory` | Create an Admin user (`role: admin`, mandatory `libraryId` from Phase 0.3, full name e.g. `Satyam`, email, temporary password). Verify `201 Created`. | [ ] |
| 0.7 | **Activate Library Subscription** | `http://localhost:3000/superadmin/superadmin_subscriptions/subscriptions_overview` | `POST /api/v1/superadmin/subscriptions/overview` | Create active subscription linking the Phase 0.3 Library + Phase 0.2 SaaS Plan. | [ ] |
| 0.8 | **Admin First Login & Forced Password Reset** | `http://localhost:3000/auth/login` → `/admin/admin_settings/settings_profile?view=password&forcePasswordReset=1` | `POST /api/auth/login` → `PATCH /api/v1/admin/settings/profile/password` | Sign out of Superadmin. Sign in with the Admin email + temp password (`mustChangePassword: true`). Verify automatic redirect to forced password reset. Submit current + new + confirm password (`200 OK`) and verify redirect to `/admin/admin_dashboard/dashboard_overview`. | [ ] |
| 0.9 | **Admin Re-Login With New Password** | `http://localhost:3000/auth/login` | `POST /api/auth/login` | Sign out and sign back in with the **new** password (`mustChangePassword: false`). Verify direct landing on `/admin/admin_dashboard/dashboard_overview`. | [ ] |
| 0.10 | **Admin Dashboard Baseline Check** | `http://localhost:3000/admin/admin_dashboard/dashboard_overview` | `GET /api/v1/admin/dashboard/overview`<br>`GET /api/v1/admin/navigation/branches`<br>`GET /api/v1/admin/navigation/notifications` | Verify `200 OK` (zero `401`/`403`/`500` and zero console errors). Header displays real Admin name (`Satyam`, NOT `John`), Navigation Branch selector loads both Phase 0.4 branches via `/api/v1/admin/navigation/branches` (1:1 isolation), and bell badge loads notifications. | [ ] |

---

## Phase 0.5: Navigation Shell, Branch Scope, Theme & Component Verification

| Step | Feature / Control | Target File / Scope | What to Test & Expected Result | Status |
|---|---|---|---|---|
| 0.5.1 | **Sidebar Default Horizontal Expansion** | `AdminShellRoute.tsx` / `AdminNavigationSidebar.tsx` | On all viewports `>= 768px` (including `1024px–1279px`), verify sidebar starts **horizontally expanded** by default. Click toggle button to collapse/expand and verify smooth width transition. | [ ] |
| 0.5.2 | **Mobile Sidebar Drawer** | `<= 767px` viewport | Open mobile hamburger menu, click a nav link, verify drawer closes; press `Escape` to close drawer. | [ ] |
| 0.5.3 | **Global Branch Scope Selector** | `AdminBranchProvider.tsx` / `AdminShellHeader.tsx` | Switch between `All Branches`, `Main Branch`, and `North Branch`; confirm pages re-query/filter cleanly. | [ ] |
| 0.5.4 | **User Identity in Header, Profile Menu & Logout Modal** | `AdminShellHeader.tsx`, `AdminShellProfileMenu.tsx`, `AdminShellLogoutModal.tsx` | Open profile dropdown and Sign Out modal: confirm real `userName` and `userEmail` display (zero hardcoded `John` or `john@libraryos.com`). Test Cancel keeps session. | [ ] |
| 0.5.5 | **Light / Dark Mode Contrast** | `ThemeProvider` (`AdminShellThemeToggle`) | Toggle Light ↔ Dark mode across dashboard, cards, tables, modals, and `SearchableCombobox`; verify all text and borders remain crisp and legible. | [ ] |
| 0.5.6 | **Domain Root Redirects (`11` domains)** | `/admin`, `/admin/admin_<domain>` | Verify `/admin` and all 11 business domain roots (`admin_dashboard`, `admin_members`, `admin_seats`, `admin_shifts`, `admin_lockers`, `admin_finance`, `admin_accounting`, `admin_assets`, `admin_staff`, `admin_settings`, `admin_communication`) resolve to their primary leaf route. | [ ] |
| 0.5.7 | **SearchableCombobox & Modal Scrollability** | `SearchableCombobox.tsx` + Admin Modals | Verify client/server search, keyboard (`ArrowUp`/`ArrowDown`/`Enter`/`Escape`), clear `X`, empty state, and vertical scrollability on tall modals. | [ ] |
| 0.5.8 | **Header Notifications Bell & Read Actions** | `AdminShellNotificationsMenu.tsx` / `/api/v1/admin/navigation/notifications` | Open Header Bell dropdown, mark single notification read (`PATCH .../notifications/:id/read`), click **Mark All Read** (`PATCH .../notifications/mark-all-read`), and hard-reload to confirm unread badge stays cleared. | [ ] |

---

## Phase 1: Settings, Profile, Branches & Security (Foundation)

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 1.1 | **Settings Profile — Overview, Subscription, Sessions & History** | `http://localhost:3000/admin/admin_settings/settings_profile` | `GET /api/v1/admin/settings/profile`<br>`GET .../profile/subscription`<br>`GET` / `DELETE .../profile/sessions/:sessionId`<br>`GET .../profile/history` | Verify `200 OK` across all read tabs: **Profile Overview**, **Platform Subscription** (real SaaS plan & quota usage from Phase 0.7), **Active Sessions** (revoke a non-current session via `DELETE .../sessions/:sessionId`), and **Login History**. | [ ] |
| 1.1.1 | **Settings Profile — Edit Profile Form** | `settings_profile?view=edit` (`AdminSettingsProfileEditForm.tsx`) | `PATCH /api/v1/admin/settings/profile` | **Negative:** Enter invalid email (`bad-email`) or blank Library Name → blocked by validation. **Positive:** Update Library Name, Contact Email, and Contact Phone; save (`200 OK`), hard-reload → verify NO `beforeunload` prompt and updated values persist. Test `AdminSettingsProfileUnsavedChangesDialog` by editing a field and switching tabs without saving. | [ ] |
| 1.1.2 | **Settings Profile — Change Password Form** | `settings_profile?view=password` (`AdminSettingsProfilePasswordForm.tsx`) | `PATCH /api/v1/admin/settings/profile/password` | **Negative:** Test wrong current password (`400`/`401`), mismatched new/confirm password, weak password, and same-as-current password. Verify password visibility toggles. | [ ] |
| 1.2 | **Settings Branches** | `http://localhost:3000/admin/admin_settings/settings_branches` | `GET /api/v1/admin/settings/branches` | Verify both Phase 0.4 branches appear with `Active: 2` count and accurate city/state/capacity. | [ ] |
| 1.2.1 | **Branch Edit Modal** | `settings_branches` → **Edit** (`AdminSettingsBranchesEditModal.tsx`) | `PUT /api/v1/admin/settings/branches/:branchId` | Verify `Active` radio is pre-selected; edit manager name, operating hours, capacity, or status (even with empty street address); save (`200 OK`) and reload to confirm persistence. | [ ] |
| 1.3 | **Settings Security — Policy, Sessions, Failed Logins, Blocked Users & Events** | `http://localhost:3000/admin/admin_settings/settings_security` | `GET` / `PUT /api/v1/admin/settings/security/policy`<br>`GET .../fraud-alerts`, `GET` / `DELETE .../sessions`<br>`GET .../failed-logins`, `GET .../events`<br>`GET .../users`, `PATCH .../users/:userId/status` | Test all 7 security tabs (`active-sessions`, `login-security`, `device-sessions`, `failed-logins`, `blocked-users`, `events` filter `all`/`password`/`account`/`2fa`/`session`, `audit-trail`). Update security policy (`PUT .../policy`), lock/unlock a staff account (`PATCH .../users/:userId/status`), and revoke single/other sessions (`DELETE .../sessions/:sessionId` / `.../sessions`) with reload persistence. | [ ] |
| 1.4 | **Settings Support — Tickets, Announcements & Cross-Portal Check** | `http://localhost:3000/admin/admin_settings/settings_support` | `GET` / `POST /api/v1/admin/support`<br>`GET /api/v1/admin/support/:id`<br>`GET /api/v1/admin/support/announcements` | **Negative:** Click **Create Ticket** → test `subject` (`3..160` chars) & `description` (`5..4000` chars) validation limits → verify inline errors block submit. **Positive:** Submit valid ticket (`POST 201`), open **Ticket Detail Dialog** (`GET .../:id`), check 4-tier Priority badges (`CRITICAL`/`HIGH`/`MEDIUM`/`LOW`), inspect **Announcements** tab (`GET .../announcements`), confirm pagination (`page=1&limit=100`), hard-reload → verify persistence. **Cross-portal check:** verify ticket appears in Superadmin `/superadmin/superadmin_support/support_tickets`. | [ ] |

---

## Phase 2: Seats, Shifts & Lockers Infrastructure (Before Members)

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 2.1 | **Shifts Management** | `http://localhost:3000/admin/admin_shifts/shifts_management` | `GET /api/v1/admin/shifts` | Verify Superadmin-seeded shifts (Phase 0.5) appear. | [ ] |
| 2.1.1 | **Shift Add, Edit, Import & Soft-Delete Confirmation** | `AdminShiftsManagementAddModal.tsx`, `AdminShiftsManagementEditModal.tsx`, `AdminShiftsManagementImportModal.tsx` | `POST /api/v1/admin/shifts`<br>`PATCH /api/v1/admin/shifts/:id`<br>`DELETE /api/v1/admin/shifts/:id` | **Negative:** Submit empty shift name or negative `monthlyFeeMinor` → validation blocks submit. **Positive:** Create shifts (`Morning`, `Evening`) even when `All Branches` is selected (`201`), verify real `monthlyFeeMinor` price displays (`700 / mo`, `800 / mo`) and real active member `occupancy`, edit a shift via **Edit Modal**, import shifts via **Import Modal** (test `H:mm` zero-padding e.g. `6:00`), test **Delete Confirmation Dialog** (`DELETE .../:id`) on a scratch shift, verify `AdminTablePagination`, and hard-reload to confirm PostgreSQL persistence (zero `localStorage` fallback). | [ ] |
| 2.2 | **Seats Management (CRUD + Status Toggle)** | `http://localhost:3000/admin/admin_seats/seats_management` (`AdminSeatFormModal.tsx`) | `GET` / `POST /api/v1/admin/seats`<br>`PATCH` / `DELETE /api/v1/admin/seats/:id` | Verify Phase 0.5/2.3 seats appear with real `seatCode` (`1`–`5`, not `—`) and pagination works. Open **`AdminSeatFormModal`** to **Create Seat** (`POST 201`) and **Edit Seat** (`PATCH .../:id`), toggle operational/maintenance status, **Soft-Delete** a test seat via confirmation dialog (`DELETE .../:id`), and hard-reload to verify persistence. | [ ] |
| 2.3 | **Seats Matrix & Bulk Generate** | `http://localhost:3000/admin/admin_seats/seats_matrix` | `GET /api/v1/admin/seats_shifts_lockers/seat-matrix` | Verify `200 OK` (no `401`). Switch shift tabs (`All`, `Morning`, `Evening`, etc.) and verify seat availability updates. | [ ] |
| 2.3.1 | **Seats Matrix — Bulk Generate & Detail Modals** | `AdminSeatsMatrixBulkGenerateModal.tsx`, `AdminSeatsMatrixSeatDetailModal.tsx` | `POST /api/v1/admin/seats_shifts_lockers/seat-matrix/seats`<br>`PATCH /api/v1/admin/seats_shifts_lockers/seat-matrix/:id/status` | Use **Bulk Generate** (`POST .../seat-matrix/seats`) to create a seat block (e.g. `A-01` to `A-10`), then open **Seat Detail Modal** (loads live shifts/plans/lockers) to allocate (`OCCUPIED`), mark maintenance (`MAINTENANCE`), or release (`FREE`). **Negative:** verify marking an actively occupied seat `FREE` while an active member is assigned is blocked. | [ ] |
| 2.4 | **Shifts Gap Analysis & Overstay Audit** | `http://localhost:3000/admin/admin_shifts/shifts_gap` (`AdminShiftsGapOverstayAuditTable.tsx`) | `GET /api/v1/admin/shifts/gap` | Verify `200 OK` (only `active = true` shifts with real `currency`). Test filtering by **any DB-created shift** (including custom shifts from 2.1.1), confirm exact `startTime – endTime`, verify bottom **Overstay Audit Table** syncs with shift filter + branch selector + pagination reset, and inspect vacant capacity/overlap breakdown. | [ ] |
| 2.5 | **Lockers Matrix** | `http://localhost:3000/admin/admin_lockers/lockers_matrix` | `GET /api/v1/admin/seats_shifts_lockers/lockers`<br>`GET /api/v1/admin/seats_shifts_lockers/lockers/policy` | Verify `200 OK` (no `401`) and persisted locker deposit/penalty policy loads cleanly from PostgreSQL. | [ ] |
| 2.5.1 | **Lockers — Settings Policy & Detail Modals** | `AdminLockersMatrixSettingsModal.tsx`, `AdminLockersMatrixDetailModal.tsx` | `POST /api/v1/admin/seats_shifts_lockers/lockers`<br>`PATCH /api/v1/admin/seats_shifts_lockers/lockers/:id`<br>`PUT /api/v1/admin/seats_shifts_lockers/lockers/policy` | Update locker policy (security deposit, lost-key penalty) via **Settings Modal** (`PUT .../policy`), hard-reload to confirm policy persists in DB, open **Detail Modal** to allot a locker, test lost-key penalty, and release locker. | [ ] |

---

## Phase 3: Membership Plans, Coupons & Enquiries (CRM Pipeline)

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 3.1 | **Membership Plans** | `http://localhost:3000/admin/admin_members/members_plans` | `GET /api/v1/admin/members/plans` | Verify `200 OK` (no `401`). Verify Phase 0.5 onboarded plans appear. | [ ] |
| 3.1.1 | **Plan Create/Edit, Delete & Pricing Rules Config** | `AdminMembersPlansFormDialog.tsx`, `AdminMembersPlansDeleteDialog.tsx` | `POST /api/v1/admin/members/plans`<br>`PATCH` / `DELETE /api/v1/admin/members/plans/:id`<br>`GET` / `PUT /api/v1/admin/members/plans/pricing-rules` | **Negative:** Submit empty plan name, `durationDays <= 0`, or negative price → blocked cleanly. **Positive:** Create 2 plans (e.g. `Full Day Standard`, `Morning Saver`), update shift multipliers & tenure discounts (`PUT .../pricing-rules`), edit/delete a test plan, and hard-reload to verify persistence. | [ ] |
| 3.2 | **Coupons & Discounts** | `http://localhost:3000/admin/admin_members/members_coupons` | `GET /api/v1/admin/members/coupons` | Verify `200 OK` (no `401`). | [ ] |
| 3.2.1 | **Coupon Create/Edit Dialog & Flyer Modal** | `AdminMembersCouponsDialog.tsx`, `AdminMembersCouponsFlyerModal.tsx` | `POST /api/v1/admin/members/coupons`<br>`PATCH /api/v1/admin/members/coupons/:id`<br>`DELETE /api/v1/admin/members/coupons/:id` | **Negative:** Empty code, duplicate coupon code (`409`), or `>100%` discount blocked. **Positive:** Create coupon `WELCOME100`, toggle active/inactive, open **Flyer Modal** preview, and hard-reload to confirm persistence. | [ ] |
| 3.3 | **Enquiries (CRM Pipeline — Table & Kanban)** | `http://localhost:3000/admin/admin_members/members_enquiries` | `GET /api/v1/admin/crm`<br>`GET /api/v1/admin/crm/staff` | Verify both **Table** and **Kanban** views render cleanly (no `"Table data is unavailable"`), handler dropdown loads branch staff (`GET /api/v1/admin/crm/staff`). Test search, status filter, pagination, and time-range filter. | [ ] |
| 3.3.1 | **Enquiry Add, Detail, Import & Bulk WhatsApp Modals** | `AdminMembersEnquiriesAddPage.tsx`, `AdminMembersEnquiriesDetailModal.tsx`, `AdminMembersEnquiriesImportModal.tsx`, `AdminMembersEnquiriesBulkWhatsAppModal.tsx` | `GET /api/v1/admin/crm/:id`<br>`POST /api/v1/admin/crm`<br>`PATCH /api/v1/admin/crm/:id/status`<br>`POST /api/v1/admin/crm/:id/follow-ups` | Add a new enquiry, open **Detail Modal** (`GET .../:id`), log a follow-up, transition status (`New` → `Visited` → `Interested` → `Converted`), test **Import Modal**, **Bulk WhatsApp Modal**, and CSV/Excel export. | [ ] |

---

## Phase 4: Members Directory & Blacklist (Core Member Lifecycle)

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 4.1 | **Members Directory** | `http://localhost:3000/admin/admin_members/members_directory` | `GET /api/v1/admin/members` | Verify `200 OK` (no `500`). Test search, status tabs (`All`, `Active`, `Expired`, `Suspended`, `Blocked`), and branch filter. | [ ] |
| 4.1.1 | **Member Directory — Filters, Edit/Delete, Ledger Detail, Waiver, Bulk Import & Export** | `members_directory` (`AdminMembersDirectoryDetailModals.tsx`, `AdminMembersDirectoryBulkImportModal.tsx`, `AdminMembersDirectoryBulkWhatsAppModal.tsx`) | `GET` / `POST /api/v1/admin/members`<br>`GET /api/v1/admin/members/:id`<br>`GET /api/v1/admin/members/:id/ledger`<br>`PATCH` / `DELETE /api/v1/admin/members/:id` | Test search, status tabs, branch filter, **Edit Member** (`PATCH .../:id`), **Delete Member** (`DELETE .../:id`) with confirmation & reload check, **Detail View + Payment/Incident Ledger** (`GET .../:id` + `.../:id/ledger` + Special Fee Waiver / Concession slip), **Bulk Import Modal**, **Bulk WhatsApp Modal**, and CSV/Excel/Roster Print exports. (Individual member admission is in `/manager/manager_members/members_new_admission`.) | [ ] |
| 4.2 | **Members Blacklist** | `http://localhost:3000/admin/admin_members/members_blacklist` | `GET /api/v1/admin/members/blacklist` | Verify `200 OK` (no `401`). | [ ] |
| 4.2.1 | **Blacklist Form Dialog & Action Modals** | `AdminMembersBlacklistFormDialog.tsx`, `AdminMembersBlacklistActionModals.tsx` | `POST /api/v1/admin/members/blacklist`<br>`PATCH .../revoke` | Blacklist a test member (`revokedSeat`/`revokedLocker`/`blockedBiometric`/`confiscatedDeposit`), reload page (verify no Zod parse error when `memberId`/`branchId` are `null`), then revoke/pardon via confirmation modal (`200 OK`) and reload to confirm `Pardoned`. | [ ] |

---

## Phase 5: Finance Operations

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 5.1 | **Finance Payments & Reversal** | `http://localhost:3000/admin/admin_finance/finance_payments` | `GET` / `POST /api/v1/admin/finance/payments`<br>`PATCH /api/v1/admin/finance/payments/:id/reverse` | Verify `200 OK` (no `401`). Record payments for Phase 4.1 members (Cash, UPI, Card, Bank), filter by mode/status/date, test **Reverse Payment** (`PATCH .../:id/reverse`) with confirmation on a test receipt, and verify persistence on reload. | [ ] |
| 5.1.1 | **Payment Receipt & Invoice Modals** | `AdminFinancePaymentReceiptModal.tsx`, `AdminFinancePaymentInvoiceModal.tsx` | `GET /api/v1/admin/finance/payments` | Open **Receipt Modal** and **Invoice Modal** for a payment; verify amount, member, branch, and print view. | [ ] |
| 5.2 | **Finance Refunds** | `http://localhost:3000/admin/admin_finance/finance_refunds` | `GET /api/v1/admin/finance/refunds`<br>`POST /api/v1/admin/finance/refunds` | Verify `200 OK` (no `401`). Submit a refund request against a Phase 5.1 payment. | [ ] |
| 5.2.1 | **Refund Detail & Disburse Modals** | `AdminFinanceRefundDetailModal.tsx`, `AdminFinanceRefundDisburseModal.tsx` | `PATCH /api/v1/admin/finance/refunds/:id/status` | Open **Detail Modal**, approve and disburse via **Disburse Modal** (or reject a second test refund), and verify status persists on reload. | [ ] |
| 5.3 | **Security Deposits** | `http://localhost:3000/admin/admin_finance/finance_security_deposits` | `GET /api/v1/admin/finance/security-deposits` | View held deposits for Phase 4.1 members. | [ ] |
| 5.3.1 | **Deposit Deduction & Refund Modals** | `AdminFinanceSecurityDepositsDeductionModal.tsx`, `AdminFinanceSecurityDepositsRefundModal.tsx` | `POST /api/v1/admin/finance/security-deposits`<br>`PATCH /api/v1/admin/finance/security-deposits/:id/settle` | Record a penalty deduction via **Deduction Modal**, then process net refund via **Refund Modal**. | [ ] |
| 5.4 | **Finance Referrals** | `http://localhost:3000/admin/admin_finance/finance_referrals` | `GET /api/v1/admin/finance/referrals` | View referral bonus claims. | [ ] |
| 5.4.1 | **Referral Redeem & Payout Voucher Modals** | `AdminFinanceReferralsRedeemModal.tsx`, `AdminFinanceReferralPayoutVoucherModal.tsx` | `POST /api/v1/admin/finance/referrals`<br>`POST /api/v1/admin/finance/referrals/:id/vouchers` | Approve/redeem a referral bonus via **Redeem Modal** and issue/open **Payout Voucher Modal**. | [ ] |
| 5.5 | **Auto-Suspend Rules & Suspended Members** | `http://localhost:3000/admin/admin_finance/finance_auto_suspend` | `GET` / `PUT /api/v1/admin/finance/auto-suspend/rules`<br>`GET /api/v1/admin/finance/auto-suspend/members` | Verify `200 OK` (no `500`, zero cross-module calls, zero `ADMIN_FINANCE_AUTO_SUSPEND.*` `IntlError`). Click `Toggle Grace (3d/7d)` (`PUT 200`), hard-reload page, and confirm updated grace days (`3 days` ↔ `7 days`) persist alongside suspended members list. | [ ] |
| 5.5.1 | **Auto-Suspend Execution, Restore, Kiosk & WhatsApp Modals** | `AdminFinanceAutoSuspendKioskModal.tsx`, `AdminFinanceAutoSuspendWhatsAppModal.tsx` | `POST /api/v1/admin/finance/auto-suspend/execute/:branchId`<br>`PATCH /api/v1/admin/finance/auto-suspend/members/:memberId/restore` | Test **Execute Auto-Suspend** (`POST .../execute/:branchId`), **Manual Restore** (`PATCH .../members/:memberId/restore` back to `ACTIVE`), **Kiosk Modal**, and **WhatsApp Reminder Modal** with reload persistence. | [ ] |

---

## Phase 6: Accounts & Assets

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 6.1 | **Daily Settlement & Print/Export** | `http://localhost:3000/admin/admin_accounting/accounts_daily_settlement` | `GET /api/v1/admin/accounts/daily-settlements`<br>`GET /api/v1/admin/accounts/daily-settlements/kpis`<br>`GET /api/v1/admin/accounts/daily-settlements/:id` | Verify shift settlement rows, detail inspection (`GET .../:id`), date/branch/status filters, KPIs (`200 OK`), Print Summary/Voucher, and CSV/Excel exports. | [ ] |
| 6.1.1 | **Settlement Verify, Approval & Discrepancy Modals** | `AdminAccountsDailySettlementApprovalModal.tsx`, `AdminAccountsDailySettlementDiscrepancyModal.tsx` | `PATCH /api/v1/admin/accounts/daily-settlements/:id/verify`<br>`PATCH /api/v1/admin/accounts/daily-settlements/:id/approve`<br>`PATCH /api/v1/admin/accounts/daily-settlements/:id/flag-discrepancy` | Approve a pending settlement via **Approval Modal** (`PATCH .../approve`) and flag discrepancy resolution (`DEDUCT_SALARY`, `CARRY_FORWARD`, `IMMEDIATE_DEPOSIT`, loss write-off) via **Discrepancy Modal** (`PATCH .../flag-discrepancy`), confirming status persists after reload and duplicate verification of already approved rows is rejected. | [ ] |
| 6.2 | **Accounts Expenses** | `http://localhost:3000/admin/admin_accounting/accounts_expenses` | `GET /api/v1/admin/accounting/expenses` | Verify expenses list, `AdminAccountsExpensesFilterSection`, date range tabs, pagination, and CSV/Excel export. | [ ] |
| 6.2.1 | **Expense Add, Approval, Rejection, Voucher & Delete Modals** | `AdminAccountsExpensesAddPage.tsx`, `AdminAccountsExpensesApprovalModal.tsx`, `AdminAccountsExpensesRejectionModal.tsx`, `AdminAccountsExpenseVoucherModal.tsx`, `AdminAccountingDeleteConfirmationDialog.tsx` | `GET /api/v1/admin/accounting/expenses/:id`<br>`POST /api/v1/admin/accounting/expenses`<br>`PATCH .../expenses/:id/approval`<br>`DELETE /api/v1/admin/accounting/expenses/:id` | **Negative:** Submit empty title or `amount <= 0` → validation blocks submit. **Positive:** Create an expense (e.g. `₹2,500` `Electricity Bill` for `Main Campus` even with `All Branches` active in header), hard-reload and verify **`₹2,500.00`** (not `₹25.00`) persists across KPIs and table; approve/reject via modal, inspect voucher, and soft-delete a test expense via **`AdminAccountingDeleteConfirmationDialog`**. | [ ] |
| 6.3 | **Financial Reports (P&L)** | `http://localhost:3000/admin/admin_accounting/accounts_financial_reports` | `GET /api/v1/admin/accounting/reports/financial` | Verify `200 OK` (no `500`). Switch **Monthly / Quarterly / Annual / Custom** periods; **Negative:** enter inverted custom dates (`startDate > endDate`) → verify `DATE_ORDER_ERROR` alert displays without querying. Confirm Total Income, Expenses, Refunds, Net Profit summary KPIs, monthly chart, and category breakdown reflect Phases 5–6 data. | [ ] |
| 6.4 | **Seat Gap Report** | `http://localhost:3000/admin/admin_accounting/accounts_seat_gap_report` | `GET /api/v1/admin/accounting/reports/seat-gap` | Verify `200 OK` even when `floorLabel` (`zone_label`), `shiftName`, or `branchName` are `null` (no `"Invalid seat gap report payload returned from server."`). Test `AdminAccountsSeatGapReportSeatGapFilterSection`, pagination, and revenue leakage metrics. | [ ] |
| 6.5 | **Assets Register** | `http://localhost:3000/admin/admin_assets/assets_register` | `GET /api/v1/admin/assets` | Verify assets list, category/status filters, pagination, and KPIs (`GET /api/v1/admin/assets/kpis`) with zero `ADMIN_ASSETS_REGISTER.*` `IntlError`. | [ ] |
| 6.5.1 | **Assets Add, Detail & AMC Modals** | `AdminAssetsRegisterAddModal.tsx`, `AdminAssetsRegisterDetailModal.tsx`, `AdminAssetsRegisterAmcModal.tsx` | `POST /api/v1/admin/assets`<br>`PATCH /api/v1/admin/assets/:id`<br>`PATCH /api/v1/admin/assets/:id/amc`<br>`DELETE /api/v1/admin/assets/:id` | **Negative:** Empty asset code/name/cost blocked. **Positive:** Verify `Branch *` `SearchableCombobox` lists real branches (not `0 branches`), add an asset (`₹15,000`, `POST 201`), hard-reload to confirm persistence (`TOTAL CAPITAL EXPENDITURE`), and inspect **Detail** / **AMC** modals. | [ ] |

---

## Phase 7: Staff Management (Cross-Portal Handoff to Manager)

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 7.1 | **Staff Directory, Create Branch Manager, Soft-Delete & Audit Tabs** | `http://localhost:3000/admin/admin_staff/staff_directory` (`AdminStaffDirectoryCreateManagerForm.tsx`) | `GET` / `POST /api/v1/admin/staff_users`<br>`GET` / `PATCH` / `DELETE /api/v1/admin/staff_users/:id`<br>`GET` / `DELETE .../staff_users/sessions`<br>`GET .../history`, `GET .../activity` | Create a **Branch Manager** assigned to a Phase 0.4 Branch and a regular staff member (**Negative:** duplicate platform email/username returns `409 Conflict` and must NOT reset form or open credentials modal). Filter by header branch (`branchId` match), update status (`Active` / `Suspended` / `Deactivated`), **Soft-Delete** a test record via confirmation dialog (`DELETE .../:id`), inspect **Sessions / Login History / Activity** tabs (`al.reason` detail), revoke a staff session (`DELETE .../sessions/:sessionId` confirmation modal), export CSV/Excel/Print, and **verify the Manager can sign in at `/auth/login` → `/manager`**. | [ ] |
| 7.2 | **Staff Attendance, Date Tabs, Roster, Regularize & Leave Decision Modals** | `http://localhost:3000/admin/admin_staff/staff_attendance` (`AdminStaffAttendanceMarkModal.tsx`) | `GET /api/v1/admin/staff_attendance`, `/roster`, `/leaves`<br>`POST /api/v1/admin/staff_attendance`, `/roster`, `/regularize`, `/leaves`<br>`PATCH .../leaves/:id/decision` | Switch **Date Selector Tabs** (`All Dates`, `Today`, `Yesterday`, `Pick Date`) verifying query sync and real DB `role`/`branchName` columns. Mark attendance via **Mark Modal** (`POST`), inspect **Shift Duty Roster** tab (`GET`/`POST .../roster`), regularize an entry with `HH:mm` → ISO `checkInAt`/`checkOutAt` + `regularizationNote` (`POST .../regularize`), submit an **`EMERGENCY`** leave request & **Approve / Reject** (`PATCH .../leaves/:id/decision`; **Negative:** duplicate decision returns `409 Conflict`), and export Monthly Muster Roll. | [ ] |
| 7.3 | **Staff Payroll, Cycle/Status Filters, Bulk Disburse & Salary Slip Modals** | `http://localhost:3000/admin/admin_staff/staff_payroll` (`AdminStaffPayrollDisburseConfirmModal.tsx`, `AdminStaffPayrollSalarySlipModal.tsx`) | `GET` / `POST /api/v1/admin/staff_payroll`<br>`POST /api/v1/admin/staff_payroll/disburse`<br>`GET /api/v1/admin/staff_payroll/:id/slip` | Generate/inspect monthly payroll for Phase 7.1 staff (verify minor-unit paise → INR rupee amounts, real `roleLabel`, and `bankDetails`). Test **Payroll Cycle** dynamic month pills (`All Months` + recent cycles) and **Filter Status** (`All Statuses` / `Pending Payout` / `Disbursed` / `On Hold`). Test **Single Disburse** & **Bulk Disburse** (confirm `ON_HOLD` rows have row Disburse disabled and are excluded from `Bulk Disburse (N)` count, and already-disbursed rows return `409 Conflict`), inspect/print **Salary Slip Modal** (`GET .../:id/slip`), and export CSV/Excel/WhatsApp Slip. | [ ] |

---

## Phase 8: Communication & Final Dashboard Verification

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 8.1 | **Communication Notices** | `http://localhost:3000/admin/admin_communication/communication_notices` (`AdminCommunicationNoticeModal.tsx`, `AdminCommunicationNoticesConfirmDialogs.tsx`) | `GET` / `POST /api/v1/admin/communication/notices`<br>`PATCH /api/v1/admin/communication/notices/:id`<br>`POST .../notices/:id/broadcast`<br>`DELETE .../notices/:id` | Verify `200 OK` (no `401`, zero `ADMIN_COMMUNICATION.NOTICE_*` `IntlError`). **Negative:** Empty title/message blocked. **Positive:** Publish a notice (`POST 201`), edit it (`PATCH .../:id`), dispatch broadcast (`POST .../:id/broadcast`), test WhatsApp Web share, hard-reload to confirm persistence, and delete a test notice. | [ ] |
| 8.2 | **Communication Complaints** | `http://localhost:3000/admin/admin_communication/communication_complaints` (`AdminCommunicationComplaintsComplaintAddModal.tsx`, `AdminCommunicationComplaintDetailModal.tsx`) | `GET` / `POST /api/v1/admin/communication/complaints`<br>`PATCH /api/v1/admin/communication/complaints/:id/status` | Verify `200 OK` (no `401`). Submit a complaint via **Add Modal** (including anonymous toggle), open **Detail Modal**, transition status (`Open` → `In-Progress` → `Resolved` / `Escalated`) with resolution note, and export CSV/Excel. | [ ] |
| 8.3 | **Notification Center** | `http://localhost:3000/admin/admin_communication/communication_notification_center` | `GET` / `POST /api/v1/admin/communication/notifications`<br>`PATCH .../mark-all-read`, `PATCH .../:id/read` | Verify notifications load (including Superadmin-dispatched notifications), mark single notification read, mark-all-read, confirm unread count clears and persists on reload, and filter by category (`Finance`, `CRM`, `Operations`, `Attendance`, `High Only`). | [ ] |
| 8.4 | **WhatsApp Templates** | `http://localhost:3000/admin/admin_communication/communication_whatsapp_templates` (`AdminCommunicationWhatsappTemplatesEditModal.tsx`, `AdminCommunicationWhatsappTemplatesTestModal.tsx`) | `GET` / `POST /api/v1/admin/communication/whatsapp/templates`<br>`PATCH` / `DELETE /api/v1/admin/communication/whatsapp/templates/:id` | Create/edit a template (`201`/`200`), reload page and verify template title renders cleanly (zero `TypeError: toLowerCase` or `IntlError`), verify variable preview (`{name}`, `{amount}`), test **Test Send Modal**, and soft-delete a custom template (`DELETE .../:id`). | [ ] |
| 8.5 | **WhatsApp Logs & Retry Dispatch** | `http://localhost:3000/admin/admin_communication/communication_whatsapp_logs` (`AdminCommunicationWhatsappLogsFilterBar.tsx`, `AdminCommunicationWhatsappLogsViewModal.tsx`) | `GET` / `POST /api/v1/admin/communication/whatsapp/logs`<br>`PATCH /api/v1/admin/communication/whatsapp/logs/:id/status` | Filter logs by status/type/search via **Filter Bar**, inspect message preview via **View Modal**, test **Retry Failed** (`PATCH .../:id/status`), reload to confirm persistence, and export CSV/Excel. | [ ] |
| 8.6 | **Dashboard Reports** | `http://localhost:3000/admin/admin_dashboard/dashboard_reports` | `GET /api/v1/admin/reports` | Switch date range tabs (`This month`, `Last 3 months`, `This year`), change branch filter, click **Export CSV** and **Print / Save PDF** (all enabled). | [ ] |
| 8.7 | **Final Dashboard Overview & Branch Leaderboard Check** | `http://localhost:3000/admin/admin_dashboard/dashboard_overview` | `GET /api/v1/admin/dashboard/overview`<br>`GET /api/v1/admin/dashboard/overview/branch-summary` | Confirm all KPIs (Active Members, Occupied Seats, Monthly Revenue, Pending Dues) and **Branch Leaderboard** (`GET .../branch-summary` across `thisMonth`/`last3Months`/`thisYear`) match real Phase 1–8 data with zero `[role="alert"]` banners. | [ ] |
| 8.8 | **Full Logout & Auth Guard** | Header Profile Menu → **Log out** → `/auth/login` | `AdminShellLogoutModal.tsx` | Open profile menu → click **Log out** → confirm logout modal → verify redirect to `/auth/login` and session cleared; navigate to `/admin/admin_dashboard/dashboard_overview` → verify backend returns `401 Unauthorized` (no protected data leaked). | [ ] |

---

## Admin Supervisory vs Manager Operational Scope
Several Admin modules are intentionally supervisory/audit views where operational creation happens in the **Manager Portal** (`/manager`):
- `members_directory` (`4.1`): Supervisory directory + Bulk Import/WhatsApp (individual student admission is in `/manager/manager_members/members_new_admission`).
- `lockers_matrix` (`2.5`): Grid/Table + Settings modal (locker creation/allotment is in `/manager`).
- `finance_payments`, `finance_refunds`, `finance_security_deposits`, `finance_referrals` (`5.1`–`5.4`): Ledger, refund review, and escrow views (counter fee collection is in `/manager/manager_finance/finance_collect_fee`).
- `accounts_daily_settlement` (`6.1`): Audit/approval view (shift cash closing is submitted from `/manager`).
- `settings_security` (`1.3`): Supports updating security policy (`PUT`), locking/unlocking staff accounts (`PATCH .../users/:userId/status`), revoking sessions (`DELETE`), and inspecting failed logins & audit events.

---

## Complete Coverage Ledger
- **Frontend Leaf Pages Covered:** `34 / 34` active Admin leaf routes (`2` Dashboard + `5` Members + `2` Seats + `2` Shifts + `1` Lockers + `5` Finance + `4` Accounting + `1` Assets + `3` Staff + `4` Settings + `5` Communication) + `/auth/login` + `6` Superadmin Phase 0 provisioning screens.
- **Modals / Dialogs / Filters / Pagination / Forms Covered:** All Admin modal/dialog/filter/pagination/form components mapped to explicit steps with zero phantom/404 routes.
- **Domain Root Redirects (`11` business domains + `admin_navigation`):** `/admin/admin_dashboard`, `/admin/admin_members`, `/admin/admin_seats`, `/admin/admin_shifts`, `/admin/admin_lockers`, `/admin/admin_finance`, `/admin/admin_accounting`, `/admin/admin_assets`, `/admin/admin_staff`, `/admin/admin_settings`, `/admin/admin_communication`.
- **Cross-Portal Flows Verified:**
  1. Superadmin → Plan + Library + 2 Branches + Onboarding Setup (Shifts/Seats/Plans) + Admin Temp Password + Subscription → Admin Forced Password Reset → Admin Re-login.
  2. Admin `settings_support` Ticket → Superadmin `support_tickets`.
  3. Admin `staff_directory` Branch Manager Creation → Manager `/auth/login` → `/manager`.

---

## Backend API Verification Matrix (Admin)

| Domain | Endpoint | Methods | Phase |
|---|---|---|---|
| **Navigation Shell** | `/api/v1/admin/navigation/branches`, `/notifications`, `/notifications/mark-all-read`, `/notifications/:id/read` | `GET`, `PATCH` | Phase 0.10 / 0.5.3 / 0.5.8 |
| **Dashboard Overview** | `/api/v1/admin/dashboard/overview`, `/branch-summary` | `GET` | Phase 0.10 / 8.7 |
| **Dashboard Reports** | `/api/v1/admin/reports` | `GET` (`range`) | Phase 8.6 |
| **Settings Profile** | `/api/v1/admin/settings/profile`, `/password`, `/subscription`, `/sessions`, `/:sessionId`, `/history` | `GET`, `PATCH`, `DELETE` | Phase 0.8 / 1.1 |
| **Settings Branches** | `/api/v1/admin/settings/branches`, `/:branchId` | `GET`, `PUT` | Phase 0.10 / 1.2 |
| **Settings Security** | `/api/v1/admin/settings/security/policy`, `/fraud-alerts`, `/sessions`, `/failed-logins`, `/users`, `/:userId/status`, `/events` | `GET`, `PUT`, `PATCH`, `DELETE` | Phase 1.3 |
| **Settings Support** | `/api/v1/admin/support`, `/announcements`, `/:id` | `GET`, `POST` | Phase 1.4 |
| **Shifts & Gap** | `/api/v1/admin/shifts`, `/:id`, `/shifts/gap` | `GET`, `POST`, `PATCH`, `DELETE` | Phase 2.1 / 2.4 |
| **Seats & Matrix** | `/api/v1/admin/seats`, `/:id`, `/seats_shifts_lockers/seat-matrix`, `/seats`, `/:id/status` | `GET`, `POST`, `PATCH`, `DELETE` | Phase 2.2 / 2.3 |
| **Lockers Matrix** | `/api/v1/admin/seats_shifts_lockers/lockers`, `/policy`, `/:id` | `GET`, `POST`, `PUT`, `PATCH` | Phase 2.5 |
| **Membership Plans** | `/api/v1/admin/members/plans`, `/pricing-rules`, `/:id` | `GET`, `POST`, `PUT`, `PATCH`, `DELETE` | Phase 3.1 |
| **Member Coupons** | `/api/v1/admin/members/coupons`, `/:id` | `GET`, `POST`, `PATCH`, `DELETE` | Phase 3.2 |
| **Enquiries (CRM)** | `/api/v1/admin/crm`, `/staff`, `/:id`, `/:id/status`, `/:id/follow-ups` | `GET`, `POST`, `PATCH` | Phase 3.3 |
| **Members Directory** | `/api/v1/admin/members`, `/:id`, `/:id/ledger` | `GET`, `POST`, `PATCH`, `DELETE` | Phase 4.1 |
| **Members Blacklist** | `/api/v1/admin/members/blacklist`, `/:id/revoke` | `GET`, `POST`, `PATCH` | Phase 4.2 |
| **Finance Payments** | `/api/v1/admin/finance/payments`, `/:id/reverse` | `GET`, `POST`, `PATCH` | Phase 5.1 |
| **Finance Refunds** | `/api/v1/admin/finance/refunds`, `/:id/status` | `GET`, `POST`, `PATCH` | Phase 5.2 |
| **Security Deposits** | `/api/v1/admin/finance/security-deposits`, `/:id/settle` | `GET`, `POST`, `PATCH` | Phase 5.3 |
| **Finance Referrals** | `/api/v1/admin/finance/referrals`, `/:id/vouchers` | `GET`, `POST` | Phase 5.4 |
| **Auto-Suspend** | `/api/v1/admin/finance/auto-suspend/rules`, `/members`, `/execute/:branchId`, `/members/:memberId/restore` | `GET`, `PUT`, `POST`, `PATCH` | Phase 5.5 |
| **Daily Settlement** | `/api/v1/admin/accounts/daily-settlements`, `/kpis`, `/:id`, `/:id/verify`, `/:id/approve`, `/:id/flag-discrepancy` | `GET`, `POST`, `PATCH` | Phase 6.1 |
| **Expenses** | `/api/v1/admin/accounting/expenses`, `/categories`, `/:id`, `/:id/approval` | `GET`, `POST`, `PATCH`, `DELETE` | Phase 6.2 |
| **Financial Reports** | `/api/v1/admin/accounting/reports/financial` | `GET` | Phase 6.3 |
| **Seat Gap Report** | `/api/v1/admin/accounting/reports/seat-gap` | `GET` | Phase 6.4 |
| **Assets Register** | `/api/v1/admin/assets`, `/:id`, `/:id/amc`, `/kpis` | `GET`, `POST`, `PATCH`, `DELETE` | Phase 6.5 |
| **Staff Directory** | `/api/v1/admin/staff_users`, `/sessions`, `/history`, `/activity`, `/:id` | `GET`, `POST`, `PATCH`, `DELETE` | Phase 7.1 |
| **Staff Attendance** | `/api/v1/admin/staff_attendance`, `/roster`, `/leaves`, `/regularize`, `/leaves/:id/decision` | `GET`, `POST`, `PATCH` | Phase 7.2 |
| **Staff Payroll** | `/api/v1/admin/staff_payroll`, `/disburse`, `/:id/slip` | `GET`, `POST` | Phase 7.3 |
| **Notices** | `/api/v1/admin/communication/notices`, `/:id`, `/:id/broadcast` | `GET`, `POST`, `PATCH`, `DELETE` | Phase 8.1 |
| **Complaints** | `/api/v1/admin/communication/complaints`, `/:id/status` | `GET`, `POST`, `PATCH` | Phase 8.2 |
| **Notifications** | `/api/v1/admin/communication/notifications`, `/mark-all-read`, `/:id/read` | `GET`, `POST`, `PATCH` | Phase 8.3 |
| **WhatsApp Templates** | `/api/v1/admin/communication/whatsapp/templates`, `/:id` | `GET`, `POST`, `PATCH`, `DELETE` | Phase 8.4 |
| **WhatsApp Logs** | `/api/v1/admin/communication/whatsapp/logs`, `/:id/status` | `GET`, `POST`, `PATCH` | Phase 8.5 |
