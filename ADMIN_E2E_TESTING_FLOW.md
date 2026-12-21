# Admin End-to-End Testing Flow (Phase-Wise Master Playbook)

> **Purpose:** Complete, zero-gap, dependency-ordered testing playbook for **100% of Admin** (all **11 Business Domain Containers** + `admin_navigation` shell, **34 Leaf UI Pages**, **all Modals/Dialogs/Filters/Pagination/Exports**, **Superadmin → Admin Provisioning Handoff**, **Admin → Manager Handoff**, **UI Geometry/Button Shape/Spacing**, and **Mobile/Tablet/Desktop Responsiveness**) — usable by both **Human QA** and **Autonomous AI Agents** as the final sign-off gate before client delivery.
> **Base URLs:**
> - Frontend (canonical browser URLs via `next.config.mjs` rewrite `/admin/:path*` → `/frontend_admin/:path*`): `http://localhost:3000/admin/...` *(zero runtime links use `/frontend_admin/...`)*
> - Backend API: `/api/v1/admin/...` (Auth via proxy: `/api/auth/...` → backend `/auth/...`; backend auth controllers also expose `/api/v1/auth/...`)
> - Superadmin Provisioning API: `/api/v1/superadmin/...`
> - Backend global transport policy (`backend/src/main.ts`): `128kb` strict JSON body limit + `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })` (unknown body fields fail with `400`).

---

## Pre-Flight Checklist (Before Phase 0)
- [ ] Backend and Frontend production/dev servers running (`http://localhost:3000` reachable, `NEXT_PUBLIC_FRONTEND_DEMO_MODE=false`, PostgreSQL & Redis healthy).
- [ ] `MASTER_DB` has `superadmin` user + roles/permissions seeded.
- [ ] PostgreSQL `admin_*`, `manager_*`, `public.branches` (including `state`), `public.users` (`is_temporary_password`), and `superadmin_*` tables synced via `npm --prefix backend run db:migrate` (verify migration list via `npm --prefix backend run db:migrate:list`; `197` `.ts/.sql` migration files exist under `backend/src`, including `id DEFAULT gen_random_uuid()` and `revision integer NOT NULL DEFAULT 0`; pass `DB_USER` explicitly when replaying on a fresh empty DB because `run-master-migrations.ts` reads `env.DB_USER ?? json.username`; check `DB_SSL=false` parity when tenant PostgreSQL uses non-SSL).
- [ ] **Test Data Naming Convention (Protects Later Phases):** Prefix records needed by downstream phases & [CROSS_MODULE_E2E_TESTING_FLOW.md](file:///c:/Users/satya/Desktop/PojectsToWork/temp_test/CROSS_MODULE_E2E_TESTING_FLOW.md) cross-portal sync with **`E2E-PRIMARY-*`** (keep alive until Phase `9.10` cleanup!) and destructive-test records with **`E2E-SCRATCH-*`** (safe to soft-delete / revoke / settle / rollback inside their own step).
- [ ] **Upload Fixtures Ready:** Exactly `3` real `<input type="file">` controls exist in Admin (`members_directory` Bulk Import, `members_enquiries` Import, `shifts_management` Import) — prepare valid CSV/XLSX + negative `0`-byte/corrupt/spoofed-MIME/bad-row files before Phase `2`.
- [ ] Browser storage cleared before starting fresh cross-portal login tests; real browser (`chrome-devtools-mcp` / Playwright) ready with Console, Network, and Mobile Device Emulation (`375×812`, `768×1024`, `1024×768`, `1440×900`) enabled.

---

## Strict Pass/Fail Gates (Enforced on Every Step)

1. **Network & Silent UI/Envelope Gate:** Zero unexpected `4xx`/`5xx` responses (`400 VALIDATION.DTO.FAILED`, `401`, `403`, `404`, `500 SYSTEM.REQUEST.FAILED`), AND even when HTTP returns `200`/`304`, verify `document.querySelectorAll('[role="alert"]')` and error toasts (`[data-sonner-toast]`) show **zero** `"Failed to load..."`, `"Unexpected response..."`, or `"Service Error"` banners.
2. **Console & Null-Safety Gate:** Zero uncaught JS exceptions, `TypeError`s (including `.toLowerCase()` or `.toLocaleString()` on nullable fields during search/render), or `IntlError: MISSING_MESSAGE` — **re-check console after opening every modal and submitting every mutation**.
3. **Reload Persistence & Clean `isDirty` Reset Gate:** Every `POST` / `PUT` / `PATCH` / `DELETE` mutation must be verified after a **full page reload (`F5`)** — confirm zero spurious `beforeunload` ("unsaved changes") prompt fires after saving, and saved data reloads directly from PostgreSQL (never reverting to client defaults or RAM state).
4. **Search, Filter, Sort, Combobox, Refresh & Pagination Gate:** On every list/table screen, test search typing (including rows with nullable fields), `SearchableCombobox` open/search/select/clear, branch/status filters, **Refresh** button re-fetch, and pagination (`AdminTablePagination` + leaf-local `AdminMembersDirectoryTablePagination` / `AdminCommunicationWhatsappTemplatesPagination`) Next/Prev + page-size switching + `th[scope="col"]` accessibility.
5. **Negative, Boundary, Length, Focus & Conflict Validation Gate:** On every form/modal, test empty required submits (verify submit buttons stay clickable on form-entry modals and validation **smoothly scrolls `block: 'center'` & focuses the topmost missing/invalid field**, including `SearchableCombobox` danger ring, shift/refund UTR/attendance/payroll/branch fields), invalid formats (bad email, phone, UPI ID, negative/zero price/amount, over-refund/over-deduction, mismatched passwords, invalid dates), **realistic long inputs (`> 35` chars email/name — zero `maxLength={30}` truncation)**, and duplicate/forbidden state conflicts (`409 Conflict` / `400 Bad Request` / `403 Forbidden`) — verify inline/toast errors surface cleanly without crashing.
6. **Currency & Identity Gate:** Monetary amounts match minor-unit conversion (e.g. `₹2,500` → `₹2,500.00`, never `₹25.00`); header/profile/logout display real authenticated user (never `"John"` or `"Demo profile"`).
7. **Live Copy, Live Options & Encoding Gate:** Zero stale `"demo only"`, `"Save demo changes"`, `"Preview"` on real mutations, `"validation is local only"`, or `"contract is not supplied"` banners/buttons when `NEXT_PUBLIC_FRONTEND_DEMO_MODE=false`; zero hardcoded fallback presets where live PostgreSQL dropdown options exist; and **zero UTF-8 mojibake/gibberish (`âˆ’`, `â€”`, `â€“`, `â€¢`, `Â·`, `â†—`, `â€º`, `\uFFFD`)** anywhere in DOM text.
8. **1:1 Ownership, Tenant Isolation & Idempotency Gate:** In browser DevTools Network tab, verify every Admin screen calls **only** its paired 1:1 `/api/v1/admin/...` prefix (zero cross-submodule leakage). Frontend `apiFetch` auto-attaches a UUIDv4 `Idempotency-Key` header on `POST`/`PUT`/`PATCH`/`DELETE`. On the backend, `AdminCoreIdempotencyInterceptor` wraps **`31/31` business command controllers** (`AdminNavigationShellController` notifications mark-read routes are the only exemption) and enforces durable replay (`X-Cache: IDEMPOTENCY_HIT`), strict UUIDv4 (`400 IDEMPOTENCY.KEY_REQUIRED`), header parity (`400 IDEMPOTENCY.KEY_CONFLICT`), same-key conflict (**`409 IDEMPOTENCY.KEY.PAYLOAD_MISMATCH`** — distinct from Superadmin's `PAYLOAD_CONFLICT`), and in-flight lock (`409 IDEMPOTENCY.IN_PROGRESS`) strictly on **`POST`/`PUT`/`PATCH`** (`DELETE` is NOT intercepted). `AdminCoreJwtAuthGuard` permits `ADMIN` & `LIBRARY_OWNER`, rejects `refresh` tokens (`401 AUTH.TOKEN.INVALID`), wrong role (`403 AUTH.ROLE.FORBIDDEN`), invalid `x-library-id` header (`400 AUTH.INVALID_LIBRARY_ID`), and mismatched `x-library-id` (`403 AUTH.TENANT_CONTEXT.MISMATCH`).
9. **Bilingual (`en` / `hi`) & Localization Gate:** Switch language (`en` ↔ `hi`) across modules; confirm zero raw `SCREAMING_SNAKE_CASE` keys, zero `IntlError: MISSING_MESSAGE`, and properly translated table pagination, status pills, dialogs, and validation errors.
10. **Transactional `public.audit_logs`, `public.outbox_events` & `?format=rag` PII Redaction Gate:** Verify critical mutations write transactional records to `public.audit_logs` (`actor_id`, `operation`, `resource_type`, `resource_id`, `reason`) + `public.outbox_events`, and **`34 / 35`** `@Get` controller classes support `?format=rag` (exact **1** exception: `AdminNavigationShellController`), stripping PII (`email`, `phone`, `username`, `bankDetails`, `accountNoMasked`, `ifsc`, `transactionRef`, `ipAddress`, `staffCode`).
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
| 0.1A | **Refresh Token Rotation, Logout & Simultaneous Multi-Portal Sessions** | `http://localhost:3000/auth/login` + Browser `localStorage` | `POST /api/auth/refresh`<br>`POST /api/auth/logout`<br>`GET /api/v1/admin/dashboard/overview`<br>*(BE also aliases `/api/v1/auth/{login,refresh,logout,signup,forgot-password,reset-password}`)* | Confirm Admin login stores isolated keys (`auth_token_admin`, `refresh_token_admin`, `user_admin`, optional `must_change_password_admin`) so Superadmin, Admin, and Manager stay signed in simultaneously in one browser. Confirm preemptive JWT refresh fires when `exp <= 60s` (Web Lock `libraryos_auth_refresh_admin`) and `apiFetch` sends `Accept-Language` & `X-CSRF-Token`. **Negative:** using `refreshToken` as a Bearer access token on `/api/v1/admin/...` fails (`401 AUTH.TOKEN.INVALID`); replaying a rotated `refreshToken` fails (`401`). **Positive:** `POST /api/auth/refresh` rotates tokens cleanly; Admin Logout (`POST /api/auth/logout`) clears only Admin keys. | [ ] |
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
| 0.5.6 | **Domain Root Redirects (`11` business domains) & Shortcut Rewrites** | `/admin`, `/admin/dashboard`, `/admin/admin_dashboard`, `/admin/admin_<domain>` | Verify `next.config.mjs` rewrites (`/admin`, `/admin/dashboard`, `/admin/admin_dashboard`) and all `11` business domain roots (`admin_dashboard`, `admin_members`, `admin_seats`, `admin_shifts`, `admin_lockers`, `admin_finance`, `admin_accounting`, `admin_assets`, `admin_staff`, `admin_settings`, `admin_communication`) resolve to their primary leaf route without 404. *(Note: `admin_navigation` holds `admin_navigation_sidebar` and `navigation_shell` component dirs only and has no `page.tsx`.)* | [ ] |
| 0.5.7 | **SearchableCombobox Portal & Modal Scrollability** | `SearchableCombobox.tsx` + Admin Modals | Verify client/server search, keyboard (`ArrowUp`/`ArrowDown`/`Enter`/`Escape`), clear `X`, empty state `"No matching results found"`, disabled opacity, **portal `[role="listbox"]` popover rendering cleanly above scrolled/blurred cards without viewport clipping or overlap**, and vertical scrollability (`max-h-[90vh]`) on modals. | [ ] |
| 0.5.8 | **Header Notifications Bell & Read Actions** | `AdminShellNotificationsMenu.tsx` / `/api/v1/admin/navigation/notifications` | Open Header Bell dropdown, mark single notification read (`PATCH .../notifications/:id/read`), click **Mark All Read** (`PATCH .../notifications/mark-all-read`), and hard-reload to confirm unread badge stays cleared. | [ ] |

---

## Phase 1: Settings, Profile, Branches & Security (Foundation)

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 1.1 | **Settings Profile — Overview, Subscription, Sessions & History** | `http://localhost:3000/admin/admin_settings/settings_profile` | `GET /api/v1/admin/settings/profile`<br>`GET .../profile/subscription`<br>`GET` / `DELETE .../profile/sessions/:sessionId`<br>`GET .../profile/history` | **Negative:** revoking invalid/already-revoked `:sessionId` returns `400`/`404` cleanly; cancelling revoke keeps session active. **Positive:** verify `200 OK` across all read tabs: **Profile Overview**, **Platform Subscription** (real SaaS plan & quota usage from Phase 0.7; verify upgrade CTA navigates to `/admin/admin_settings/settings_support?topic=upgrade`), **Active Sessions** (revoke a non-current session via `DELETE .../sessions/:sessionId` + reload check), and **Login History**. Verify tab pill spacing on mobile. | [ ] |
| 1.1.1 | **Settings Profile — Edit Profile Form** | `settings_profile?view=edit` (`AdminSettingsProfileEditForm.tsx`) | `PATCH /api/v1/admin/settings/profile` | **Negative:** Enter invalid email (`bad-email`), bad phone, or blank Library Name → blocked cleanly. **Positive:** Update Library Name, Contact Email, Contact Phone; save (`200 OK`), hard-reload → confirm NO `beforeunload` prompt and updated values persist. Test `AdminSettingsProfileUnsavedChangesDialog` when switching tabs dirty. | [ ] |
| 1.1.2 | **Settings Profile — Change Password Form** | `settings_profile?view=password` (`AdminSettingsProfilePasswordForm.tsx`) | `PATCH /api/v1/admin/settings/profile/password` | **Negative:** Test wrong current password (`400`/`401`), mismatched new/confirm password, weak password, and same-as-current password. Verify password visibility eye toggles align cleanly. | [ ] |
| 1.2 | **Settings Branches** | `http://localhost:3000/admin/admin_settings/settings_branches` | `GET /api/v1/admin/settings/branches` | **Negative:** unmatched search renders clean EmptyState (zero `.toLowerCase()` crash on nullable address fields); simulated `500` shows `role="alert"` + Retry. **Positive:** verify both Phase 0.4 branches appear with `Active: 2` count, accurate city/state/capacity, search/Refresh, and pagination. | [ ] |
| 1.2.1 | **Branch Edit Modal** | `settings_branches` → **Edit** (`AdminSettingsBranchesEditModal.tsx`) | `PUT /api/v1/admin/settings/branches/:branchId` | **Negative:** negative/zero capacity blocked cleanly. **Positive:** verify `Active` radio pre-selected; edit manager name, operating hours, capacity, or status (even with empty street address); save (`200 OK`) and reload to confirm persistence. | [ ] |
| 1.3 | **Settings Security — Policy, Sessions, Failed Logins, Blocked Users & Events** | `http://localhost:3000/admin/admin_settings/settings_security` | `GET` / `PUT /api/v1/admin/settings/security/policy`<br>`GET .../fraud-alerts`, `GET` / `DELETE .../sessions`, `DELETE .../sessions/:sessionId`<br>`GET .../failed-logins`, `GET .../events`<br>`GET .../users`, `PATCH .../users/:userId/status` | Test all 7 security tabs (`active-sessions`, `login-security`, `device-sessions`, `failed-logins`, `blocked-users`, `events` filter `all`/`password`/`account`/`2fa`/`session`, `audit-trail`). **Negative:** out-of-range lockout threshold/session timeout blocked. **Positive:** update security policy (`PUT .../policy`), lock/unlock a **scratch/secondary** staff account (`PATCH .../users/:userId/status` — never lock your active Admin!), revoke single non-current session (`DELETE .../sessions/:sessionId`) and test revoke-all (`DELETE .../sessions`) carefully with reload persistence. | [ ] |
| 1.4 | **Settings Support — Tickets, Announcements & Cross-Portal Check** | `http://localhost:3000/admin/admin_settings/settings_support` *(also `?topic=upgrade` from `settings_profile`)* | `GET` / `POST /api/v1/admin/support`<br>`GET /api/v1/admin/support/:id`<br>`GET /api/v1/admin/support/announcements` | **Negative:** Click **Create Ticket** → empty/`<3` char subject or `<5` char description blocked inline. **Positive:** Submit valid ticket (`POST 201`), verify `?topic=upgrade` link opens cleanly, open **Ticket Detail Dialog** (`GET .../:id`), inspect 4-tier Priority badges (`CRITICAL`/`HIGH`/`MEDIUM`/`LOW`), check **Announcements** tab (`GET .../announcements` shows Superadmin Platform Notices from `communication_notices`), Refresh & pagination, hard-reload persistence. *(Cross-portal Manager ticket sync → `CROSS_MODULE` Chain `6.4`.)* | [ ] |

---

## Phase 2: Seats, Shifts & Lockers Infrastructure (Before Members)

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 2.1 | **Shifts Management** | `http://localhost:3000/admin/admin_shifts/shifts_management` | `GET /api/v1/admin/shifts` | **Negative:** unmatched search/filter renders clean EmptyState (zero crash); simulated `500` shows `role="alert"` + Retry. **Positive:** verify Superadmin-seeded shifts (Phase 0.5) appear with filter bar, Refresh, **Print (`window.print()`)**, & pagination controls. | [ ] |
| 2.1.1 | **Shift Add, Edit, Import & Soft-Delete Confirmation** | `AdminShiftsManagementAddModal.tsx`, `AdminShiftsManagementEditModal.tsx`, `AdminShiftsManagementImportModal.tsx` | `POST /api/v1/admin/shifts`<br>`PATCH /api/v1/admin/shifts/:id`<br>`DELETE /api/v1/admin/shifts/:id` | **Negative:** Submit empty shift name, inverted timings, or negative `monthlyFeeMinor` → validation blocks submit cleanly. **Positive:** Create shifts (`Morning`, `Evening`) even when `All Branches` is active (`201`), verify `monthlyFeeMinor` price displays (`700 / mo`, `800 / mo`) and real occupancy, edit via **Edit Modal**, import shifts via **Import Modal** (`H:mm` zero-padding e.g. `6:00`), soft-delete a scratch shift via confirmation dialog (`DELETE .../:id`), test **Print (`window.print()`)**, verify pagination, and hard-reload to confirm PostgreSQL persistence (zero `localStorage`). | [ ] |
| 2.2 | **Seats Management (CRUD + Status Toggle)** | `http://localhost:3000/admin/admin_seats/seats_management` (`AdminSeatFormModal.tsx`) | `GET` / `POST /api/v1/admin/seats`<br>`PATCH` / `DELETE /api/v1/admin/seats/:id` | **Negative:** duplicate seat code (`409`) or empty seat code blocked cleanly. **Positive:** verify Phase 0.5/2.3 seats show real `seatCode`, filters/pagination & Refresh work, create/edit seat via **`AdminSeatFormModal`**, toggle operational/maintenance status, **Export CSV**, soft-delete a scratch seat (`DELETE .../:id`), and hard-reload persistence check. | [ ] |
| 2.3 | **Seats Matrix & Options** | `http://localhost:3000/admin/admin_seats/seats_matrix` | `GET /api/v1/admin/seats_shifts_lockers/seat-matrix`<br>`GET /api/v1/admin/seats_shifts_lockers/seat-matrix/options` | Verify `200 OK` (no `401`) on both matrix and `/options` dropdown lookup, switch shift tabs (`All`, `Morning`, `Evening`), and confirm seat grid tiles maintain clean spacing & legibility on `375px` mobile and `1440px` desktop. | [ ] |
| 2.3.1 | **Seats Matrix — Bulk Generate, Export, Print & Detail Modals** | `AdminSeatsMatrixBulkGenerateModal.tsx`, `AdminSeatsMatrixSeatDetailModal.tsx` | `POST /api/v1/admin/seats_shifts_lockers/seat-matrix/seats`<br>`PATCH /api/v1/admin/seats_shifts_lockers/seat-matrix/:id/status`<br>`POST .../:id/allocate`, `POST .../:id/vacate`<br>`PATCH .../:id/shift` | **Negative:** invalid range/prefix (`start > end`) or marking an actively occupied seat `FREE` while an active member is assigned blocked cleanly. **Positive:** Bulk Generate (`A-01` to `A-10`), open **Seat Detail Modal** (loads live shifts/plans/lockers) to allocate (`POST .../:id/allocate`), switch shift (`PATCH .../:id/shift`), vacate (`POST .../:id/vacate`), or set status (`FREE`/`OCCUPIED`/`MAINTENANCE` via `PATCH .../:id/status`), test **Export CSV** & **Print (`window.print()`)**. | [ ] |
| 2.4 | **Shifts Gap Analysis & Overstay Audit** | `http://localhost:3000/admin/admin_shifts/shifts_gap` (`AdminShiftsGapOverstayAuditTable.tsx`) | `GET /api/v1/admin/shifts/gap` | **Negative:** invalid `shiftId`/`branchId` UUID or unmatched filter renders `400`/clean EmptyState (zero crash). **Positive:** verify `200 OK` (`active = true` shifts with real `currency`), filter by **any DB-created shift** (including custom shifts from 2.1.1), verify exact `startTime – endTime`, verify bottom **Overstay Audit Table** syncs with shift filter + branch selector + pagination reset + Refresh. | [ ] |
| 2.5 | **Lockers Matrix, Single/Bulk Generate (`From X to Y`), Export/Print & Policy Settings** | `http://localhost:3000/admin/admin_lockers/lockers_matrix` | `GET /api/v1/admin/seats_shifts_lockers/lockers`<br>`GET` / `PUT /api/v1/admin/seats_shifts_lockers/lockers/policy`<br>`POST .../lockers`, `POST .../lockers/bulk`<br>`PATCH .../lockers/:id` | **Negative:** batch `start > end`, `> 200` lockers, `ALL` branches selected in **Bulk Generate**, all-duplicate range, negative security deposit/lost-key penalty, or releasing an occupied locker without settlement blocked cleanly. **Positive:** open **Bulk Generate Lockers (`From X to Y`) Modal** (`AdminLockersMatrixBulkGenerateModal.tsx`), preview codes & existing-skip count, generate e.g. `L-01` to `L-10` (`POST .../lockers/bulk` `201`), test single **Create Locker** (`POST .../lockers`), update **Settings Modal** (`PUT .../policy`), open **Detail Modal** to allot/lost-key/release locker, test **Export CSV** & **Print (`window.print()`)**, hard-reload confirms PostgreSQL persistence. | [ ] |

---

## Phase 3: Membership Plans, Coupons & Enquiries (CRM Pipeline)

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 3.1 | **Membership Plans, Pricing Rules & Delete** | `http://localhost:3000/admin/admin_members/members_plans` (`AdminMembersPlansFormDialog.tsx`, `AdminMembersPlansDeleteDialog.tsx`) | `GET` / `POST /api/v1/admin/members/plans`<br>`PATCH` / `DELETE /api/v1/admin/members/plans/:id`<br>`GET` / `PUT /api/v1/admin/members/plans/pricing-rules` | **Negative:** Submit empty plan name, `durationDays <= 0`, or negative price → blocked cleanly. **Positive:** Create 2 plans (`Full Day Standard`, `Morning Saver`), update shift multipliers & tenure discounts (`PUT .../pricing-rules`), edit & soft-delete a scratch plan, test filters/Refresh/pagination, and hard-reload persistence check. | [ ] |
| 3.2 | **Coupons & Discounts + Flyer Modal** | `http://localhost:3000/admin/admin_members/members_coupons` (`AdminMembersCouponsDialog.tsx`, `AdminMembersCouponsFlyerModal.tsx`) | `GET` / `POST /api/v1/admin/members/coupons`<br>`PATCH` / `DELETE /api/v1/admin/members/coupons/:id` | **Negative:** Empty code, duplicate code (`409`), or `>100%` discount blocked cleanly. **Positive:** Create `FLAT` coupon `DIS-100` (₹100, Branch = Main Branch), a `PERCENT` coupon (`All Branches`), an expired coupon, and a scratch coupon; test status/search filters, toggle active/inactive, inspect **Flyer Modal** preview (verify flyer print/copy buttons & spacing), soft-delete scratch coupon, and reload to confirm persistence (active coupons are later redeemed in Manager per `CROSS_MODULE` Chain `3.4 / 5.2` and `used_count` syncs back here). | [ ] |
| 3.3 | **Enquiries (CRM Pipeline — Table & Kanban)** | `http://localhost:3000/admin/admin_members/members_enquiries` | `GET /api/v1/admin/crm`, `.../crm/staff`, `.../crm/shifts`, `.../crm/:id`<br>`POST /api/v1/admin/crm`, `.../:id/follow-ups`<br>`PATCH /api/v1/admin/crm/:id/status` | **Negative:** Submit Add Enquiry with empty name/invalid phone blocked inline. **Positive:** Switch **Table** ↔ **Kanban** views cleanly (mobile horizontally scrollable columns), **Shift** selector loads live DB shifts (`GET .../crm/shifts`, zero hardcoded shift presets), handler dropdown loads branch staff (`GET .../crm/staff`), add enquiry (`POST 201`), open **Detail Modal** (`GET .../:id`), log follow-up, transition `New` → `Visited` → `Interested` → `Converted`, test **Import Modal**, **Bulk WhatsApp Modal**, filters, pagination, and CSV/Excel export. | [ ] |

---

## Phase 4: Members Directory & Blacklist (Core Member Lifecycle)

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 4.1 | **Members Directory — Filters, Edit/Delete, Ledger, Waiver, Bulk Import & Export** | `http://localhost:3000/admin/admin_members/members_directory` (`AdminMembersDirectoryDetailModals.tsx`, `BulkImportModal.tsx`, `BulkWhatsAppModal.tsx`) | `GET` / `POST /api/v1/admin/members`<br>`GET .../options`, `.../:id`, `.../:id/ledger`<br>`POST .../:id/waivers`<br>`PATCH` / `DELETE .../:id` | **Negative:** bad bulk import CSV flags row errors cleanly; negative fee waiver amount blocked. **Positive:** Add/Edit Member form populates live DB Plans, Shifts, Free Seats, and Free Lockers (`GET .../members/options`, zero hardcoded presets) with clean **`Save changes`** copy (never `"Save demo changes"`); test search/status tabs (`All`, `Active`, `Expired`, `Suspended`, `Blocked`)/branch filter/pagination/Refresh, **Edit Member** (`PATCH .../:id`), **Detail View + Ledger** (`GET .../:id/ledger`), apply **Special Fee Waiver** (`POST .../:id/waivers`), **Soft-Delete** scratch member (`DELETE .../:id`) with reload confirmation, **Bulk Import**, **Bulk WhatsApp**, and CSV/Excel/Roster Print exports. | [ ] |
| 4.2 | **Members Blacklist & Pardon Confirmation** | `http://localhost:3000/admin/admin_members/members_blacklist` (`FormDialog.tsx`, `ActionModals.tsx`) | `GET` / `POST /api/v1/admin/members/blacklist`<br>`PATCH /api/v1/admin/members/blacklist/:id/revoke` | **Negative:** blacklist without reason or re-pardoning an already-pardoned row handled cleanly (`400`/`409`). **Positive:** Blacklist a test member (`revokedSeat`/`revokedLocker`/`blockedBiometric`/`confiscatedDeposit`), hard-reload (zero Zod failure on nullable `memberId`/`branchId`), test **Export CSV**, revoke/pardon via confirmation modal (`200 OK`), and reload to confirm `Pardoned`. | [ ] |

---

## Phase 5: Finance Operations

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 5.1 | **Finance Payments, Receipt/Invoice & Reversal** | `http://localhost:3000/admin/admin_finance/finance_payments` | `GET` / `POST /api/v1/admin/finance/payments`<br>`PATCH /api/v1/admin/finance/payments/:id/reverse` | **Negative:** zero/negative amount blocked; reversing an already-reversed receipt returns `409 Conflict` cleanly without corrupting state. **Positive:** create test payment (`POST 201`, verifying `fee_status` enum cast), filter by mode/status/date, test pagination & Refresh, open **Receipt Modal** & **Invoice Modal** (verify minor-unit INR + print preview alignment), reverse payment (`PATCH .../:id/reverse` `200`), and reload persistence check. | [ ] |
| 5.2 | **Finance Refunds & Disburse** | `http://localhost:3000/admin/admin_finance/finance_refunds` | `GET` / `POST /api/v1/admin/finance/refunds`<br>`PATCH /api/v1/admin/finance/refunds/:id/status` | **Negative:** refund exceeding original payment or duplicate disburse (`409 Conflict`) blocked cleanly. **Positive:** submit refund request (`POST 201`), open **Detail Modal**, **Approve** (`PATCH .../status` `200`) & **Disburse** (`200`) via **Disburse Modal**, **Reject** (`200`) a second scratch refund, test **Export CSV** & **Print (`window.print()`)**, reload persistence check. | [ ] |
| 5.3 | **Security Deposits (Deduction & Refund)** | `http://localhost:3000/admin/admin_finance/finance_security_deposits` | `GET` / `POST /api/v1/admin/finance/security-deposits`<br>`PATCH .../:id/settle` | **Negative:** penalty deduction exceeding held deposit blocked cleanly. **Positive:** view held deposits, record penalty deduction via **Deduction Modal**, process net refund via **Refund Modal** (`PATCH .../settle`), test **Print (`window.print()`)**, reload persistence check. | [ ] |
| 5.4 | **Finance Referrals & Payout Vouchers** | `http://localhost:3000/admin/admin_finance/finance_referrals` | `GET` / `POST /api/v1/admin/finance/referrals`<br>`POST .../:id/vouchers` | **Negative:** invalid/empty referral claim blocked cleanly. **Positive:** redeem bonus via **Redeem Modal** (`POST`), issue & inspect **Payout Voucher Modal** (`POST .../:id/vouchers`, test **Print `window.print()`**), reload persistence check. | [ ] |
| 5.5 | **Auto-Suspend Rules, Execution & Restore** | `http://localhost:3000/admin/admin_finance/finance_auto_suspend` | `GET` / `PUT /api/v1/admin/finance/auto-suspend/rules`<br>`GET .../members`, `POST .../execute/:branchId`<br>`PATCH .../members/:memberId/restore` | Verify `200 OK` (no `500`, zero cross-module calls, zero `IntlError`). **Negative:** negative grace days blocked. **Positive:** `Toggle Grace (3d/7d)` (`PUT 200`), hard-reload confirms updated grace days persist; run **Execute Auto-Suspend** (`POST .../execute/:branchId`), test **Manual Restore** (`PATCH .../restore` back to `ACTIVE`), **Kiosk Modal**, **Print (`window.print()`)**, and **WhatsApp Reminder Modal**. | [ ] |

---

## Phase 6: Accounts & Assets

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 6.1 | **Daily Settlement — Create, Verify, Approve, Discrepancy & Export** | `http://localhost:3000/admin/admin_accounting/accounts_daily_settlement` | `GET` / `POST /api/v1/admin/accounts/daily-settlements`<br>`GET .../kpis`, `GET .../:id`<br>`PATCH .../:id/verify`, `.../:id/approve`, `.../:id/flag-discrepancy`<br>*(BE alias: `/api/v1/admin/accounting/daily-settlement/*`)* | **Negative:** duplicate verify/approve on an already-approved settlement returns `409`/conflict cleanly; discrepancy without resolution strategy blocked. **Positive:** inspect rows & detail (`GET .../:id`), test `POST` settlement creation if triggered, date/branch/status filters, KPIs, Print Summary/Voucher, CSV/Excel export, **Verify** (`PATCH .../verify`), **Approve** (`PATCH .../approve` → `APPROVED`) & **Flag Discrepancy** (`PATCH .../flag-discrepancy` → `DISCREPANCY_FLAGGED` with `DEDUCT_SALARY`/`CARRY_FORWARD`/`IMMEDIATE_DEPOSIT`), verify Manager reload reflects updated status, hard-reload persistence check. | [ ] |
| 6.2 | **Accounts Expenses — Add, Approve, Reject, Voucher & Delete** | `http://localhost:3000/admin/admin_accounting/accounts_expenses` | `GET .../expenses`, `/categories`, `/:id`<br>`POST .../expenses`, `PATCH .../:id/approval`, `DELETE .../:id` | **Negative:** empty title or `amount <= 0` blocked cleanly. **Positive:** create expense (`₹2,500` `Electricity Bill` even with `All Branches` active), hard-reload verifies **`₹2,500.00`** (not `₹25.00`) across KPIs & table; approve/reject via modal, inspect voucher, soft-delete scratch expense (`AdminAccountingDeleteConfirmationDialog`), CSV/Excel export & pagination. | [ ] |
| 6.3 | **Financial Reports (P&L)** | `http://localhost:3000/admin/admin_accounting/accounts_financial_reports` | `GET /api/v1/admin/accounting/reports/financial` | **Negative:** inverted custom dates (`startDate > endDate`) displays `DATE_ORDER_ERROR` cleanly without error query. **Positive:** switch **Monthly / Quarterly / Annual / Custom** periods; confirm Income, Expenses, Refunds, Net Profit KPIs & charts match Phases 5–6 data without overflow on mobile. | [ ] |
| 6.4 | **Seat Gap Report** | `http://localhost:3000/admin/admin_accounting/accounts_seat_gap_report` | `GET /api/v1/admin/accounting/reports/seat-gap` | **Negative:** invalid `branchId`/`shiftId` UUID or unmatched filter shows `400`/clean EmptyState (zero `.toLowerCase()` crash on nullable labels). **Positive:** verify `200 OK` even when `floorLabel`, `shiftName`, or `branchName` are `null`; test filter bar, Refresh, pagination, and revenue leakage figures. | [ ] |
| 6.5 | **Assets Register — Add, Detail, AMC & Delete** | `http://localhost:3000/admin/admin_assets/assets_register` | `GET` / `POST /api/v1/admin/assets`, `GET .../kpis`, `GET .../:id`<br>`PATCH / DELETE .../assets/:id`, `PATCH .../:id/amc` | **Negative:** empty asset code/name/cost blocked cleanly. **Positive:** `Branch *` `SearchableCombobox` lists real branches, add **`E2E-PRIMARY-*`** & **`E2E-SCRATCH-*`** assets (`₹15,000`, `POST 201`), hard-reload persists (`TOTAL CAPITAL EXPENDITURE`), test **Detail** (`GET .../:id`) & **AMC** modals (`PATCH .../:id/amc`), CSV/Excel/Print/WhatsApp, filter/pagination, and soft-delete **`E2E-SCRATCH-*`** asset. | [ ] |

---

## Phase 7: Staff Management (Cross-Portal Handoff to Manager)

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 7.1 | **Staff Directory, Create Branch Manager (Auto & Manual Password), Reset Password, Soft-Delete & Audit Tabs** | `http://localhost:3000/admin/admin_staff/staff_directory?view=add` | `GET` / `POST /api/v1/admin/staff_users`<br>`GET` / `PATCH` / `DELETE .../:id`<br>`POST .../:id/reset-password`<br>`GET` / `DELETE .../sessions`<br>`GET .../history`, `.../activity` | **Negative:** duplicate platform email/username returns `409 Conflict` cleanly and keeps modal/form open without resetting; in **Manual Password** mode (Create or **Reset Password** modal), `< 8` char password is blocked cleanly inline and focuses the input. **Positive:** test **BOTH** provisioning modes on `?view=add`: (a) auto-generated temporary password & (b) **Manual Password** entry (`#admin-staff-users-manual-password`, `>= 8` chars) creating a **Branch Manager** assigned to Phase 0.4 Branch; click **Reset Password** on an existing Manager (both auto & manual modes, with & without `Require password change on next login`), confirm old manager sessions revoke and **new password signs in cleanly at `/auth/login` → `/manager`**; filter by branch, toggle status (`Active`/`Suspended`/`Deactivated`), soft-delete scratch record (`DELETE .../:id`), inspect **Sessions / Login History / Activity** tabs, revoke a session (`DELETE .../sessions/:sessionId`), test **WhatsApp** share/contact action, and export CSV/Excel/Print. | [ ] |
| 7.2 | **Staff Attendance, Date Tabs, Roster, Regularize & Leaves** | `http://localhost:3000/admin/admin_staff/staff_attendance` | `GET` / `POST /api/v1/admin/staff_attendance`<br>`GET` / `POST .../roster`<br>`GET` / `POST .../leaves`, `PATCH .../leaves/:id/decision`<br>`POST .../regularize`<br>*(BE alias: `/api/v1/admin/staff/attendance/*`)* | **Negative:** duplicate leave decision returns `409 Conflict`. **Positive:** switch **Date Selector Tabs** (`All Dates`, `Today`, `Yesterday`, `Pick Date`), mark attendance (`POST`), create/inspect **Shift Duty Roster** (`POST`/`GET .../roster`), regularize entry (`HH:mm` → ISO `checkInAt`/`checkOutAt`), submit **`EMERGENCY`** leave & **Approve/Reject**, export Monthly Muster Roll (CSV/XLSX/Print). | [ ] |
| 7.3 | **Staff Payroll, Cycle/Status Filters, Bulk Disburse & Salary Slips** | `http://localhost:3000/admin/admin_staff/staff_payroll` | `GET` / `POST /api/v1/admin/staff_payroll`<br>`POST .../disburse`, `GET .../:id/slip` | Verify minor-unit paise → INR rupee amounts, real `roleLabel` & `bankDetails`. **Negative:** `ON_HOLD` rows have row Disburse disabled & excluded from `Bulk Disburse (N)`; re-disbursing already-disbursed row returns `409`. **Positive:** filter **Payroll Cycle** month pills + Status, test **Single** & **Bulk Disburse**, open/print **Salary Slip Modal** (`GET .../:id/slip`), export CSV/Excel/WhatsApp Slip. | [ ] |

---

## Phase 8: Communication & Final Dashboard Verification

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 8.1 | **Communication Notices** | `http://localhost:3000/admin/admin_communication/communication_notices` | `GET` / `POST /api/v1/admin/communication/notices`<br>`PATCH` / `DELETE .../:id`, `POST .../:id/broadcast` | **Negative:** empty title/message blocked cleanly. **Positive:** publish notice (`POST 201`), edit (`PATCH`), broadcast (`POST .../broadcast`), WhatsApp Web share, reload persistence, delete scratch notice (`DELETE`). | [ ] |
| 8.2 | **Communication Complaints** | `http://localhost:3000/admin/admin_communication/communication_complaints` | `GET` / `POST /api/v1/admin/communication/complaints`<br>`PATCH .../:id/status` | **Negative:** empty subject/description blocked cleanly. **Positive:** submit complaint (including anonymous toggle), open **Detail Modal** (**Print `window.print()`**), test **WhatsApp** contact action, transition `Open` → `In-Progress` → `Resolved`/`Escalated`, CSV/Excel export & pagination. | [ ] |
| 8.3 | **Notification Center** | `http://localhost:3000/admin/admin_communication/communication_notification_center` | `GET` / `POST /api/v1/admin/communication/notifications`<br>`PATCH .../mark-all-read`, `PATCH .../:id/read`<br>`DELETE .../:id` | **Negative:** submitting empty compose notification or invalid/already-deleted `:id` fails cleanly (`400`/`404`); cancelling dismiss modal leaves row intact. **Positive:** verify Superadmin-dispatched notifications arrive cleanly, mark single & all read with reload persistence, dismiss/soft-delete a notification via confirm dialog (`DELETE .../:id` persists on reload), filter by category (`Finance`, `CRM`, `Operations`, `Attendance`, `High Only`), Refresh & pagination. | [ ] |
| 8.4 | **WhatsApp Templates** | `http://localhost:3000/admin/admin_communication/communication_whatsapp_templates` | `GET` / `POST /api/v1/admin/communication/whatsapp/templates`<br>`PATCH` / `DELETE .../:id` | **Negative:** empty template body or duplicate code blocked. **Positive:** create/edit template (`201`/`200`), hard-reload confirms title renders cleanly (zero `toLowerCase`/`IntlError`), preview variables (`{name}`, `{amount}`), **Test Send Modal**, soft-delete custom template (`DELETE`). | [ ] |
| 8.5 | **WhatsApp Logs & Retry Dispatch** | `http://localhost:3000/admin/admin_communication/communication_whatsapp_logs` | `GET` / `POST /api/v1/admin/communication/whatsapp/logs`<br>`PATCH .../:id/status` | Filter logs by status/type/search via **Filter Bar**, inspect message preview in **View Modal**, click **Retry Failed** (`PATCH .../:id/status`), reload persistence check, CSV/Excel export & pagination. | [ ] |
| 8.6 | **Dashboard Reports** | `http://localhost:3000/admin/admin_dashboard/dashboard_reports` | `GET /api/v1/admin/reports` | **Negative:** invalid `range` param returns `400` cleanly; simulated `500` shows `role="alert"` + Retry (no `NaN` KPIs). **Positive:** switch date range tabs (`This month`, `Last 3 months`, `This year`), switch global branch selector, verify **Export CSV** and **Print / Save PDF** work cleanly on desktop and mobile. | [ ] |
| 8.7 | **Final Dashboard Overview & Branch Leaderboard** | `http://localhost:3000/admin/admin_dashboard/dashboard_overview` | `GET /api/v1/admin/dashboard/overview`<br>`GET /api/v1/admin/dashboard/overview/branch-summary` | Confirm final KPIs (Active Members, Occupied Seats, Monthly Revenue, Pending Dues) and **Branch Leaderboard** (`thisMonth`/`last3Months`/`thisYear`) match Phases 1–8 DB records with zero `[role="alert"]` errors. | [ ] |
| 8.8 | **Full Logout & Auth Guard** | Header Profile Menu → **Log out** → `/auth/login` | `AdminShellLogoutModal.tsx` | Log out → session cleared & redirect to `/auth/login`; unauthenticated request to `/api/v1/admin/dashboard/overview` returns `401 Unauthorized` (zero data leak). | [ ] |

---

## Phase 8B: Cross-Portal Bidirectional Sync (`Moved to Master Cross-Module Playbook`)

> **Deduplicated to prevent double testing:** All `15` former `8B.1`–`8B.15` bidirectional `Superadmin ↔ Admin ↔ Manager` checks (Lockers/Pricing/Coupons `used_count`, Member Edit/Blacklist/Auto-Suspend, Daily Settlement & Expense approvals, Branch Manager lock/revoke, Notices/Complaints/Assets/Templates, Superadmin Subscription/Branch/Notice updates, Auto-Suspend rules, Security Policy/Fraud Alerts, Manager Branch Info/Wi-Fi QR, Referrals & Vouchers, Deposits & Refunds, WhatsApp logs/templates, Notifications dispatch/read/dismiss, Admin Profile → SA Directory & Audit Trail, and SA/seeded Manager → `admin_staff`) now live **once** in [CROSS_MODULE_E2E_TESTING_FLOW.md](file:///c:/Users/satya/Desktop/PojectsToWork/temp_test/CROSS_MODULE_E2E_TESTING_FLOW.md) (**Chains 1, 2, 3, 5, 6, 7, and 9**).

---

## Phase 8C: Cross-Role RBAC Negative Matrix & Idempotency Replay Proof (Mandatory Security Gate)

| Step | Probe / Request | Expected HTTP / DB Result | Status |
|---|---|---|---|
| 8C.1 | **Unauthenticated Access** → `GET /api/v1/admin/dashboard/overview`, `GET /api/v1/admin/members` | Strictly `401 Unauthorized` (zero data leak). | [ ] |
| 8C.2 | **Manager JWT → Admin API** (`GET /api/v1/admin/staff_payroll`, `PATCH /api/v1/admin/accounts/daily-settlements/:id/approve`) | Strictly `403 Forbidden`. | [ ] |
| 8C.3 | **Admin JWT → Superadmin API** (`GET /api/v1/superadmin/libraries/directory`, `POST /api/v1/superadmin/plans/catalog`) | Strictly `403 Forbidden`. | [ ] |
| 8C.4 | **Cross-Tenant Library Spoof (`x-library-id` & query param)** | Library A Admin JWT sending Library B UUID in **`x-library-id`** header or `?libraryId=` query on `/api/v1/admin/members` & `/api/v1/admin/settings/branches` | Invalid UUID header returns **`400 AUTH.INVALID_LIBRARY_ID`**; mismatched Library B header returns **`403 AUTH.TENANT_CONTEXT.MISMATCH`**; query spoof scoped strictly to Library A (zero Library B rows leaked). | [ ] |
| 8C.5 | **Idempotency-Key Replay + Payload Conflict Proof (`POST`/`PUT`/`PATCH`)** | Replay identical `POST` with same UUIDv4 `Idempotency-Key` header on **Expense Create**, **Shift Create**, and **Refund Create**; then replay same key with **different payload** | **Same key + same payload:** returns `X-Cache: IDEMPOTENCY_HIT`, strictly **1** DB row. **Same key + DIFFERENT payload:** strictly **`409 IDEMPOTENCY.KEY.PAYLOAD_MISMATCH`** (zero extra DB writes). | [ ] |
| 8C.6 | **Idempotency Header & Refresh-as-Bearer Negative Matrix** | Missing/non-UUIDv4 `Idempotency-Key`; mismatched `Idempotency-Key` vs `X-Idempotency-Key`; refresh token sent as Bearer | Missing/non-UUIDv4 returns **`400 IDEMPOTENCY.KEY_REQUIRED`**; mismatched headers return **`400 IDEMPOTENCY.KEY_CONFLICT`**; refresh token as Bearer returns **`401 AUTH.TOKEN.INVALID`**. | [ ] |
| 8C.7 | **Invalid Path Param, Encoding, Unknown Field, Body Limit & `?format=` Checks** | `:id = not-a-uuid`, special chars via `encodeURIComponent`, unknown DTO property (`forbidNonWhitelisted`), >`128kb` JSON body, `?format=invalid` | Returns `400 Bad Request` / `VALIDATION.DTO.FAILED` (`413` for >`128kb` JSON) cleanly (`0` DB writes, zero `500` or unhandled exception). | [ ] |
| 8C.8 | **API `?format=rag` PII-Redaction Spot-Check (`34 / 35` `@Get` classes)** | All business Admin `@Get` controllers (exact **1** exception: `AdminNavigationShellController`) | Returns PII-free projection (`200 OK`) with `email`, `phone`, `username`, `bankDetails`, `accountNoMasked`, `ifsc`, `transactionRef`, `ipAddress`, `staffCode` redacted/omitted; zero raw stack/DB column leaks. | [ ] |

---

## Phase 8D: Senior QA / Security / API / Data-Integrity Edge-Case Matrix

> **Why this phase exists:** Happy-path CRUD catches <40% of real production incidents. Every row requires **4-Layer Proof**: UI state + HTTP payload/status + zero console errors + PostgreSQL (`public.audit_logs` / `public.outbox_events` / owning table rows).

| Step | Edge-Case Category | Where to Probe | Adversarial Input / Scenario & Expected Result | Status |
|---|---|---|---|---|
| 8D.1 | **CSV / Excel Formula Injection** | `members_directory`, `members_enquiries`, `communication_complaints`, `accounts_expenses`, `staff_directory`, `assets_register` | Create scratch record containing `=CMD\|' /C calc'!A0`, `+1+1`, `-2+3`, `@SUM(1+1)` in name/notes/title → export CSV/XLSX → inspect raw downloaded cells: formulas are neutralized/prefixed (e.g., `'=`) or treated strictly as literal text, never executable formulas. | [ ] |
| 8D.2 | **Stored XSS / HTML / SQLi / Unicode / Emoji / Whitespace** | Create/Edit forms (`shifts`, `seats`, `plans`, `coupons`, `enquiries`, `members`, `expenses`, `assets`, `notices`, `complaints`, `templates`) + search boxes | Test: (a) whitespace-only `"   "` → blocked as empty required; (b) `"<script>alert(1)</script>"` & `"<img src=x onerror=alert(1)>"` → escaped as plain text in tables, modals, receipts, salary slips, toasts, Print & `?format=rag`; (c) `"' OR 1=1 --"` & `"Robert'; DROP TABLE admin_members;--"` → literal parameter, zero `500`/SQL error; (d) Hindi/Devanagari + Emoji (`"अभिषेक पुस्तकालय 2026 📚"`) & apostrophe (`"O'Brien's Desk"`) → round-trips cleanly via PostgreSQL + reload + CSV UTF-8. | [ ] |
| 8D.3 | **File Upload Security & Negative Matrix** (`3` real `<input type="file">` controls) | `members_directory` Bulk Import, `members_enquiries` Import, `shifts_management` Import | Test: (a) `0`-byte empty file; (b) corrupt CSV/XLSX; (c) **spoofed MIME / double extension** (`shell.php.csv`, renamed `.exe` → `.csv`); (d) oversize file; (e) path-traversal filename (`../../evil.csv`); (f) **mixed valid + bad rows** (e.g. duplicate phone, bad `H:mm` shift time, missing required column). Expected: rejected/flagged row-by-row cleanly with zero `500` and zero partial corrupt inserts. | [ ] |
| 8D.4 | **Pagination & Sort Boundary Edges** | `members_directory`, `communication_whatsapp_templates`, all `AdminTablePagination` tables | Probe `?page=0`, `?page=-1`, `?page=999`, `?limit=0`, `?limit=1000`, `?sortBy=nonexistent`: UI renders clean empty state or clamps/rejects (`400`) without crash. **Stale Page Deletion:** go to Page 2 with `1` row → delete that row → table automatically steps back to Page 1 (never stuck on empty Page 2). | [ ] |
| 8D.5 | **Export Completeness & Fidelity** | CSV / Excel (`.xlsx`) / PDF / Print across `members_directory`, `finance_payments`, `accounts_expenses`, `accounts_daily_settlement`, `accounts_financial_reports`, `staff_payroll`, `dashboard_reports` | Apply a filter matching >1 page (`15+` records with `limit=10`) → download CSV & XLSX → verify file contains **all filtered DB rows (NOT just page 1)**, exact headers/columns, UTF-8 Devanagari/₹ encoding, **minor-unit paise → rupee accuracy** (never `100x` off), and masked PII rules. | [ ] |
| 8D.6 | **State-Machine Double-Action `409` & Concurrent Multi-Tab Edit Observation** | `accounts_daily_settlement`, `finance_payments`, `finance_refunds`, `finance_security_deposits`, `staff_payroll`, `staff_attendance` leaves, `members_blacklist`, `settings_branches`, `members_directory` | (a) Fire duplicate state transition across **Tab A** + **Tab B**: double-approve settlement, double-reverse payment, double-disburse refund/payroll, double-decide leave, double-pardon blacklist → second tab receives **`409 Conflict`** cleanly without double ledger entries; (b) open same mutable record (`branch`, `member`, `plan`, `profile`) in Tab A & Tab B → note Admin DTOs currently carry **zero `expectedRevision` fields**, so document whether last-write-wins occurs without silent corruption. | [ ] |
| 8D.7 | **In-Flight Duplicate Race & New-Intent Key Rotation** | `POST` Expense, Shift, Payment, Refund, Coupon, Staff | (a) Fire `2` identical simultaneous `POST` requests with the **same** UUIDv4 `Idempotency-Key` → strictly **1** DB row created (second gets `409 IDEMPOTENCY.IN_PROGRESS` or replayed `X-Cache: IDEMPOTENCY_HIT`); (b) after a `POST` succeeds, submit a **second** distinct record → DevTools confirms a **brand-new UUIDv4 `Idempotency-Key`**. | [ ] |
| 8D.8 | **PII Masking, Token Hygiene & Security Headers** | `members_directory`, `staff_payroll`, `settings_security`, all `?format=rag`, HTTP headers | Verify password hashes, refresh tokens, JWTs, bank account numbers/IFSC, and raw phone/email obey masking in lists & `?format=rag`; verify `helmet` headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options`/CSP) and `productionBrowserSourceMaps: false` (no `.js.map` served in prod). | [ ] |
| 8D.9 | **Mid-Session Suspension / Session Revocation / Branch Scope Change** | `settings_security` (`1.3`) / `staff_directory` (`7.1`) + Superadmin (`CROSS_MODULE` `Chain 1.7 / 7.5`) | While Admin or Manager is actively logged in, suspend their account, revoke their session, or suspend their library → next API call immediately returns **`401`/`403`** (zero stale cached privilege grant) and redirects/recovers cleanly. | [ ] |
| 8D.10 | **Date, IST Timezone (`Asia/Kolkata`), Leap-Year & Currency/GST Math** | `shifts_management`, `shifts_gap`, `accounts_daily_settlement`, `accounts_financial_reports`, `members_plans`, `members_coupons`, `finance_payments`, `finance_refunds`, `staff_payroll` | Verify: (a) UTC DB storage rendered in `Asia/Kolkata` (`23:55`/`00:05 IST` midnight boundary — zero off-by-one day on settlements/attendance!); (b) month-end (`31 Jan → 28/29 Feb`), leap year (`29 Feb`), and overnight shift wrap (`22:00 → 06:00`); (c) `₹0.00`, `₹0.01`, `₹99,99,999.99`, fractional coupon `%` discount, `FLAT` coupon exceeding plan price (floors cleanly at `₹0.00`, never negative!), and `CGST+SGST` vs `IGST`. | [ ] |
| 8D.11 | **Outbox Worker, Redis Mode (`true`/`false`), `Accept-Language: hi` & CORS** | `public.outbox_events`, `public.audit_logs`, `REDIS_ENABLED=true` vs `false` | (a) After critical mutations, verify `public.audit_logs` records exact `actor_id`, `operation`, `resource_type`, `resource_id`, and timestamp, and `public.outbox_events` drains to `PUBLISHED` with `REDIS_ENABLED=true` (safe noop fallback with `REDIS_ENABLED=false`, zero `500`); (b) send `Accept-Language: hi` on an invalid request → clean error without mojibake/stack trace; (c) verify CORS rejects disallowed cross-origin requests. | [ ] |
| 8D.12 | **Admin Domain Business-Logic Edge Cases** | `members`, `coupons`, `seats_matrix`, `lockers_matrix`, `finance_refunds`, `finance_auto_suspend`, `accounts_expenses`, `staff_payroll`, `staff_attendance`, `communication_whatsapp_*`, `settings_branches` | Test: (a) **SaaS plan quota breach** (`maxMembers` / `maxStaff` / `maxBranches` exceeded → blocked cleanly or flagged per contract); (b) **Cross-branch isolation** (branch-scoped Manager/filter on `Main Branch` cannot read/mutate `North Branch` via `?branchId=`, and suspending/deactivating the last active branch is guarded safely); (c) **Seat + Shift double-booking** (assigning same seat+shift to 2 active members returns `409`); (d) **Coupon `maxUses` exhausted & min-order threshold** (rejected cleanly); (e) **Refund capped at actual net paid** (gross minus coupon/waiver — never allows refunding more than collected!); (f) **Auto-suspend → restore** confirms member status + seat/locker state reconcile cleanly; (g) **`APPROVED` expense delete/edit** blocked or strictly audited; (h) **Payroll negative net salary (`deduction > basic`)** → `400`, duplicate `(staffId, month)` → `409`; (i) **Overlapping staff leave dates** guarded cleanly; (j) **WhatsApp invalid phone / missing `{variable}`** blocked cleanly before dispatch. | [ ] |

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
| 9.9 | **Automated UI Geometry, Button Shape, Touch Target, Table A11y, Popover, Mojibake & Overflow Probe** | DevTools Console / `chrome-devtools-mcp evaluate_script` at `375×812`, `768×1024`, `1024×768`, `1440×900` | Run the snippet below on each core screen + open modal + open `SearchableCombobox`; confirm `overflowX === false`, `clippedButtons.length === 0`, `crowdedPairs.length === 0`, `overlappingPairs.length === 0`, `alerts.length === 0`, `missingAria.length === 0`, `thMissingScope === 0`, `smallTouchTargets.length === 0` (at `375×812`), `clippedListboxes === 0`, and `mojibakeHits.length === 0`. | [ ] |
| 9.10 | **End-of-Test Cleanup & Client `GO / NO-GO` Sign-Off** | Test Data + Policy/Theme/Locale | Delete all `E2E-PRIMARY-*` and remaining `E2E-SCRATCH-*` records (shifts, seats, lockers, plans, coupons, members, expenses, assets, notices, templates, staff); restore auto-suspend/security/locker/pricing policy defaults, theme, and locale (`en`); complete sign-off sheet below. | [ ] |

---

## Phase 9B: Real End-User UX, Browser Lifecycle, Accessibility, Hindi `2×` Expansion & Stress Edge Cases

> **Why this phase exists:** Evaluates Admin strictly like a **real paying library owner** on imperfect devices/networks — not a clean happy-path script.

| Step | User-Perspective Scenario | How to Test & Pass Criteria | Status |
|---|---|---|---|
| 9B.1 | **Browser Back / Forward, Deep-Link & Refresh Mid-Flow** | Apply branch + status + page 2 on `members_directory` / `members_enquiries` / `finance_payments` → copy URL → open in new tab / hit `F5` → click Browser **Back** and **Forward**. Deep-link loads cleanly, branch context & filters stay synced, zero blank flash. | [ ] |
| 9B.2 | **Edit Modal Cancel / Escape / Dirty-State Reset** | Open **Edit** on a Branch, Shift, Seat, Plan, Coupon, Member, Asset, or Notice → modify 2–3 fields → click **Cancel** (and repeat via `Escape`/backdrop) → **reopen Edit on same record** → original DB values restore cleanly (zero leaked stale React state). | [ ] |
| 9B.3 | **Empty-State CTA & Fresh-Zero KPI Math** | On a fresh empty branch (or search matching `0` rows): zero `NaN%`, `Infinity`, `undefined`, or blank cells (`—` en-dash shown for nullable values). Every EmptyState CTA (`Add Shift`, `Generate Seats`, `Reset Filters`, etc.) opens the modal or clears filters and reloads live data. | [ ] |
| 9B.4 | **Unsaved-Changes Guard & Session Expiry Mid-Form** | Modify a complex form (`settings_profile?view=edit`, `settings_security`, `members_directory` Edit): (a) switch tabs/routes → unsaved-changes dialog prompts before discarding; (b) clear/expire `auth_token_admin` + refresh token mid-form → click Save → clean `401` redirect/recovery without false success toast or infinite spinner. | [ ] |
| 9B.5 | **Slow 3G, Offline Mid-Request & Abort/Unmount Safety** | Chrome DevTools Network → **Slow 3G**: skeleton loaders stabilize layout (`CLS < 0.1`), submit buttons show spinner + fixed width (no jitter) and block double-click. Switch to **Offline** → trigger fetch/save → localized offline banner + **Retry** button (never raw `Failed to fetch`). Navigate rapidly mid-fetch → zero uncaught promise rejections or console errors. | [ ] |
| 9B.6 | **Toast Deduplication (`Rule 82`) & Copy-to-Clipboard (`Rule 47`)** | (a) Trigger the same failing API/action 3× rapidly → identical toast deduplicates cleanly instead of stacking; (b) click every **Copy** button (coupon code, flyer link, receipt/invoice #, member ID, temp password if surfaced) → exact value copied + visual feedback, zero clipboard permission crash on HTTP. | [ ] |
| 9B.7 | **Keyboard-Only Navigation, Focus Return, `aria-live` & `200%` Zoom** | Complete `Search → Filter → Open Modal → Fill → Tab → Submit/Cancel` using **keyboard only**. Focus stays trapped inside open dialog, **returns to the triggering button on close**, toasts/alerts expose `role="status"` / `role="alert"` (`aria-live`), and zooming browser to **`200%`** keeps all primary actions reachable. | [ ] |
| 9B.8 | **Hindi (`hi`) `2×` Text Expansion & Zero Truncation** | Switch UI locale to **`hi`** across Dashboard, Seats/Shifts/Lockers, Members, CRM, Finance, Accounting, Assets, Staff, Settings, Communication: confirm `0` raw i18n keys (`IntlError: MISSING_MESSAGE`), `0` garbled Devanagari glyphs, and buttons/tabs/pills/table headers expand cleanly without clipping or overflow. | [ ] |
| 9B.9 | **Print Layout (`@media print`) Verification** | Click **Print (`window.print()`)** on `finance_payments` (Receipt/Invoice), `accounts_daily_settlement`, `accounts_expenses`, `accounts_financial_reports`, `staff_directory`, `staff_attendance` (Muster Roll), `staff_payroll` (Salary Slip), `members_directory`, `dashboard_reports`: sidebar/header/buttons/pagination hide cleanly, columns fit page width, and user strings are escaped. | [ ] |
| 9B.10 | **Scale, Stress & Modal Memory Check (`100` / `500+` Rows)** | On large datasets (`members_directory`, `finance_payments`, `seats_matrix`, `communication_whatsapp_logs`): search debounces (`>=300ms`), scrolling stays smooth, and opening/closing a modal `10×` does not balloon DOM nodes or listeners. | [ ] |
| 9B.11 | **Double-Verification Destructive Safety (`Cancel` Leaves DB Untouched)** | On every destructive modal (`Delete Shift`, `Delete Seat`, `Delete Plan`, `Delete Coupon`, `Delete Member`, `Delete Expense`, `Delete Asset`, `Delete Notice`, `Delete Template`, `Delete Staff`, `Dismiss Notification`, `Blacklist`, `Pardon`, `Reverse Payment`, `Forfeit Deposit`, `Revoke Session`): click **Cancel / Escape** → `0` mutating HTTP requests fired and DB untouched. | [ ] |
| 9B.12 | **Partial Widget Failure Isolation (`SectionBoundary`)** | Block a single secondary endpoint (e.g., `/dashboard/overview/branch-summary` or `/accounts/daily-settlements/kpis`) in DevTools Request Blocking while main page returns `200` → confirm `SectionBoundary` (`31/34` leaf pages) / inline error isolates the failed card with **Retry**, keeping sibling sections usable. | [ ] |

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
  const thMissingScope = [...document.querySelectorAll('table th')].filter(vis).filter(th => !th.getAttribute('scope')).length;
  const smallTouchTargets = window.innerWidth <= 480
    ? btns.filter(b => { const r = b.getBoundingClientRect(); return r.height < 43; }).map(b => `${b.innerText.trim() || b.getAttribute('aria-label')}(${Math.round(b.getBoundingClientRect().height)}px)`)
    : [];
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
    thMissingScope,
    smallTouchTargets,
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
| Bidirectional Cross-Portal Sync (moved → [CROSS_MODULE_E2E_TESTING_FLOW.md](file:///c:/Users/satya/Desktop/PojectsToWork/temp_test/CROSS_MODULE_E2E_TESTING_FLOW.md) Chains 1, 2, 3, 5, 6, 7, 9) | `[ ] PASS  [ ] FAIL` | | |
| RBAC Negative Matrix, Idempotency & `?format=rag` (`8C.1`–`8C.8`) Verified | `[ ] PASS  [ ] FAIL` | | |
| Senior QA Security / Upload / Formula / Concurrency / Date / Export / Business Edge Cases (`8D.1`–`8D.12`) Verified | `[ ] PASS  [ ] FAIL` | | |
| UI Geometry, Button Shape, Spacing & Mobile (`9.1`–`9.9`) + End-User UX Edge Cases (`9B.1`–`9B.12`) Verified | `[ ] PASS  [ ] FAIL` | | |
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
| **Seats & Matrix** | `/api/v1/admin/seats`, `/:id`, `/seats_shifts_lockers/seat-matrix`, `/seat-matrix/options`, `/seat-matrix/seats`, `/:id/status`, `/:id/allocate`, `/:id/vacate`, `/:id/shift` | `GET`, `POST`, `PATCH`, `DELETE` | Phase 2.2 / 2.3 |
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
| **Daily Settlement** | `/api/v1/admin/accounts/daily-settlements`, `/kpis`, `/:id`, `/:id/verify`, `/:id/approve`, `/:id/flag-discrepancy` *(BE alias: `/api/v1/admin/accounting/daily-settlement/*`)* | `GET`, `POST`, `PATCH` | Phase 6.1 |
| **Expenses** | `/api/v1/admin/accounting/expenses`, `/categories`, `/:id`, `/:id/approval` | `GET`, `POST`, `PATCH`, `DELETE` | Phase 6.2 |
| **Financial Reports** | `/api/v1/admin/accounting/reports/financial` | `GET` | Phase 6.3 |
| **Seat Gap Report** | `/api/v1/admin/accounting/reports/seat-gap` | `GET` | Phase 6.4 |
| **Assets Register** | `/api/v1/admin/assets`, `/:id`, `/:id/amc`, `/kpis` | `GET`, `POST`, `PATCH`, `DELETE` | Phase 6.5 |
| **Staff Directory** | `/api/v1/admin/staff_users`, `/sessions`, `/sessions/:sessionId`, `/history`, `/activity`, `/:id`, `/:id/reset-password` *(BE alias: `/api/v1/admin/staff/*`)* | `GET`, `POST`, `PATCH`, `DELETE` | Phase 7.1 |
| **Staff Attendance** | `/api/v1/admin/staff_attendance`, `/roster`, `/leaves`, `/regularize`, `/leaves/:id/decision` *(BE alias: `/api/v1/admin/staff/attendance/*`)* | `GET`, `POST`, `PATCH` | Phase 7.2 |
| **Staff Payroll** | `/api/v1/admin/staff_payroll`, `/disburse`, `/:id/slip` *(BE alias: `/api/v1/admin/staff/payroll/*`)* | `GET`, `POST` | Phase 7.3 |
| **Notices** | `/api/v1/admin/communication/notices`, `/:id`, `/:id/broadcast` | `GET`, `POST`, `PATCH`, `DELETE` | Phase 8.1 |
| **Complaints** | `/api/v1/admin/communication/complaints`, `/:id/status` | `GET`, `POST`, `PATCH` | Phase 8.2 |
| **Notifications** | `/api/v1/admin/communication/notifications`, `/mark-all-read`, `/:id/read`, `/:id` | `GET`, `POST`, `PATCH`, `DELETE` | Phase 8.3 |
| **WhatsApp Templates** | `/api/v1/admin/communication/whatsapp/templates`, `/:id` | `GET`, `POST`, `PATCH`, `DELETE` | Phase 8.4 |
| **WhatsApp Logs** | `/api/v1/admin/communication/whatsapp/logs`, `/:id/status` | `GET`, `POST`, `PATCH` | Phase 8.5 |

---

## Verified Audit Appendix — Admin Route Hygiene, Uploads, `?format=rag`, Idempotency & Exceptions

> Source-verified across `frontend/src/app/frontend_admin` (`1,399` files, `12` domains, `34` business leaf pages + `admin_navigation`, `36` `url_config.ts` files), `backend/src/backend-admin` (`1,641` files, `11` domains, `34` submodules, `64` controller classes, `190` unique `/api/v1/admin` endpoints, `0` non-`/api/v1` aliases), and `frontend/next.config.mjs`.

1. **Zero Dead URLs, Zero `/frontend_admin/` Leaks & Zero Method Mismatches:** `60` `/admin/` route strings in `url_config.ts` (`0` `/frontend_admin/`, `0` dead targets, `0` raw `/api/` hits outside `url_config.ts`, `0` FE↔BE HTTP method mismatches across all `36` `api/*.ts` modules). All `8` Manager and `6` Superadmin cross-portal routes referenced in Phase `0` / `8B` exist on disk (including `manager-finance-collect-fee-query.controller.ts` and `manager-members-new-admission-query.controller.ts` `coupons/validate`).
2. **Real `<input type="file">` Upload Controls (`3/3` exact):**
   - `admin_members/members_directory/components/AdminMembersDirectoryBulkImportModal.tsx`
   - `admin_members/members_enquiries/components/AdminMembersEnquiriesImportModal.tsx`
   - `admin_shifts/shifts_management/components/AdminShiftsManagementImportModal.tsx`
3. **`?format=rag` Exact Coverage (`34 / 35` `@Get` controller classes):**
   - **Exact 1 exception WITHOUT `?format=rag`:** `AdminNavigationShellController` (`backend/src/backend-admin/admin-core/admin-controllers/admin-navigation-shell.controller.ts`).
4. **`IdempotencyInterceptor` Coverage (`31 / 31` business command controllers):**
   - **Exact 1 exception:** `AdminNavigationShellController` (naturally idempotent notification mark-read `PATCH` endpoints). Enforces strict UUIDv4, `POST`/`PUT`/`PATCH` only (`DELETE` not intercepted), and conflict code **`409 IDEMPOTENCY.KEY.PAYLOAD_MISMATCH`**.
5. **`SectionBoundary` Coverage (`31 / 34` business leaf pages):** `members_blacklist`, `members_directory`, and `members_enquiries` do not currently wrap widgets in `SectionBoundary`.
6. **Pagination Components (`3` files):** `components/ui/table/AdminTablePagination.tsx`, `admin_members/members_directory/components/AdminMembersDirectoryTablePagination.tsx`, `admin_communication/communication_whatsapp_templates/components/AdminCommunicationWhatsappTemplatesPagination.tsx`.
7. **Minor Code Hygiene Items Flagged (NOT modified):**
   - `admin_members/members_blacklist/config/admin_members_blacklist.url_config.ts`: unused `DETAIL: (id) => /api/v1/admin/members/blacklist/${id}` has no matching BE `GET /blacklist/:id` handler (FE never calls it).
   - `admin_staff/staff_directory/config/admin_staff_directory.url_config.ts`: unused `DETAIL: (id) => /admin/admin_staff/staff_directory/${encodeURIComponent(id)}` (`0` usages; **no dynamic `[id]/page.tsx` exists** in `frontend_admin`).
   - `admin_members/members_blacklist/api/admin_members_blacklist_api.ts`: dead error class `AdminBlacklistApiContractMissingError` still carries stale text `'Blacklist API endpoint/response contract is not supplied; no request was sent.'`.
   - Zero Admin DTOs currently carry `expectedRevision` / `revision` (optimistic concurrency exists only in state-machine `409` checks, not row-versioned `PATCH` edits — see `8D.6`).
   - `frontend/src/lib/auth.ts` stores `auth_token_admin` / `refresh_token_admin` in `localStorage` (review vs HTTP-only cookie guidance during security sign-off).
8. **BE Dual-Prefix Aliases (Canonical FE calls the primary prefix):**
   - `/api/v1/admin/accounts/daily-settlements/*` ↔ alias `/api/v1/admin/accounting/daily-settlement/*`
   - `/api/v1/admin/staff_users/*` ↔ alias `/api/v1/admin/staff/*`
   - `/api/v1/admin/staff_attendance/*` ↔ alias `/api/v1/admin/staff/attendance/*`
   - `/api/v1/admin/staff_payroll/*` ↔ alias `/api/v1/admin/staff/payroll/*`
