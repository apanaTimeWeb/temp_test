# Superadmin End-to-End Testing Flow (Phase-Wise Master Playbook)

> **Purpose:** Complete, dependency-ordered testing guide for **100% of Superadmin** (all **18 Domain Containers**, **44 Business Submodule UI Pages** + `superadmin_navigation` shell, and **Backend APIs**) — usable by both **Human QA** and **Autonomous AI Agents**.
> **Base URLs:**
> - Frontend: `http://localhost:3000`
> - Backend API: `/api/v1/superadmin/...` (Auth: `/api/auth/login`)

---

## Pre-Flight Checklist (Before Phase 0)
- [ ] Backend & Frontend servers running (`http://localhost:3000` reachable, PostgreSQL & Redis running).
- [ ] `MASTER_DB` has `superadmin` user + `roles` + `permissions` + `permission_role_assignments` seeded (including `superadmin.dashboard.overview.view`).
- [ ] Real-browser tool (`chrome-devtools-mcp` or Playwright) ready with Network + Console listeners enabled.

---

## Mandatory Global Quality Gates (Enforce on EVERY Phase & Route)

> **Why this section exists:** HTTP `200`/`304` alone is NOT enough. Every step below MUST pass all 5 gates before marking `[x]`:

1. **Gate A — Zero Silent UI / Envelope Errors:** After page load and after every mutation, verify `document.querySelectorAll('[role="alert"]')` and error toasts (`[data-sonner-toast]`) show **zero** `"Failed to load..."`, `"Unexpected response..."`, or `"Service Error"` messages (catches raw-JSON vs `{ success: true, data }` contract mismatches).
2. **Gate B — Zero Console / i18n / Runtime Crashes:** Zero `console.error`, zero `IntlError: MISSING_MESSAGE`, zero `TypeError` (e.g., `Cannot read properties of undefined (reading 'toLowerCase')` or `toLocaleString` on null).
3. **Gate C — Reload Persistence & Clean `isDirty` Reset:** After every `POST`/`PUT`/`PATCH`/`DELETE` returns `2xx`, **hard-reload the page** and verify:
   - No spurious `beforeunload` ("unsaved changes") prompt fires after saving.
   - The saved value/row renders from PostgreSQL after reload (not reverting to client default values).
4. **Gate D — Search, Filter, Sort, Combobox & Pagination Safety:** On every table/list screen, type a query into the search box (including rows with optional/nullable fields), open every `SearchableCombobox`, switch status/plan filters, and test Next/Prev pagination.
5. **Gate E — Negative & Boundary Validation:** On every form/modal, test:
   - Submitting with empty required fields → inline validation errors block submission (no `500`).
   - Invalid formats (bad email, non-hex color `#ZZZ`, invalid IP/CIDR, negative/out-of-range numbers) → blocked cleanly.
   - Duplicate code/record (`409 Conflict`) or invalid backend input (`400 Bad Request`) → surfaced via toast/inline alert without UI crash.

---

## Phase 0: Public Authentication Flows & Empty Baseline Verification

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 0.1 | **Public Auth Sign In (Login + Theme + Negative)** | `http://localhost:3000/auth/login` | `POST /api/auth/login` | Verify email & password inputs start **empty** with placeholders (zero hardcoded/prefilled credentials); switching role tabs (`Super Admin`, `Admin`, `Manager`) does not overwrite typed input; toggle Light ↔ Dark mode (`ThemeToggle`) and check input + loader contrast. **Negative:** empty submit blocked by inline validation; wrong password returns generic safe error without raw backend detail; 5 failed attempts trigger lockout (`429`). **Positive:** sign in as `superadmin` with role `superadmin` → `200 OK`, JWT stored, redirect to `/superadmin/superadmin_dashboard`. | [ ] |
| 0.1A | **Public Auth Account Registration** | `http://localhost:3000/auth/signup` | `POST /api/auth/signup` | **Negative:** test password mismatch, missing uppercase/number, invalid phone format (`+91` + 10 digits), and duplicate email (`409`). Check Light ↔ Dark mode input readability. **Positive:** submit valid owner + library signup (`201 Created` persisted to `public.users` + `public.public_auth_registrations`). | [ ] |
| 0.1B | **Public Auth Recovery & Reset Password** | `http://localhost:3000/auth/forgot-password`<br>`http://localhost:3000/auth/reset-password` | `POST /api/auth/forgot-password`<br>`POST /api/auth/reset-password` | Submit registered & unknown identities on `/auth/forgot-password` → verify enumeration-safe confirmation banner and `Continue to Reset` link. On `/auth/reset-password`, test 6-digit OTP keyboard/paste navigation, Light ↔ Dark mode contrast, **Negative:** invalid OTP / password mismatch (`400`), and **Positive:** valid OTP resets password hash + revokes active sessions (`200 OK`). | [ ] |
| 0.2 | **Dashboard Baseline** | `http://localhost:3000/superadmin/superadmin_dashboard/dashboard_overview` | `GET /api/v1/superadmin/dashboard/overview` | Verify `200 OK` (no `403`). On fresh DB, KPIs show `0` / `₹0` and tables show empty states (`—` / no crash). Test `timeRange` selector (`today` / `7d` / `30d` / `this_month` / `custom`) and confirm live PostgreSQL `infraHealth.dbReadLatency` / `apiLatency` updates. | [ ] |

---

## Phase 0.5: Component Library Verification (`SearchableCombobox`)

| Step | Component / Mode | Target File / Scope | What to Test & Expected Result | Status |
|---|---|---|---|---|
| 0.5.1 | **SearchableCombobox** (Uncontrolled) | `frontend/src/components/ui/combobox/SearchableCombobox.tsx` | Client-side filtering works when typing in search box; options list updates immediately. | [ ] |
| 0.5.2 | **SearchableCombobox** (Controlled) | `search` prop + `onSearchChange` callback | Controlled search value drives input and invokes `onSearchChange` on every keystroke. | [ ] |
| 0.5.3 | **SearchableCombobox** (Debounced Server Search) | `SuperadminUsersDirectoryModal.tsx` | Typing triggers debounced (300ms) `GET /api/v1/superadmin/libraries/directory?search=...` (`200 OK`). | [ ] |
| 0.5.4 | **SearchableCombobox** (Keyboard Nav) | `ArrowDown` / `ArrowUp` / `Enter` / `Escape` | Arrow keys move highlight, `Enter` selects highlighted option, `Escape` closes popover. | [ ] |
| 0.5.5 | **SearchableCombobox** (Clear Search & Selection) | `X` clear buttons | Clicking search `X` clears query; clicking trigger `X` (when `clearable`) clears selection. | [ ] |
| 0.5.6 | **SearchableCombobox** (Empty State) | Unmatched search query | Displays `"No matching results found"` when filter returns 0 options. | [ ] |
| 0.5.7 | **SearchableCombobox** (Disabled State) | `disabled={true}` | Trigger is non-interactive (`opacity-50`, `cursor-not-allowed`) and popover does not open. | [ ] |
| 0.5.8 | **SearchableCombobox** (`subLabel` & `badge`) | Rich option rendering | Renders `subLabel` and `badge` cleanly in both trigger and listbox options. | [ ] |
| 0.5.9 | **SearchableCombobox** (`countLabel`) | Footer/header count badge | Displays pluralized/customized `countLabel` (e.g., `36 states`, `10 libraries`, `5 timezones`). | [ ] |
| 0.5.10 | **SearchableCombobox** (Accessibility & Light Mode) | `role="listbox"`, `aria-expanded`, `text-text-primary` | ARIA attributes update on open/close; text is crisp black (`rgb(0, 0, 0)`) in Light Mode. | [ ] |

---

## Phase 0.6: Navigation Shell, Theme & Domain Redirects

| Step | Feature / Control | Frontend Scope | What to Test & Expected Result | Status |
|---|---|---|---|---|
| 0.6.1 | **Light / Dark Theme Toggle** | Global Header (`ThemeProvider`) | Toggle Light ↔ Dark mode; verify `h1`/`h2`/table/card/combobox text (`text-text-primary`, `text-primary-text`) and sidebar `"Library OS"` logo remain crisp and legible in both modes. | [ ] |
| 0.6.2 | **Sidebar Collapse & Mobile Drawer** | `SuperadminNavigationShellSidebar.tsx` | Toggle sidebar collapse/expand; test mobile hamburger drawer open/close and keyboard `Escape`. | [ ] |
| 0.6.3 | **Domain Root Redirects (`18` domains)** | `/superadmin/superadmin_<domain>` | Navigating to any domain root cleanly redirects to its primary submodule leaf page. | [ ] |
| 0.6.4 | **Sign Out Modal** | `SuperadminNavigationShellSignoutModal.tsx` | Click Sign Out → verify confirmation modal opens, Cancel keeps session, Confirm logs out cleanly. | [ ] |
| 0.6.5 | **Global Search Command Palette** | `SuperadminGlobalSearch.tsx` (`⌘K` / `Ctrl+K`) | Open palette, search across libraries/branches/users/plans, keyboard navigation, result click navigates correctly. | [ ] |
| 0.6.6 | **Notification Bell & Dropdown** | `SuperadminNotificationBell.tsx` | Click bell → dropdown opens with unread count, mark-as-read, "View All" navigates to Notification Center. | [ ] |
| 0.6.7 | **User Avatar Menu** | `SuperadminUserAvatarMenu.tsx` | Click avatar → Profile, Settings, Sign Out links work; keyboard accessible. | [ ] |

---

## Phase 1: Platform Settings & Feature Flags (Foundation)

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 1.1 | **General Settings** | `http://localhost:3000/superadmin/superadmin_settings/settings_general` | `GET` / `PATCH /api/v1/superadmin/settings/general` | **Negative:** Enter invalid `supportEmail` (`not-an-email`) → blocked by validation. **Positive:** Set valid `supportEmail`, `maxFileSizeMb`, click **Save All Settings** (`PATCH 200`), hard-reload → confirm NO `beforeunload` prompt and updated values persist from DB. | [ ] |
| 1.1.1 | **General Settings - Comboboxes & Modals** | `http://localhost:3000/superadmin/superadmin_settings/settings_general` | `SearchableCombobox` + Modals | Test section filter pills, `Default Timezone` / `Language` / `Currency` / `GST State & Code` `SearchableCombobox`es, **Export Settings Modal**, and **Reset Defaults Confirm Modal**. | [ ] |
| 1.1.2 | **Export Settings Modal** | `http://localhost:3000/superadmin/superadmin_settings/settings_general` → **Export** | Client export from `GET /api/v1/superadmin/settings/general` | Format (JSON / YAML), include secrets toggle, download file, verify complete settings dump. | [ ] |
| 1.1.3 | **Reset Defaults Confirm Modal** | `http://localhost:3000/superadmin/superadmin_settings/settings_general` → **Reset** | `POST /api/v1/superadmin/settings/general/reset` | Confirmation dialog with warning, type "RESET" to confirm, restores all settings to factory defaults, audit log entry. | [ ] |
| 1.2 | **Library Configuration** | `http://localhost:3000/superadmin/superadmin_settings/settings_library_configuration` | `GET` / `PUT /api/v1/superadmin/settings/library-configuration`<br>`POST /api/v1/superadmin/settings/library-configuration/test-connection` | Update default timezone (`Asia/Kolkata`), currency (`INR`), late fee, UPI ID and save. Click **Test Connection** button and verify success toast (`200`/`201`). | [ ] |
| 1.3 | **Branding & White-Label** | `http://localhost:3000/superadmin/superadmin_settings/settings_branding` | `GET` / `PUT /api/v1/superadmin/settings/branding` | **Negative:** Enter invalid hex color (`#12`) → validation error shown. **Positive:** Verify `primaryColor`/`accentColor` pre-populate cleanly (zero `"Failed to load branding settings"` alert), edit `tagline`, click **Save Branding** (`PUT 200`), hard-reload → confirm NO `beforeunload` prompt and `tagline` persists. Test **Upload Logo** file picker (`<= 5MB`), live preview tabs (`All Views`, `Smart ID`), and **Reset**. | [ ] |
| 1.4 | **Feature Flags** | `http://localhost:3000/superadmin/superadmin_features/features_overview` | `GET /api/v1/superadmin/features/overview`<br>`POST /api/v1/superadmin/features/overview/toggle`<br>`PUT /api/v1/superadmin/features/overview/plan-entitlements`<br>`POST /api/v1/superadmin/features/overview/simulate-guard` | Toggle platform feature flags (`SuperadminFeaturesOverviewConfirmModal`), switch category tabs, test pagination, select Library/Branch in **Governance Scope Selector** (`SearchableCombobox`), and create/delete a **Tenant/Branch Override Modal** entry. | [ ] |
| 1.4.1 | **Feature Flag Create/Edit & Guard Simulator** | `http://localhost:3000/superadmin/superadmin_features/features_overview` → **Toggle / Simulate** | `POST /api/v1/superadmin/features/overview/toggle`<br>`POST /api/v1/superadmin/features/overview/simulate-guard` | Toggle flag with confirmation modal; run guard simulation across plan entitlements and verify allow/deny result. | [ ] |
| 1.4.2 | **Tenant/Branch Override Modal** | `http://localhost:3000/superadmin/superadmin_features/features_overview` → **Override** | `GET` / `POST /api/v1/superadmin/features/tenant-overrides`<br>`DELETE /api/v1/superadmin/features/tenant-overrides/:overrideId` | Scope selector (`SearchableCombobox`: Library / Branch), target selector (`SearchableCombobox`), override value (enabled/disabled/percentage), expiry, reason. | [ ] |

---

## Phase 2: SaaS Plans & Promotions (Required Before Libraries & Subscriptions)

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 2.1 | **Plans Pricing Catalog** | `http://localhost:3000/superadmin/superadmin_plans/plans_pricing_catalog` | `GET` / `POST /api/v1/superadmin/plans/catalog`<br>`PUT /api/v1/superadmin/plans/catalog/:id` | Create 2 SaaS plans (e.g., `Starter`, `Pro`) with monthly/half-yearly/yearly prices, branch & member limits. Edit one plan and verify `Plan "..." updated successfully` toast + persistence after reload. | [ ] |
| 2.1.1 | **Plan Create/Edit Modal** | `http://localhost:3000/superadmin/superadmin_plans/plans_pricing_catalog` → **Create / Edit** | `POST /api/v1/superadmin/plans/catalog`<br>`PUT /api/v1/superadmin/plans/catalog/:id` | Name, code, description, tier (`SearchableCombobox`: Starter / Pro / Enterprise), monthly/half-yearly/yearly prices (INR minor units), max branches, max members, storage GB, API calls/month, features (`SearchableCombobox` multi-select), status, trial days. | [ ] |
| 2.2 | **Promotions & Coupons** | `http://localhost:3000/superadmin/superadmin_plans/plans_promotions` | `GET` / `POST /api/v1/superadmin/plans/promotions`<br>`PUT /api/v1/superadmin/plans/promotions/:id` | **Negative:** Submit empty Create Promo modal → required-field errors (`code`, `discount`, `expiry`) block submit. **Positive:** Create promo code (e.g., `E2EPROMO`), set discount, expiry, max uses (`POST 201`), hard-reload → verify it persists in table. | [ ] |
| 2.2.1 | **Promotion Create/Edit Modal** | `http://localhost:3000/superadmin/superadmin_plans/plans_promotions` → **Create / Edit** | `POST /api/v1/superadmin/plans/promotions`<br>`PUT /api/v1/superadmin/plans/promotions/:id` | Code, name, type (`SearchableCombobox`: Percentage / Fixed Amount / Trial Extension), value, applies to (`SearchableCombobox`: All Plans / Specific Plan), max uses, max uses per user, starts at, expires at, status. | [ ] |

---

## Phase 3: Libraries, Onboarding Wizard & Branches (Core Tenant Provisioning)

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 3.1 | **Libraries Directory** | `http://localhost:3000/superadmin/superadmin_libraries/libraries_overview` | `GET /api/v1/superadmin/libraries/directory`<br>`GET /api/v1/superadmin/libraries/directory/plans`<br>`POST /api/v1/superadmin/libraries/directory`<br>`PUT /api/v1/superadmin/libraries/directory/:id`<br>`POST /api/v1/superadmin/libraries/directory/:id/admin-account` | **Negative:** verify phone input rejects non-digits/letters, invalid email without `@` is blocked, and inputs show clean placeholders (zero fake demo prefill). Verify SaaS plan dropdown loads live from `/libraries/directory/plans`. **Positive:** create a new library (select Phase 2 plan & State/UT `SearchableCombobox`), verify Main Admin provisioning executes via 1:1 `POST .../admin-account`, confirm library appears in directory & persists on reload, and test status/settings updates. | [ ] |
| 3.1.1 | **Libraries Filter - Plan Dropdown** | `http://localhost:3000/superadmin/superadmin_libraries/libraries_overview` | Client filter (`SuperadminLibrariesOverviewFilterBar.tsx`) | `SearchableCombobox`: search & filter by plan tiers (`Starter`, `Pro`, `Enterprise`). | [ ] |
| 3.1.2 | **Libraries Filter - Status Dropdown** | `http://localhost:3000/superadmin/superadmin_libraries/libraries_overview` | Client filter (`SuperadminLibrariesOverviewFilterBar.tsx`) | `SearchableCombobox`: search & filter by operating status (`Active`, `Maintenance`) + Reset button. | [ ] |
| 3.1.3 | **Libraries Row Modals & Impersonation** | `http://localhost:3000/superadmin/superadmin_libraries/libraries_overview` | `POST .../impersonate`, `PUT .../settings`, `POST .../branches` | Test **Branch Manager Modal / Add Branch Form**, **Manager Modules Modal**, and **Impersonate Library Modal** (reason + ticket ref). | [ ] |
| 3.1.4 | **Libraries Create Account Wizard (New 4-Step)** | `http://localhost:3000/superadmin/superadmin_libraries/libraries_overview` → **Create Library Account** | `POST /api/v1/superadmin/libraries/directory` | **Step 1 - Organization**: Library name, code, owner, email, address, city, **State/UT SearchableCombobox**, pincode, GSTIN, plan (`SearchableCombobox`), max branches/users/storage/api. **Step 2 - Main Admin**: Name, email, login ID, temp password, role (`SearchableCombobox`), phone. **Step 3 - Branches**: Add multiple branches (name, code, address, city, **State/UT SearchableCombobox**, pincode, manager, phone, email, seat count). **Step 4 - Provisioning**: Review summary, execute provisioning, verify success toast + redirect. | [ ] |
| 3.1.5 | **Libraries Create Wizard (Legacy 3-Step)** | `http://localhost:3000/superadmin/superadmin_libraries/libraries_overview` → **Create Library** | `POST /api/v1/superadmin/libraries/directory` | **Step 1 - Details**: Name, code, city, **State/UT SearchableCombobox**, pincode, address, phone, email, quotas. **Step 2 - Quotas**: Max branches, users, storage GB, API calls. **Step 3 - Branches**: Select existing branches to associate (**SearchableCombobox** with branch search). **Step 4 - Review**: Confirm all data, create. | [ ] |
| 3.2 | **Onboarding Setup Wizard** | `http://localhost:3000/superadmin/superadmin_libraries/libraries_onboarding_setup` | `GET /api/v1/superadmin/libraries/onboarding/state`<br>`POST /api/v1/superadmin/libraries/onboarding/save` | Complete Steps 1–4 (Branch Details, Shifts, Seats, Plans) and click **Launch Library Setup** on Step 5; also test **Skip Setup Modal** (`?libraryId=<uuid>`). | [ ] |
| 3.3 | **Library Profile Config & Master Password** | `http://localhost:3000/superadmin/superadmin_libraries/libraries_profile_configuration` | `GET` / `PUT /api/v1/superadmin/libraries/profile`<br>`POST /api/v1/superadmin/libraries/profile/password` | View and update library-level profile configuration and save confirmation. In **Security Card**, test **Update Master Password**: **Negative:** wrong current password / mismatch (`400`/`401`); **Positive:** valid current + new password persists to PostgreSQL (`200`/`201`) and resets inputs cleanly. | [ ] |
| 3.4 | **Branches Overview** | `http://localhost:3000/superadmin/superadmin_branches/branches_overview` | `GET` / `POST /api/v1/superadmin/branches`<br>`PATCH /api/v1/superadmin/branches/:id` | **Search & Null-Safety:** Type a branch name in search box and verify table filters cleanly with zero `.toLowerCase()` crashes even when `libraryName`/`managerName` are nullable. Select library in `SearchableCombobox`, create a branch (`POST 201`), open **Edit Modal** (`branch.code` read-only), update details (`PATCH 200`), hard-reload → verify persistence. | [ ] |
| 3.4.1 | **Branch Create - Library Dropdown** | `http://localhost:3000/superadmin/superadmin_branches/branches_overview` | `GET /api/v1/superadmin/libraries` | `SearchableCombobox`: search by library name, verify quota display (`currentBranchCount` / `maxBranchesAllowed`). | [ ] |
| 3.4.2 | **Branch Create - State/UT Dropdown** | `http://localhost:3000/superadmin/superadmin_branches/branches_overview` | `POST /api/v1/superadmin/branches` (`state` enum) | `SearchableCombobox`: 36 Indian States & UTs, search by name (e.g., `"Mah"` → `Maharashtra`), verify backend persists `state`. | [ ] |
| 3.4.3 | **Branch Edit - State/UT Dropdown** | `http://localhost:3000/superadmin/superadmin_branches/branches_overview` | `PATCH /api/v1/superadmin/branches/:id` (`state` enum) | `SearchableCombobox`: 36 Indian States & UTs + legacy state fallback option if existing row is non-canonical. | [ ] |
| 3.4.4 | **Branch Create Modal - Full Form** | `http://localhost:3000/superadmin/superadmin_branches/branches_overview` → **Add Branch** | `POST /api/v1/superadmin/branches` | All fields: name, code, library (`SearchableCombobox`), address, city, **State/UT SearchableCombobox**, pincode, manager (`SearchableCombobox` for users), phone, email, shift (`SearchableCombobox`), seat count, operating hours, status. | [ ] |
| 3.4.5 | **Branch Edit Modal - Full Form** | `http://localhost:3000/superadmin/superadmin_branches/branches_overview` → **Edit** | `PATCH /api/v1/superadmin/branches/:id` | All fields editable except `code` (read-only). Test **State/UT SearchableCombobox** with legacy state handling. Verify `toLocaleString` fix for pincode. | [ ] |
| 3.4.6 | **Branch Operations Modals** | `http://localhost:3000/superadmin/superadmin_branches/branches_overview` | `POST .../transfer-manager`, `POST .../close`, `PATCH .../status` | Test **Details Modal**, **Activity Modal**, **Reports Modal**, **Transfer Manager Modal** (`SearchableCombobox` for new manager), **Suspend Modal**, and **Close Safety Modal** (confirm no `toLocaleString` crash). | [ ] |

---

## Phase 4: Users, Library Admins & RBAC Permissions

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 4.1 | **Users Directory** | `http://localhost:3000/superadmin/superadmin_users/users_directory` | `GET` / `POST /api/v1/superadmin/users/directory`<br>`PATCH /api/v1/superadmin/users/directory/:id`<br>`PATCH .../status`, `POST .../whatsapp-dispatch` | **Negative:** Submit empty `Invite Staff` / `Provision New User` modal → verify all 4 required-field validation errors block submit; bad email/phone blocked cleanly. **Positive:** Verify KPI cards & percentages compute dynamically from DB (no dummy `8%` fallback and no `"Failed to load users directory"` error), create Library Admin/Manager user (`POST 201`), edit details, toggle `Active` ↔ `Suspended`, test search/filters, export CSV/Excel, and WhatsApp dispatch. | [ ] |
| 4.1.1 | **Users Create - Library Dropdown** | `http://localhost:3000/superadmin/superadmin_users/users_directory` | `GET /api/v1/superadmin/libraries/directory?search=...` | `SearchableCombobox`: server-side search debounced 300ms (`200 OK`), filters by name/code/city, assigns `libraryId`. | [ ] |
| 4.1.2 | **Admin Temp Password -> First Login Reset** | `/superadmin/superadmin_users/users_directory` → `/auth/login` → `/admin/admin_settings/settings_profile` | `POST /api/v1/superadmin/users/directory` → `POST /api/auth/login` → `PATCH /api/v1/admin/settings/profile/password` | Superadmin creates Admin with temporary password + mandatory `libraryId` (`201`) → Admin signs in (`mustChangePassword: true`) → redirected to force password reset → updates password (`200`). | [ ] |
| 4.1.3 | **Users Create Modal - Full Form** | `http://localhost:3000/superadmin/superadmin_users/users_directory` → **Add User** | `POST /api/v1/superadmin/users/directory` | All fields: name, email, phone, role (`SearchableCombobox`: Library Admin / Branch Manager / Staff), library (`SearchableCombobox` server-side), branch (`SearchableCombobox`), temp password, status, send WhatsApp toggle. | [ ] |
| 4.1.4 | **Users Edit Modal - Full Form** | `http://localhost:3000/superadmin/superadmin_users/users_directory` → **Edit** | `PATCH /api/v1/superadmin/users/directory/:id` | Edit name, phone, role, branch, status. Test **Reset Password Modal** (generate new temp password + WhatsApp dispatch). | [ ] |
| 4.1.5 | **Users Status Toggle & Bulk Actions** | `http://localhost:3000/superadmin/superadmin_users/users_directory` | `PATCH .../status`, `POST .../whatsapp-dispatch` | Toggle Active/Suspended per row, bulk select + bulk status change, bulk WhatsApp dispatch with template selector. | [ ] |
| 4.1.6 | **Users Export & Filters** | `http://localhost:3000/superadmin/superadmin_users/users_directory` | `GET /api/v1/superadmin/users/directory` | Export CSV/Excel, filter by role (`SearchableCombobox`), library (`SearchableCombobox`), branch (`SearchableCombobox`), status, search by name/email/phone. | [ ] |
| 4.2 | **Roles & Permissions** | `http://localhost:3000/superadmin/superadmin_users/users_roles_permissions` | `GET /api/v1/superadmin/users/roles-permissions`<br>`PUT /api/v1/superadmin/users/roles-permissions/matrix` | Inspect role-permission matrix, test pagination, **Create Role Modal** (`Clone Base Permissions From` `SearchableCombobox`), **Role Permission Editor Modal**, and **User Security Controls Tab & Audit Modal**. | [ ] |
| 4.2.1 | **Create Role Modal** | `http://localhost:3000/superadmin/superadmin_users/users_roles_permissions` → **Create Role** | `POST /api/v1/superadmin/users/roles-permissions` | Role name, description, **Clone Base Permissions From** `SearchableCombobox` (existing roles), toggle individual permissions, save. | [ ] |
| 4.2.2 | **Role Permission Editor Modal** | `http://localhost:3000/superadmin/superadmin_users/users_roles_permissions` → **Edit Permissions** | `PUT /api/v1/superadmin/users/roles-permissions/matrix` | Category tabs, select-all per category, individual permission toggles, search permissions, save. | [ ] |
| 4.2.3 | **User Security Controls & Audit Modal** | `http://localhost:3000/superadmin/superadmin_users/users_roles_permissions` → **Security Controls** | `GET /api/v1/superadmin/users/directory`<br>`POST /api/v1/superadmin/users/security-accounts/lock`<br>`POST /api/v1/superadmin/users/security-accounts/temp-elevation` | View user security controls, lock/unlock account, grant temporary elevation, inspect audit modal. | [ ] |

---

## Phase 5: Subscriptions, Billing & Usage/Quotas

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 5.1 | **Subscriptions Overview** | `http://localhost:3000/superadmin/superadmin_subscriptions/subscriptions_overview` | `GET` / `POST /api/v1/superadmin/subscriptions/overview`<br>`GET /api/v1/superadmin/subscriptions/overview/summary`<br>`GET /api/v1/superadmin/subscriptions/overview/plans` | Verify page loads with zero `"Failed to load subscriptions"` error and SaaS Plan selector loads live DB plans from `/subscriptions/overview/plans` (zero hardcoded 4-plan array). Create subscription linking Library + Plan; test subscription actions, pagination, and history modal. | [ ] |
| 5.1.1 | **Subscription Create Modal** | `http://localhost:3000/superadmin/superadmin_subscriptions/subscriptions_overview` → **Create Subscription** | `POST /api/v1/superadmin/subscriptions/overview` | Library (`SearchableCombobox`), Plan (`SearchableCombobox`), billing cycle, start date, trial days, auto-renew, status, custom pricing override. | [ ] |
| 5.1.2 | **Subscription Actions & History Modal** | `http://localhost:3000/superadmin/superadmin_subscriptions/subscriptions_overview` → **Actions / History** | `POST /api/v1/superadmin/subscriptions/overview/actions` | Pause, resume, cancel, change plan (`SearchableCombobox`), view history timeline with status changes. | [ ] |
| 5.2 | **Active Subscribers** | `http://localhost:3000/superadmin/superadmin_subscriptions/subscriptions_active_subscribers` | `GET /api/v1/superadmin/subscriptions/active-subscribers` | Confirm newly created active subscriber appears with plan & renewal info; test pagination, filters (`SearchableCombobox`), and **Bulk WhatsApp Modal**. | [ ] |
| 5.2.1 | **Bulk WhatsApp Modal** | `http://localhost:3000/superadmin/superadmin_subscriptions/subscriptions_active_subscribers` → **Bulk WhatsApp** | `POST /api/v1/superadmin/subscriptions/active-subscribers/whatsapp-dispatch` | Template selector (`SearchableCombobox`), recipient preview, send test, broadcast. | [ ] |
| 5.3 | **Billing & Invoices** | `http://localhost:3000/superadmin/superadmin_billing/billing_invoices` | `GET /api/v1/superadmin/billing/invoices` | Verify invoices list, pagination, status filters, minor-unit INR formatting, **Invoice Detail Modal**, **Credit Note Modal**, and **Payment Failure Rules Modal**. | [ ] |
| 5.3.1 | **Invoice Create - Tenant/Library Dropdown** | `http://localhost:3000/superadmin/superadmin_billing/billing_invoices` | `POST /api/v1/superadmin/billing/invoices` | `SearchableCombobox`: search canonical library tenants by name/city + select `Other / Custom Library...` option. | [ ] |
| 5.3.2 | **Invoice Create Modal - Full Form** | `http://localhost:3000/superadmin/superadmin_billing/billing_invoices` → **Create Invoice** | `POST /api/v1/superadmin/billing/invoices` | Invoice number, tenant/library (`SearchableCombobox`), custom library fields, billing address section, GSTIN, tax type (Intra/Inter), line items (description, qty, rate, SAC), discount, payment method, status, billing cycle. | [ ] |
| 5.3.3 | **Invoice Detail Modal** | `http://localhost:3000/superadmin/superadmin_billing/billing_invoices` → **View** | `GET /api/v1/superadmin/billing/invoices/:id` | Full invoice view: header, line items, tax breakdown, payment info, audit trail, download PDF, send WhatsApp/Email. | [ ] |
| 5.3.4 | **Credit Note Modal** | `http://localhost:3000/superadmin/superadmin_billing/billing_invoices` → **Credit Note** | `POST /api/v1/superadmin/billing/invoices/credit-notes` | Linked invoice (`SearchableCombobox`), reason, amount, line items, GST adjustment, issue credit note. | [ ] |
| 5.3.5 | **Payment Failure Rules Modal** | `http://localhost:3000/superadmin/superadmin_billing/billing_invoices` → **Payment Failure Rules** | `GET` / `PUT /api/v1/superadmin/billing/invoices/failure-policy` | Configure retry attempts, retry interval, grace period, auto-suspend, notification templates. | [ ] |
| 5.3A | **Outstanding Revenue Reports** | `http://localhost:3000/superadmin/superadmin_billing/billing_revenue_reports` | `GET /api/v1/superadmin/billing/outstanding-revenue-reports`<br>`POST /api/v1/superadmin/billing/outstanding-revenue-reports/late-fee` | Verify aging/overdue revenue KPIs, `SearchableCombobox` filters, pagination, and **Apply Late Fee** action with confirmation & persistence. | [ ] |
| 5.3B | **Transactions Ledger** | `http://localhost:3000/superadmin/superadmin_billing/billing_transactions` | `GET /api/v1/superadmin/billing/transactions-ledger` | Verify platform transactions table, minor-unit INR amounts, status/method `SearchableCombobox` filters, search, and pagination. | [ ] |
| 5.4 | **Usage Overview** | `http://localhost:3000/superadmin/superadmin_usage/usage_overview` | `GET /api/v1/superadmin/usage/overview`<br>`GET /api/v1/superadmin/usage/summary` | Verify storage, SMS/WhatsApp, and branch/member usage metrics load cleanly, pagination works, and open **Usage Detail Drawer**. | [ ] |
| 5.4.1 | **Usage Detail Drawer** | `http://localhost:3000/superadmin/superadmin_usage/usage_overview` → **View Details** | `GET /api/v1/superadmin/usage/overview?libraryId=...` | Per-library breakdown: storage (GB), SMS count, WhatsApp count, API calls, branches, members, with trend charts. | [ ] |
| 5.5 | **Usage Quota Requests** | `http://localhost:3000/superadmin/superadmin_usage/usage_quota_requests` | `GET /api/v1/superadmin/usage/quota-requests`<br>`GET /api/v1/superadmin/usage/quota-requests/kpis` | Test quota increase request listing, KPIs, pagination, and **Approve** / **Reject** confirmation modals. | [ ] |
| 5.5.1 | **Quota Request Approve/Reject Modals** | `http://localhost:3000/superadmin/superadmin_usage/usage_quota_requests` → **Approve / Reject** | `POST /api/v1/superadmin/usage/quota-requests/:id/approve`<br>`POST /api/v1/superadmin/usage/quota-requests/:id/reject` | Approve: set approved amount, add notes, notify tenant. Reject: reason selector, custom reason, notify tenant. | [ ] |

---

## Phase 6: Communication & Support

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 6.1 | **Platform Notices** | `http://localhost:3000/superadmin/superadmin_communication/communication_notices` | `GET` / `POST /api/v1/superadmin/communication/notices`<br>`PATCH` / `DELETE /:id`, `POST /:id/broadcast` | Create notice → Edit notice → Open Broadcast modal (test **Share via WhatsApp Web (Free)** AND **Broadcast**) → Delete notice. | [ ] |
| 6.1.1 | **Notice Create/Edit Modal** | `http://localhost:3000/superadmin/superadmin_communication/communication_notices` → **Create / Edit** | `POST /api/v1/superadmin/communication/notices`<br>`PATCH /api/v1/superadmin/communication/notices/:id` | Title, type (`SearchableCombobox`: Announcement / Maintenance / Alert / Update), priority, target audience (All / Library / Branch / Role - `SearchableCombobox`), content (rich text), publish date, expiry, attachments. | [ ] |
| 6.1.2 | **Notice Broadcast Modal** | `http://localhost:3000/superadmin/superadmin_communication/communication_notices` → **Broadcast** | `POST /api/v1/superadmin/communication/notices/:id/broadcast` | Channel selector (WhatsApp Web Free / WhatsApp Business API / Email / In-App), recipient preview, test send, confirm broadcast, track delivery status. | [ ] |
| 6.2 | **Notification Center** | `http://localhost:3000/superadmin/superadmin_communication/communication_notification_center` | `GET /api/v1/superadmin/communication/notifications` | Verify notification feed/tabs, **Compose Modal**, **Template Modal**, **Detail Modal**, and **Tenant Wallet View** (top-up selector). | [ ] |
| 6.2.1 | **Compose Notification Modal** | `http://localhost:3000/superadmin/superadmin_communication/communication_notification_center` → **Compose** | `POST /api/v1/superadmin/communication/notifications/dispatch` | Channel tabs (In-App / Email / WhatsApp / SMS), recipient selector (`SearchableCombobox`: Library / Branch / User / Role), template selector (`SearchableCombobox`), variables preview, send test, schedule/send now. | [ ] |
| 6.2.2 | **Notification Template Modal** | `http://localhost:3000/superadmin/superadmin_communication/communication_notification_center` → **Templates** | `GET` / `PUT /api/v1/superadmin/communication/templates`<br>`PATCH /api/v1/superadmin/communication/templates/:id` | Create/edit template: name, channel, subject, body (with `{{variable}}` placeholders), preview with sample data, save. | [ ] |
| 6.2.3 | **Notification Detail Modal** | `http://localhost:3000/superadmin/superadmin_communication/communication_notification_center` → **View** | `GET /api/v1/superadmin/communication/notifications` | Full content, delivery status per channel, recipient list, open/click rates, resend failed. | [ ] |
| 6.2.4 | **Tenant Wallet View & Usage** | `http://localhost:3000/superadmin/superadmin_communication/communication_notification_center` → **Wallet** | `GET /api/v1/superadmin/communication/accounts`<br>`GET /api/v1/superadmin/communication/usage` | View balance, messaging wallet accounts, usage breakdown, credit overview. | [ ] |
| 6.3 | **Support Tickets** | `http://localhost:3000/superadmin/superadmin_support/support_tickets` | `GET` / `POST /api/v1/superadmin/support/tickets`<br>`PATCH /api/v1/superadmin/support/tickets/:ticketId/transition` | Create support ticket, test pagination, open **Detail Panel & Tabs**, change **Assignee** (`SearchableCombobox`), test **Grant Access Modal**, and transition status (`OPEN` → `IN_PROGRESS` → `RESOLVED`). | [ ] |
| 6.3.1 | **Support Ticket Create Modal** | `http://localhost:3000/superadmin/superadmin_support/support_tickets` → **Create Ticket** | `POST /api/v1/superadmin/support/tickets` | Subject, category (`SearchableCombobox`), priority, library (`SearchableCombobox`), branch (`SearchableCombobox`), description, attachments, assignee (`SearchableCombobox`). | [ ] |
| 6.3.2 | **Support Ticket Detail Panel** | `http://localhost:3000/superadmin/superadmin_support/support_tickets` → **View** | `GET /api/v1/superadmin/support/tickets` | Tabs: Conversation (threaded comments), Activity Log, Attachments, Related Tickets. Status transition buttons, assignee change (`SearchableCombobox`), internal notes. | [ ] |
| 6.3.3 | **Grant Access Modal** | `http://localhost:3000/superadmin/superadmin_support/support_tickets` → **Grant Access** | `POST /api/v1/superadmin/support/tickets` | Select admin user (`SearchableCombobox`), access level (Read / Write / Admin), expiry date, reason, grant access. | [ ] |

---

## Phase 7: Integrations, Data Operations & Security Suite

### 7A. Integrations & Data Operations
| Step | Submodule / Screen | Frontend URL | What to Test | Status |
|---|---|---|---|---|
| 7.1 | **Integrations Overview** | `http://localhost:3000/superadmin/superadmin_integrations/integrations_overview` | Provider cards (`GET /api/v1/superadmin/integrations/summary`), **Gateway Config Modal**, **API Key Generate & Secret Modals**, **Webhook Create Modal**, **API Guard Simulator Modal**, **Rate Limit Form**, Entitlements & Logs panels, pagination | [ ] |
| 7.1.1 | **Gateway Config Modal** | `http://localhost:3000/superadmin/superadmin_integrations/integrations_overview` → **Configure Gateway** | `GET` / `PUT /api/v1/superadmin/integrations/gateways` | Provider selector (`SearchableCombobox`), environment (sandbox/prod), credentials (client ID/secret, API key), webhook URL, test connection, save. | [ ] |
| 7.1.2 | **API Key Generate Modal** | `http://localhost:3000/superadmin/superadmin_integrations/integrations_overview` → **Generate API Key** | `GET` / `POST /api/v1/superadmin/integrations/api-keys` | Name, scopes (`SearchableCombobox` multi-select), expiry, rate limit tier, generate → show secret **once**, copy to clipboard. | [ ] |
| 7.1.3 | **API Key Secret Modal** | `http://localhost:3000/superadmin/superadmin_integrations/integrations_overview` → **View / Rotate Secret** | `POST /api/v1/superadmin/integrations/api-keys/:keyId/rotate` | One-time secret reveal / key rotation with confirmation, audit log entry. | [ ] |
| 7.1.4 | **Webhook Create Modal** | `http://localhost:3000/superadmin/superadmin_integrations/integrations_overview` → **Add Webhook** | `GET` / `POST /api/v1/superadmin/integrations/webhooks` | URL, events (`SearchableCombobox` multi-select), secret, retry policy, test payload (`POST .../:id/ping`), verify signature, save. | [ ] |
| 7.1.5 | **API Guard Simulator & Logs** | `http://localhost:3000/superadmin/superadmin_integrations/integrations_overview` → **Simulate / Logs** | `GET /api/v1/superadmin/integrations/logs`<br>`GET /api/v1/superadmin/integrations/entitlements` | Request builder / guard simulator modal, view entitlement & integration log table with pagination. | [ ] |
| 7.1.6 | **Rate Limit Form** | `http://localhost:3000/superadmin/superadmin_integrations/integrations_overview` → **Rate Limits** | `GET` / `PUT /api/v1/superadmin/integrations/rate-limits` | Endpoint selector (`SearchableCombobox`), tier limits (requests/window), burst allowance, custom rules, save. | [ ] |
| 7.2 | **Data Overview** | `http://localhost:3000/superadmin/superadmin_data/data_overview` | Overall backup/export/retention summary (`GET /api/v1/superadmin/data/overview/metrics`, `/rpo-rto-status`, `/storage-breakdown`, `/recent-activity`) + **Quick Backup Modal** | [ ] |
| 7.2.1 | **Quick Backup Modal** | `http://localhost:3000/superadmin/superadmin_data/data_overview` → **Quick Backup** | `POST /api/v1/superadmin/data/overview/quick-backup` | Backup type (Full / Incremental), include blobs, notification email, trigger, monitor progress. | [ ] |
| 7.3 | **Backup Operations** | `http://localhost:3000/superadmin/superadmin_data/data_backup_operations` | Trigger/inspect **Full Backup Modal** and **Backup Schedule Modal**, table pagination | [ ] |
| 7.3.1 | **Full Backup Modal** | `http://localhost:3000/superadmin/superadmin_data/data_backup_operations` → **Full Backup** | `GET /api/v1/superadmin/data/backup-operations`<br>`POST /api/v1/superadmin/data/backup-operations/full-platform-backup` | Scope (All / Library / Branch - `SearchableCombobox`), compression, encryption, storage destination, schedule. | [ ] |
| 7.3.2 | **Backup Schedule Modal** | `http://localhost:3000/superadmin/superadmin_data/data_backup_operations` → **Schedule** | `GET` / `POST /api/v1/superadmin/data/backup-operations/schedules`<br>`PATCH /api/v1/superadmin/data/backup-operations/schedules/:id` | Cron expression, retention count, pre-backup scripts, notification channels, enable/disable. | [ ] |
| 7.4 | **Export Management** | `http://localhost:3000/superadmin/superadmin_data/data_export_management` | Async tenant/branch data export (`GET /api/v1/superadmin/data/exports/overview`, `/jobs`, `/tenants`, `/branches`), **Tenant & Branch Export Cards** (`SearchableCombobox`), **Export Modal**, and Job Queue table pagination | [ ] |
| 7.4.1 | **Export Modal** | `http://localhost:3000/superadmin/superadmin_data/data_export_management` → **Export** | `POST /api/v1/superadmin/data/exports/trigger` | Scope (Tenant / Branch - `SearchableCombobox`), format (JSON / CSV / Parquet), date range, fields selector, async job tracking. | [ ] |
| 7.5 | **Import & Migration** | `http://localhost:3000/superadmin/superadmin_data/data_import_migration` | Bulk import **Upload Wizard**, Validation Card, and Migration History table (`GET /api/v1/superadmin/data/imports/overview`, `/batches`) | [ ] |
| 7.5.1 | **Upload Wizard** | `http://localhost:3000/superadmin/superadmin_data/data_import_migration` → **Upload / Commit** | `POST /api/v1/superadmin/data/imports/commit` | File upload (CSV/JSON), entity type (`SearchableCombobox`), mapping preview, validation rules, dry-run, execute. | [ ] |
| 7.5.2 | **Validation Card** | `http://localhost:3000/superadmin/superadmin_data/data_import_migration` → **Validate** | `POST /api/v1/superadmin/data/imports/validate` | Row-level errors/warnings, sample valid/invalid rows, fix suggestions, re-validate. | [ ] |
| 7.6 | **Archive & Retention** | `http://localhost:3000/superadmin/superadmin_data/data_archive_retention` | Retention policies (`GET /api/v1/superadmin/data/retention/overview`, `/rules`), **Rule Modal**, & archive catalog (`GET /api/v1/superadmin/data/archive/records`) + pagination | [ ] |
| 7.6.1 | **Retention Rule Modal** | `http://localhost:3000/superadmin/superadmin_data/data_archive_retention` → **Add Rule** | `POST /api/v1/superadmin/data/retention/rules`<br>`PATCH /api/v1/superadmin/data/retention/rules/:id` | Entity type (`SearchableCombobox`), retention period, archive after, delete after, legal hold exclusions, apply to libraries (`SearchableCombobox` multi-select). | [ ] |
| 7.7 | **Restore Operations** | `http://localhost:3000/superadmin/superadmin_data/data_restore_operations` | **Sandbox Drill Card**, **Restore Modal**, & snapshot confirmation checks (`GET /api/v1/superadmin/data/restore-operations/overview`, `/snapshots`, `/drills`) | [ ] |
| 7.7.1 | **Sandbox Drill Card** | `http://localhost:3000/superadmin/superadmin_data/data_restore_operations` → **Sandbox Drill** | `POST /api/v1/superadmin/data/restore-operations/sandbox-drill` | Source backup (`SearchableCombobox`), target sandbox env, data masking rules, drill schedule, verify integrity. | [ ] |
| 7.7.2 | **Restore Modal** | `http://localhost:3000/superadmin/superadmin_data/data_restore_operations` → **Restore** | `POST /api/v1/superadmin/data/restore-operations/restore` | Source backup (`SearchableCombobox`), target (Production / Staging), restore scope, point-in-time, confirmation checksums, execute. | [ ] |

### 7B. Security Suite
| Step | Submodule / Screen | Frontend URL | What to Test | Status |
|---|---|---|---|---|
| 7.8 | **Security Overview** | `http://localhost:3000/superadmin/superadmin_security/security_overview` | Security posture KPIs & threat summary (`GET /api/v1/superadmin/security/overview`) | [ ] |
| 7.9 | **Active Sessions** | `http://localhost:3000/superadmin/superadmin_security/security_active_sessions` | Verify live sessions (`GET /api/v1/superadmin/security/active-sessions`), pagination, `SearchableCombobox` filters, **Force Logout**, and **Terminate All Sessions** (`DELETE`/revoke) | [ ] |
| 7.10 | **IP Firewall** | `http://localhost:3000/superadmin/superadmin_security/security_ip_firewall` | Enter IP/CIDR (`GET /api/v1/superadmin/security/ip-firewall`), click **Block IP**, verify newly added rule renders in table + pagination | [ ] |
| 7.10.1 | **Block IP Modal** | `http://localhost:3000/superadmin/superadmin_security/security_ip_firewall` → **Block IP** | `POST /api/v1/superadmin/security/ip-firewall` | IP/CIDR input with validation, rule type (Block / Allow / Rate Limit), scope (Global / Library / Branch - `SearchableCombobox`), expiry, reason, save. | [ ] |
| 7.11 | **Login Security** | `http://localhost:3000/superadmin/superadmin_security/security_login_security` | Lockout window, max attempts policy update (`GET / PUT /api/v1/superadmin/security/login-security`) + hard-reload persistence check (no `beforeunload` prompt; saved `maxFailed` renders from DB) | [ ] |
| 7.11.1 | **Login Security Modal** | `http://localhost:3000/superadmin/superadmin_security/security_login_security` → **Configure** | `PUT /api/v1/superadmin/security/login-security` | Max failed attempts, lockout duration, progressive delays, CAPTCHA threshold, trusted IPs (`SearchableCombobox` multi-select), notify on lockout. **Negative:** Out-of-range `maxFailed` (`0` or `99`) blocked. | [ ] |
| 7.12 | **Password Policy** | `http://localhost:3000/superadmin/superadmin_security/security_password_policy` | Min length, complexity & rotation policy update (`GET / PUT /api/v1/superadmin/security/password-policy`) + hard-reload persistence check (`expiry` / `length` persist from DB) | [ ] |
| 7.12.1 | **Password Policy Modal** | `http://localhost:3000/superadmin/superadmin_security/security_password_policy` → **Configure** | `PUT /api/v1/superadmin/security/password-policy` | Min length, require upper/lower/digit/special, max age, history count, breach check (HaveIBeenPwned), reject common patterns. | [ ] |
| 7.13 | **MFA Settings** | `http://localhost:3000/superadmin/superadmin_security/security_mfa` | Platform MFA enforcement toggle (`GET / PUT /api/v1/superadmin/security/mfa`), accounts table + pagination, and **MFA Recovery Modal** | [ ] |
| 7.13.1 | **MFA Recovery Modal** | `http://localhost:3000/superadmin/superadmin_security/security_mfa` → **Recovery** | `PUT /api/v1/superadmin/security/mfa` | User selector (`SearchableCombobox`), recovery method (Backup codes / Email / SMS / Admin override), generate codes, send notification, audit log. | [ ] |
| 7.14 | **Threats** | `http://localhost:3000/superadmin/superadmin_security/security_threats` | Threat feed & mitigation actions (`GET /api/v1/superadmin/security/threats`), pagination, `SearchableCombobox` filters | [ ] |
| 7.15 | **Security Audit Logs** | `http://localhost:3000/superadmin/superadmin_security/security_audit_logs` | Security-specific audit trail & filters (`GET /api/v1/superadmin/security/audit-logs`), pagination | [ ] |

---

## Phase 8: Analytics, System Health & Final Dashboard Verification

| Step | Submodule / Screen | Frontend URL | What to Test | Status |
|---|---|---|---|---|
| 8.1 | **Platform Reports** | `http://localhost:3000/superadmin/superadmin_analytics/analytics_platform_reports` | Library growth, active/suspended metrics & charts | [ ] |
| 8.1.1 | **Platform Reports - Filter Bar & Modals** | `http://localhost:3000/superadmin/superadmin_analytics/analytics_platform_reports` | `SearchableCombobox` for Library, Branch, Admin filters + Plan/Status/Date controls + **Export Modal** | [ ] |
| 8.1.2 | **Platform Reports - Export Modal** | `http://localhost:3000/superadmin/superadmin_analytics/analytics_platform_reports` → **Export** | `POST /api/v1/superadmin/analytics/platform-reports/export` | Format (PDF / CSV / Excel), date range, filters applied, scheduled export, email delivery. | [ ] |
| 8.2 | **Billing Reports** | `http://localhost:3000/superadmin/superadmin_analytics/analytics_billing_reports` | MRR, revenue & invoice analytics + pagination + **Detail Modal** (`GET /api/v1/superadmin/analytics/billing-reports`) | [ ] |
| 8.2.1 | **Billing Reports - Filter Bar & Modals** | `http://localhost:3000/superadmin/superadmin_analytics/analytics_billing_reports` | `SearchableCombobox` for Library, Branch, Admin filters + Plan/Status/Date controls + **Export Modal** | [ ] |
| 8.2.2 | **Billing Reports - Export Modal** | `http://localhost:3000/superadmin/superadmin_analytics/analytics_billing_reports` → **Export** | `POST /api/v1/superadmin/analytics/billing-reports/export` | Format (PDF / CSV / Excel), date range, filters applied, scheduled export, email delivery. | [ ] |
| 8.3 | **Usage Reports** | `http://localhost:3000/superadmin/superadmin_analytics/analytics_usage_reports` | Storage, SMS/WhatsApp & API consumption charts + pagination + **Detail Modal** (`GET /api/v1/superadmin/analytics/usage-reports/overview`) | [ ] |
| 8.3.1 | **Usage Reports - Filter Bar & Modals** | `http://localhost:3000/superadmin/superadmin_analytics/analytics_usage_reports` | `SearchableCombobox` for Library, Branch, Admin filters + Plan/Status/Date controls + **Export Modal** | [ ] |
| 8.3.2 | **Usage Reports - Export Modal** | `http://localhost:3000/superadmin/superadmin_analytics/analytics_usage_reports` → **Export** | `POST /api/v1/superadmin/analytics/usage-reports/export` | Format (PDF / CSV / Excel), date range, filters applied, scheduled export, email delivery. | [ ] |
| 8.4 | **Security Reports** | `http://localhost:3000/superadmin/superadmin_analytics/analytics_security_reports` | Failed logins, blocked IPs & session analytics + pagination + **Detail Modal** (`GET /api/v1/superadmin/analytics/security-reports/overview`) | [ ] |
| 8.4.1 | **Security Reports - Filter Bar & Modals** | `http://localhost:3000/superadmin/superadmin_analytics/analytics_security_reports` | `SearchableCombobox` for Library, Branch, Admin filters + Plan/Status/Date controls + **Export Modal** | [ ] |
| 8.4.2 | **Security Reports - Export Modal** | `http://localhost:3000/superadmin/superadmin_analytics/analytics_security_reports` → **Export** | `POST /api/v1/superadmin/analytics/security-reports/export` | Format (PDF / CSV / Excel), date range, filters applied, scheduled export, email delivery. | [ ] |
| 8.5 | **System Health** | `http://localhost:3000/superadmin/superadmin_system/system_health_overview` | DB, Redis, API latency (`GET /api/v1/superadmin/system/health-overview`), **Diagnostics Modal** (`POST .../diagnostics`), **Inspect Modal**, **Restart Microservice Modal** (`POST .../actions`), **Export Modal**, and Releases/Maintenance controls | [ ] |
| 8.5.1 | **Diagnostics Modal** | `http://localhost:3000/superadmin/superadmin_system/system_health_overview` → **Diagnostics** | `POST /api/v1/superadmin/system/health-overview/diagnostics` | Run full diagnostics: DB connectivity, Redis ping, API latency percentiles, disk space, memory, CPU, external dependencies. | [ ] |
| 8.5.2 | **Inspect Modal** | `http://localhost:3000/superadmin/superadmin_system/system_health_overview` → **Inspect** | `GET /api/v1/superadmin/system/health-overview` | Deep dive into specific service: logs, traces, metrics, config, dependencies. | [ ] |
| 8.5.3 | **Restart Microservice Modal** | `http://localhost:3000/superadmin/superadmin_system/system_health_overview` → **Restart** | `POST /api/v1/superadmin/system/health-overview/actions` | Service selector (`SearchableCombobox`), graceful vs force, drain connections, health check after restart, audit log. | [ ] |
| 8.5.4 | **System Health Export Modal** | `http://localhost:3000/superadmin/superadmin_system/system_health_overview` → **Export** | `GET /api/v1/superadmin/system/health-overview` | Format (JSON / PDF), time range, include logs/metrics/traces, download or email. | [ ] |
| 8.6 | **System Audit Logs** | `http://localhost:3000/superadmin/superadmin_system/system_audit_logs` | Verify all actions performed in Phases 1–7 appear in immutable audit logs (`GET /api/v1/superadmin/system/audit-logs`), pagination; open **Audit Detail Drawer** | [ ] |
| 8.6.1 | **Audit Detail Drawer** | `http://localhost:3000/superadmin/superadmin_system/system_audit_logs` → **View** | `GET /api/v1/superadmin/system/audit-logs` | Full audit entry: actor, action, resource, before/after state, IP, user agent, timestamp, correlation ID. | [ ] |
| 8.7 | **Final Dashboard Check** | `http://localhost:3000/superadmin/superadmin_dashboard/dashboard_overview` | Verify all KPIs (Libraries, Branches, Admins, Active Subscriptions, MRR, Open Tickets) match created test data and zero `[role="alert"]` banners appear | [ ] |
| 8.8 | **Full Logout & Auth Guard** | Header Profile Menu → **Log out** → `/auth/login` | Open profile menu → click **Log out** → confirm `Log out?` modal → verify redirect to `/auth/login` and session cleared; navigate to `/superadmin/superadmin_dashboard/dashboard_overview` → verify backend returns `401 Unauthorized` (no protected data leaked) | [ ] |

---

## Complete Coverage Ledger
- **Frontend Leaf Pages Covered:** `44 / 44` (100% of business submodule `src/app/frontend_superadmin/*/*/page.tsx` + `18` domain root redirects + all `4 / 4` `public_auth` screens: `/auth/login`, `/auth/signup`, `/auth/forgot-password`, `/auth/reset-password`).
- **Total Test Cases:** `160+` individual test steps across all phases (including modals, drawers, pagination, search/filters, and dropdowns).
- **Domain Root Redirects (`18` domains + `superadmin_navigation`):** Automatically tested whenever navigating to `/superadmin/{domain}` (redirects to primary submodule).
- **SearchableCombobox & Pagination Verified:** `44 / 44` business submodules implement `SearchableCombobox` and pagination/table state controls.
- **Light/Dark Mode Verified:** All text (`text-text-primary`, `text-primary-text`), comboboxes, modals, tables, cards.

---

## Backend Search & Filter API Verification Matrix

| Domain | Endpoint | Supported Query Params | Phase |
|---|---|---|---|
| Dashboard Overview | `GET /api/v1/superadmin/dashboard/overview` | `timeRange` (`today`, `7d`, `30d`, `this_month`, `custom`) | Phase 0.2 / 8.7 |
| Libraries Directory | `GET /api/v1/superadmin/libraries/directory` | `page`, `limit`, `search` | Phase 0.5 / 3.1 / 4.1 |
| Libraries Plans View | `GET /api/v1/superadmin/libraries` | `page`, `limit`, `search`, `plan`, `status` | Phase 3.1 |
| Branches Overview | `GET /api/v1/superadmin/branches` | `page`, `limit`, `libraryId`, `status`, `search`, `sortBy`, `sortOrder` | Phase 3.4 |
| Users Directory | `GET /api/v1/superadmin/users/directory` | `page`, `limit`, `search`, `role`, `libraryId`, `branchId`, `status` | Phase 4.1 |
| Plans Pricing Catalog | `GET /api/v1/superadmin/plans/catalog` | Pagination / catalog listing | Phase 2.1 |
| Subscriptions Overview | `GET /api/v1/superadmin/subscriptions/overview` | `page`, `limit`, `status`, `search` | Phase 5.1 |
| Active Subscribers | `GET /api/v1/superadmin/subscriptions/active-subscribers` | `page`, `limit`, `plan`, `status`, `search` | Phase 5.2 |
| Billing Invoices | `GET /api/v1/superadmin/billing/invoices` | `page`, `limit`, `status`, `search` | Phase 5.3 |
| Outstanding Revenue Reports | `GET /api/v1/superadmin/billing/outstanding-revenue-reports` | `page`, `limit`, `status`, `libraryId`, `search` | Phase 5.3A |
| Transactions Ledger | `GET /api/v1/superadmin/billing/transactions-ledger` | `page`, `limit`, `status`, `method`, `search` | Phase 5.3B |
| Analytics Reports | `GET /api/v1/superadmin/analytics/platform-reports`<br>`GET /api/v1/superadmin/analytics/billing-reports`<br>`GET /api/v1/superadmin/analytics/usage-reports/overview`<br>`GET /api/v1/superadmin/analytics/security-reports/overview` | `dateRange`, `libraryId`, `branchId`, `plan`, `status`, `adminId`, `paymentStatus` | Phase 8.1–8.4 |
| Settings General | `GET /api/v1/superadmin/settings/general` | N/A (single object) | Phase 1.1 |
| Library Configuration | `GET /api/v1/superadmin/settings/library-configuration` | N/A (single object) | Phase 1.2 |
| Branding | `GET /api/v1/superadmin/settings/branding` | N/A (single object) | Phase 1.3 |
| Feature Flags | `GET /api/v1/superadmin/features/overview` | `category`, `enabled`, `search` | Phase 1.4 |
| Onboarding State | `GET /api/v1/superadmin/libraries/onboarding/state` | `libraryId` | Phase 3.2 |
| Library Profile Config | `GET /api/v1/superadmin/libraries/profile` | `libraryId` | Phase 3.3 |
| Usage Overview | `GET /api/v1/superadmin/usage/overview` | `libraryId`, `branchId`, `dateRange` | Phase 5.4 |
| Quota Requests | `GET /api/v1/superadmin/usage/quota-requests` | `page`, `limit`, `status`, `libraryId`, `search` | Phase 5.5 |
| Communication Notices | `GET /api/v1/superadmin/communication/notices` | `page`, `limit`, `status`, `type`, `search` | Phase 6.1 |
| Notifications | `GET /api/v1/superadmin/communication/notifications` | `page`, `limit`, `channel`, `status`, `search` | Phase 6.2 |
| Support Tickets | `GET /api/v1/superadmin/support/tickets` | `page`, `limit`, `status`, `priority`, `libraryId`, `assigneeId`, `search` | Phase 6.3 |
| Integrations Gateways | `GET /api/v1/superadmin/integrations/gateways` | `page`, `limit`, `status` | Phase 7.1 |
| API Keys | `GET /api/v1/superadmin/integrations/api-keys` | `page`, `limit`, `status`, `search` | Phase 7.1 |
| Webhooks | `GET /api/v1/superadmin/integrations/webhooks` | `page`, `limit`, `status`, `search` | Phase 7.1 |
| Backup Operations | `GET /api/v1/superadmin/data/backup-operations` | `page`, `limit`, `status`, `type`, `dateRange` | Phase 7.3 |
| Export Jobs | `GET /api/v1/superadmin/data/exports/jobs` | `page`, `limit`, `status`, `scope`, `dateRange` | Phase 7.4 |
| Import Batches | `GET /api/v1/superadmin/data/imports/batches` | `page`, `limit`, `status`, `entityType`, `dateRange` | Phase 7.5 |
| Retention Rules | `GET /api/v1/superadmin/data/retention/rules` | `page`, `limit`, `entityType`, `status` | Phase 7.6 |
| Restore Snapshots | `GET /api/v1/superadmin/data/restore-operations/snapshots` | `page`, `limit`, `status`, `dateRange` | Phase 7.7 |
| Active Sessions | `GET /api/v1/superadmin/security/active-sessions` | `page`, `limit`, `userId`, `libraryId`, `status`, `search` | Phase 7.9 |
| Firewall Rules | `GET /api/v1/superadmin/security/ip-firewall` | `page`, `limit`, `type`, `scope`, `search` | Phase 7.10 |
| Login Security | `GET /api/v1/superadmin/security/login-security` | N/A (single object) | Phase 7.11 |
| Password Policy | `GET /api/v1/superadmin/security/password-policy` | N/A (single object) | Phase 7.12 |
| MFA Settings | `GET /api/v1/superadmin/security/mfa` | N/A (single object) | Phase 7.13 |
| Threats | `GET /api/v1/superadmin/security/threats` | `page`, `limit`, `severity`, `status`, `dateRange` | Phase 7.14 |
| Security Audit Logs | `GET /api/v1/superadmin/security/audit-logs` | `page`, `limit`, `action`, `resource`, `actorId`, `dateRange`, `search` | Phase 7.15 |
| System Health | `GET /api/v1/superadmin/system/health-overview` | `service`, `dateRange` | Phase 8.5 |
| System Audit Logs | `GET /api/v1/superadmin/system/audit-logs` | `page`, `limit`, `action`, `resource`, `actorId`, `dateRange`, `search` | Phase 8.6 |
