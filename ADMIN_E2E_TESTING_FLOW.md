# Admin End-to-End Testing Flow (Phase-Wise Master Playbook)

> **Purpose:** Complete, dependency-ordered testing guide for **100% of Admin** (all **8 Domain Containers**, **34 Leaf UI Pages**, **Superadmin → Admin Provisioning Handoff**, and **Backend APIs**) — usable by both **Human QA** and **Autonomous AI Agents**.
> **Base URLs:**
> - Frontend: `http://localhost:3000`
> - Backend API: `/api/v1/admin/...` (Auth: `/api/auth/login`)
> - Superadmin Setup API: `/api/v1/superadmin/...`

---

## Pre-Flight Checklist (Before Phase 0)
- [ ] Backend & Frontend servers running (`http://localhost:3000` reachable, `NEXT_PUBLIC_FRONTEND_DEMO_MODE=false`).
- [ ] `MASTER_DB` has `superadmin` user + roles/permissions seeded.
- [ ] PostgreSQL `admin_*` tables synced and healthy (`library_os_master`).
- [ ] Browser `localStorage` cleared before starting fresh cross-portal login tests.

---

## Phase 0: Superadmin Provisioning & Cross-Portal Handoff (Mandatory Prerequisites)

> **Why Phase 0 starts in Superadmin:** An Admin account, Library (`libraryId`), Branch(es), SaaS Subscription, and optional initial Onboarding Shifts/Seats/Plans are provisioned by **Superadmin** before Admin can sign in and manage operations.

| Step | Portal / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 0.1 | **Superadmin Sign In** | `http://localhost:3000/auth/login` | `POST /api/auth/login` | Sign in as `superadmin@library.com`. Verify `200 OK`, JWT stored, redirect to `/superadmin/superadmin_dashboard`. | [ ] |
| 0.2 | **Create SaaS Plan** | `http://localhost:3000/superadmin/superadmin_plans/plans_pricing_catalog` | `POST /api/v1/superadmin/plans/catalog` | Create a SaaS plan (e.g. `Pro Library Plan`) with branch/member quotas (`maxBranches`, `maxMembers`). | [ ] |
| 0.3 | **Provision Library & Branch** | `http://localhost:3000/superadmin/superadmin_libraries/libraries_overview` | `POST /api/v1/superadmin/libraries/directory`<br>`POST /api/v1/superadmin/branches` | Create Library (select Plan & State/UT `SearchableCombobox`), then create at least 1–2 Branches under that Library in `/superadmin/superadmin_branches/branches_overview` (note `branchId`, `libraryId`, `state`). | [ ] |
| 0.4 | **Onboarding Setup (Shifts, Seats, Plans)** | `http://localhost:3000/superadmin/superadmin_libraries/libraries_onboarding_setup` | `POST /api/v1/superadmin/libraries/onboarding/save` | Optionally seed initial Shifts, Seats, and Membership Plans for the new Library (`?libraryId=<uuid>`) so Admin sees pre-configured infrastructure on first login. | [ ] |
| 0.5 | **Create Library Admin User (Temp Password)** | `http://localhost:3000/superadmin/superadmin_users/users_directory` | `POST /api/v1/superadmin/users/directory` | Create an Admin user (`role: admin`, mandatory `libraryId`, name e.g. `Satyam`, email, temp password). Verify `201 Created`. | [ ] |
| 0.6 | **Assign Library Subscription** | `http://localhost:3000/superadmin/superadmin_subscriptions/subscriptions_overview` | `POST /api/v1/superadmin/subscriptions` | Activate subscription linking the new Library + SaaS Plan. | [ ] |
| 0.7 | **Admin First Login & Force Password Reset** | `http://localhost:3000/auth/login` → `/admin/admin_settings/settings_profile?view=password&forcePasswordReset=1` | `POST /api/auth/login` → `PATCH /api/v1/admin/settings/profile/password` | Sign out of Superadmin. Sign in with the Admin's email + temp password (`mustChangePassword: true`). Verify automatic redirect to forced password reset. Enter old + new password, submit (`200 OK`), and verify redirect to `/admin/admin_dashboard/dashboard_overview`. | [ ] |
| 0.8 | **Admin Dashboard Empty/Seeded Baseline** | `http://localhost:3000/admin/admin_dashboard/dashboard_overview` | `GET /api/v1/admin/dashboard/overview`<br>`GET /api/v1/admin/settings/branches` | Verify `200 OK` (no `401`/`403`/`500`). Header shows logged-in Admin's name (`Satyam`, NOT hardcoded `John`) and Branch selector lists Superadmin-created branches. | [ ] |

---

## Phase 0.5: Navigation Shell, Branch Scoping, Theme & Components

| Step | Feature / Control | Target File / Scope | What to Test & Expected Result | Status |
|---|---|---|---|---|
| 0.5.1 | **Sidebar Default Horizontal Expansion** | `AdminShellRoute.tsx` / `AdminNavigationSidebar.tsx` | On all desktop/tablet widths (`>= 768px`), verify sidebar starts **horizontally expanded** by default (not collapsed/squished at `<= 1279px`). Toggle collapse/expand button and verify smooth transition. | [ ] |
| 0.5.2 | **Mobile Sidebar Drawer** | `<= 767px` viewport | Open mobile hamburger menu, navigate to a module, verify drawer closes; press `Escape` to close. | [ ] |
| 0.5.3 | **Global Branch Scope Selector** | `AdminBranchProvider.tsx` / `AdminShellHeader.tsx` | Switch between `All Branches` and a specific branch; verify pages re-fetch/filter data for that branch without errors. | [ ] |
| 0.5.4 | **Logged-In User Identity & Logout Modal** | `AdminShellHeader.tsx`, `AdminShellProfileMenu.tsx`, `AdminShellLogoutModal.tsx` | Open profile dropdown and Sign Out modal: verify logged-in Admin's real `name` and `email` appear (no hardcoded `John` or `john@libraryos.com`). | [ ] |
| 0.5.5 | **Light / Dark Mode Contrast** | `ThemeProvider` (`AdminShellThemeToggle`) | Toggle Light ↔ Dark mode across dashboard, tables, cards, modals, and `SearchableCombobox`; verify crisp contrast and zero invisible white-on-white text. | [ ] |
| 0.5.6 | **Domain Root Redirects (`8` domains)** | `/admin/admin_<domain>` | Navigating to `/admin` and each of the 8 domain roots cleanly resolves/redirects to its primary leaf route. | [ ] |
| 0.5.7 | **SearchableCombobox & Scrollable Modals** | `SearchableCombobox.tsx` + Admin Modals | Verify comboboxes filter cleanly (keyboard `ArrowUp`/`ArrowDown`/`Enter`/`Escape`, clear `X`, empty state) and tall modals scroll cleanly so submit buttons are always reachable. | [ ] |

---

## Phase 1: Settings, Profile, Branches & Security (Foundation)

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 1.1 | **Settings Profile** | `http://localhost:3000/admin/admin_settings/settings_profile` | `GET` / `PATCH /api/v1/admin/settings/profile`<br>`PATCH /api/v1/admin/settings/profile/password` | Verify `200 OK` (no `404`). Check **Profile Overview**, **Platform Subscription** (reflects Phase 0.6 plan), **Edit Profile** (update library name, contact email, phone → save & reload to verify persistence), and **Change Password** tab. | [ ] |
| 1.2 | **Settings Branches** | `http://localhost:3000/admin/admin_settings/settings_branches` | `GET` / `PATCH /api/v1/admin/settings/branches` | Confirm all branches created in Phase 0.3 appear with correct city/state/status. Update branch operating settings/hours and verify persistence after reload. | [ ] |
| 1.3 | **Settings Security** | `http://localhost:3000/admin/admin_settings/settings_security` | `GET` / `PATCH /api/v1/admin/settings/security/policy` | View security policy, toggle MFA/session settings, save, and reload to confirm persistence. | [ ] |
| 1.4 | **Settings Support (Cross-Portal Check)** | `http://localhost:3000/admin/admin_settings/settings_support` | `GET` / `POST /api/v1/admin/support` | Create a support ticket (subject, category, priority, description). Verify `201` + ticket appears in list. *(Cross-portal: verify this ticket is visible in Superadmin `/superadmin/superadmin_support/support_tickets`.)* | [ ] |

---

## Phase 2: Seats, Shifts & Lockers Infrastructure (Before Members)

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 2.1 | **Shifts Management** | `http://localhost:3000/admin/admin_seats_shifts_lockers/shifts_management` | `GET` / `POST` / `PATCH` / `DELETE /api/v1/admin/shifts` | Verify any Superadmin-seeded shifts (Phase 0.4) appear. Create shifts (`Morning`, `Afternoon`, `Evening`, `Night`, `Full Day`) with start/end times and capacity; edit & reload to verify persistence. | [ ] |
| 2.2 | **Seats Management** | `http://localhost:3000/admin/admin_seats_shifts_lockers/seats_management` | `GET` / `POST` / `PATCH` / `DELETE /api/v1/admin/seats` | Verify any Superadmin-seeded seats appear. Add seats (seat number, floor/zone, branch), toggle maintenance status, and verify persistence. | [ ] |
| 2.3 | **Seats Matrix** | `http://localhost:3000/admin/admin_seats_shifts_lockers/seats_matrix` | `GET /api/v1/admin/seats_shifts_lockers/seat-matrix` | Verify `200 OK` (no `401`). Switch shift filter tabs (`All`, `Morning`, `Evening`, etc.), inspect seat occupancy cards, and allocate/release a seat. | [ ] |
| 2.4 | **Shifts Gap Analysis** | `http://localhost:3000/admin/admin_seats_shifts_lockers/shifts_gap` | `GET /api/v1/admin/shifts/gap` | Verify `200 OK`. Inspect shift utilization gaps and idle-window breakdown per branch. | [ ] |
| 2.5 | **Lockers Matrix** | `http://localhost:3000/admin/admin_seats_shifts_lockers/lockers_matrix` | `GET /api/v1/admin/seats_shifts_lockers/lockers` | Verify `200 OK` (no `401`). Verify/create lockers, allot a locker to a member, report lost key / fine, and release locker. | [ ] |

---

## Phase 3: Membership Plans, Coupons & Enquiries (CRM Pipeline)

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 3.1 | **Membership Plans** | `http://localhost:3000/admin/admin_members/members_plans` | `GET` / `POST` / `PATCH` / `DELETE /api/v1/admin/members/plans` | Verify `200 OK` (no `401`). Check Superadmin-onboarded plans if any, then create a new membership plan (name, price, duration days, shift rates, features), edit it, and reload to confirm persistence. | [ ] |
| 3.2 | **Coupons & Discounts** | `http://localhost:3000/admin/admin_members/members_coupons` | `GET` / `POST` / `PATCH` / `DELETE /api/v1/admin/members/coupons` | Verify `200 OK` (no `401`). Create a coupon (`SAVE100`), toggle active/inactive status, and confirm persistence. | [ ] |
| 3.3 | **Enquiries (CRM Pipeline)** | `http://localhost:3000/admin/admin_members/members_enquiries` | `GET` / `POST` / `PATCH /api/v1/admin/crm` | Verify both **Table** and **Kanban** views render cleanly (no `"Table data is unavailable"`). Add a new enquiry (`?view=enquiries/add` or modal), log a follow-up, transition status (`New` → `Visited` → `Interested` → `Converted`), and test CSV/Excel export. | [ ] |

---

## Phase 4: Members Directory & Blacklist (Core Member Lifecycle)

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 4.1 | **Members Directory** | `http://localhost:3000/admin/admin_members/members_directory` | `GET` / `POST` / `PATCH /api/v1/admin/members` | Verify `200 OK` (no `500`). Enroll a new member linking Branch + Phase 3 Plan + Phase 2 Shift + Seat + Locker. Open member detail view, edit profile, filter by status/branch/search, and export CSV. | [ ] |
| 4.2 | **Members Blacklist** | `http://localhost:3000/admin/admin_members/members_blacklist` | `GET` / `POST` / `DELETE /api/v1/admin/members/blacklist` | Verify `200 OK` (no `401`). Blacklist a test member with reason & optional FIR ref (verify submit button is enabled), verify count updates and seat/status reflects expulsion, then test unblocking/reinstating if needed. | [ ] |

---

## Phase 5: Finance Operations

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 5.1 | **Finance Payments** | `http://localhost:3000/admin/admin_finance/finance_payments` | `GET` / `POST /api/v1/admin/finance/payments` | Verify `200 OK` (no `401`). Record a member payment (Cash/UPI/Card/Bank), filter by status/mode/date, inspect receipt details, and reload to verify persistence. | [ ] |
| 5.2 | **Finance Refunds** | `http://localhost:3000/admin/admin_finance/finance_refunds` | `GET` / `POST` / `PATCH /api/v1/admin/finance/refunds` | Verify `200 OK` (no `401`). Create a refund request for a payment, approve/process or reject it, and verify status update persists. | [ ] |
| 5.3 | **Security Deposits** | `http://localhost:3000/admin/admin_finance/finance_security_deposits` | `GET` / `POST /api/v1/admin/finance/security-deposits` | View held member security deposits, record a penalty deduction, and process a net refund. | [ ] |
| 5.4 | **Finance Referrals** | `http://localhost:3000/admin/admin_finance/finance_referrals` | `GET` / `PATCH /api/v1/admin/finance/referrals` | View referral bonus claims, approve/credit a referral bonus, and verify status update. | [ ] |
| 5.5 | **Auto-Suspend Rules** | `http://localhost:3000/admin/admin_finance/finance_auto_suspend` | `GET /api/v1/admin/members`<br>`GET` / `PUT /api/v1/admin/finance/auto-suspend/rules` | Verify `200 OK` (no `500`). Update grace days / auto-suspend threshold, save rules, inspect overdue/suspended members list, and test manual reinstate. | [ ] |

---

## Phase 6: Accounts & Assets

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 6.1 | **Daily Settlement** | `http://localhost:3000/admin/admin_accounts_assets/accounts_daily_settlement` | `GET /api/v1/admin/accounts/daily-settlements`<br>`GET .../kpis`, `POST .../approve`, `POST .../flag-discrepancy` | Verify shift settlement rows & KPIs load (`200 OK`). Approve a pending settlement and test flagging a discrepancy. | [ ] |
| 6.2 | **Accounts Expenses** | `http://localhost:3000/admin/admin_accounts_assets/accounts_expenses` | `GET` / `POST /api/v1/admin/accounting/expenses`<br>`POST .../approve`, `POST .../reject` | Create an expense (`<= ₹2,000` auto-approved, and `> ₹2,000` queued as `PENDING_APPROVAL`). Approve/reject pending expense, filter by date range, and export CSV/Excel. | [ ] |
| 6.3 | **Financial Reports (P&L)** | `http://localhost:3000/admin/admin_accounts_assets/accounts_financial_reports` | `GET /api/v1/admin/accounting/reports/financial` | Verify `200 OK` (no `500`). Confirm Total Income, Total Expenses, Refunds, Net Profit, monthly chart, and expense category breakdown match Phase 5–6 transactions. | [ ] |
| 6.4 | **Seat Gap Report** | `http://localhost:3000/admin/admin_accounts_assets/accounts_seat_gap_report` | `GET /api/v1/admin/accounting/reports/seat-gap` | Verify `200 OK`. Inspect vacant seat/shift revenue leakage metrics and filters. | [ ] |
| 6.5 | **Assets Register** | `http://localhost:3000/admin/admin_accounts_assets/assets_register` | `GET` / `POST` / `PATCH` / `DELETE /api/v1/admin/assets` | Add a library asset (AC/Router/Chair/CCTV), update status (`Operational` ↔ `Maintenance`), log AMC details, and delete a test asset. | [ ] |

---

## Phase 7: Staff Management (Cross-Portal Handoff to Manager)

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 7.1 | **Staff Directory (Create Branch Manager)** | `http://localhost:3000/admin/admin_staff/staff_directory` | `GET` / `POST` / `PATCH` / `DELETE /api/v1/admin/staff_users` | Create a **Branch Manager** (assign to a Phase 0.3 Branch) and a staff member. Edit details, toggle status, and confirm Manager credentials can sign in at `/auth/login` → `/manager`. | [ ] |
| 7.2 | **Staff Attendance** | `http://localhost:3000/admin/admin_staff/staff_attendance` | `GET /api/v1/admin/staff_attendance`<br>`GET .../roster`, `POST .../regularize` | View daily staff roster, mark attendance (`Present`/`Absent`/`Late`), regularize an entry, and inspect leave requests. | [ ] |
| 7.3 | **Staff Payroll** | `http://localhost:3000/admin/admin_staff/staff_payroll` | `GET /api/v1/admin/staff_payroll`<br>`POST .../disburse`, `GET .../:id/slip` | Generate/inspect monthly payroll for Phase 7.1 staff, disburse salary, and open/print salary slip. | [ ] |

---

## Phase 8: Communication & Final Dashboard Verification

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 8.1 | **Communication Notices** | `http://localhost:3000/admin/admin_communication/communication_notices` | `GET` / `POST` / `PATCH` / `DELETE /api/v1/admin/communication/notices` | Verify `200 OK` (no `401`). Create a branch notice, edit it, test broadcast/WhatsApp share, and delete a test notice. | [ ] |
| 8.2 | **Communication Complaints** | `http://localhost:3000/admin/admin_communication/communication_complaints` | `GET` / `POST` / `PATCH /api/v1/admin/communication/complaints` | Verify `200 OK` (no `401`). Submit a new complaint (submit button enabled), transition status `Open` → `In-Progress` → `Resolved` with resolution note. | [ ] |
| 8.3 | **Notification Center** | `http://localhost:3000/admin/admin_communication/communication_notification_center` | `GET /api/v1/admin/communication/notifications` | Verify notifications load (including any Superadmin-sent notices), mark individual notifications read, and test mark-all-read / filters. | [ ] |
| 8.4 | **WhatsApp Templates** | `http://localhost:3000/admin/admin_communication/communication_whatsapp_templates` | `GET /api/v1/admin/communication/whatsapp/templates` | Inspect/edit templates (`Welcome`, `Fee Reminder`, `Renewal`, etc.), test variable preview (`{{name}}`, `{{amount}}`), and test preview modal. | [ ] |
| 8.5 | **WhatsApp Logs** | `http://localhost:3000/admin/admin_communication/communication_whatsapp_logs` | `GET /api/v1/admin/communication/whatsapp/logs` | Verify dispatch log table loads, filter by status/date, and export CSV. | [ ] |
| 8.6 | **Dashboard Reports** | `http://localhost:3000/admin/admin_dashboard/dashboard_reports` | `GET /api/v1/admin/reports` | Switch date range tabs (`This month`, `Last 3 months`, `This year`), filter by branch, click **Export CSV** and **Print / Save PDF** (all enabled). | [ ] |
| 8.7 | **Final Dashboard Overview Check** | `http://localhost:3000/admin/admin_dashboard/dashboard_overview` | `GET /api/v1/admin/dashboard/overview` | Verify all KPIs (Active Members, Occupied Seats, Monthly Revenue, Pending Dues, Branch Leaderboard, Charts) match the real test data created in Phases 1–8. | [ ] |

---

## Complete Coverage Ledger
- **Frontend Leaf Pages Covered:** `34 / 34` (100% of `ADMIN_ROUTES` leaf routes in `AdminApplicationRoutes.ts` + `/auth/login` + Superadmin Phase 0 provisioning prerequisites).
- **Domain Root Redirects (`8` domains):** `/admin/admin_dashboard`, `/admin/admin_members`, `/admin/admin_seats_shifts_lockers`, `/admin/admin_finance`, `/admin/admin_accounts_assets`, `/admin/admin_staff`, `/admin/admin_settings`, `/admin/admin_communication`.
- **Cross-Portal Flows Verified:**
  1. Superadmin → Library + Branch + Plan + Admin Temp Password → Admin Forced Password Reset (`/auth/login` → `settings_profile?view=password&forcePasswordReset=1`).
  2. Superadmin → Onboarding Setup (Shifts/Seats/Plans) → Verified in Admin `shifts_management`, `seats_management`, `members_plans`.
  3. Admin → `settings_support` Ticket → Visible in Superadmin `support_tickets`.
  4. Admin → `staff_directory` (Branch Manager creation) → Manager login at `/auth/login` → `/manager`.

---

## Backend API Verification Matrix (Admin)

| Domain | Endpoint | Methods | Phase |
|---|---|---|---|
| **Dashboard Overview** | `/api/v1/admin/dashboard/overview` | `GET` | Phase 0.8 / 8.7 |
| **Dashboard Reports** | `/api/v1/admin/reports` | `GET` (`range`) | Phase 8.6 |
| **Settings Profile** | `/api/v1/admin/settings/profile`, `/password` | `GET`, `PATCH` | Phase 0.7 / 1.1 |
| **Settings Branches** | `/api/v1/admin/settings/branches` | `GET`, `PATCH` | Phase 0.8 / 1.2 |
| **Settings Security** | `/api/v1/admin/settings/security/policy` | `GET`, `PATCH` | Phase 1.3 |
| **Settings Support** | `/api/v1/admin/support`, `/:id` | `GET`, `POST`, `PATCH` | Phase 1.4 |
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
| **Daily Settlement** | `/api/v1/admin/accounts/daily-settlements`, `/kpis`, `/:id/approve` | `GET`, `POST` | Phase 6.1 |
| **Expenses** | `/api/v1/admin/accounting/expenses`, `/:id/approve`, `/:id/reject` | `GET`, `POST` | Phase 6.2 |
| **Financial Reports** | `/api/v1/admin/accounting/reports/financial` | `GET` | Phase 6.3 |
| **Seat Gap Report** | `/api/v1/admin/accounting/reports/seat-gap` | `GET` | Phase 6.4 |
| **Assets Register** | `/api/v1/admin/assets`, `/:id`, `/:id/amc`, `/kpis` | `GET`, `POST`, `PATCH`, `DELETE` | Phase 6.5 |
| **Staff Directory** | `/api/v1/admin/staff_users`, `/:id` | `GET`, `POST`, `PATCH`, `DELETE` | Phase 7.1 |
| **Staff Attendance** | `/api/v1/admin/staff_attendance`, `/roster`, `/leaves`, `/regularize` | `GET`, `POST` | Phase 7.2 |
| **Staff Payroll** | `/api/v1/admin/staff_payroll`, `/disburse`, `/:id/slip` | `GET`, `POST` | Phase 7.3 |
| **Notices** | `/api/v1/admin/communication/notices`, `/:id` | `GET`, `POST`, `PATCH`, `DELETE` | Phase 8.1 |
| **Complaints** | `/api/v1/admin/communication/complaints` | `GET`, `POST`, `PATCH` | Phase 8.2 |
| **Notifications** | `/api/v1/admin/communication/notifications` | `GET`, `POST`, `PATCH` | Phase 8.3 |
| **WhatsApp Templates** | `/api/v1/admin/communication/whatsapp/templates` | `GET`, `POST`, `PATCH` | Phase 8.4 |
| **WhatsApp Logs** | `/api/v1/admin/communication/whatsapp/logs`, `/:id/status` | `GET`, `PATCH` | Phase 8.5 |
