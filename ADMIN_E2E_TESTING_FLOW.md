# Admin End-to-End Testing Flow (Phase-Wise Master Playbook)

> **Purpose:** Complete, zero-optional, dependency-ordered testing guide for **100% of Admin** (all **8 Domain Containers**, **34 Leaf UI Pages**, **all Modals/Dialogs/Filters/Exports**, **Superadmin → Admin Provisioning Handoff**, and **Backend APIs**) — usable by both **Human QA** and **Autonomous AI Agents**.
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
1. **Network Gate:** Zero unexpected `4xx`/`5xx` responses (`400 VALIDATION.DTO.FAILED`, `401`, `403`, `404`, `500 SYSTEM.REQUEST.FAILED`).
2. **Console Gate:** Zero uncaught JS exceptions, `TypeError`s, or `IntlError: MISSING_MESSAGE`.
3. **Reload Persistence Gate:** Every `POST` / `PUT` / `PATCH` / `DELETE` mutation must be verified after a **full page reload** (`F5`) — never pass based on optimistic UI state alone.
4. **Currency & Identity Gate:** Monetary amounts must match minor-unit conversion (e.g. `₹2,500` → `₹2,500.00`, never `₹25.00`); header/profile must show the real authenticated user (never `"John"` or `"Demo profile"`).
5. **Live Copy Gate:** No stale `"demo only"`, `"validation is local only"`, or `"contract is not supplied"` banners/buttons when `NEXT_PUBLIC_FRONTEND_DEMO_MODE=false`.

---

## Phase 0: Superadmin Provisioning & Cross-Portal Handoff (Mandatory)

> **Execution Rule:** Every step in Phase 0 is **mandatory** (nothing optional). Admin depends on Library, Branches, Plan, Subscription, Onboarding Shifts/Seats/Plans, and Admin Credentials created in Superadmin.

| Step | Portal / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 0.1 | **Superadmin Sign In** | `http://localhost:3000/auth/login` | `POST /api/auth/login` | Sign in as `superadmin@library.com`. Verify `200 OK`, JWT stored, redirect to `/superadmin/superadmin_dashboard`. | [ ] |
| 0.2 | **Create SaaS Plan** | `http://localhost:3000/superadmin/superadmin_plans/plans_pricing_catalog` | `POST /api/v1/superadmin/plans/catalog` | Create a SaaS plan (e.g. `Pro Library Plan`) with monthly/yearly pricing, `maxBranches >= 2`, `maxMembers >= 100`. Verify `201` and persistence on reload. | [ ] |
| 0.3 | **Create Library Account** | `http://localhost:3000/superadmin/superadmin_libraries/libraries_overview` | `POST /api/v1/superadmin/libraries/directory` | Create a new Library selecting the Phase 0.2 Plan and State/UT `SearchableCombobox`. Capture `libraryId`. Verify `201` and reload persistence. | [ ] |
| 0.4 | **Create Branches (Main + Secondary)** | `http://localhost:3000/superadmin/superadmin_branches/branches_overview` | `POST /api/v1/superadmin/branches` | Select the Phase 0.3 Library in `SearchableCombobox`, create **2 branches** (e.g. `Main Branch`, `North Branch`) with valid Indian State/UT `SearchableCombobox`, pincode, and seat capacity. Verify both appear in table. | [ ] |
| 0.5 | **Onboarding Setup Wizard (Shifts, Seats, Plans)** | `http://localhost:3000/superadmin/superadmin_libraries/libraries_onboarding_setup` | `GET /api/v1/superadmin/libraries/onboarding/state`<br>`POST /api/v1/superadmin/libraries/onboarding/save` | Complete Steps 1–4 (Branch Details, Initial Shifts, Initial Seats, Initial Membership Plans) for `?libraryId=<uuid>` and click **Launch Library Setup** on Step 5. | [ ] |
| 0.6 | **Create Library Admin User (Temp Password)** | `http://localhost:3000/superadmin/superadmin_users/users_directory` | `POST /api/v1/superadmin/users/directory` | Create an Admin user (`role: admin`, mandatory `libraryId` from Phase 0.3, full name e.g. `Satyam`, email, temporary password). Verify `201 Created`. | [ ] |
| 0.7 | **Activate Library Subscription** | `http://localhost:3000/superadmin/superadmin_subscriptions/subscriptions_overview` | `POST /api/v1/superadmin/subscriptions` | Create active subscription linking the Phase 0.3 Library + Phase 0.2 SaaS Plan. | [ ] |
| 0.8 | **Admin First Login & Forced Password Reset** | `http://localhost:3000/auth/login` → `/admin/admin_settings/settings_profile?view=password&forcePasswordReset=1` | `POST /api/auth/login` → `PATCH /api/v1/admin/settings/profile/password` | Sign out of Superadmin. Sign in with the Admin email + temp password (`mustChangePassword: true`). Verify automatic redirect to forced password reset. Submit current + new + confirm password (`200 OK`) and verify redirect to `/admin/admin_dashboard/dashboard_overview`. | [ ] |
| 0.9 | **Admin Re-Login With New Password** | `http://localhost:3000/auth/login` | `POST /api/auth/login` | Sign out and sign back in with the **new** password (`mustChangePassword: false`). Verify direct landing on `/admin/admin_dashboard/dashboard_overview`. | [ ] |
| 0.10 | **Admin Dashboard Baseline Check** | `http://localhost:3000/admin/admin_dashboard/dashboard_overview` | `GET /api/v1/admin/dashboard/overview`<br>`GET /api/v1/admin/settings/branches` | Verify `200 OK` (zero `401`/`403`/`500` and zero console errors). Header displays real Admin name (`Satyam`, NOT `John`), and Branch selector lists both Phase 0.4 branches. | [ ] |

---

## Phase 0.5: Navigation Shell, Branch Scope, Theme & Component Verification

| Step | Feature / Control | Target File / Scope | What to Test & Expected Result | Status |
|---|---|---|---|---|
| 0.5.1 | **Sidebar Default Horizontal Expansion** | `AdminShellRoute.tsx` / `AdminNavigationSidebar.tsx` | On all viewports `>= 768px` (including `1024px–1279px`), verify sidebar starts **horizontally expanded** by default. Click toggle button to collapse/expand and verify smooth width transition. | [ ] |
| 0.5.2 | **Mobile Sidebar Drawer** | `<= 767px` viewport | Open mobile hamburger menu, click a nav link, verify drawer closes; press `Escape` to close drawer. | [ ] |
| 0.5.3 | **Global Branch Scope Selector** | `AdminBranchProvider.tsx` / `AdminShellHeader.tsx` | Switch between `All Branches`, `Main Branch`, and `North Branch`; confirm pages re-query/filter cleanly. | [ ] |
| 0.5.4 | **User Identity in Header, Profile Menu & Logout Modal** | `AdminShellHeader.tsx`, `AdminShellProfileMenu.tsx`, `AdminShellLogoutModal.tsx` | Open profile dropdown and Sign Out modal: confirm real `userName` and `userEmail` display (zero hardcoded `John` or `john@libraryos.com`). Test Cancel keeps session. | [ ] |
| 0.5.5 | **Light / Dark Mode Contrast** | `ThemeProvider` (`AdminShellThemeToggle`) | Toggle Light ↔ Dark mode across dashboard, cards, tables, modals, and `SearchableCombobox`; verify all text and borders remain crisp and legible. | [ ] |
| 0.5.6 | **Domain Root Redirects (`8` domains)** | `/admin`, `/admin/admin_<domain>` | Verify `/admin` and all 8 domain roots (`admin_dashboard`, `admin_members`, `admin_seats_shifts_lockers`, `admin_finance`, `admin_accounts_assets`, `admin_staff`, `admin_settings`, `admin_communication`) resolve to their primary leaf route. | [ ] |
| 0.5.7 | **SearchableCombobox & Modal Scrollability** | `SearchableCombobox.tsx` + Admin Modals | Verify client/server search, keyboard (`ArrowUp`/`ArrowDown`/`Enter`/`Escape`), clear `X`, empty state, and vertical scrollability on tall modals. | [ ] |

---

## Phase 1: Settings, Profile, Branches & Security (Foundation)

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 1.1 | **Settings Profile — Overview & Subscription** | `http://localhost:3000/admin/admin_settings/settings_profile` | `GET /api/v1/admin/settings/profile` | Verify `200 OK` (no `404`). Inspect **Profile Overview** and **Platform Subscription** tab (reflects Phase 0.7 plan/status). | [ ] |
| 1.1.1 | **Settings Profile — Edit Profile Form** | `settings_profile?view=edit` (`AdminSettingsProfileEditForm.tsx`) | `PATCH /api/v1/admin/settings/profile` | Update Library Name, Contact Email, and Contact Phone; save (`200 OK`), refresh page, and verify persistence. Test `AdminSettingsProfileUnsavedChangesDialog` by editing a field and switching tabs without saving. | [ ] |
| 1.1.2 | **Settings Profile — Change Password Form** | `settings_profile?view=password` (`AdminSettingsProfilePasswordForm.tsx`) | `PATCH /api/v1/admin/settings/profile/password` | Verify validation rules (mismatch, same password) and password visibility toggles. | [ ] |
| 1.2 | **Settings Branches** | `http://localhost:3000/admin/admin_settings/settings_branches` | `GET /api/v1/admin/settings/branches` | Verify both Phase 0.4 branches appear with `Active: 2` count and accurate city/state/capacity. | [ ] |
| 1.2.1 | **Branch Edit Modal** | `settings_branches` → **Edit** (`AdminSettingsBranchesEditModal.tsx`) | `PUT /api/v1/admin/settings/branches/:branchId` | Verify `Active` radio is pre-selected; edit manager name, operating hours, capacity, or status (even with empty street address); save (`200 OK`) and reload to confirm persistence. | [ ] |
| 1.3 | **Settings Security** | `http://localhost:3000/admin/admin_settings/settings_security` | `GET /api/v1/admin/settings/security/policy` | Verify `200 OK` (read-only policy view in Admin). | [ ] |
| 1.4 | **Settings Support — Tickets & Cross-Portal Check** | `http://localhost:3000/admin/admin_settings/settings_support` | `GET` / `POST /api/v1/admin/support` | Verify tickets panel renders directly (no unavailable banner). Submit a ticket via `AdminSettingsSupportCreateTicketForm` (`201`). **Cross-portal check:** verify ticket appears in Superadmin `/superadmin/superadmin_support/support_tickets`. | [ ] |

---

## Phase 1.5: Settings — Library & Branch Settings (Tenant Configuration)

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 1.5.1 | **Settings Library — Overview & Form** | `http://localhost:3000/admin/admin_settings/settings_library` | `GET` / `PUT /api/v1/admin/settings/library` | Verify `200 OK` (no `401`/`404`). View library profile: name, code, address, city, **State/UT (`SearchableCombobox`: 36 Indian States/UTs)**, pincode, GSTIN, phone, email, **Timezone (`SearchableCombobox`)**, **Currency (`SearchableCombobox`)**, late fee rules, operating hours. Edit and save → reload to confirm persistence. | [ ] |
| 1.5.2 | **Settings Branch — Overview & Form** | `http://localhost:3000/admin/admin_settings/settings_branch` | `GET` / `PUT /api/v1/admin/settings/branch` | Verify `200 OK`. View branch profile: name, code (read-only), address, city, **State/UT (`SearchableCombobox`)**, pincode, **Manager (`SearchableCombobox` → debounced server search on `/api/v1/admin/staff/directory?search=...`)**, phone, email, **Shift (`SearchableCombobox`)**, seat count, operating hours, status. Edit and save → reload to confirm persistence. | [ ] |

---

## Phase 2: Seats, Shifts & Lockers Infrastructure (Before Members)

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 2.1 | **Shifts Management** | `http://localhost:3000/admin/admin_seats_shifts_lockers/shifts_management` | `GET /api/v1/admin/shifts` | Verify Superadmin-seeded shifts (Phase 0.5) appear. | [ ] |
| 2.1.1 | **Shift Add, Edit & Import Modals** | `AdminShiftsManagementAddModal.tsx`, `AdminShiftsManagementEditModal.tsx`, `AdminShiftsManagementImportModal.tsx` | `POST` / `PATCH` / `DELETE /api/v1/admin/shifts` | Create shifts (`Morning`, `Evening`) even when `All Branches` is selected in global header (`201`), verify real `monthlyFeeMinor` price displays (`700 / mo`, `800 / mo`), edit a shift, and reload to confirm persistence. | [ ] |
| 2.2 | **Seats Management** | `http://localhost:3000/admin/admin_seats_shifts_lockers/seats_management` | `GET` / `PATCH /api/v1/admin/seats` | Verify Phase 2.3 seats appear with real `seatCode` (`1`–`5`, not `—`). Toggle operational/maintenance status and reload to verify persistence. | [ ] |
| 2.3 | **Seats Matrix & Bulk Generate** | `http://localhost:3000/admin/admin_seats_shifts_lockers/seats_matrix` | `GET /api/v1/admin/seats_shifts_lockers/seat-matrix` | Verify `200 OK` (no `401`). Switch shift tabs (`All`, `Morning`, `Evening`, etc.) and verify seat availability updates. | [ ] |
| 2.3.1 | **Seats Matrix — Bulk Generate & Detail Modals** | `AdminSeatsMatrixBulkGenerateModal.tsx`, `AdminSeatsMatrixSeatDetailModal.tsx` | `POST` / `PATCH /api/v1/admin/seats_shifts_lockers/seat-matrix` | Use **Bulk Generate** to create a seat block (e.g. `A-01` to `A-10`), then open **Seat Detail Modal** to inspect/allocate/release a seat. | [ ] |
| 2.4 | **Shifts Gap Analysis** | `http://localhost:3000/admin/admin_seats_shifts_lockers/shifts_gap` | `GET /api/v1/admin/shifts/gap` | Verify `200 OK`. Inspect shift overlap, vacant capacity, and gap breakdown across branches. | [ ] |
| 2.5 | **Lockers Matrix** | `http://localhost:3000/admin/admin_seats_shifts_lockers/lockers_matrix` | `GET /api/v1/admin/seats_shifts_lockers/lockers` | Verify `200 OK` (no `401`). | [ ] |
| 2.5.1 | **Lockers — Settings & Detail Modals** | `AdminLockersMatrixSettingsModal.tsx`, `AdminLockersMatrixDetailModal.tsx` | `POST` / `PATCH /api/v1/admin/seats_shifts_lockers/lockers` | Configure locker settings/count via **Settings Modal**, open **Detail Modal** to allot a locker, test lost-key penalty, and release locker. | [ ] |

---

## Phase 3: Membership Plans, Coupons & Enquiries (CRM Pipeline)

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 3.1 | **Membership Plans** | `http://localhost:3000/admin/admin_members/members_plans` | `GET /api/v1/admin/members/plans` | Verify `200 OK` (no `401`). Verify Phase 0.5 onboarded plans appear. | [ ] |
| 3.1.1 | **Plan Create/Edit & Delete Dialogs** | `AdminMembersPlansFormDialog.tsx`, `AdminMembersPlansDeleteDialog.tsx` | `POST` / `PATCH` / `DELETE /api/v1/admin/members/plans` | Create 2 plans (e.g. `Full Day Standard`, `Morning Saver`) with price, durationDays, shift rates, and features; edit one plan, delete a test plan, and reload to verify persistence. | [ ] |
| 3.2 | **Coupons & Discounts** | `http://localhost:3000/admin/admin_members/members_coupons` | `GET /api/v1/admin/members/coupons` | Verify `200 OK` (no `401`). | [ ] |
| 3.2.1 | **Coupon Create/Edit Dialog & Flyer Modal** | `AdminMembersCouponsDialog.tsx`, `AdminMembersCouponsFlyerModal.tsx` | `POST` / `PATCH` / `DELETE /api/v1/admin/members/coupons` | Create coupon `WELCOME100`, toggle active/inactive, open **Flyer Modal** preview, and reload to confirm persistence. | [ ] |
| 3.3 | **Enquiries (CRM Pipeline — Table & Kanban)** | `http://localhost:3000/admin/admin_members/members_enquiries` | `GET /api/v1/admin/crm` | Verify both **Table** and **Kanban** views render cleanly (no `"Table data is unavailable"`). Test search, status filter, and time-range filter. | [ ] |
| 3.3.1 | **Enquiry Add, Detail, Import & Bulk WhatsApp Modals** | `AdminMembersEnquiriesAddPage.tsx`, `AdminMembersEnquiriesDetailModal.tsx`, `AdminMembersEnquiriesImportModal.tsx`, `AdminMembersEnquiriesBulkWhatsAppModal.tsx` | `POST` / `PATCH /api/v1/admin/crm` | Add a new enquiry, open **Detail Modal**, log a follow-up, transition status (`New` → `Visited` → `Interested` → `Converted`), test **Import Modal**, **Bulk WhatsApp Modal**, and CSV/Excel export. | [ ] |

---

## Phase 4: Members Directory & Blacklist (Core Member Lifecycle)

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 4.1 | **Members Directory** | `http://localhost:3000/admin/admin_members/members_directory` | `GET /api/v1/admin/members` | Verify `200 OK` (no `500`). Test search, status tabs (`All`, `Active`, `Expired`, `Suspended`, `Blocked`), and branch filter. | [ ] |
| 4.1.1 | **Member Enroll & Edit Form** | `AdminMembersDirectoryMemberForm.tsx` | `POST` / `PATCH /api/v1/admin/members` | Enroll 2 members linking Phase 0.4 Branch + Phase 3.1 Plan + Phase 2.1 Shift + Phase 2.3 Seat + Phase 2.5 Locker. Edit a member and verify persistence on reload. | [ ] |
| 4.1.2 | **Member Detail, Bulk Import & Bulk WhatsApp Modals** | `AdminMembersDirectoryDetailModals.tsx`, `AdminMembersDirectoryBulkImportModal.tsx`, `AdminMembersDirectoryBulkWhatsAppModal.tsx` | `POST /api/v1/admin/members` | Open member detail view & action modals, test **Bulk Import Modal**, **Bulk WhatsApp Modal**, and CSV export. | [ ] |
| 4.2 | **Members Blacklist** | `http://localhost:3000/admin/admin_members/members_blacklist` | `GET /api/v1/admin/members/blacklist` | Verify `200 OK` (no `401`). | [ ] |
| 4.2.1 | **Blacklist Form Dialog & Action Modals** | `AdminMembersBlacklistFormDialog.tsx`, `AdminMembersBlacklistActionModals.tsx` | `POST /api/v1/admin/members/blacklist`<br>`PATCH .../revoke` | Blacklist a test member (`revokedSeat`/`revokedLocker`/`blockedBiometric`/`confiscatedDeposit`), reload page (verify no Zod parse error when `memberId`/`branchId` are `null`), then revoke/pardon via confirmation modal (`200 OK`) and reload to confirm `Pardoned`. | [ ] |

---

## Phase 5: Finance Operations

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 5.1 | **Finance Payments** | `http://localhost:3000/admin/admin_finance/finance_payments` | `GET` / `POST /api/v1/admin/finance/payments` | Verify `200 OK` (no `401`). Record payments for Phase 4.1 members (Cash, UPI, Card, Bank), filter by mode/status/date, and verify persistence. | [ ] |
| 5.1.1 | **Payment Receipt & Invoice Modals** | `AdminFinancePaymentReceiptModal.tsx`, `AdminFinancePaymentInvoiceModal.tsx` | `GET /api/v1/admin/finance/payments` | Open **Receipt Modal** and **Invoice Modal** for a payment; verify amount, member, branch, and print view. | [ ] |
| 5.2 | **Finance Refunds** | `http://localhost:3000/admin/admin_finance/finance_refunds` | `GET` / `POST` / `PATCH /api/v1/admin/finance/refunds` | Verify `200 OK` (no `401`). Submit a refund request against a Phase 5.1 payment. | [ ] |
| 5.2.1 | **Refund Detail & Disburse Modals** | `AdminFinanceRefundDetailModal.tsx`, `AdminFinanceRefundDisburseModal.tsx` | `PATCH /api/v1/admin/finance/refunds/:id` | Open **Detail Modal**, approve and disburse via **Disburse Modal** (or reject a second test refund), and verify status persists on reload. | [ ] |
| 5.3 | **Security Deposits** | `http://localhost:3000/admin/admin_finance/finance_security_deposits` | `GET /api/v1/admin/finance/security-deposits` | View held deposits for Phase 4.1 members. | [ ] |
| 5.3.1 | **Deposit Deduction & Refund Modals** | `AdminFinanceSecurityDepositsDeductionModal.tsx`, `AdminFinanceSecurityDepositsRefundModal.tsx` | `POST` / `PATCH /api/v1/admin/finance/security-deposits` | Record a penalty deduction via **Deduction Modal**, then process net refund via **Refund Modal**. | [ ] |
| 5.4 | **Finance Referrals** | `http://localhost:3000/admin/admin_finance/finance_referrals` | `GET /api/v1/admin/finance/referrals` | View referral bonus claims. | [ ] |
| 5.4.1 | **Referral Redeem & Payout Voucher Modals** | `AdminFinanceReferralsRedeemModal.tsx`, `AdminFinanceReferralPayoutVoucherModal.tsx` | `PATCH /api/v1/admin/finance/referrals` | Approve/redeem a referral bonus via **Redeem Modal** and open **Payout Voucher Modal**. | [ ] |
| 5.5 | **Auto-Suspend Rules** | `http://localhost:3000/admin/admin_finance/finance_auto_suspend` | `GET /api/v1/admin/members`<br>`GET` / `PUT /api/v1/admin/finance/auto-suspend/rules` | Verify `200 OK` (no `500`). Click `Toggle Grace (3d/7d)` (`overdueGraceDays` + `enabled`), reload page, and confirm updated grace days persist. | [ ] |
| 5.5.1 | **Auto-Suspend Kiosk & WhatsApp Modals** | `AdminFinanceAutoSuspendKioskModal.tsx`, `AdminFinanceAutoSuspendWhatsAppModal.tsx` | `POST /api/v1/admin/finance/auto-suspend/...` | Test **Kiosk Modal** (payment clearance + reinstate) and **WhatsApp Reminder Modal**. | [ ] |

---

## Phase 6: Accounts & Assets

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 6.1 | **Daily Settlement** | `http://localhost:3000/admin/admin_accounts_assets/accounts_daily_settlement` | `GET /api/v1/admin/accounts/daily-settlements`<br>`GET .../kpis` | Verify shift settlement rows and KPIs load (`200 OK`). | [ ] |
| 6.1.1 | **Settlement Approval & Discrepancy Modals** | `AdminAccountsDailySettlementApprovalModal.tsx`, `AdminAccountsDailySettlementDiscrepancyModal.tsx` | `POST .../approve`, `POST .../flag-discrepancy` | Approve a pending settlement via **Approval Modal** and flag a discrepancy via **Discrepancy Modal**. | [ ] |
| 6.2 | **Accounts Expenses** | `http://localhost:3000/admin/admin_accounts_assets/accounts_expenses` | `GET /api/v1/admin/accounting/expenses` | Verify expenses list, `AdminAccountsExpensesFilterSection`, date range tabs, and CSV/Excel export. | [ ] |
| 6.2.1 | **Expense Add, Approval, Rejection, Voucher & Delete Modals** | `AdminAccountsExpensesAddPage.tsx`, `AdminAccountsExpensesApprovalModal.tsx`, `AdminAccountsExpensesRejectionModal.tsx`, `AdminAccountsExpenseVoucherModal.tsx`, `AdminAccountingDeleteConfirmationDialog.tsx` | `POST /api/v1/admin/accounting/expenses`<br>`POST .../approve`, `POST .../reject` | Create an expense (e.g. `₹2,500` `Electricity Bill` for `Main Campus` even with `All Branches` active in header), reload and verify **`₹2,500.00`** (not `₹25.00`) persists across KPIs and table. | [ ] |
| 6.3 | **Financial Reports (P&L)** | `http://localhost:3000/admin/admin_accounts_assets/accounts_financial_reports` | `GET /api/v1/admin/accounting/reports/financial` | Verify `200 OK` (no `500`). Confirm Total Income, Expenses, Refunds, Net Profit, monthly chart, and category breakdown reflect Phases 5–6 data. | [ ] |
| 6.4 | **Seat Gap Report** | `http://localhost:3000/admin/admin_accounts_assets/accounts_seat_gap_report` | `GET /api/v1/admin/accounting/reports/seat-gap` | Verify `200 OK`. Test `AdminAccountsSeatGapReportSeatGapFilterSection` (branch, shift, status) and inspect revenue leakage metrics. | [ ] |
| 6.5 | **Assets Register** | `http://localhost:3000/admin/admin_accounts_assets/assets_register` | `GET /api/v1/admin/assets` | Verify assets list, category/status filters, and KPIs (`GET /api/v1/admin/assets/kpis`). | [ ] |
| 6.5.1 | **Assets Add, Detail & AMC Modals** | `AdminAssetsRegisterAddModal.tsx`, `AdminAssetsRegisterDetailModal.tsx`, `AdminAssetsRegisterAmcModal.tsx` | `POST` / `PATCH` / `DELETE /api/v1/admin/assets`, `POST .../amc` | Verify `Branch *` `SearchableCombobox` lists real branches (not `0 branches`), add an asset (`₹15,000`, `201`), reload to confirm persistence (`TOTAL CAPITAL EXPENDITURE: ₹15,000`), and inspect **Detail** / **AMC** modals. | [ ] |
| 6.6 | **Accounts Ledger** | `http://localhost:3000/admin/admin_accounts_assets/accounts_ledger` | `GET /api/v1/admin/accounts/ledger` | Verify `200 OK` (no `401`/`500`). View ledger entries: date, type (receipt/payment/journal), account head, debit/credit, narration, branch. Test filters (date range, account head, branch, entry type) and CSV export. | [ ] |
| 6.6.1 | **Ledger Entry Create/Edit Modal** | `accounts_ledger` → **Add / Edit** | `POST` / `PATCH /api/v1/admin/accounts/ledger` | Create journal entry: date, account head (`SearchableCombobox`), debit/credit amount, narration, branch (`SearchableCombobox`), reference. | [ ] |
| 6.7 | **Assets Inventory** | `http://localhost:3000/admin/admin_accounts_assets/assets_inventory` | `GET /api/v1/admin/assets/inventory` | Verify `200 OK` (no `401`/`500`). View inventory: item name, category (`SearchableCombobox`), unit, stock quantity, reorder level, branch (`SearchableCombobox`), supplier, last purchased. Test stock alerts, filters, and CSV export. | [ ] |
| 6.7.1 | **Inventory Item Create/Edit & Stock Adjustment Modals** | `assets_inventory` → **Add / Edit / Adjust Stock** | `POST` / `PATCH /api/v1/admin/assets/inventory`<br>`POST .../adjust` | Add item with category, unit, reorder level, supplier. Adjust stock: item, quantity (+/-), reason, reference. Verify stock alerts trigger on low quantity. | [ ] |

---

## Phase 7: Staff Management (Cross-Portal Handoff to Manager)

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 7.1 | **Staff Directory & Create Branch Manager** | `http://localhost:3000/admin/admin_staff/staff_directory` (`AdminStaffDirectoryCreateManagerForm.tsx`) | `GET` / `POST` / `PATCH` / `DELETE /api/v1/admin/staff_users` | Create a **Branch Manager** assigned to a Phase 0.4 Branch and a regular staff member. Edit details, toggle status, and **verify the Manager can sign in at `/auth/login` → `/manager`**. | [ ] |
| 7.2 | **Staff Attendance & Mark Modal** | `http://localhost:3000/admin/admin_staff/staff_attendance` (`AdminStaffAttendanceMarkModal.tsx`) | `GET /api/v1/admin/staff_attendance`, `/roster`, `/leaves`<br>`POST .../regularize` | View daily roster, mark attendance via **Mark Modal** (`Present`/`Absent`/`Late`), regularize an entry, and inspect leave requests. | [ ] |
| 7.3 | **Staff Payroll, Disburse & Salary Slip Modals** | `http://localhost:3000/admin/admin_staff/staff_payroll` (`AdminStaffPayrollDisburseConfirmModal.tsx`, `AdminStaffPayrollSalarySlipModal.tsx`) | `GET /api/v1/admin/staff_payroll`<br>`POST .../disburse`, `GET .../:id/slip` | Generate/inspect monthly payroll for Phase 7.1 staff, disburse via **Disburse Confirm Modal**, and inspect/print via **Salary Slip Modal**. | [ ] |
| 7.4 | **Staff Leave** | `http://localhost:3000/admin/admin_staff/staff_leave` | `GET /api/v1/admin/staff/leave` | Verify `200 OK` (no `401`/`500`). View leave requests: staff, leave type, dates, status, approver. Test filters (status, date range, leave type) and CSV export. | [ ] |
| 7.4.1 | **Leave Request Create/Edit & Approval Modals** | `staff_leave` → **Apply / Edit / Approve** | `POST` / `PATCH /api/v1/admin/staff/leave`<br>`POST .../approve` | Apply leave: staff, type, start/end dates, reason. Approve/reject: approver, comments. Verify leave balance updates. | [ ] |
| 7.5 | **Staff Performance** | `http://localhost:3000/admin/admin_staff/staff_performance` | `GET /api/v1/admin/staff/performance` | Verify `200 OK` (no `401`/`500`). View performance reviews: staff, review period, ratings (attendance, productivity, quality), goals, reviewer. Test filters, CSV export, and review cycle management. | [ ] |
| 7.5.1 | **Performance Review Create/Edit & Cycle Modals** | `staff_performance` → **Create Review / Edit / Manage Cycles** | `POST` / `PATCH /api/v1/admin/staff/performance`<br>`POST .../cycles` | Create review: staff, period, ratings, goals, comments. Manage review cycles: name, start/end dates, status. Verify cycle notifications. | [ ] |

---

## Phase 8: Communication & Final Dashboard Verification

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 8.1 | **Communication Notices** | `http://localhost:3000/admin/admin_communication/communication_notices` (`AdminCommunicationNoticeModal.tsx`, `AdminCommunicationNoticesConfirmDialogs.tsx`) | `GET` / `POST` / `PATCH` / `DELETE /api/v1/admin/communication/notices` | Verify `200 OK` (no `401`). Create a notice, edit it, test broadcast / WhatsApp Web share, and delete a test notice. | [ ] |
| 8.2 | **Communication Complaints** | `http://localhost:3000/admin/admin_communication/communication_complaints` (`AdminCommunicationComplaintsComplaintAddModal.tsx`, `AdminCommunicationComplaintDetailModal.tsx`) | `GET` / `POST` / `PATCH /api/v1/admin/communication/complaints` | Verify `200 OK` (no `401`). Submit a complaint via **Add Modal** (button enabled), open **Detail Modal**, transition status (`Open` → `In-Progress` → `Resolved`) with resolution note. | [ ] |
| 8.3 | **Notification Center** | `http://localhost:3000/admin/admin_communication/communication_notification_center` | `GET /api/v1/admin/communication/notifications` | Verify notifications load (including Superadmin-dispatched notifications), mark read, mark-all-read, and filter by category. | [ ] |
| 8.4 | **WhatsApp Templates** | `http://localhost:3000/admin/admin_communication/communication_whatsapp_templates` (`AdminCommunicationWhatsappTemplatesEditModal.tsx`, `AdminCommunicationWhatsappTemplatesTestModal.tsx`) | `GET` / `POST` / `PATCH /api/v1/admin/communication/whatsapp/templates` | Create/edit a template (`201`), reload page and verify template title renders cleanly (zero `TypeError: toLowerCase` or `IntlError`), verify variable preview (`{name}`, `{amount}`), and test **Test Send Modal**. | [ ] |
| 8.5 | **WhatsApp Logs** | `http://localhost:3000/admin/admin_communication/communication_whatsapp_logs` (`AdminCommunicationWhatsappLogsFilterBar.tsx`, `AdminCommunicationWhatsappLogsViewModal.tsx`) | `GET /api/v1/admin/communication/whatsapp/logs` | Filter logs via **Filter Bar**, inspect a log via **View Modal**, and export CSV. | [ ] |
| 8.6 | **Dashboard Reports** | `http://localhost:3000/admin/admin_dashboard/dashboard_reports` | `GET /api/v1/admin/reports` | Switch date range tabs (`This month`, `Last 3 months`, `This year`), change branch filter, click **Export CSV** and **Print / Save PDF** (all enabled). | [ ] |
| 8.7 | **Final Dashboard Overview Check** | `http://localhost:3000/admin/admin_dashboard/dashboard_overview` | `GET /api/v1/admin/dashboard/overview` | Confirm all KPIs (Active Members, Occupied Seats, Monthly Revenue, Pending Dues, Branch Leaderboard, Charts) match the real test data created in Phases 1–8. | [ ] |

---

## Admin Supervisory vs Manager Operational Scope
Several Admin modules are intentionally supervisory/audit views where operational creation happens in the **Manager Portal** (`/manager`):
- `members_directory` (`4.1`): Supervisory directory + Bulk Import/WhatsApp (individual student admission is in `/manager/manager_members/members_new_admission`).
- `lockers_matrix` (`2.5`): Grid/Table + Settings modal (locker creation/allotment is in `/manager`).
- `finance_payments`, `finance_refunds`, `finance_security_deposits`, `finance_referrals` (`5.1`–`5.4`): Ledger, refund review, and escrow views (counter fee collection is in `/manager/manager_finance/finance_collect_fee`).
- `accounts_daily_settlement` (`6.1`): Audit/approval view (shift cash closing is submitted from `/manager`).
- `settings_security` (`1.3`): Read-only security policy view.

---

## Complete Coverage Ledger
- **Frontend Leaf Pages Covered:** `42 / 42` (100% of `ADMIN_ROUTES` leaf routes in `AdminApplicationRoutes.ts` + `/auth/login` + Superadmin Phase 0 provisioning). **All 8 domain containers, 34 Admin submodule pages, plus 8 Superadmin provisioning pages.**
- **Modals / Dialogs / Filters / Forms Covered:** All **70+** Admin modal/dialog/filter/form components mapped to explicit steps (including 6 newly added modules: Settings Library/Branch, Accounts Ledger/Inventory, Staff Leave/Performance).
- **Domain Root Redirects (`8` domains):** `/admin/admin_dashboard`, `/admin/admin_members`, `/admin/admin_seats_shifts_lockers`, `/admin/admin_finance`, `/admin/admin_accounts_assets`, `/admin/admin_staff`, `/admin/admin_settings`, `/admin/admin_communication`.
- **Cross-Portal Flows Verified:**
  1. Superadmin → Plan + Library + 2 Branches + Onboarding Setup (Shifts/Seats/Plans) + Admin Temp Password + Subscription → Admin Forced Password Reset → Admin Re-login.
  2. Admin `settings_support` Ticket → Superadmin `support_tickets`.
  3. Admin `staff_directory` Branch Manager Creation → Manager `/auth/login` → `/manager`.

---

## Backend API Verification Matrix (Admin)

| Domain | Endpoint | Methods | Phase |
|---|---|---|---|
| **Dashboard Overview** | `/api/v1/admin/dashboard/overview` | `GET` | Phase 0.10 / 8.7 |
| **Dashboard Reports** | `/api/v1/admin/reports` | `GET` (`range`) | Phase 8.6 |
| **Settings Profile** | `/api/v1/admin/settings/profile`, `/password` | `GET`, `PATCH` | Phase 0.8 / 1.1 |
| **Settings Branches** | `/api/v1/admin/settings/branches` | `GET`, `PATCH` | Phase 0.10 / 1.2 |
| **Settings Security** | `/api/v1/admin/settings/security/policy` | `GET`, `PATCH` | Phase 1.3 |
| **Settings Support** | `/api/v1/admin/support`, `/:id` | `GET`, `POST`, `PATCH` | Phase 1.4 |
| **Settings Library** | `/api/v1/admin/settings/library` | `GET`, `PUT` | Phase 1.5 |
| **Settings Branch** | `/api/v1/admin/settings/branch` | `GET`, `PUT` | Phase 1.5 |
| **Shifts & Gap** | `/api/v1/admin/shifts`, `/shifts/gap` | `GET`, `POST`, `PATCH`, `DELETE` | Phase 2.1 / 2.4 |
| **Seats & Matrix** | `/api/v1/admin/seats`, `/seats_shifts_lockers/seat-matrix` | `GET`, `POST`, `PATCH`, `DELETE` | Phase 2.2 / 2.3 |
| **Lockers Matrix** | `/api/v1/admin/seats_shifts_lockers/lockers` | `GET`, `POST`, `PATCH` | Phase 2.5 |
| **Membership Plans** | `/api/v1/admin/members/plans`, `/:id` | `GET`, `POST`, `PATCH`, `DELETE` | Phase 3.1 |
| **Member Coupons** | `/api/v1/admin/members/coupons`, `/:id` | `GET`, `POST`, `PATCH`, `DELETE` | Phase 3.2 |
| **Enquiries (CRM)** | `/api/v1/admin/crm` | `GET`, `POST`, `PATCH` | Phase 3.3 |
| **Members Directory** | `/api/v1/admin/members`, `/:id` | `GET`, `POST`, `PATCH`, `DELETE` | Phase 4.1 |
| **Members Blacklist** | `/api/v1/admin/members/blacklist`, `/:id` | `GET`, `POST`, `DELETE` | Phase 4.2 |
| **Finance Payments** | `/api/v1/admin/finance/payments` | `GET`, `POST` | Phase 5.1 |
| **Finance Refunds** | `/api/v1/admin/finance/refunds` | `GET`, `POST`, `PATCH` | Phase 5.2 |
| **Security Deposits** | `/api/v1/admin/finance/security-deposits` | `GET`, `POST`, `PATCH` | Phase 5.3 |
| **Finance Referrals** | `/api/v1/admin/finance/referrals` | `GET`, `PATCH` | Phase 5.4 |
| **Auto-Suspend** | `/api/v1/admin/finance/auto-suspend/rules` | `GET`, `PUT`, `POST` | Phase 5.5 |
| **Daily Settlement** | `/api/v1/admin/accounts/daily-settlements`, `/kpis`, `/:id/approve`, `/:id/flag-discrepancy` | `GET`, `POST` | Phase 6.1 |
| **Expenses** | `/api/v1/admin/accounting/expenses`, `/:id/approve`, `/:id/reject` | `GET`, `POST` | Phase 6.2 |
| **Financial Reports** | `/api/v1/admin/accounting/reports/financial` | `GET` | Phase 6.3 |
| **Seat Gap Report** | `/api/v1/admin/accounting/reports/seat-gap` | `GET` | Phase 6.4 |
| **Assets Register** | `/api/v1/admin/assets`, `/:id`, `/:id/amc`, `/kpis` | `GET`, `POST`, `PATCH`, `DELETE` | Phase 6.5 |
| **Accounts Ledger** | `/api/v1/admin/accounts/ledger` | `GET`, `POST`, `PATCH` | Phase 6.6 |
| **Assets Inventory** | `/api/v1/admin/assets/inventory`, `/:id`, `/:id/adjust` | `GET`, `POST`, `PATCH` | Phase 6.7 |
| **Staff Directory** | `/api/v1/admin/staff_users`, `/:id` | `GET`, `POST`, `PATCH`, `DELETE` | Phase 7.1 |
| **Staff Attendance** | `/api/v1/admin/staff_attendance`, `/roster`, `/leaves`, `/regularize` | `GET`, `POST` | Phase 7.2 |
| **Staff Payroll** | `/api/v1/admin/staff_payroll`, `/disburse`, `/:id/slip` | `GET`, `POST` | Phase 7.3 |
| **Staff Leave** | `/api/v1/admin/staff/leave`, `/:id`, `/:id/approve` | `GET`, `POST`, `PATCH` | Phase 7.4 |
| **Staff Performance** | `/api/v1/admin/staff/performance`, `/:id`, `/cycles` | `GET`, `POST`, `PATCH` | Phase 7.5 |
| **Notices** | `/api/v1/admin/communication/notices`, `/:id` | `GET`, `POST`, `PATCH`, `DELETE` | Phase 8.1 |
| **Complaints** | `/api/v1/admin/communication/complaints` | `GET`, `POST`, `PATCH` | Phase 8.2 |
| **Notifications** | `/api/v1/admin/communication/notifications` | `GET`, `POST`, `PATCH` | Phase 8.3 |
| **WhatsApp Templates** | `/api/v1/admin/communication/whatsapp/templates` | `GET`, `POST`, `PATCH` | Phase 8.4 |
| **WhatsApp Logs** | `/api/v1/admin/communication/whatsapp/logs`, `/:id/status` | `GET`, `PATCH` | Phase 8.5 |
