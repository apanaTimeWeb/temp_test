# Admin End-to-End Testing Flow (Phase-Wise Master Playbook)

> **Purpose:** Complete, zero-gap, dependency-ordered testing playbook for **100% of Admin** (all **11 Business Domain Containers** + `admin_navigation` shell, **34 Leaf UI Pages**, **all Modals/Dialogs/Filters/Pagination/Exports**, **Superadmin → Admin Provisioning Handoff**, **Admin → Manager Handoff**, **UI Geometry/Button Shape/Spacing**, and **Mobile/Tablet/Desktop Responsiveness**) — usable by both **Human QA** and **Autonomous AI Agents** as the final sign-off gate before client delivery.
> **Base URLs:**
> - Frontend: `http://localhost:3000` (`/admin/...` rewritten to `/frontend_admin/...`)
> - Backend API: `/api/v1/admin/...` (Auth: `/api/auth/login`)
> - Superadmin Provisioning API: `/api/v1/superadmin/...`

---

## Pre-Flight Checklist (Before Phase 0)
- [ ] Backend and Frontend production/dev servers running (`http://localhost:3000` reachable, `NEXT_PUBLIC_FRONTEND_DEMO_MODE=false`, PostgreSQL & Redis healthy).
- [ ] `MASTER_DB` has `superadmin` user + roles/permissions seeded.
- [ ] PostgreSQL `admin_*`, `manager_*`, `public.branches` (including `state`), `public.users` (`is_temporary_password`), and `superadmin_*` tables synced via `npm --prefix backend run db:migrate` (all 168 master runtime migrations including `id DEFAULT gen_random_uuid()` and `revision integer NOT NULL DEFAULT 0`; plus `DB_SSL=false` tenant DataSource parity when running against non-SSL PostgreSQL).
- [ ] Browser storage cleared before starting fresh cross-portal login tests; real browser (`chrome-devtools-mcp` / Playwright) ready with Console, Network, and Mobile Device Emulation (`375×812`, `768×1024`, `1024×768`, `1440×900`) enabled.

---

## Strict Pass/Fail Gates (Enforced on Every Step)

1. **Network & Silent UI/Envelope Gate:** Zero unexpected `4xx`/`5xx` responses (`400 VALIDATION.DTO.FAILED`, `401`, `403`, `404`, `500 SYSTEM.REQUEST.FAILED`), AND even when HTTP returns `200`/`304`, verify `document.querySelectorAll('[role="alert"]')` and error toasts (`[data-sonner-toast]`) show **zero** `"Failed to load..."`, `"Unexpected response..."`, or `"Service Error"` banners.
2. **Console & Null-Safety Gate:** Zero uncaught JS exceptions, `TypeError`s (including `.toLowerCase()` or `.toLocaleString()` on nullable fields during search/render), or `IntlError: MISSING_MESSAGE` — **re-check console after opening every modal and submitting every mutation**.
3. **Reload Persistence & Clean `isDirty` Reset Gate:** Every `POST` / `PUT` / `PATCH` / `DELETE` mutation must be verified after a **full page reload (`F5`)** — confirm zero spurious `beforeunload` ("unsaved changes") prompt fires after saving, and saved data reloads directly from PostgreSQL (never reverting to client defaults or RAM state).
4. **Search, Filter, Sort, Combobox, Refresh & Pagination Gate:** On every list/table screen, test search typing (including rows with nullable fields), `SearchableCombobox` open/search/select/clear, branch/status filters, **Refresh** button re-fetch, and `<AdminTablePagination>` Next/Prev + page-size switching.
5. **Negative, Boundary, Length, Focus & Conflict Validation Gate:** On every form/modal, test empty required submits (verify submit buttons stay clickable on form-entry modals and validation **smoothly scrolls `block: 'center'` & focuses the topmost missing/invalid field**, including `SearchableCombobox` danger ring, shift/refund UTR/attendance/payroll/branch fields), invalid formats (bad email, phone, UPI ID, negative/zero price/amount, over-refund/over-deduction, mismatched passwords, invalid dates), **realistic long inputs (`> 35` chars email/name — zero `maxLength={30}` truncation)**, and duplicate/forbidden state conflicts (`409 Conflict` / `400 Bad Request` / `403 Forbidden`) — verify inline/toast errors surface cleanly without crashing.
6. **Currency & Identity Gate:** Monetary amounts match minor-unit conversion (e.g. `₹2,500` → `₹2,500.00`, never `₹25.00`); header/profile/logout display real authenticated user (never `"John"` or `"Demo profile"`).
7. **Live Copy, Live Options & Encoding Gate:** Zero stale `"demo only"`, `"Save demo changes"`, `"Preview"` on real mutations, `"validation is local only"`, or `"contract is not supplied"` banners/buttons when `NEXT_PUBLIC_FRONTEND_DEMO_MODE=false`; zero hardcoded fallback presets where live PostgreSQL dropdown options exist; and **zero UTF-8 mojibake/gibberish (`âˆ’`, `â€”`, `â€“`, `â€¢`, `Â·`, `â†—`, `â€º`, `\uFFFD`)** anywhere in DOM text.
8. **1:1 Ownership, Tenant Isolation & Idempotency Gate:** In browser DevTools Network tab, verify every Admin screen calls **only** its paired 1:1 `/api/v1/admin/...` prefix (zero cross-submodule leakage), every write carries a deterministic `Idempotency-Key` UUID header, replaying does not duplicate rows, and cross-tenant spoofing fails closed (`403`).
9. **Bilingual (`en` / `hi`) & Localization Gate:** Switch language (`en` ↔ `hi`) across modules; confirm zero raw `SCREAMING_SNAKE_CASE` keys, zero `IntlError: MISSING_MESSAGE`, and properly translated table pagination, status pills, dialogs, and validation errors.
10. **Transactional `public.audit_logs` & `?format=rag` PII Redaction Gate:** Verify critical mutations write transactional records to `public.audit_logs` (`actor_id`, `operation`, `resource_type`, `resource_id`, `reason`), and spot-checking `?format=rag` strips PII (`email`, `phone`, `username`, `bankDetails`, `accountNoMasked`, `ifsc`, `transactionRef`, `ipAddress`, `staffCode`).
11. **UI Geometry, Button Shapes, Alignment & Component Spacing Gate:**
    - Action button pairs (`Cancel` + `Save`, `Create` + `Refresh`, row actions) share consistent height/corner radius (`rounded-xl` / `rounded-lg`), stay aligned horizontally (`whitespace-nowrap`), and have visible gap (`>= 6px–12px`) with zero touching borders or clipped icons.
    - Submit buttons show disabled/loading states while mutating; floating elements never block clicks; modals stay within `max-h-[90vh]` with internal scrolling and working Close (`X`) / `Escape`.
12. **Responsive Mobile (`375×812`), Tablet (`768×1024`), Small Laptop (`1024×768`) & Error Boundary Gate:**
    - Zero horizontal page overflow (`document.documentElement.scrollWidth <= window.innerWidth`) on all viewports; tables scroll horizontally inside `overflow-x-auto` card containers; filter bars & hero headers stack cleanly on narrow screens.
    - Simulated `500`/offline errors render accessible `role="alert"` fallback + working **Retry** button (`loading.tsx`, `error.tsx`, `not-found.tsx`).

---

## Phase 0: Superadmin Provisioning & Cross-Portal Handoff (Mandatory)

> **Execution Rule:** Every step in Phase 0 is **mandatory** (nothing optional). Admin depends on Library, Branches, Plan, Subscription, Onboarding Shifts/Seats/Plans, and Admin Credentials provisioned in Superadmin.

| Step | Portal / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 0.1 | **Superadmin Sign In** | `http://localhost:3000/auth/login` | `POST /api/auth/login` | Verify login fields start **empty** with placeholders (zero auto-prefill). Sign in with Superadmin credentials and role `superadmin`. Verify `200 OK`, role-scoped tokens (`auth_token_superadmin` / `refresh_token_superadmin`) stored, redirect to `/superadmin/superadmin_dashboard`. | [ ] |
| 0.1A | **Refresh Token Rotation, Logout & Simultaneous Multi-Portal Sessions** | `http://localhost:3000/auth/login` + Browser `localStorage` | `POST /api/auth/refresh`<br>`POST /api/auth/logout`<br>`GET /api/v1/admin/dashboard/overview` | Confirm Admin login stores isolated `auth_token_admin` / `refresh_token_admin` keys so Superadmin, Admin, and Manager can stay signed in simultaneously in one browser. **Negative:** using `refreshToken` as a Bearer access token on `/api/v1/admin/...` fails (`401`); replaying a rotated `refreshToken` fails (`401`). **Positive:** `POST /api/auth/refresh` rotates tokens cleanly; Admin Logout (`POST /api/auth/logout`) clears only Admin keys. | [ ] |
| 0.2 | **Create SaaS Plan** | `http://localhost:3000/superadmin/superadmin_plans/plans_pricing_catalog` | `POST /api/v1/superadmin/plans/catalog` | Create a SaaS plan (e.g. `Pro Library Plan`) with monthly/yearly pricing, `maxBranches >= 2`, `maxMembers >= 100`. Verify `201` and persistence on reload. | [ ] |
| 0.3 | **Create Library Account** | `http://localhost:3000/superadmin/superadmin_libraries/libraries_overview` | `POST /api/v1/superadmin/libraries/directory`<br>`POST /api/v1/superadmin/libraries/directory/:id/admin-account` | Create a new Library selecting the Phase 0.2 Plan and State/UT `SearchableCombobox` (optionally provisioning Main Admin via `:id/admin-account`). Capture `libraryId`. Verify `201` and reload persistence. | [ ] |
| 0.4 | **Create Branches (Main + Secondary)** | `http://localhost:3000/superadmin/superadmin_branches/branches_overview` | `GET /api/v1/superadmin/branches/libraries`<br>`POST /api/v1/superadmin/branches` | Select the Phase 0.3 Library in `SearchableCombobox`, create **2 branches** (e.g. `Main Branch`, `North Branch`) with valid Indian State/UT `SearchableCombobox`, pincode, and seat capacity. Verify both appear in table. | [ ] |
| 0.5 | **Onboarding Setup Wizard (Shifts, Seats, Plans)** | `http://localhost:3000/superadmin/superadmin_libraries/libraries_onboarding_setup` | `GET /api/v1/superadmin/libraries/onboarding/:libraryId`<br>`POST /api/v1/superadmin/libraries/onboarding/save` | Complete Steps 1–4 (Branch Details, Initial Shifts, Initial Seats, Initial Membership Plans) for `?libraryId=<uuid>` and click **Launch Library Setup** on Step 5. | [ ] |
| 0.6 | **Create Library Admin User (Temp Password)** | `http://localhost:3000/superadmin/superadmin_users/users_directory` | `GET /api/v1/superadmin/users/directory/libraries`<br>`POST /api/v1/superadmin/users/directory` | Create an Admin user (`role: admin`, mandatory `libraryId` from Phase 0.3, full name e.g. `Satyam`, email, temporary password). Verify `201 Created`. | [ ] |
| 0.7 | **Activate Library Subscription** | `http://localhost:3000/superadmin/superadmin_subscriptions/subscriptions_overview` | `POST /api/v1/superadmin/subscriptions/overview` | Create active subscription linking the Phase 0.3 Library + Phase 0.2 SaaS Plan. | [ ] |
| 0.8 | **Admin First Login & Forced Password Reset** | `http://localhost:3000/auth/login` → `/admin/admin_settings/settings_profile?view=password&forcePasswordReset=1` | `POST /api/auth/login` → `PATCH /api/v1/admin/settings/profile/password` | Sign out of Superadmin. Sign in with the Admin email + temp password (`mustChangePassword: true`). Verify automatic redirect to forced password reset. Submit current + new + confirm password (`200 OK`) and verify redirect to `/admin/admin_dashboard/dashboard_overview`. | [ ] |
| 0.9 | **Admin Re-Login With New Password** | `http://localhost:3000/auth/login` | `POST /api/auth/login` | Sign out and sign back in with the **new** password (`mustChangePassword: false`). Verify direct landing on `/admin/admin_dashboard/dashboard_overview`. | [ ] |
| 0.10 | **Admin Dashboard Baseline Check** | `http://localhost:3000/admin/admin_dashboard/dashboard_overview` | `GET /api/v1/admin/dashboard/overview`<br>`GET /api/v1/admin/navigation/branches`<br>`GET /api/v1/admin/navigation/notifications` | Verify `200 OK` (zero `401`/`403`/`500` and zero console errors). Header displays real Admin name (`Satyam`, NOT `John`), Navigation Branch selector loads both Phase 0.4 branches via `/api/v1/admin/navigation/branches` (1:1 isolation), and bell badge loads notifications. | [ ] |
| 0.11 | **Cross-Tenant Isolation Security Probe** | DevTools / API Request (`?libraryId=<other_tenant_id>`) | `/api/v1/admin/members`, `/api/v1/admin/settings/branches` | Attempt querying/mutating another tenant's `libraryId` using Library A's Admin JWT → confirm backend returns `403` or returns strictly Library A's scoped data (zero cross-tenant data leak). | [ ] |

---

## Phase 0.5: Navigation Shell, Branch Scope, Theme & Component Verification

| Step | Feature / Control | Target File / Scope | What to Test & Expected Result | Status |
|---|---|---|---|---|
| 0.5.1 | **Sidebar Default Horizontal Expansion** | `AdminShellRoute.tsx` / `AdminNavigationSidebar.tsx` | On all viewports `>= 768px` (including `1024px–1279px`), verify sidebar starts **horizontally expanded** by default. Click toggle button to collapse/expand and verify smooth width transition. | [ ] |
| 0.5.2 | **Mobile Sidebar Drawer (`375px`)** | `<= 767px` viewport | Open mobile hamburger menu, click a nav link, verify drawer closes; press `Escape` / backdrop to close drawer with zero body overflow. | [ ] |
| 0.5.3 | **Global Branch Scope Selector** | `AdminBranchProvider.tsx` / `AdminShellHeader.tsx` | Switch between `All Branches`, `Main Branch`, and `North Branch`; confirm pages re-query/filter cleanly and selector alignment/spacing holds in Light & Dark modes. | [ ] |
| 0.5.4 | **User Identity in Header, Profile Menu & Logout Modal** | `AdminShellHeader.tsx`, `AdminShellProfileMenu.tsx`, `AdminShellLogoutModal.tsx` | Open profile dropdown and Sign Out modal: confirm real `userName` and `userEmail` display (zero hardcoded `John` or `john@libraryos.com`). Verify `Cancel` and `Confirm` button spacing & `Cancel` keeps session active. | [ ] |
| 0.5.5 | **Light / Dark Mode Contrast** | `ThemeProvider` (`AdminShellThemeToggle`) | Toggle Light ↔ Dark mode across dashboard, cards, tables, modals, and `SearchableCombobox`; verify all text, borders, badges, and focus rings remain crisp and legible. | [ ] |
| 0.5.6 | **Domain Root Redirects (`11` domains)** | `/admin`, `/admin/admin_<domain>` | Verify `/admin` and all 11 business domain roots (`admin_dashboard`, `admin_members`, `admin_seats`, `admin_shifts`, `admin_lockers`, `admin_finance`, `admin_accounting`, `admin_assets`, `admin_staff`, `admin_settings`, `admin_communication`) resolve to their primary leaf route without 404. | [ ] |
| 0.5.7 | **SearchableCombobox Portal & Modal Scrollability** | `SearchableCombobox.tsx` + Admin Modals | Verify client/server search, keyboard (`ArrowUp`/`ArrowDown`/`Enter`/`Escape`), clear `X`, empty state `"No matching results found"`, disabled opacity, **portal `[role="listbox"]` popover rendering cleanly above scrolled/blurred cards without viewport clipping or overlap**, and vertical scrollability (`max-h-[90vh]`) on modals. | [ ] |
| 0.5.8 | **Header Notifications Bell & Read Actions** | `AdminShellNotificationsMenu.tsx` / `/api/v1/admin/navigation/notifications` | Open Header Bell dropdown, mark single notification read (`PATCH .../notifications/:id/read`), click **Mark All Read** (`PATCH .../notifications/mark-all-read`), and hard-reload to confirm unread badge stays cleared. | [ ] |

---

## Phase 1: Settings, Profile, Branches & Security (Foundation)

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 1.1 | **Settings Profile — Overview, Subscription, Sessions & History** | `http://localhost:3000/admin/admin_settings/settings_profile` | `GET /api/v1/admin/settings/profile`<br>`GET .../profile/subscription`<br>`GET` / `DELETE .../profile/sessions/:sessionId`<br>`GET .../profile/history` | Verify `200 OK` across all read tabs: **Profile Overview**, **Platform Subscription** (real SaaS plan & quota usage from Phase 0.7), **Active Sessions** (revoke a non-current session via `DELETE .../sessions/:sessionId` + reload check), and **Login History**. Verify tab pill spacing on mobile. | [ ] |
| 1.1.1 | **Settings Profile — Edit Profile Form** | `settings_profile?view=edit` (`AdminSettingsProfileEditForm.tsx`) | `PATCH /api/v1/admin/settings/profile` | **Negative:** Enter invalid email (`bad-email`), bad phone, or blank Library Name → blocked cleanly. **Positive:** Update Library Name, Contact Email, Contact Phone; save (`200 OK`), hard-reload → confirm NO `beforeunload` prompt and updated values persist. Test `AdminSettingsProfileUnsavedChangesDialog` when switching tabs dirty. | [ ] |
| 1.1.2 | **Settings Profile — Change Password Form** | `settings_profile?view=password` (`AdminSettingsProfilePasswordForm.tsx`) | `PATCH /api/v1/admin/settings/profile/password` | **Negative:** Test wrong current password (`400`/`401`), mismatched new/confirm password, weak password, and same-as-current password. Verify password visibility eye toggles align cleanly. | [ ] |
| 1.2 | **Settings Branches** | `http://localhost:3000/admin/admin_settings/settings_branches` | `GET /api/v1/admin/settings/branches` | Verify both Phase 0.4 branches appear with `Active: 2` count, accurate city/state/capacity, search/Refresh, and pagination. | [ ] |
| 1.2.1 | **Branch Edit Modal** | `settings_branches` → **Edit** (`AdminSettingsBranchesEditModal.tsx`) | `PUT /api/v1/admin/settings/branches/:branchId` | **Negative:** negative/zero capacity blocked cleanly. **Positive:** verify `Active` radio pre-selected; edit manager name, operating hours, capacity, or status (even with empty street address); save (`200 OK`) and reload to confirm persistence. | [ ] |
| 1.3 | **Settings Security — Policy, Sessions, Failed Logins, Blocked Users & Events** | `http://localhost:3000/admin/admin_settings/settings_security` | `GET` / `PUT /api/v1/admin/settings/security/policy`<br>`GET .../fraud-alerts`, `GET` / `DELETE .../sessions`<br>`GET .../failed-logins`, `GET .../events`<br>`GET .../users`, `PATCH .../users/:userId/status` | Test all 7 security tabs (`active-sessions`, `login-security`, `device-sessions`, `failed-logins`, `blocked-users`, `events` filter `all`/`password`/`account`/`2fa`/`session`, `audit-trail`). **Negative:** out-of-range lockout threshold/session timeout blocked. **Positive:** update security policy (`PUT .../policy`), lock/unlock staff account (`PATCH .../users/:userId/status`), and revoke sessions with reload persistence. | [ ] |
| 1.4 | **Settings Support — Tickets, Announcements & Cross-Portal Check** | `http://localhost:3000/admin/admin_settings/settings_support` | `GET` / `POST /api/v1/admin/support`<br>`GET /api/v1/admin/support/:id`<br>`GET /api/v1/admin/support/announcements` | **Negative:** Click **Create Ticket** → empty/`<3` char subject or `<5` char description blocked inline. **Positive:** Submit valid ticket (`POST 201`), open **Ticket Detail Dialog** (`GET .../:id`), inspect 4-tier Priority badges (`CRITICAL`/`HIGH`/`MEDIUM`/`LOW`), check **Announcements** tab (`GET .../announcements` shows Superadmin Platform Notices from `communication_notices`), Refresh & pagination, hard-reload persistence. **Cross-portal check:** verify tickets created in Manager `/manager/manager_settings/settings_help_support` appear here cleanly. | [ ] |

---

## Phase 2: Seats, Shifts & Lockers Infrastructure (Before Members)

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 2.1 | **Shifts Management** | `http://localhost:3000/admin/admin_shifts/shifts_management` | `GET /api/v1/admin/shifts` | Verify Superadmin-seeded shifts (Phase 0.5) appear with Refresh & pagination controls. | [ ] |
| 2.1.1 | **Shift Add, Edit, Import & Soft-Delete Confirmation** | `AdminShiftsManagementAddModal.tsx`, `AdminShiftsManagementEditModal.tsx`, `AdminShiftsManagementImportModal.tsx` | `POST /api/v1/admin/shifts`<br>`PATCH /api/v1/admin/shifts/:id`<br>`DELETE /api/v1/admin/shifts/:id` | **Negative:** Submit empty shift name, inverted timings, or negative `monthlyFeeMinor` → validation blocks submit cleanly. **Positive:** Create shifts (`Morning`, `Evening`) even when `All Branches` is active (`201`), verify `monthlyFeeMinor` price displays (`700 / mo`, `800 / mo`) and real occupancy, edit via **Edit Modal**, import shifts via **Import Modal** (`H:mm` zero-padding e.g. `6:00`), soft-delete a scratch shift via confirmation dialog (`DELETE .../:id`), verify `<AdminTablePagination>`, and hard-reload to confirm PostgreSQL persistence (zero `localStorage`). | [ ] |
| 2.2 | **Seats Management (CRUD + Status Toggle)** | `http://localhost:3000/admin/admin_seats/seats_management` (`AdminSeatFormModal.tsx`) | `GET` / `POST /api/v1/admin/seats`<br>`PATCH` / `DELETE /api/v1/admin/seats/:id` | **Negative:** duplicate seat code (`409`) or empty seat code blocked cleanly. **Positive:** verify Phase 0.5/2.3 seats show real `seatCode`, pagination & Refresh work, create/edit seat via **`AdminSeatFormModal`**, toggle operational/maintenance status, soft-delete a scratch seat (`DELETE .../:id`), and hard-reload persistence check. | [ ] |
| 2.3 | **Seats Matrix & Bulk Generate** | `http://localhost:3000/admin/admin_seats/seats_matrix` | `GET /api/v1/admin/seats_shifts_lockers/seat-matrix` | Verify `200 OK` (no `401`), switch shift tabs (`All`, `Morning`, `Evening`), and confirm seat grid tiles maintain clean spacing & legibility on `375px` mobile and `1440px` desktop. | [ ] |
| 2.3.1 | **Seats Matrix — Bulk Generate & Detail Modals** | `AdminSeatsMatrixBulkGenerateModal.tsx`, `AdminSeatsMatrixSeatDetailModal.tsx` | `POST /api/v1/admin/seats_shifts_lockers/seat-matrix/seats`<br>`PATCH /api/v1/admin/seats_shifts_lockers/seat-matrix/:id/status`<br>`POST .../:id/allocate`, `POST .../:id/vacate`<br>`PATCH .../:id/shift` | **Negative:** invalid range/prefix (`start > end`) or marking an actively occupied seat `FREE` while an active member is assigned blocked cleanly. **Positive:** Bulk Generate (`A-01` to `A-10`), open **Seat Detail Modal** (loads live shifts/plans/lockers) to allocate (`POST .../:id/allocate`), switch shift (`PATCH .../:id/shift`), vacate (`POST .../:id/vacate`), or set status (`FREE`/`OCCUPIED`/`MAINTENANCE` via `PATCH .../:id/status`). | [ ] |
| 2.4 | **Shifts Gap Analysis & Overstay Audit** | `http://localhost:3000/admin/admin_shifts/shifts_gap` (`AdminShiftsGapOverstayAuditTable.tsx`) | `GET /api/v1/admin/shifts/gap` | Verify `200 OK` (`active = true` shifts with real `currency`), filter by **any DB-created shift** (including custom shifts from 2.1.1), verify exact `startTime – endTime`, verify bottom **Overstay Audit Table** syncs with shift filter + branch selector + pagination reset + Refresh. | [ ] |
| 2.5 | **Lockers Matrix, Single/Bulk Generate (`From X to Y`) & Policy Settings** | `http://localhost:3000/admin/admin_lockers/lockers_matrix` | `GET /api/v1/admin/seats_shifts_lockers/lockers`<br>`GET` / `PUT /api/v1/admin/seats_shifts_lockers/lockers/policy`<br>`POST .../lockers`, `POST .../lockers/bulk`<br>`PATCH .../lockers/:id` | **Negative:** batch `start > end`, `> 200` lockers, `ALL` branches selected in **Bulk Generate**, all-duplicate range, negative security deposit/lost-key penalty, or releasing an occupied locker without settlement blocked cleanly. **Positive:** open **Bulk Generate Lockers (`From X to Y`) Modal** (`AdminLockersMatrixBulkGenerateModal.tsx`), preview codes & existing-skip count, generate e.g. `L-01` to `L-10` (`POST .../lockers/bulk` `201`), test single **Create Locker** (`POST .../lockers`), update **Settings Modal** (`PUT .../policy`), open **Detail Modal** to allot/lost-key/release locker, hard-reload confirms PostgreSQL persistence & sync into Manager `members_new_admission` locker dropdown. | [ ] |

---

## Phase 3: Membership Plans, Coupons & Enquiries (CRM Pipeline)

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 3.1 | **Membership Plans, Pricing Rules & Delete** | `http://localhost:3000/admin/admin_members/members_plans` (`AdminMembersPlansFormDialog.tsx`, `AdminMembersPlansDeleteDialog.tsx`) | `GET` / `POST /api/v1/admin/members/plans`<br>`PATCH` / `DELETE /api/v1/admin/members/plans/:id`<br>`GET` / `PUT /api/v1/admin/members/plans/pricing-rules` | **Negative:** Submit empty plan name, `durationDays <= 0`, or negative price → blocked cleanly. **Positive:** Create 2 plans (`Full Day Standard`, `Morning Saver`), update shift multipliers & tenure discounts (`PUT .../pricing-rules`), edit & soft-delete a scratch plan, test Refresh/pagination, and hard-reload persistence check. | [ ] |
| 3.2 | **Coupons & Discounts + Flyer Modal** | `http://localhost:3000/admin/admin_members/members_coupons` (`AdminMembersCouponsDialog.tsx`, `AdminMembersCouponsFlyerModal.tsx`) | `GET` / `POST /api/v1/admin/members/coupons`<br>`PATCH` / `DELETE /api/v1/admin/members/coupons/:id` | **Negative:** Empty code, duplicate code (`409`), or `>100%` discount blocked cleanly. **Positive:** Create `FLAT` coupon `DIS-100` (₹100, Branch = Main Branch), a `PERCENT` coupon (`All Branches`), an expired coupon, and a scratch coupon; toggle active/inactive, inspect **Flyer Modal** preview (verify flyer print/copy buttons & spacing), soft-delete scratch coupon, and reload to confirm persistence (active coupons are later redeemed in Manager `8B.1` and `used_count` syncs back here). | [ ] |
| 3.3 | **Enquiries (CRM Pipeline — Table & Kanban)** | `http://localhost:3000/admin/admin_members/members_enquiries` | `GET /api/v1/admin/crm`, `.../crm/staff`, `.../crm/shifts`, `.../crm/:id`<br>`POST /api/v1/admin/crm`, `.../:id/follow-ups`<br>`PATCH /api/v1/admin/crm/:id/status` | **Negative:** Submit Add Enquiry with empty name/invalid phone blocked inline. **Positive:** Switch **Table** ↔ **Kanban** views cleanly (mobile horizontally scrollable columns), **Shift** selector loads live DB shifts (`GET .../crm/shifts`, zero hardcoded shift presets), handler dropdown loads branch staff (`GET .../crm/staff`), add enquiry (`POST 201`), open **Detail Modal** (`GET .../:id`), log follow-up, transition `New` → `Visited` → `Interested` → `Converted`, test **Import Modal**, **Bulk WhatsApp Modal**, filters, pagination, and CSV/Excel export. | [ ] |

---

## Phase 4: Members Directory & Blacklist (Core Member Lifecycle)

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 4.1 | **Members Directory — Filters, Edit/Delete, Ledger, Waiver, Bulk Import & Export** | `http://localhost:3000/admin/admin_members/members_directory` (`AdminMembersDirectoryDetailModals.tsx`, `BulkImportModal.tsx`, `BulkWhatsAppModal.tsx`) | `GET` / `POST /api/v1/admin/members`<br>`GET .../options`, `.../:id`, `.../:id/ledger`<br>`POST .../:id/waivers`<br>`PATCH` / `DELETE .../:id` | **Negative:** bad bulk import CSV flags row errors cleanly; negative fee waiver amount blocked. **Positive:** Add/Edit Member form populates live DB Plans, Shifts, Free Seats, and Free Lockers (`GET .../members/options`, zero hardcoded presets) with clean **`Save changes`** copy (never `"Save demo changes"`); test search/status tabs (`All`, `Active`, `Expired`, `Suspended`, `Blocked`)/branch filter/pagination/Refresh, **Edit Member** (`PATCH .../:id`), **Detail View + Ledger** (`GET .../:id/ledger`), apply **Special Fee Waiver** (`POST .../:id/waivers`), **Soft-Delete** scratch member (`DELETE .../:id`) with reload confirmation, **Bulk Import**, **Bulk WhatsApp**, and CSV/Excel/Roster Print exports. | [ ] |
| 4.2 | **Members Blacklist & Pardon Confirmation** | `http://localhost:3000/admin/admin_members/members_blacklist` (`FormDialog.tsx`, `ActionModals.tsx`) | `GET` / `POST /api/v1/admin/members/blacklist`<br>`PATCH /api/v1/admin/members/blacklist/:id/revoke` | **Negative:** blacklist without reason or re-pardoning an already-pardoned row handled cleanly (`400`/`409`). **Positive:** Blacklist a test member (`revokedSeat`/`revokedLocker`/`blockedBiometric`/`confiscatedDeposit`), hard-reload (zero Zod failure on nullable `memberId`/`branchId`), revoke/pardon via confirmation modal (`200 OK`), and reload to confirm `Pardoned`. | [ ] |

---

## Phase 5: Finance Operations

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 5.1 | **Finance Payments, Receipt/Invoice & Reversal** | `http://localhost:3000/admin/admin_finance/finance_payments` | `GET` / `POST /api/v1/admin/finance/payments`<br>`PATCH /api/v1/admin/finance/payments/:id/reverse` | **Negative:** zero/negative amount blocked; reversing an already-reversed receipt returns `409 Conflict` cleanly without corrupting state. **Positive:** create test payment (`POST 201`, verifying `fee_status` enum cast), filter by mode/status/date, test pagination & Refresh, open **Receipt Modal** & **Invoice Modal** (verify minor-unit INR + print preview alignment), reverse payment (`PATCH .../:id/reverse` `200`), and reload persistence check. | [ ] |
| 5.2 | **Finance Refunds & Disburse** | `http://localhost:3000/admin/admin_finance/finance_refunds` | `GET` / `POST /api/v1/admin/finance/refunds`<br>`PATCH /api/v1/admin/finance/refunds/:id/status` | **Negative:** refund exceeding original payment or duplicate disburse (`409 Conflict`) blocked cleanly. **Positive:** submit refund request (`POST 201`), open **Detail Modal**, **Approve** (`PATCH .../status` `200`) & **Disburse** (`200`) via **Disburse Modal**, **Reject** (`200`) a second scratch refund, reload persistence check. | [ ] |
| 5.3 | **Security Deposits (Deduction & Refund)** | `http://localhost:3000/admin/admin_finance/finance_security_deposits` | `GET` / `POST /api/v1/admin/finance/security-deposits`<br>`PATCH .../:id/settle` | **Negative:** penalty deduction exceeding held deposit blocked cleanly. **Positive:** view held deposits, record penalty deduction via **Deduction Modal**, process net refund via **Refund Modal** (`PATCH .../settle`), reload persistence check. | [ ] |
| 5.4 | **Finance Referrals & Payout Vouchers** | `http://localhost:3000/admin/admin_finance/finance_referrals` | `GET` / `POST /api/v1/admin/finance/referrals`<br>`POST .../:id/vouchers` | **Negative:** invalid/empty referral claim blocked cleanly. **Positive:** redeem bonus via **Redeem Modal** (`POST`), issue & inspect **Payout Voucher Modal** (`POST .../:id/vouchers`), reload persistence check. | [ ] |
| 5.5 | **Auto-Suspend Rules, Execution & Restore** | `http://localhost:3000/admin/admin_finance/finance_auto_suspend` | `GET` / `PUT /api/v1/admin/finance/auto-suspend/rules`<br>`GET .../members`, `POST .../execute/:branchId`<br>`PATCH .../members/:memberId/restore` | Verify `200 OK` (no `500`, zero cross-module calls, zero `IntlError`). **Negative:** negative grace days blocked. **Positive:** `Toggle Grace (3d/7d)` (`PUT 200`), hard-reload confirms updated grace days persist; run **Execute Auto-Suspend** (`POST .../execute/:branchId`), test **Manual Restore** (`PATCH .../restore` back to `ACTIVE`), **Kiosk Modal**, and **WhatsApp Reminder Modal**. | [ ] |

---

## Phase 6: Accounts & Assets

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 6.1 | **Daily Settlement — Verify, Approve, Discrepancy & Export** | `http://localhost:3000/admin/admin_accounting/accounts_daily_settlement` | `GET .../daily-settlements`, `/kpis`, `/:id`<br>`PATCH .../:id/verify` | **Negative:** duplicate verify/approve on an already-approved settlement returns `409`/conflict cleanly; discrepancy without resolution strategy blocked. **Positive:** inspect rows & detail (`GET .../:id`), date/branch/status filters, KPIs, Print Summary/Voucher, CSV/Excel export, **Approve** (`APPROVED`) & **Flag Discrepancy** (`DISCREPANCY_FLAGGED` with `DEDUCT_SALARY`/`CARRY_FORWARD`/`IMMEDIATE_DEPOSIT`), verify Manager reload reflects updated status, hard-reload persistence check. | [ ] |
| 6.2 | **Accounts Expenses — Add, Approve, Reject, Voucher & Delete** | `http://localhost:3000/admin/admin_accounting/accounts_expenses` | `GET .../expenses`, `/categories`, `/:id`<br>`POST .../expenses`, `PATCH .../:id/approval`, `DELETE .../:id` | **Negative:** empty title or `amount <= 0` blocked cleanly. **Positive:** create expense (`₹2,500` `Electricity Bill` even with `All Branches` active), hard-reload verifies **`₹2,500.00`** (not `₹25.00`) across KPIs & table; approve/reject via modal, inspect voucher, soft-delete scratch expense (`AdminAccountingDeleteConfirmationDialog`), CSV/Excel export & pagination. | [ ] |
| 6.3 | **Financial Reports (P&L)** | `http://localhost:3000/admin/admin_accounting/accounts_financial_reports` | `GET /api/v1/admin/accounting/reports/financial` | **Negative:** inverted custom dates (`startDate > endDate`) displays `DATE_ORDER_ERROR` cleanly without error query. **Positive:** switch **Monthly / Quarterly / Annual / Custom** periods; confirm Income, Expenses, Refunds, Net Profit KPIs & charts match Phases 5–6 data without overflow on mobile. | [ ] |
| 6.4 | **Seat Gap Report** | `http://localhost:3000/admin/admin_accounting/accounts_seat_gap_report` | `GET /api/v1/admin/accounting/reports/seat-gap` | Verify `200 OK` even when `floorLabel`, `shiftName`, or `branchName` are `null`; test filter bar, Refresh, pagination, and revenue leakage figures. | [ ] |
| 6.5 | **Assets Register — Add, Detail & AMC** | `http://localhost:3000/admin/admin_assets/assets_register` | `GET` / `POST /api/v1/admin/assets`, `GET .../kpis`<br>`PATCH / DELETE .../assets/:id`, `PATCH .../:id/amc` | **Negative:** empty asset code/name/cost blocked cleanly. **Positive:** `Branch *` `SearchableCombobox` lists real branches, add asset (`₹15,000`, `POST 201`), hard-reload persists (`TOTAL CAPITAL EXPENDITURE`), test **Detail** & **AMC** modals, filter/pagination, and soft-delete test asset. | [ ] |

---

## Phase 7: Staff Management (Cross-Portal Handoff to Manager)

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 7.1 | **Staff Directory, Create Branch Manager (Auto & Manual Password), Reset Password, Soft-Delete & Audit Tabs** | `http://localhost:3000/admin/admin_staff/staff_directory?view=add` | `GET` / `POST /api/v1/admin/staff_users`<br>`GET` / `PATCH` / `DELETE .../:id`<br>`POST .../:id/reset-password`<br>`GET` / `DELETE .../sessions`<br>`GET .../history`, `.../activity` | **Negative:** duplicate platform email/username returns `409 Conflict` cleanly and keeps modal/form open without resetting; in **Manual Password** mode (Create or **Reset Password** modal), `< 8` char password is blocked cleanly inline and focuses the input. **Positive:** test **BOTH** provisioning modes on `?view=add`: (a) auto-generated temporary password & (b) **Manual Password** entry (`#admin-staff-users-manual-password`, `>= 8` chars) creating a **Branch Manager** assigned to Phase 0.4 Branch; click **Reset Password** on an existing Manager (both auto & manual modes, with & without `Require password change on next login`), confirm old manager sessions revoke and **new password signs in cleanly at `/auth/login` → `/manager`**; filter by branch, toggle status (`Active`/`Suspended`/`Deactivated`), soft-delete scratch record (`DELETE .../:id`), inspect **Sessions / Login History / Activity** tabs, revoke a session (`DELETE .../sessions/:sessionId`), and export CSV/Excel/Print. | [ ] |
| 7.2 | **Staff Attendance, Date Tabs, Roster, Regularize & Leaves** | `http://localhost:3000/admin/admin_staff/staff_attendance` | `GET` / `POST /api/v1/admin/staff_attendance`, `/roster`, `/leaves`<br>`POST .../regularize`, `PATCH .../leaves/:id/decision` | **Negative:** duplicate leave decision returns `409 Conflict`. **Positive:** switch **Date Selector Tabs** (`All Dates`, `Today`, `Yesterday`, `Pick Date`), mark attendance (`POST`), inspect **Shift Duty Roster**, regularize entry (`HH:mm` → ISO `checkInAt`/`checkOutAt`), submit **`EMERGENCY`** leave & **Approve/Reject**, export Monthly Muster Roll. | [ ] |
| 7.3 | **Staff Payroll, Cycle/Status Filters, Bulk Disburse & Salary Slips** | `http://localhost:3000/admin/admin_staff/staff_payroll` | `GET` / `POST /api/v1/admin/staff_payroll`<br>`POST .../disburse`, `GET .../:id/slip` | Verify minor-unit paise → INR rupee amounts, real `roleLabel` & `bankDetails`. **Negative:** `ON_HOLD` rows have row Disburse disabled & excluded from `Bulk Disburse (N)`; re-disbursing already-disbursed row returns `409`. **Positive:** filter **Payroll Cycle** month pills + Status, test **Single** & **Bulk Disburse**, open/print **Salary Slip Modal** (`GET .../:id/slip`), export CSV/Excel/WhatsApp Slip. | [ ] |

---

## Phase 8: Communication & Final Dashboard Verification

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 8.1 | **Communication Notices** | `http://localhost:3000/admin/admin_communication/communication_notices` | `GET` / `POST /api/v1/admin/communication/notices`<br>`PATCH` / `DELETE .../:id`, `POST .../:id/broadcast` | **Negative:** empty title/message blocked cleanly. **Positive:** publish notice (`POST 201`), edit (`PATCH`), broadcast (`POST .../broadcast`), WhatsApp Web share, reload persistence, delete scratch notice (`DELETE`). | [ ] |
| 8.2 | **Communication Complaints** | `http://localhost:3000/admin/admin_communication/communication_complaints` | `GET` / `POST /api/v1/admin/communication/complaints`<br>`PATCH .../:id/status` | **Negative:** empty subject/description blocked cleanly. **Positive:** submit complaint (including anonymous toggle), open **Detail Modal**, transition `Open` → `In-Progress` → `Resolved`/`Escalated`, CSV/Excel export & pagination. | [ ] |
| 8.3 | **Notification Center** | `http://localhost:3000/admin/admin_communication/communication_notification_center` | `GET` / `POST /api/v1/admin/communication/notifications`<br>`PATCH .../mark-all-read`, `PATCH .../:id/read`<br>`DELETE .../:id` | Verify Superadmin-dispatched notifications arrive cleanly, mark single & all read with reload persistence, dismiss/soft-delete a notification via confirm dialog (`DELETE .../:id` persists on reload), filter by category (`Finance`, `CRM`, `Operations`, `Attendance`, `High Only`), Refresh & pagination. | [ ] |
| 8.4 | **WhatsApp Templates** | `http://localhost:3000/admin/admin_communication/communication_whatsapp_templates` | `GET` / `POST /api/v1/admin/communication/whatsapp/templates`<br>`PATCH` / `DELETE .../:id` | **Negative:** empty template body or duplicate code blocked. **Positive:** create/edit template (`201`/`200`), hard-reload confirms title renders cleanly (zero `toLowerCase`/`IntlError`), preview variables (`{name}`, `{amount}`), **Test Send Modal**, soft-delete custom template (`DELETE`). | [ ] |
| 8.5 | **WhatsApp Logs & Retry Dispatch** | `http://localhost:3000/admin/admin_communication/communication_whatsapp_logs` | `GET` / `POST /api/v1/admin/communication/whatsapp/logs`<br>`PATCH .../:id/status` | Filter logs by status/type/search via **Filter Bar**, inspect message preview in **View Modal**, click **Retry Failed** (`PATCH .../:id/status`), reload persistence check, CSV/Excel export & pagination. | [ ] |
| 8.6 | **Dashboard Reports** | `http://localhost:3000/admin/admin_dashboard/dashboard_reports` | `GET /api/v1/admin/reports` | Switch date range tabs (`This month`, `Last 3 months`, `This year`), switch global branch selector, verify **Export CSV** and **Print / Save PDF** work cleanly on desktop and mobile. | [ ] |
| 8.7 | **Final Dashboard Overview & Branch Leaderboard** | `http://localhost:3000/admin/admin_dashboard/dashboard_overview` | `GET /api/v1/admin/dashboard/overview`<br>`GET /api/v1/admin/dashboard/overview/branch-summary` | Confirm final KPIs (Active Members, Occupied Seats, Monthly Revenue, Pending Dues) and **Branch Leaderboard** (`thisMonth`/`last3Months`/`thisYear`) match Phases 1–8 DB records with zero `[role="alert"]` errors. | [ ] |
| 8.8 | **Full Logout & Auth Guard** | Header Profile Menu → **Log out** → `/auth/login` | `AdminShellLogoutModal.tsx` | Log out → session cleared & redirect to `/auth/login`; unauthenticated request to `/api/v1/admin/dashboard/overview` returns `401 Unauthorized` (zero data leak). | [ ] |

---

## Phase 8B: Bidirectional Cross-Portal Add / Update / Approve / Delete Sync (`Superadmin ↔ Admin ↔ Manager`)

> **Execution Rule:** Verify not just initial creation (`Add`), but also **edits, approvals, rejections, suspensions, and soft-deletes** across portals after hard-reload:

| Step | Action in Admin / Partner Portal | Target Verification Screen | Expected Result After Reload | Status |
|---|---|---|---|---|
| 8B.1 | **Admin Locker Create, Pricing Rules, Coupon Redemption (`used_count`) & Soft-Deletes** (`2.1.1`, `2.2`, `2.5`, `3.1`, `3.2`) | **Manager** `/manager/manager_members/members_new_admission`, `/manager/manager_finance/finance_collect_fee`, & `manager_seats_shifts_lockers/{seats_matrix,lockers_management}` ↔ **Admin** `members_coupons` & `members_plans` | Newly Bulk-Generated Lockers (`L-01`..`L-10`) immediately populate Manager `members_new_admission` Locker `SearchableCombobox` & `lockers_management`; Admin `pricing-rules` (`3.1` multi-shift discount, duration tier %, reserved-seat surcharge) apply live in Manager `members_new_admission` pricing breakdown; Admin active coupon (`DIS-100` `FLAT ₹100`) validates & deducts discount in BOTH Manager `members_new_admission` (`GET .../new-admission/coupons/validate`) and `finance_collect_fee` (`GET .../collect-fee/coupons/validate`), increments `public.admin_coupons.used_count` back in Admin `members_coupons`, rejects expired/disabled/wrong-branch coupons (`400`/`404`), and soft-deleted Shift/Seat/Plan/Coupon no longer appears or validates in Manager after reload. | [ ] |
| 8B.2 | **Admin Edits / Blacklists / Pardons / Deletes a Scratch Member** (`4.1`, `4.2`) or **Restores Auto-Suspended Member** (`5.5`) | **Manager** `/manager/manager_members/members_directory` & `manager_finance/finance_auto_suspend` & `seats_matrix` | Member edits, Blacklist/Pardon status, Auto-Suspend restore (`ACTIVE`), and soft-deleted member removal reflect accurately in Manager after reload. | [ ] |
| 8B.3 | **Admin Approves / Flags Discrepancy on Daily Settlement** (`6.1`) & **Approves / Rejects / Deletes Expense** (`6.2`) | **Manager** `/manager/manager_accounts_assets/accounts_daily_settlement` & `accounts_expenses` | Manager sees updated `APPROVED`/`DISCREPANCY` settlement state and `APPROVED`/`REJECTED`/deleted expense state after reload. | [ ] |
| 8B.4 | **Admin Locks / Suspends / Soft-Deletes Branch Manager or Revokes Session** (`7.1` `staff_directory` or `1.3` `settings_security`) | **Manager** active session + `/auth/login` | Revoked/deactivated/deleted Branch Manager receives `401`/`403` and cannot log in; after Admin **Re-activates**, login succeeds again. | [ ] |
| 8B.5 | **Admin Publishes, Edits & Soft-Deletes Notice / Complaint Resolution / Asset** (`6.5`, `8.1`, `8.2`, `8.4`) | **Manager** `communication_notification_center`, `communication_complaints`, `communication_whatsapp_templates`, `assets_register` | Notice, template, resolved complaint status, and deleted scratch asset/notice stay synced in Manager after reload. | [ ] |
| 8B.6 | **Superadmin Edits Subscription, Suspends Branch, or Publishes Notice** (`SUPERADMIN_E2E_TESTING_FLOW` Phase 3/5/6) | **Admin** `settings_profile?view=subscription`, `settings_branches`, `settings_support` (Announcements) | Updated SaaS subscription/quotas, branch status, and platform notices render accurately in Admin. | [ ] |
| 8B.7 | **Admin Updates Auto-Suspend Grace Days / Rule** (`5.5` `finance_auto_suspend`, `public.admin_auto_suspend_rules`) | **Manager** `/manager/manager_finance/finance_auto_suspend` | Manager auto-suspend view reflects updated grace days & rule settings after reload. | [ ] |
| 8B.8 | **Security Policy & Fraud Alert Sync** (`1.3` `settings_security`, `public.admin_security_policies` / `admin_security_fraud_alerts`) | **Manager** `/manager/manager_settings/settings_security` ↔ **Admin** `settings_security` | Updated lockout/security policy rules and fraud alerts stay consistent across Admin and Manager after reload. | [ ] |
| 8B.9 | **Manager Edits Branch Info / Wi-Fi QR** (`public.admin_branch_settings`) | **Manager** `/manager/manager_settings/settings_branch_info` → **Admin** `settings_branches` | Branch operational fields updated by Manager appear accurately in Admin `settings_branches` after reload. | [ ] |
| 8B.10 | **Referrals & Payout Voucher Sync** (`5.4` `finance_referrals`, `public.admin_referrals` / `admin_referral_payout_vouchers`) | **Manager** `members_referral_bonus` ↔ **Admin** `finance_referrals` | Referral created/approved in Manager appears in Admin; payout voucher issued in Admin reflects back in Manager after reload. | [ ] |
| 8B.11 | **Refunds & Security Deposits Sync** (`5.2`–`5.3`, `public.admin_refunds` / `admin_security_deposits`) | **Manager** `finance_security_deposits` → **Admin** `finance_refunds` & `finance_security_deposits` | Deposit deductions/refunds recorded in Manager match exact minor-unit INR amounts in Admin ledgers after reload. | [ ] |
| 8B.12 | **WhatsApp Logs & Templates Sync** (`8.4`–`8.5`, `public.admin_whatsapp_logs` / `admin_whatsapp_templates`) | **Manager** `communication_whatsapp_templates` & `communication_whatsapp_logs` ↔ **Admin** | Manager test/alert/reminder logs appear in Admin `communication_whatsapp_logs` (retry works); Manager template edits sync to Admin; Admin template soft-deletes remove from Manager. | [ ] |
| 8B.13 | **Notifications Dispatch, Read & Dismiss Sync** (`8.3`, `public.admin_notifications`) | **Superadmin** `communication_notification_center` → **Admin** `communication_notification_center` & Bell ↔ **Manager** Notification Center & Bell | Superadmin dispatches (`GLOBAL`/`ACCOUNT_SPECIFIC`/`BRANCH_SPECIFIC`), Admin notifications, read/unread state, and soft-deletes (`DELETE .../:id`) stay synced across Superadmin, Admin, and Manager after reload. | [ ] |
| 8B.14 | **Admin Profile Edit & Audit Trail Sync** (`1.1.1`, `public.superadmin_users_directory_records` / `public.audit_logs`) | **Admin** `settings_profile?view=edit` → **Superadmin** `users_directory`, `system_audit_logs` & Admin `settings_security -> Audit Trail` | Admin profile changes propagate to Superadmin `users_directory`; Admin mutations persist in `public.audit_logs` with accurate `actor_id` and `?format=rag` PII redaction. | [ ] |
| 8B.15 | **Superadmin Manager / Seeded User → Admin `staff_directory` Sync** (`public.users` + `public.role_user_assignments` ↔ `public.admin_staff`) | **Superadmin** `users_directory` (or seeded Manager account) → **Admin** `/admin/admin_staff/staff_directory` → **Manager** `/auth/login` | A Manager created/updated via Superadmin Users Directory or seeded in `public.users` + `public.role_user_assignments` automatically appears in Admin **Staff & Managers** (`public.admin_staff`) with synced status (`ACTIVE`/`SUSPENDED`), editable in Admin, and able to sign in at `/auth/login`. | [ ] |

---

## Phase 8C: Cross-Role RBAC Negative Matrix & Idempotency Replay Proof (Mandatory Security Gate)

| Step | Probe / Request | Expected HTTP / DB Result | Status |
|---|---|---|---|
| 8C.1 | **Unauthenticated Access** → `GET /api/v1/admin/dashboard/overview`, `GET /api/v1/admin/members` | Strictly `401 Unauthorized` (zero data leak). | [ ] |
| 8C.2 | **Manager JWT → Admin API** (`GET /api/v1/admin/staff_payroll`, `PATCH /api/v1/admin/accounts/daily-settlements/:id/approve`) | Strictly `403 Forbidden`. | [ ] |
| 8C.3 | **Admin JWT → Superadmin API** (`GET /api/v1/superadmin/libraries/directory`, `POST /api/v1/superadmin/plans/catalog`) | Strictly `403 Forbidden`. | [ ] |
| 8C.4 | **Cross-Tenant Library Spoof** (Library A Admin JWT requesting Library B `libraryId` on `/api/v1/admin/members` & `/api/v1/admin/settings/branches`) | Strictly `403 Forbidden` or scoped strictly to Library A (zero Library B rows leaked). | [ ] |
| 8C.5 | **Idempotency-Key Replay Proof** (replay identical `POST` with same `Idempotency-Key` UUID header on **Expense Create**, **Shift Create**, and **Refund Create**) | Returns consistent response without `500`, and PostgreSQL contains strictly **1** created row (zero duplicates). | [ ] |

---

## Phase 9: Responsive Mobile, UI Geometry, Button Shape, Spacing & Error Boundary Audit (Client-Signoff Gate)

> **Why this phase exists:** Before delivering the Admin portal to the client, execute these explicit layout, visual geometry, button spacing, and multi-viewport checks across core & dense screens (`dashboard_overview`, `seats_matrix`, `shifts_gap`, `members_directory`, `members_enquiries`, `finance_payments`, `accounts_daily_settlement`, `staff_attendance`, `staff_payroll`, `settings_security`):

| Step | Audit Area | Viewports / Mode | Concrete Verification Criteria (Pass/Fail) | Status |
|---|---|---|---|---|
| 9.1 | **Mobile Portrait (`375 × 812`)** | `375×812` + Touch Emulation | Verify `document.documentElement.scrollWidth <= window.innerWidth` (**zero horizontal page overflow**); cards stack into 1 column; header/filter action buttons wrap below headings without clipping right viewport edge; mobile drawer opens/closes smoothly. | [ ] |
| 9.2 | **Tablet & Small Laptop (`768 × 1024`, `1024 × 768`)** | `768×1024`, `1024×768` | KPI grids render clean `2–3` columns with matched card heights; toolbar search inputs and `SearchableCombobox` controls wrap gracefully without colliding with `<AdminTablePagination>`. | [ ] |
| 9.3 | **Desktop (`1440 × 900`)** | `1440×900` | Balanced container spacing, crisp header hierarchy, no overly cramped or orphaned controls, sticky headers hold during modal scroll. | [ ] |
| 9.4 | **Button Shape, Sizing, Baselines & Adjacent Gap** | Forms, Cards, Table Action Cells | Inspect adjacent buttons (`Cancel` + `Save`, `Create` + `Refresh`, row `Edit`/`Details`/`Slip`/`Disburse`/`Delete`): confirm matching corner radius (`rounded-lg`/`rounded-xl`), aligned vertical baselines, **visible `>= 6px–12px` spacing between neighboring buttons**, `whitespace-nowrap` on horizontal table action labels, and clear disabled states (`opacity-50`) during pending mutations. | [ ] |
| 9.5 | **Table Containment & Kanban Scroll** | All Data Tables + CRM Kanban | Wide tables (`Members`, `Settlements`, `Payroll`, `Seats Matrix`) scroll horizontally strictly inside their `overflow-x-auto` card wrappers; table header cells remain single-line (`whitespace-nowrap`) with readable padding. | [ ] |
| 9.6 | **Modal / Dialog Containment & Keyboard Nav** | Add Member/Branch/Expense, Seat Detail, Receipt, Salary Slip | Open modals on both `1440×900` and `375×812`: dialog stays within `max-h-[90vh]`, internal content scrolls smoothly without hiding footer action buttons, and Close (`X`) / `Escape` / backdrop work properly. | [ ] |
| 9.7 | **Light / Dark Contrast & Bilingual (`en` ↔ `hi`)** | Both Themes & Locales | Verify headings, table cells, status pills (`ACTIVE`/`SUSPENDED`/`LOCKED`/`ON_HOLD`/`DISBURSED`), inputs, `SearchableCombobox` popovers, and validation alerts remain legible in **Light & Dark modes** and render clean translations in **both `en` and `hi`** (zero raw `COPY.*` keys). | [ ] |
| 9.8 | **Error Recovery & Invalid Route Boundaries** | `loading.tsx`, `error.tsx`, `not-found.tsx` | Simulate temporary `500` API error → loading skeleton transitions cleanly to localized `role="alert"` banner with working **Retry** button; visit `/admin/admin_members/nonexistent-subpage` → clean `not-found` view with Dashboard link. | [ ] |
| 9.9 | **Automated UI Geometry, Button Shape, Popover, Mojibake & Overflow Probe** | DevTools Console / `chrome-devtools-mcp evaluate_script` at `375×812`, `768×1024`, `1024×768`, `1440×900` | Run the snippet below on each core screen + open modal + open `SearchableCombobox`; confirm `overflowX === false`, `clippedButtons.length === 0`, `crowdedPairs.length === 0`, `overlappingPairs.length === 0`, `alerts.length === 0`, `missingAria.length === 0`, `clippedListboxes === 0`, and `mojibakeHits.length === 0`. | [ ] |
| 9.10 | **End-of-Test Cleanup & Client `GO / NO-GO` Sign-Off** | Scratch Data + Policy/Theme/Locale | Delete scratch `E2E*` records (shifts, seats, plans, coupons, members, expenses, assets, notices, staff); restore auto-suspend/security/locker policy defaults, theme, and locale (`en`); complete sign-off sheet below. | [ ] |

### Runnable UI Geometry, Button Shape, Spacing & Overflow Snippet (Paste into DevTools / `evaluate_script`)
```js
(() => {
  const vis = (el) => {
    const s = getComputedStyle(el), r = el.getBoundingClientRect();
    return s.display !== 'none' && s.visibility !== 'hidden' && Number(s.opacity) > 0 && r.width > 0 && r.height > 0;
  };
  const btns = [...document.querySelectorAll('button, a[role="button"], [role="button"]')].filter(vis);
  const clippedButtons = btns.filter(b => b.scrollWidth > b.clientWidth + 2).map(b => b.innerText.trim() || b.getAttribute('aria-label'));
  const missingAria = btns.filter(b => !b.innerText.trim() && !b.getAttribute('aria-label') && !b.getAttribute('title')).length;
  const crowdedPairs = [], overlappingPairs = [], shapeDrift = [];
  const radii = [...new Set(btns.filter(b => b.innerText.trim()).map(b => getComputedStyle(b).borderRadius))];
  for (let i = 0; i < btns.length; i++) {
    const a = btns[i].getBoundingClientRect();
    for (let j = i + 1; j < btns.length; j++) {
      const b = btns[j].getBoundingClientRect();
      if (Math.abs(a.top - b.top) < Math.min(a.height, b.height) * 0.6) {
        const gapX = Math.max(b.left - a.right, a.left - b.right);
        const gapY = Math.max(b.top - a.bottom, a.top - b.bottom);
        if (gapX < 0 && gapY < 0) overlappingPairs.push([btns[i].innerText.trim(), btns[j].innerText.trim()]);
        else if (gapX >= 0 && gapX < 6 && btns[i].parentElement === btns[j].parentElement) crowdedPairs.push([btns[i].innerText.trim(), btns[j].innerText.trim(), Math.round(gapX)]);
      }
    }
  }
  const modalsClipped = [...document.querySelectorAll('[role="dialog"]')].filter(vis).filter(m => {
    const r = m.getBoundingClientRect();
    return r.right > window.innerWidth + 1 || r.left < -1 || r.height > window.innerHeight + 1;
  }).length;
  const clippedListboxes = [...document.querySelectorAll('[role="listbox"]')].filter(vis).filter(lb => {
    const r = lb.getBoundingClientRect();
    return r.right > window.innerWidth + 1 || r.left < -1 || r.bottom > window.innerHeight + 1 || r.top < -1 || r.height < 20;
  }).length;
  const mojibakeRe = /(?:\u00e2[\u0080-\u024F\u20AC\u201A\u0192\u201E\u2026\u2020\u2021\u02C6\u2030\u0160\u2039\u0152\u017D\u2018\u2019\u201C\u201D\u2022\u2013\u2014\u02DC\u2122\u0161\u203A\u0153\u017E\u0178]|\u00c2[\u00A0-\u00FF]|\u00c3[\u0080-\u00FF]|\u00f0\u0178|\uFFFD)/gu;
  const mojibakeHits = [...new Set((document.body.innerText || '').match(mojibakeRe) || [])];
  if (radii.length > 4) shapeDrift.push(...radii);
  return {
    viewport: `${window.innerWidth}x${window.innerHeight}`,
    overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    alerts: [...document.querySelectorAll('[role="alert"]')].map(a => a.innerText.trim()).filter(Boolean),
    clippedButtons,
    crowdedPairs,
    overlappingPairs,
    missingAria,
    modalsClipped,
    clippedListboxes,
    mojibakeHits,
    buttonRadiiCount: radii.length,
    shapeDrift,
  };
})();
```

### Final Client Hand-Off Sign-Off Sheet (Admin)
| Gate | Status (`PASS` / `FAIL`) | Evidence / Reviewer Notes | Date |
|---|---|---|---|
| All `34/34` Leaf Pages + Phase 0 Handoff Verified | `[ ] PASS  [ ] FAIL` | | |
| Bidirectional Cross-Portal Sync (`8B.1`–`8B.14`) Verified | `[ ] PASS  [ ] FAIL` | | |
| RBAC Negative Matrix & Idempotency Replay (`8C.1`–`8C.5`) Verified | `[ ] PASS  [ ] FAIL` | | |
| UI Geometry, Button Shape, Spacing & Mobile (`9.1`–`9.9`) Verified | `[ ] PASS  [ ] FAIL` | | |
| Scratch Test Data Cleaned & Policies Restored (`9.10`) | `[ ] PASS  [ ] FAIL` | | |
| **Release Recommendation** | **`[ ] GO  [ ] NO-GO`** | **Tester / Approver:** | |

---

## Admin Supervisory vs Manager Operational Scope
Several Admin modules are supervisory/audit views where operational creation happens in the **Manager Portal** (`/manager`):
- `members_directory` (`4.1`): Supervisory directory + Bulk Import/WhatsApp/Waivers (individual student admission is in `/manager/manager_members/members_new_admission`).
- `lockers_matrix` (`2.5`): Grid/Table + Single & Bulk (`From X to Y`) Locker Generation + Allocation/Release + Deposit/Penalty Policy Settings modal (`POST .../lockers`, `POST .../lockers/bulk`, synced live with `/manager`).
- `finance_payments`, `finance_refunds`, `finance_security_deposits`, `finance_referrals` (`5.1`–`5.4`): Ledger, refund review, and escrow views (counter fee collection is in `/manager/manager_finance/finance_collect_fee`).
- `accounts_daily_settlement` (`6.1`): Audit/approval view (shift cash closing is submitted from `/manager`).
- `settings_security` (`1.3`): Updates security policy (`PUT`), locks/unlocks staff accounts (`PATCH .../users/:userId/status`), revokes sessions (`DELETE`), and inspects failed logins & audit events.

---

## Complete Coverage Ledger
- **Frontend Leaf Pages Covered:** `34 / 34` active Admin leaf routes (`2` Dashboard + `5` Members + `2` Seats + `2` Shifts + `1` Lockers + `5` Finance + `4` Accounting + `1` Assets + `3` Staff + `4` Settings + `5` Communication) + `admin_navigation` shell + `public_auth` + Superadmin Phase 0 provisioning screens.
- **Domain Root Redirects (`11` business domains + `admin_navigation`):** `/admin/admin_dashboard`, `/admin/admin_members`, `/admin/admin_seats`, `/admin/admin_shifts`, `/admin/admin_lockers`, `/admin/admin_finance`, `/admin/admin_accounting`, `/admin/admin_assets`, `/admin/admin_staff`, `/admin/admin_settings`, `/admin/admin_communication`.
- **Cross-Portal Flows Verified:**
  1. Superadmin → Plan + Library + 2 Branches + Onboarding Setup (Shifts/Seats/Plans) + Admin Temp Password + Subscription → Admin Forced Password Reset → Admin Re-login.
  2. Superadmin `communication_notices` → Admin `settings_support` Announcements; Manager `settings_help_support` ↔ Admin `settings_support` Tickets.
  3. Admin `staff_directory` Branch Manager Provision/Reset-Password/Deactivate/Delete, Superadmin/Seeded Manager Sync (`public.admin_staff`) & `settings_security` Lock/Session Revoke → Manager `/auth/login` → `/manager` + bidirectional Sync (`Add` / `Edit` / `Approve` / `Delete`) across Members, Seats, Lockers, Finance, Settlements, Expenses, Assets, Notices & Complaints.

---

## Backend API Verification Matrix (Admin)

| Domain | Endpoint | Methods | Phase |
|---|---|---|---|
| **Navigation Shell** | `/api/v1/admin/navigation/branches`, `/notifications`, `/notifications/mark-all-read`, `/notifications/:id/read` | `GET`, `PATCH` | Phase 0.10 / 0.5.3 / 0.5.8 |
| **Dashboard Overview** | `/api/v1/admin/dashboard/overview`, `/branch-summary` | `GET` | Phase 0.10 / 8.7 |
| **Dashboard Reports** | `/api/v1/admin/reports` | `GET` (`range`) | Phase 8.6 |
| **Settings Profile** | `/api/v1/admin/settings/profile`, `/password`, `/subscription`, `/sessions`, `/:sessionId`, `/history` | `GET`, `PATCH`, `DELETE` | Phase 0.8 / 1.1 |
| **Settings Branches** | `/api/v1/admin/settings/branches`, `/:branchId` | `GET`, `PUT` | Phase 0.10 / 1.2 |
| **Settings Security** | `/api/v1/admin/settings/security/policy`, `/fraud-alerts`, `/sessions`, `/:sessionId`, `/failed-logins`, `/users`, `/:userId/status`, `/events` | `GET`, `PUT`, `PATCH`, `DELETE` | Phase 1.3 |
| **Settings Support** | `/api/v1/admin/support`, `/announcements`, `/:id` | `GET`, `POST` | Phase 1.4 |
| **Shifts & Gap** | `/api/v1/admin/shifts`, `/:id`, `/shifts/gap` | `GET`, `POST`, `PATCH`, `DELETE` | Phase 2.1 / 2.4 |
| **Seats & Matrix** | `/api/v1/admin/seats`, `/:id`, `/seats_shifts_lockers/seat-matrix`, `/seats`, `/:id/status`, `/:id/allocate`, `/:id/vacate`, `/:id/shift` | `GET`, `POST`, `PATCH`, `DELETE` | Phase 2.2 / 2.3 |
| **Lockers Matrix** | `/api/v1/admin/seats_shifts_lockers/lockers`, `/bulk`, `/policy`, `/:id` | `GET`, `POST`, `PUT`, `PATCH` | Phase 2.5 |
| **Membership Plans** | `/api/v1/admin/members/plans`, `/pricing-rules`, `/:id` | `GET`, `POST`, `PUT`, `PATCH`, `DELETE` | Phase 3.1 |
| **Member Coupons** | `/api/v1/admin/members/coupons`, `/:id` | `GET`, `POST`, `PATCH`, `DELETE` | Phase 3.2 |
| **Enquiries (CRM)** | `/api/v1/admin/crm`, `/staff`, `/shifts`, `/:id`, `/:id/status`, `/:id/follow-ups` | `GET`, `POST`, `PATCH` | Phase 3.3 |
| **Members Directory** | `/api/v1/admin/members`, `/options`, `/:id`, `/:id/ledger`, `/:id/waivers` | `GET`, `POST`, `PATCH`, `DELETE` | Phase 4.1 |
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
| **Staff Directory** | `/api/v1/admin/staff_users`, `/sessions`, `/sessions/:sessionId`, `/history`, `/activity`, `/:id`, `/:id/reset-password` | `GET`, `POST`, `PATCH`, `DELETE` | Phase 7.1 |
| **Staff Attendance** | `/api/v1/admin/staff_attendance`, `/roster`, `/leaves`, `/regularize`, `/leaves/:id/decision` | `GET`, `POST`, `PATCH` | Phase 7.2 |
| **Staff Payroll** | `/api/v1/admin/staff_payroll`, `/disburse`, `/:id/slip` | `GET`, `POST` | Phase 7.3 |
| **Notices** | `/api/v1/admin/communication/notices`, `/:id`, `/:id/broadcast` | `GET`, `POST`, `PATCH`, `DELETE` | Phase 8.1 |
| **Complaints** | `/api/v1/admin/communication/complaints`, `/:id/status` | `GET`, `POST`, `PATCH` | Phase 8.2 |
| **Notifications** | `/api/v1/admin/communication/notifications`, `/mark-all-read`, `/:id/read` | `GET`, `POST`, `PATCH` | Phase 8.3 |
| **WhatsApp Templates** | `/api/v1/admin/communication/whatsapp/templates`, `/:id` | `GET`, `POST`, `PATCH`, `DELETE` | Phase 8.4 |
| **WhatsApp Logs** | `/api/v1/admin/communication/whatsapp/logs`, `/:id/status` | `GET`, `POST`, `PATCH` | Phase 8.5 |
