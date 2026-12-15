# Manager End-to-End Testing Flow (Phase-Wise Master Playbook)

> **Purpose:** Complete, zero-optional, dependency-ordered testing guide for **100% of Manager** (all **8 Domain Containers**, **36 Leaf UI Pages**, **all Modals/Dialogs/Filters/Exports**, **Admin → Manager Provisioning Handoff**, **Manager → Admin Cross-Portal Sync**, and **Backend APIs**) — usable by both **Human QA** and **Autonomous AI Agents**.
> **Base URLs:**
> - Frontend: `http://localhost:3000/manager/...` (rewritten to `/frontend_manager/...` via `next.config.mjs`)
> - Backend API: `/api/v1/manager/...` (Auth: `/api/auth/login`)
> - Admin Prerequisite API: `/api/v1/admin/...`

---

## Pre-Flight Checklist (Before Phase 0)
- [ ] Backend (`npm run build:plans-host` + `npm run start:plans-host`) and Frontend (`npm run dev`) running (`http://localhost:3000` reachable, `NEXT_PUBLIC_FRONTEND_DEMO_MODE=false`).
- [ ] PostgreSQL `manager_*` and `admin_*` tables synced in `library_os_master` (including `id DEFAULT gen_random_uuid()` on all 10 `manager_*` tables).
- [ ] Browser `localStorage` cleared before starting fresh cross-portal login tests.

## Strict Pass/Fail Gates (Enforced on Every Step)
1. **Network & Silent UI/Envelope Gate:** Zero unexpected `4xx`/`5xx` responses (`400 VALIDATION.DTO.FAILED`, `401`, `403`, `404`, `500 SYSTEM.REQUEST.FAILED`, `501 CONTRACT_NOT_FOUND_IN_WEB_ZIP`), AND even when HTTP returns `200`/`304`, verify `document.querySelectorAll('[role="alert"]')` and error toasts (`[data-sonner-toast]`) show **zero** `"Failed to load..."`, `"Unexpected response..."`, or `"Service Error"` banners.
2. **Console & Null-Safety Gate:** Zero uncaught JS exceptions, `TypeError`s (including `.toLowerCase()` or `.toLocaleString()` on nullable fields during search/render), or `IntlError: MISSING_MESSAGE` — **re-check console after opening every modal and submitting every mutation**, not just on initial page load.
3. **Reload Persistence & Clean `isDirty` Reset Gate:** Every `POST` / `PUT` / `PATCH` / `DELETE` mutation must be verified after a **full page reload** (`F5`) — confirm no spurious `beforeunload` ("unsaved changes") prompt fires after saving, and the saved value/row renders from PostgreSQL (never reverting to client defaults).
4. **Search, Filter, Sort, Combobox & Pagination Gate:** On every list/table screen, test search typing (including rows with nullable fields), `SearchableCombobox` open/search/select/clear, shift/status filters, and Next/Prev pagination.
5. **Negative & Boundary Validation Gate:** On every form/modal, test empty required submits, invalid formats (bad phone, email, negative/zero fee/expense/fine amount, mismatched passwords), and duplicate/unavailable seat/locker conflicts (`400`/`409`) — verify inline/toast errors surface cleanly without crashing.
6. **Currency & Identity Gate:** Monetary amounts must match minor-unit conversion (`₹1,500` → `₹1,500.00`); header/profile/logout modal must display the real authenticated Manager name, email, and branch (never hardcoded `"Ram"`, `"manager@library.com"`, or `"Main Branch"`).
7. **Live Copy Gate:** No stale `"demo only"`, `"contract not supplied"`, or `"host mutation contract"` blockers in active live flows.

---

## Phase 0: Superadmin + Admin Prerequisites & Manager Handoff (Mandatory)

> **Execution Rule:** Manager is branch-scoped and depends on **Library, Branch, Shifts, Seats, Lockers, Plans, Coupons, Notices, WhatsApp Templates, Assets**, and **Branch Manager Credentials** provisioned in Superadmin & Admin.

| Step | Portal / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 0.1 | **Superadmin & Admin Baseline** | `/superadmin/...` & `/admin/...` | `/api/v1/superadmin/...`, `/api/v1/admin/...` | Ensure Phase 0–3 of `ADMIN_E2E_TESTING_FLOW.md` are completed: active Library + Subscription + Branch (`Main Campus`) + Shifts (`Morning`, `Evening`) + Seats (`1`–`5`) + Membership Plan (`Full Day AC`) + Coupon (`E2E20`). | [ ] |
| 0.2 | **Admin Creates Notices, Templates & Assets** | `/admin/admin_communication/communication_notices`, `communication_whatsapp_templates`, `/admin/admin_assets/assets_register` | `POST /api/v1/admin/communication/notices`, `.../whatsapp/templates`, `/api/v1/admin/assets` | Create at least 1 Admin Notice, 1 WhatsApp Template, and 1 Branch Asset (`Main Campus`) so Manager can view/use them downstream. | [ ] |
| 0.3 | **Admin Provisions Branch Manager** | `http://localhost:3000/admin/admin_staff/staff_directory?view=add` | `POST /api/v1/admin/staff_users` | Create a Branch Manager (e.g. `E2E Manager`, username `e2e_mgr_01`, email `e2e.mgr01@library.com`, phone `9876543211`, branch `Main Campus`). Capture the generated temporary password from the appointment modal (`201 Created`; provisions both `admin_staff` and `public.users` with `role='manager'` + `is_temporary_password=true`). | [ ] |
| 0.4 | **Manager First Login & Forced Password Reset** | `http://localhost:3000/auth/login` → `/manager/manager_settings/settings_security?tab=password&forcePasswordReset=1` | `POST /api/auth/login` → `PATCH /api/v1/manager/settings/security/password` | Sign out of Admin. Verify `/auth/login` inputs start **empty** with placeholders (zero auto-prefill) and switching role tabs preserves entered email. Sign in as `e2e.mgr01@library.com` with role `manager` and the temp password (`mustChangePassword: true`). Verify automatic redirect to forced password reset. Submit current + new + confirm password (`200 OK`) and verify redirect to `/manager`, then sign out and re-login with the **new** password (`mustChangePassword: false`). | [ ] |
| 0.5 | **Manager Dashboard Baseline** | `http://localhost:3000/manager/manager_dashboard/dashboard_overview` | `GET /api/v1/manager/dashboard/overview` | Verify `200 OK` (zero `401`/`403`/`500` and zero console errors). Header displays real Manager name, email, and branch (NOT `"Ram"` / `"manager@library.com"` / `"Main Branch"`). | [ ] |

---

## Phase 0.5: Manager Shell, Sidebar, Theme & Domain Redirects

| Step | Feature / Control | Target File / Scope | What to Test & Expected Result | Status |
|---|---|---|---|---|
| 0.5.1 | **Sidebar Default Expansion & Collapse** | `ManagerNavigationNavigationSidebar.tsx` | At desktop (`1440x900`), verify sidebar is horizontally expanded; toggle collapse/expand and test sidebar search (`ManagerNavigationSidebarSearch.tsx`). | [ ] |
| 0.5.2 | **Mobile Sidebar Drawer** | `<= 767px` viewport | Open mobile menu button, navigate, and close with `Escape`/backdrop. | [ ] |
| 0.5.3 | **Profile Menu & Logout Modal** | `ManagerNavigationNavigationHeader.tsx`, `ManagerNavigationSidebarLogoutModal.tsx` | Verify real Manager name & email in dropdown and Logout modal; test `Cancel` keeps session active. | [ ] |
| 0.5.4 | **Light / Dark Theme Toggle** | `ThemeToggle` | Toggle Light ↔ Dark mode across cards, tables, and modals; verify high-contrast text (`rgb(15, 23, 42)` on `rgb(248, 250, 252)` in Light Mode, `rgb(255, 255, 255)` on `rgb(3, 7, 18)` in Dark Mode — zero white-on-white headings). | [ ] |
| 0.5.5 | **Domain Root Redirects (`8` domains)** | `/manager`, `/manager/manager_<domain>` | Verify `/manager` and all 8 domain roots resolve cleanly to their primary leaf pages without 404. | [ ] |

---

## Phase 1: Branch Settings & Help/Support

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 1.1 | **Branch Info** | `/manager/manager_settings/settings_branch_info` | `GET` / `PATCH /api/v1/manager/settings/branch-info` | Verify `Main Campus` details (from Admin `settings_branches`) load (`200 OK`). Update operational info if editable and reload to verify persistence. | [ ] |
| 1.2 | **Security Settings (4 Tabs: Password, 2FA, Sessions, History)** | `/manager/manager_settings/settings_security` | `GET /api/v1/manager/settings/security`<br>`PATCH /api/v1/manager/settings/security`<br>`PATCH /api/v1/manager/settings/security/password` | Verify `200 OK`, navigate all tabs (`?tab=password`, `?tab=2fa` QR setup & verification, `?tab=sessions` active session revoke / bulk logout, `?tab=history`), and test negative mismatched/weak password rejection. | [ ] |
| 1.3 | **Help & Support** | `/manager/manager_settings/settings_help_support` | `GET /api/v1/manager/settings/help-support/tickets`<br>`POST /api/v1/manager/settings/help-support/tickets` | **Negative:** Submit empty ticket subject/description → inline errors block submit. **Positive:** View announcements/system status, submit a branch support ticket (`POST 201`), test pagination, and hard-reload to confirm persistence. | [ ] |

---

## Phase 2: Seats, Shifts & Lockers (Branch Floor Operations)

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 2.1 | **Seats Matrix** | `/manager/manager_seats_shifts_lockers/seats_matrix` | `GET /api/v1/manager/seats/matrix`<br>`POST /api/v1/manager/seats/matrix/allocate`<br>`PATCH /api/v1/manager/seats/matrix/:seatId/release` | Verify seats `1`–`5` and shifts (`Morning`, `Evening`) created in Admin appear (`200 OK`). Filter by shift, inspect seat detail modal, allocate/release seat. | [ ] |
| 2.2 | **Seats History** | `/manager/manager_seats_shifts_lockers/seats_history` | `GET /api/v1/manager/seats/history` | Verify seat allocation/release history loads (`200 OK`), filters and pagination work. | [ ] |
| 2.3 | **Lockers Management (Settings, Allot, Lost Key, Release)** | `/manager/manager_seats_shifts_lockers/lockers_management` | `GET /api/v1/manager/lockers`<br>`POST /api/v1/manager/lockers/:lockerId/allot`<br>`PATCH /api/v1/manager/lockers/:lockerId/release` | Configure locker fee/penalty via **Settings Modal**, allot a locker with key tag & expiry link, test **Report Lost Key**, release locker, test pagination/filters, and reload to verify persistence. | [ ] |

---

## Phase 3: CRM Enquiries & Member Admissions Lifecycle

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 3.1 | **Enquiries (CRM)** | `/manager/manager_members/members_enquiries` | `GET` / `POST /api/v1/manager/members/enquiries`<br>`PATCH /api/v1/manager/members/enquiries/:id/status`<br>`POST /api/v1/manager/members/enquiries/:id/follow-ups` | Verify Admin/Manager enquiries load (`200 OK`), create a walk-in enquiry, log follow-up, update status, test pagination/filters, reload to verify persistence. | [ ] |
| 3.2 | **New Admission (Single Member)** | `/manager/manager_members/members_new_admission` | `GET /api/v1/manager/members/new-admission/options`<br>`POST /api/v1/manager/members/new-admission` | **Negative:** Submit with missing required student name/phone or invalid phone/email → validation blocks submit. **Positive:** Enroll a student (e.g. `Rohan Mehta`) selecting Admin-created **Plan (`Full Day AC`)**, **Shift (`Morning`)**, **Seat (`2`)**, optional **Coupon (`E2E20`)**, and payment mode (`201 Created`), then verify student appears in `members_directory` after reload. | [ ] |
| 3.3 | **Group Admission (Manual Batch & Bulk CSV Import)** | `/manager/manager_members/members_group_admission` | `GET` / `POST /api/v1/manager/members/group-admission` | Verify fresh DB shows empty/real DB batches only (zero hardcoded `"UPSC Aspirants Study Circle"` fake batches). **Manual Entry:** enroll a 2+ member group batch (`201 Created`). **Bulk CSV Modal:** download CSV template, upload `.csv` file → preview adjacent seats → click **Confirm & Import** (`POST 201`), hard-reload → confirm batch persists in PostgreSQL. **Negative:** upload non-`.csv` file, duplicate 10-digit phone, or invalid phone → blocked cleanly. | [ ] |
| 3.4 | **Members Directory (Edit, Leave/Freeze, Graduate, Privacy)** | `/manager/manager_members/members_directory` | `GET /api/v1/manager/members/directory`<br>`PATCH /api/v1/manager/members/directory/:id`<br>`PATCH /api/v1/manager/members/directory/:id/status` | Verify `Rohan Mehta` & group members appear (`200 OK`) with masked phone (`maskSensitiveData`). Test edit profile, **Freeze / Resume Leave Modal**, **Graduate to Alumni Modal**, WhatsApp link, pagination/filters & CSV export (`export-csv`). | [ ] |
| 3.5 | **ID Card Generator** | `/manager/manager_members/members_id_card_generator` | `GET` / `POST /api/v1/manager/members/id-cards`<br>`PATCH /api/v1/manager/members/id-cards/:id/print` | Generate and mark printed an ID card for `Rohan Mehta`, toggle front/back preview, test pagination, reload to verify persistence. | [ ] |
| 3.6 | **Referral Bonus (Horizons, Add, Approve, Renewal)** | `/manager/manager_members/members_referral_bonus` | `GET` / `POST /api/v1/manager/members/referral-bonus`<br>`PATCH /api/v1/manager/members/referral-bonus/:id/approve` | Test time-horizon filter bar (`All Time`, `Today`, `This Week`, `This Month`, `Custom Range`), add referral (`201`), **Approve & Credit** (`PATCH 200`), **Apply to Renewal Modal**, pagination & CSV export (`export-csv`). | [ ] |
| 3.7 | **Alumni Records (Create, Filters, Delete in DB)** | `/manager/manager_members/members_alumni` | `GET` / `POST /api/v1/manager/members/alumni`<br>`DELETE /api/v1/manager/members/alumni/:id` | Archive/record an alumni entry (`201`), test Year/Exam/Status filters, dynamic KPI cards, & CSV export. Click **Delete** → confirm modal (`DELETE 200` persisted soft-delete), **hard-reload page** → confirm deleted alumni record stays gone (not restored from `localStorage`). | [ ] |

---

## Phase 4: Attendance Operations

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 4.1 | **Daily Attendance** | `/manager/manager_attendance/attendance_daily` | `GET /api/v1/manager/attendance/daily`<br>`POST /api/v1/manager/attendance/daily/mark`<br>`POST /api/v1/manager/attendance/daily/bulk-mark` | Mark `Rohan Mehta` Present (`200`/`201`), test pagination/filters & CSV export (`export-csv`), reload to confirm persistence. | [ ] |
| 4.2 | **QR Scanner** | `/manager/manager_attendance/attendance_qr_scanner` | `GET /api/v1/manager/attendance/qr-scanner/recent`<br>`POST /api/v1/manager/attendance/qr-scanner/scan`<br>`POST /api/v1/manager/attendance/qr-scanner/verify` | **Negative:** submit empty/invalid QR token → inline/toast error blocks check-in without crash. **Positive:** verify scanner UI, manual Smart ID check-in (`200`/`201`), and recent scans list. | [ ] |
| 4.3 | **Monthly History** | `/manager/manager_attendance/attendance_monthly_history` | `GET /api/v1/manager/attendance/monthly-history` | Verify `200 OK`, month/member filters, pagination, & CSV export (`export-csv`) reflect Phase 4.1 check-in. | [ ] |
| 4.4 | **Absentee Report** | `/manager/manager_attendance/attendance_absentee_report` | `GET /api/v1/manager/attendance/absentee-report`<br>`POST /api/v1/manager/attendance/absentee-report/send-alerts`<br>`POST /api/v1/manager/attendance/absentee-report/:memberId/notify-parent` | Verify `200 OK`, pagination, CSV export (`export-csv`), and follow-up/alert action. | [ ] |

---

## Phase 5: Finance Operations (Counter & Dues)

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 5.1 | **Collect Fee & Query Prefill Safety** | `/manager/manager_finance/finance_collect_fee` | `GET /api/v1/manager/finance/collect-fee/lookup`<br>`POST /api/v1/manager/finance/collect-fee` | **Negative:** Submit `amount <= 0` or missing member → blocked cleanly. Also open `/manager/manager_finance/finance_collect_fee?name=NonExistentUser&amount=500` and verify search box prefills **without fabricating any fake student** (`STU-PROMISE` / `id: 999` / `Desk S-01` must NOT appear). **Positive:** Lookup `Rohan Mehta`, collect monthly fee (`₹1,500`, UPI/Cash) (`201 Created`), and verify receipt/persistence. | [ ] |
| 5.2 | **Renewals** | `/manager/manager_finance/finance_renewals` | `GET /api/v1/manager/finance/renewals`<br>`POST /api/v1/manager/finance/renewals/:id/reminder`<br>`POST /api/v1/manager/finance/renewals/:id/renew` | View due renewals, trigger reminder or renew a subscription (`200`/`201`), test pagination & CSV export (`export-csv`). | [ ] |
| 5.3 | **Subscriptions** | `/manager/manager_finance/finance_subscriptions` | `GET /api/v1/manager/finance/subscriptions`<br>`PATCH /api/v1/manager/finance/subscriptions/:id/cancel` | Inspect active subscriptions (`200 OK`), test detail view, cancel modal, pagination & CSV export (`export-csv`). | [ ] |
| 5.4 | **Payment Promises** | `/manager/manager_finance/finance_payment_promises` | `GET` / `POST /api/v1/manager/finance/payment-promises`<br>`PATCH /api/v1/manager/finance/payment-promises/:id`<br>`POST /api/v1/manager/finance/payment-promises/:id/mark-paid` | Create a payment promise, mark paid (`200`/`201`), test pagination & CSV export (`export-csv`), reload to confirm persistence. | [ ] |
| 5.5 | **Fines & Payments** | `/manager/manager_finance/finance_fines_payments` | `GET /api/v1/manager/finance/fines-payments`<br>`POST /api/v1/manager/finance/fines-payments/:id/collect`<br>`PATCH /api/v1/manager/finance/fines-payments/:id/waive` | Collect or waive a fine (`200 OK`), test pagination & CSV export (`export-csv`). | [ ] |
| 5.6 | **Security Deposits** | `/manager/manager_finance/finance_security_deposits` | `GET /api/v1/manager/finance/security-deposits`<br>`POST /api/v1/manager/finance/security-deposits/:id/deduct`<br>`POST /api/v1/manager/finance/security-deposits/:id/refund` | View held deposits, test deduct/refund flow (`200 OK`), pagination & CSV export (`export-csv`). | [ ] |
| 5.7 | **Trust Scores** | `/manager/manager_finance/finance_trust_scores` | `GET /api/v1/manager/finance/trust-scores` | Verify `200 OK`, inspect member trust score breakdown, pagination & CSV export (`export-csv`). | [ ] |
| 5.8 | **Auto-Suspend** | `/manager/manager_finance/finance_auto_suspend` | `GET /api/v1/manager/finance/auto-suspend`<br>`POST /api/v1/manager/finance/auto-suspend/:id/suspend`<br>`POST /api/v1/manager/finance/auto-suspend/:id/reinstate` | Verify `200 OK`, test suspend/reinstate action, pagination & CSV export (`export-csv`). | [ ] |

---

## Phase 6: Branch Accounts & Assets

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 6.1 | **Daily Settlement** | `/manager/manager_accounts_assets/accounts_daily_settlement` | `GET /api/v1/manager/accounts/daily-settlements`<br>`GET /api/v1/manager/accounts/daily-settlements/kpis`<br>`POST /api/v1/manager/accounts/daily-settlements/:shift/settle` | **Negative:** Negative handover cash amount blocked. **Positive:** Submit daily shift cash handover (`201 Created`) reflecting Phase 5.1 fee collection, test pagination & CSV export (`export-csv`), hard-reload to confirm persistence. | [ ] |
| 6.2 | **Branch Expenses** | `/manager/manager_accounts_assets/accounts_expenses` | `GET` / `POST /api/v1/manager/accounts/expenses`<br>`DELETE /api/v1/manager/accounts/expenses/:id` | **Negative:** Empty title or `amount <= 0` blocked. **Positive:** Record a branch expense (`201 Created`), test pagination & CSV export (`export-csv`), hard-reload to verify persistence. | [ ] |
| 6.3 | **Seat Gap Report** | `/manager/manager_accounts_assets/accounts_seat_gap_report` | `GET /api/v1/manager/accounts/seat-gap-report` | Verify `200 OK`, pagination & CSV export (`export-csv`) reflecting occupied vs vacant seats from Phase 2–3. | [ ] |
| 6.4 | **Assets Register** | `/manager/manager_accounts_assets/assets_register` | `GET` / `POST /api/v1/manager/assets/register`<br>`PATCH /api/v1/manager/assets/register/:id` | Verify Admin-created asset (`Dell Monitor`) appears (`200 OK`), add/update an asset (`201`), test pagination & CSV export (`export-csv`). | [ ] |
| 6.5 | **Assets Maintenance** | `/manager/manager_accounts_assets/assets_maintenance` | `GET` / `POST /api/v1/manager/assets/maintenance`<br>`PATCH /api/v1/manager/assets/maintenance/:id/status` | Log a maintenance ticket for `Dell Monitor` (`201`), mark fixed (`200 OK`), test pagination & CSV export (`export-csv`), reload to confirm persistence. | [ ] |

---

## Phase 7: Communication, Reports & Final Manager Dashboard

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 7.1 | **Complaints** | `/manager/manager_communication/communication_complaints` | `GET` / `POST /api/v1/manager/communication/complaints`<br>`PATCH /api/v1/manager/communication/complaints/:id/status` | Log a student complaint (`201`), update status, test pagination, reload to confirm persistence. | [ ] |
| 7.2 | **Notification Center** | `/manager/manager_communication/communication_notification_center` | `GET /api/v1/manager/communication/notifications`<br>`PATCH /api/v1/manager/communication/notifications/:id/read`<br>`POST /api/v1/manager/communication/notifications/clear-all` | Verify Admin notices/notifications load (`200 OK`), mark read, clear all, test pagination. | [ ] |
| 7.3 | **WhatsApp Templates** | `/manager/manager_communication/communication_whatsapp_templates` | `GET /api/v1/manager/communication/whatsapp-templates`<br>`GET /api/v1/manager/communication/whatsapp-templates/:id/preview` | Verify Admin templates appear (`200 OK`), test template preview & pagination. | [ ] |
| 7.4 | **WhatsApp Logs** | `/manager/manager_communication/communication_whatsapp_logs` | `GET /api/v1/manager/communication/whatsapp-logs`<br>`POST /api/v1/manager/communication/whatsapp-logs/:id/resend` | Verify `200 OK`, filters, pagination, CSV export (`export-csv`), log inspection & resend action work. | [ ] |
| 7.5 | **Manager Reports** | `/manager/manager_dashboard/dashboard_reports` | `GET /api/v1/manager/reports` | Verify `200 OK`, switch date ranges, verify Phase 3–6 metrics. | [ ] |
| 7.6 | **Final Manager Dashboard Overview** | `/manager/manager_dashboard/dashboard_overview` | `GET /api/v1/manager/dashboard/overview` | Confirm KPIs, occupancy, recent activity, and quick stats match Phases 2–7 with zero `[role="alert"]` banners. | [ ] |
| 7.7 | **Full Logout & Auth Guard** | Header Profile Menu → **Log out** → `/auth/login` | `ManagerNavigationSidebarLogoutModal.tsx` | Open profile menu → click **Log out** → confirm logout modal → verify redirect to `/auth/login` and session cleared; navigate to `/manager/manager_dashboard/dashboard_overview` → verify backend returns `401 Unauthorized` (no protected data leaked). | [ ] |

---

## Phase 8: Cross-Portal Verification Back in Admin (`/admin`)

| Step | Admin Screen | What to Verify | Status |
|---|---|---|---|
| 8.1 | `/admin/admin_members/members_directory` & `members_enquiries` | Members enrolled in Manager Phase 3.2–3.3 (`Rohan Mehta` & Manual/CSV group) and walk-in enquiry from Phase 3.1 appear live in Admin. | [ ] |
| 8.2 | `/admin/admin_lockers/lockers_matrix`, `/admin/admin_finance/finance_payments` & `finance_security_deposits` | Locker allotment (Phase 2.3), fee collected (Phase 5.1), and deposit deductions/refunds (Phase 5.6) reflect accurately in Admin ledgers. | [ ] |
| 8.3 | `/admin/admin_accounting/accounts_daily_settlement` | Cash settlement submitted in Manager Phase 6.1 appears in Admin Pending Approval queue; approve it. | [ ] |
| 8.4 | `/admin/admin_accounting/accounts_expenses` & `admin_communication/communication_complaints` | Branch expense (Phase 6.2) appears in Admin **Pending Approvals** → click **Approve & Release** (or **Reject**) (`PATCH .../approval [200]`), hard-reload to confirm status persists; complaint (Phase 7.1) appears in Admin → click **Resolve** (`PATCH .../status [200]`) and verify status persists. | [ ] |
| 8.5 | `/admin/admin_dashboard/dashboard_overview` | Admin KPIs (Active Members, Occupied Seats, Monthly Revenue) reflect all Manager operations. | [ ] |

---

## Complete Coverage Ledger
- **Frontend Leaf Pages Covered:** `36 / 36` active Manager leaf pages (`2` Dashboard + `7` Members + `4` Attendance + `3` Seats/Shifts/Lockers + `8` Finance + `5` Accounts/Assets + `4` Communication + `3` Settings) + `/auth/login` + Admin/Superadmin Phase 0 & Phase 8 cross-portal checks.
- **Domain Root Redirects (`8` domains):** `manager_dashboard`, `manager_members`, `manager_attendance`, `manager_seats_shifts_lockers`, `manager_finance`, `manager_accounts_assets`, `manager_communication`, `manager_settings`.
