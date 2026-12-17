# Superadmin End-to-End Testing Flow (Phase-Wise Master Playbook)

> **Purpose:** Complete, zero-gap, dependency-ordered master E2E verification playbook covering **100% of Superadmin** — all **18 Domain Containers**, **45 Submodules** (`44` business submodule pages + `navigation_shell`), **4 Public Auth pages**, **PostgreSQL persistence**, **UI/Button/Spacing geometry**, and **Desktop + Tablet + Mobile responsiveness** — usable by both **Human QA** and **Autonomous AI Agents** as the final sign-off gate before client delivery.
> **Base URLs:**
> - Frontend: `http://localhost:3000`
> - Backend API: `/api/v1/superadmin/...` (Auth: `/api/auth/...`)

---

## Pre-Flight Checklist (Before Phase 0)
- [ ] Backend and Frontend production/dev servers running (`http://localhost:3000` reachable, `NEXT_PUBLIC_FRONTEND_DEMO_MODE=false`, PostgreSQL & Redis healthy).
- [ ] All PostgreSQL migrations applied in `MASTER_DB` via `npm --prefix backend run db:migrate` (all 168 runtime migrations including `public.users.is_temporary_password`, `public.branches.state`, `public.superadmin_users_roles_records`, `public.branches`, `public.audit_logs`, `public.outbox_events`, `public.idempotency_keys`, and all `superadmin_*`, `admin_*`, `manager_*` tables; also verify `DB_SSL=false` parity when tenant PostgreSQL uses non-SSL).
- [ ] `superadmin` account, role, and permissions seeded (zero reliance on hardcoded in-memory arrays or client `localStorage` data stores).
- [ ] Real browser (`chrome-devtools-mcp` / Playwright) ready with **Console**, **Network**, and **Mobile Device Emulation** (`375×812`, `768×1024`, `1024×768`, `1440×900`) enabled.

---

## Mandatory Global Quality Gates (Enforce on EVERY Phase & Route)

> **Execution Rule:** HTTP `200`/`304` alone NEVER passes a step. Every screen and flow must pass **all 10 gates** before marking `[x]`:

1. **Gate A — Zero Silent UI / Envelope Errors:** After initial load and every mutation, verify `document.querySelectorAll('[role="alert"]')` and error toasts (`[data-sonner-toast]`) contain **zero** `"Failed to load..."`, `"Unexpected response..."`, `"Service Error"`, or raw stack traces.
2. **Gate B — Zero Console / Runtime / Null-Safety Errors:** Zero `console.error`, uncaught exceptions, `TypeError` (e.g., `.toLowerCase()` or `.toLocaleString()` on `null`/optional fields), or `IntlError: MISSING_MESSAGE` — **re-check console after opening every modal and submitting every mutation**.
3. **Gate C — PostgreSQL Reload Persistence & `isDirty` Reset:** After every `POST`/`PUT`/`PATCH`/`DELETE` returns `2xx`, **hard-reload (`F5`)** and verify:
   - Zero spurious `beforeunload` ("unsaved changes") confirmation dialogs fire after saving.
   - Created/updated/deleted/revoked state reloads directly from PostgreSQL (never reverting to client defaults or RAM state).
4. **Gate D — Search, Filter, Sort, Combobox, Refresh & Server Pagination:** On every list/table screen:
   - Type search queries (matching, unmatched, and partial/special characters).
   - Switch every filter dropdown & `SearchableCombobox` (open, search, select, clear `X`).
   - Test `<SuperadminTablePagination>` (**Next**, **Prev**, page size change `10` / `25` / `50`), verify filter changes reset page to `0` (API `page=1`), and verify the **Refresh** button re-fetches live DB data.
5. **Gate E — Negative, Boundary, Length, Focus & Conflict Validation:** On every form/modal, test:
   - Empty required submits → inline/Zod validation blocks request cleanly (no `500`), submit/continue controls remain clickable (not silently locked on empty fields), and **the browser automatically scrolls (`block: 'center'`) & focuses the topmost missing/invalid field** (including `SearchableCombobox` triggers with danger highlight ring, multi-tab modals/settings auto-switching to the invalid section, and multi-step wizard **Continue** clicks).
   - Invalid formats (malformed email, invalid phone, non-hex color `#12`, invalid IP/CIDR, negative/zero/over-limit numbers, URLs without `https://`) → blocked with clear user-safe feedback.
   - **Realistic Long-Input Boundary (`> 35` chars):** Type realistic long emails (e.g., `enterprise.library.owner@organization.co.in`, up to `254` chars) and full/library/platform names (`> 35` chars) — confirm fields do NOT truncate at `30` chars.
   - Duplicate keys/emails/codes (`409 Conflict`) and self-lock / self-elevation / forbidden actions (`400`/`403`) → surfaced cleanly without UI crash.
6. **Gate F — 1:1 Endpoint Isolation & Idempotency (`Idempotency-Key`):**
   - In DevTools Network tab, verify every submodule calls **strictly** its owning 1:1 `/api/v1/superadmin/<module>/...` endpoints (zero cross-submodule endpoint calls).
   - Every `POST`/`PUT`/`PATCH`/`DELETE` carries a deterministic `Idempotency-Key` UUID header (never `Date.now()`), disables submit buttons while pending (`saving` / `isPending`), and does not duplicate DB rows on double-click or replay.
7. **Gate G — Currency, Date, Copy & Encoding Integrity:** Monetary fields render exact INR minor-unit conversions (never `100x` off); KPI cards reflect full backend DB totals (not just current page row count); top bar/profile/audit reflect real authenticated SuperAdmin identity; **zero** misleading `"Preview"` / `"Save demo"` labels appear on real API mutation buttons; and **zero** UTF-8 mojibake/gibberish (`âˆ’`, `â€”`, `â€“`, `â€¢`, `Â·`, `â†—`, `â€º`, `â »`, `\uFFFD`) renders anywhere in visible UI text.
8. **Gate H — Error Recovery & Route Boundaries (`loading.tsx`, `error.tsx`, `not-found.tsx`):**
   - When an API returns `500` or network failure, a clear inline `role="alert"` error banner + working **Retry** button renders cleanly without blanking the screen.
   - Navigating to an invalid deep route renders the localized `not-found.tsx` page cleanly with a working navigation link back to Dashboard/root.
9. **Gate I — UI Geometry, Button Shapes, Alignment & Spacing Gate:** Verify visually & via DOM bounding boxes on every page/modal:
   - **Consistent Button Shape & Sizing:** Action buttons share uniform border radius (`rounded-xl` / `rounded-lg`), vertical alignment, and padding (`whitespace-nowrap` on horizontal table actions so labels never break awkwardly onto 2 lines).
   - **Adequate Spacing Between Adjacent Controls:** Adjacent buttons, filter pills, form inputs, KPI cards, and table actions have visible gap (`>= 6px–12px`; e.g., `gap-1.5` / `gap-2` / `gap-3` / `gap-4`) with zero touching/overlapping borders or clipped icons.
   - **No Overlapping / Clipped Elements:** Floating decorative glows (`pointer-events-none`) never block clicks; dropdown popovers (`SearchableCombobox`, header bell/avatar) and modals (`max-h-[90vh]`, internal scroll, crisp Close `X` button) never clip off-screen or collide with neighboring controls.
   - **Light & Dark Theme Legibility:** Both Light and Dark modes preserve crisp text contrast, visible input borders, clear focus rings, and distinct active/disabled/destructive button styling.
10. **Gate J — Responsive Mobile (`375px`), Tablet (`768px`), Desktop (`1024px`/`1440px`) + Security/Audit/Bilingual Check:**
    - Zero horizontal page overflow (`document.documentElement.scrollWidth <= window.innerWidth`) on `375px` mobile, `768px` tablet, and desktop.
    - Wide data tables scroll horizontally *inside* their card (`overflow-x-auto`) without stretching the page; hero headers & filter toolbars stack cleanly (`flex-col` -> `sm:flex-row`); touch controls maintain comfortable hit targets.
    - Critical writes insert atomic records into `public.audit_logs` + `public.outbox_events`, support `?format=rag` PII redaction where implemented, and switch cleanly between `en` and `hi` without raw keys.

---

## Phase 0: Public Authentication Flows & Empty Baseline Verification

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 0.1 | **Public Auth Sign In (Login + Theme + Negative)** | `http://localhost:3000/auth/login` | `POST /api/auth/login` | Verify email & password inputs start **empty** with placeholders (zero hardcoded/prefilled credentials); switching role tabs (`Super Admin`, `Admin`, `Manager`) preserves typed email; toggle Light ↔ Dark mode and check input + loader contrast. **Negative:** empty submit blocked by inline validation; wrong password returns enumeration-safe generic error; 5 failed attempts trigger lockout (`429`). **Positive:** sign in as `superadmin` with role `superadmin` → `200 OK`, JWT stored, redirect to `/superadmin/superadmin_dashboard`. | [ ] |
| 0.1A | **Public Auth Account Registration** | `http://localhost:3000/auth/signup` | `POST /api/auth/signup` | **Negative:** test password mismatch, missing uppercase/number, invalid phone format (`+91` + 10 digits), and duplicate email (`409`). Check Light ↔ Dark mode readability and mobile `375px` layout. **Positive:** submit valid owner + library signup (`201 Created` persisted to PostgreSQL). | [ ] |
| 0.1B | **Public Auth Recovery & Reset Password** | `http://localhost:3000/auth/forgot-password`<br>`http://localhost:3000/auth/reset-password` | `POST /api/auth/forgot-password`<br>`POST /api/auth/reset-password` | Submit registered & unknown identities on `/auth/forgot-password` → verify enumeration-safe confirmation banner and `Continue to Reset` link. On `/auth/reset-password`, test 6-digit OTP keyboard/paste navigation, Light ↔ Dark mode contrast, **Negative:** invalid OTP / password mismatch (`400`), and **Positive:** valid OTP resets password hash + revokes active sessions (`200 OK`). | [ ] |
| 0.1C | **Token Refresh Rotation, Logout & Role-Scoped Concurrent Sessions** | `http://localhost:3000/auth/login` + Browser `localStorage` | `POST /api/auth/refresh`<br>`POST /api/auth/logout`<br>`GET /api/v1/superadmin/dashboard/overview` | Verify login writes role-scoped keys (`auth_token_superadmin`, `refresh_token_superadmin`) without clobbering `auth_token_admin` / `auth_token_manager` when all 3 portals run simultaneously in one browser. **Negative:** sending `refreshToken` directly as `Authorization: Bearer` to Superadmin API fails (`401`); replaying an already-rotated `refreshToken` fails (`401`). **Positive:** `POST /api/auth/refresh` rotates tokens cleanly; `POST /api/auth/logout` revokes session. | [ ] |
| 0.2 | **Dashboard Overview Baseline** | `http://localhost:3000/superadmin/superadmin_dashboard/dashboard_overview` | `GET /api/v1/superadmin/dashboard/overview` | Verify `200 OK` (no `403`). On empty DB, KPIs show `0` / `₹0` and tables show clean empty states (`—` / no crash). Test `timeRange` selector (`today` / `7d` / `30d` / `this_month` / `custom`), **Refresh**, and confirm live PostgreSQL `infraHealth.dbReadLatency` / `apiLatency` update cleanly. | [ ] |

---

## Phase 0.5: Shared UI Component Verification (`SearchableCombobox` & Pagination)

| Step | Component / Mode | Target File / Scope | What to Test & Expected Result | Status |
|---|---|---|---|---|
| 0.5.1 | **SearchableCombobox** (Uncontrolled & Controlled) | `frontend/src/components/ui/combobox/SearchableCombobox.tsx` | Client-side filtering updates immediately on keystroke; controlled `search` + `onSearchChange` callbacks fire cleanly without cursor loss. | [ ] |
| 0.5.2 | **SearchableCombobox** (Debounced Server Search) | `Users Directory`, `Libraries Directory`, `Support Tickets` | Typing triggers module-owned debounced (`250ms–300ms`) 1:1 search query (e.g., `GET /api/v1/superadmin/users/directory/libraries?search=...`) with `200 OK` and loading/empty feedback. | [ ] |
| 0.5.3 | **SearchableCombobox** (Keyboard, Clear, Disabled, Portal & A11y) | `ArrowDown`/`Up`/`Enter`/`Escape`, `X`, `disabled`, `role="listbox"` | Arrow keys move highlight, `Enter` selects, `Escape` closes, `X` clears search/selection, disabled state shows `opacity-50 cursor-not-allowed`, **`[role="listbox"]` popover opens via portal (`document.body`) cleanly above cards/modals without clipping or overlapping controls** on both `1440×900` and `375×812`, and `countLabel`/`subLabel`/`badge` align cleanly in Light & Dark modes. | [ ] |
| 0.5.4 | **SuperadminTablePagination Geometry & Controls** | `SuperadminTablePagination.tsx` | Verify "Showing X–Y of Z" matches server `total`, `Prev`/`Next` disable properly at boundaries, page size switcher resets to page 1, and controls stack cleanly without overlap on `375px` mobile. | [ ] |

---

## Phase 0.6: Navigation Shell, Theme & Domain Redirects (`superadmin_navigation/navigation_shell`)

| Step | Feature / Control | Frontend / Backend Scope | What to Test & Expected Result | Status |
|---|---|---|---|---|
| 0.6.1 | **Shell Context & Light/Dark Theme Toggle** | `GET /api/v1/superadmin/navigation/shell/context`<br>`ThemeProvider` | Header displays live PostgreSQL actor name, email, role, and status (never hardcoded placeholder strings). Toggle Light ↔ Dark mode; verify `h1`/`h2`/table/card/combobox text and sidebar `"Library OS"` logo remain crisp in both modes. | [ ] |
| 0.6.2 | **Display Density Persistence** | `PATCH /api/v1/superadmin/navigation/shell/preferences` | Toggle `comfortable` ↔ `compact` density; verify `200 OK` + hard-reload confirms density persists from PostgreSQL `superadmin_navigation_shell_preferences`. | [ ] |
| 0.6.3 | **Sidebar Collapse & Mobile Drawer (`375px`)** | `SuperadminNavigationShellSidebar.tsx` | Desktop (`>=1024px`): toggle sidebar collapse/expand cleanly. Mobile (`375×812`): open hamburger menu, navigate between items, verify drawer closes automatically and via `Escape`/backdrop with zero body scroll bleed. | [ ] |
| 0.6.4 | **Domain Root Redirects (`18` domains)** | `/superadmin/superadmin_<domain>` | Navigating to `/superadmin` and any of all `18` domain roots cleanly redirects to its primary submodule leaf page without 404. | [ ] |
| 0.6.5 | **Global Search Command Palette (`⌘K` / `Ctrl+K`)** | `SuperadminNavigationShellCommandPalette.tsx` | Open palette via button or keyboard shortcut, search modules/routes, navigate with Up/Down + `Enter`, close with `Escape`. Verify clean spacing & focus styling. | [ ] |
| 0.6.6 | **Notification Bell, Alerts Pagination & Mark Read** | `GET /api/v1/superadmin/navigation/shell/alerts`<br>`PATCH .../alerts/:id/read`<br>`POST .../alerts/read-all` | Click bell → dropdown displays live alerts + unread badge; mark single alert read (`PATCH 200`), click **Mark all read** (`POST 200`), hard-reload → unread count stays `0`. Test **"View All"** link navigation. | [ ] |
| 0.6.7 | **User Avatar Menu & Sign Out Modal** | `POST /api/v1/superadmin/navigation/shell/sign-out`<br>`POST /api/auth/logout`<br>`SuperadminNavigationShellSignoutModal.tsx` | Open avatar menu → Profile/Settings links work. Click Sign Out → modal opens with well-spaced `Cancel` and `Confirm` buttons (`rounded-xl`); `Cancel` keeps session alive; `Confirm` revokes session in PostgreSQL, clears strictly Superadmin storage (`auth_token_superadmin`, `refresh_token_superadmin`) without logging out Admin/Manager tabs, and redirects to `/auth/login`. | [ ] |

---

## Phase 1: Platform Settings & Feature Flags (Foundation)

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 1.1 | **General Settings** | `http://localhost:3000/superadmin/superadmin_settings/settings_general` | `GET` / `PATCH /api/v1/superadmin/settings/general` | **Negative:** invalid `supportEmail` (`not-an-email`) or negative size blocked inline; switch to another category pill (`branch_defaults`) while a field in `platform_regional` is invalid and click **Save All Settings** → auto-expands & focuses the invalid field. **Positive:** update `platformName` (`> 35` chars) and `supportEmail` (`> 35` chars, e.g. `superadmin.platform.support@librarymanagement.in`), `maxFileSizeMb`, `SearchableCombobox`es (`Timezone`, `Language`, `Currency`, `GST State & Code`), click **Save All Settings** (`PATCH 200`), hard-reload → confirm NO `beforeunload` prompt and updated values persist intact from DB. | [ ] |
| 1.1.1 | **General Settings — Filter Pills, Export & Reset Modals** | `settings_general` → **Export** / **Reset** | `POST /api/v1/superadmin/settings/general/reset` | Test section filter pills alignment & spacing; **Export Settings Modal** (JSON / YAML, secrets toggle, file download); **Reset Defaults Confirm Modal** (Cancel works, typing `"RESET"` triggers `POST .../reset`, writes audit log, restores defaults on reload). | [ ] |
| 1.2 | **Library Configuration** | `http://localhost:3000/superadmin/superadmin_settings/settings_library_configuration` | `GET` / `PUT /api/v1/superadmin/settings/library-configuration`<br>`POST .../test-connection` | Update timezone (`Asia/Kolkata`), currency (`INR`), late fee, UPI ID, save (`PUT 200`), hard-reload to confirm DB persistence. Click **Test Connection** (`POST 200/201`) and verify live latency/result toast & button disabled loading state. **Negative:** invalid UPI/negative fee blocked. | [ ] |
| 1.3 | **Branding & White-Label** | `http://localhost:3000/superadmin/superadmin_settings/settings_branding` | `GET` / `PUT /api/v1/superadmin/settings/branding` | **Negative:** non-hex color (`#12` / `#ZZZ`) or file `>5MB` blocked cleanly. **Positive:** verify saved `primaryColor`/`accentColor` pre-populate, edit `tagline`, test **Upload Logo** (`<= 5MB`), live preview tabs (`All Views`, `Smart ID`), save (`PUT 200`), hard-reload → NO `beforeunload` warning and values persist. Test **Reset** button spacing & confirmation. | [ ] |
| 1.4 | **Feature Flags Overview** | `http://localhost:3000/superadmin/superadmin_features/features_overview` | `GET /api/v1/superadmin/features/overview`<br>`GET /api/v1/superadmin/features/overview/libraries`<br>`POST /api/v1/superadmin/features/overview/toggle`<br>`PUT /api/v1/superadmin/features/overview/plan-entitlements` | Test search, category tabs, Refresh button, pagination, and toggling feature flags via confirmation modal (`POST .../toggle`). Update **Plan Entitlements** (`PUT .../plan-entitlements`), hard-reload → verify persisted toggle/entitlement state. | [ ] |
| 1.4.1 | **Feature Guard Simulator & Tenant/Branch Override Modal** | `features_overview` → **Simulate / Override** | `POST /api/v1/superadmin/features/overview/simulate-guard`<br>`GET` / `POST /api/v1/superadmin/features/overview/tenant-overrides`<br>`DELETE /api/v1/superadmin/features/overview/tenant-overrides/:overrideId` | Run **Guard Simulator** against Library/Branch + Plan and verify Allow/Deny output. Select target Library/Branch (`SearchableCombobox`), create a Tenant/Branch Override with expiry & reason (`POST 201`), reload to verify persistence, then delete override (`DELETE .../:overrideId`). | [ ] |

---

## Phase 2: SaaS Plans & Promotions (Required Before Libraries & Subscriptions)

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 2.1 | **Plans Pricing Catalog** | `http://localhost:3000/superadmin/superadmin_plans/plans_pricing_catalog` | `GET` / `POST /api/v1/superadmin/plans/catalog`<br>`PUT /api/v1/superadmin/plans/catalog/:id` | **Negative:** empty name/code, duplicate code (`409`), negative price, `maxBranches <= 0` blocked cleanly. **Positive:** create 2 SaaS plans (`Starter`, `Pro`) with monthly/half-yearly/yearly minor-unit INR prices, max branches/members/storage/API limits & features (`SearchableCombobox`), edit a plan (`PUT 200`), hard-reload → verify persisted prices & limits + zero UI button overlap on cards. | [ ] |
| 2.2 | **Promotions & Coupons** | `http://localhost:3000/superadmin/superadmin_plans/plans_promotions` | `GET` / `POST /api/v1/superadmin/plans/promotions`<br>`PUT /api/v1/superadmin/plans/promotions/:id` | **Negative:** submit empty Create Promo modal → required errors (`code`, `discount`, `expiry`) block submit; `percentage > 100` or expiry in past blocked; duplicate promo code returns `409`. **Positive:** create `E2EPROMO`, edit usage limit/status (`PUT 200`), hard-reload → verify persistence, search/filter, and pagination. | [ ] |

---

## Phase 3: Libraries, Onboarding Wizard & Branches (Core Tenant Provisioning)

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 3.1 | **Libraries Directory & Filters** | `http://localhost:3000/superadmin/superadmin_libraries/libraries_overview` | `GET /api/v1/superadmin/libraries/directory`<br>`GET /api/v1/superadmin/libraries/directory/plans` | Verify clean placeholders (zero prefilled fake demo data), live plans load in Plan Filter `SearchableCombobox`, Status `SearchableCombobox` filters cleanly, **Reset** & **Refresh** buttons aligned cleanly with spacing (`gap-2`), and pagination (`10`/`25`/`50`) works cleanly. | [ ] |
| 3.1.1 | **Libraries Create Account Wizards (3-Step & 4-Step)** | `libraries_overview` → **Create Library Account** | `POST /api/v1/superadmin/libraries/directory`<br>`POST /api/v1/superadmin/libraries/directory/:id/admin-account` | **Negative:** **Continue** button stays clickable on empty/invalid steps (never silently dead), clicking **Continue** shows alert and scrolls/focuses directly onto the missing input (`#create-lib-name`, `#create-admin-email`, `#create-branch-name`); invalid phone/email/GSTIN/pincode block cleanly; duplicate code returns `409`. **Positive:** complete Org (State/UT + Phase 2 Plan `SearchableCombobox`), Main Admin (`POST .../:id/admin-account`), Branches/Quotas, and Provisioning (`POST 201`), hard-reload → library appears from PostgreSQL. | [ ] |
| 3.1.2 | **Libraries Edit, Status, Settings, Delete, Org Drawer & Impersonation** | `libraries_overview` → Row Actions | `GET .../organization`<br>`PUT .../directory/:id`<br>`PUT .../status`<br>`PUT .../settings`<br>`DELETE .../directory/:id`<br>`POST .../impersonate` | Open **Organization Details Drawer** (`GET .../organization`), edit Library/Owner/Branch names with realistic **`> 35` char strings** (`PUT .../:id`, no `30`-char truncation), toggle Active ↔ Maintenance (`PUT .../status`), update library quotas/settings (`PUT .../settings`), soft-delete a scratch library via confirmation dialog (`DELETE .../directory/:id` + reload persistence), and test **Impersonate Library Modal** (mandatory reason + ticket ref → `POST .../impersonate` audit-logged). Verify all table action buttons align horizontally (`whitespace-nowrap`) with consistent height/spacing. | [ ] |
| 3.2 | **Onboarding Setup Wizard** | `http://localhost:3000/superadmin/superadmin_libraries/libraries_onboarding_setup` | `GET /api/v1/superadmin/libraries/onboarding/:libraryId`<br>`POST /api/v1/superadmin/libraries/onboarding/save` | Load `?libraryId=<uuid>`, complete Steps 1–4 (Branch Details, Shifts, Seats, Membership Plans), click **Launch Library Setup** on Step 5 (`POST .../save`), reload → state persists. Also verify **Skip Setup Modal** confirmation flow. **Negative:** zero seats or empty shift hours blocked cleanly. | [ ] |
| 3.3 | **Library Profile Config & Master Password** | `http://localhost:3000/superadmin/superadmin_libraries/libraries_profile_configuration` | `GET` / `PUT /api/v1/superadmin/libraries/profile`<br>`POST /api/v1/superadmin/libraries/profile/password` | Update library profile config (`PUT 200`), hard-reload to confirm persistence. In **Security Card**, test **Update Master Password**: **Negative:** wrong current password (`400`/`401`), weak password, or mismatch; **Positive:** valid update (`200`/`201`) persists and resets inputs cleanly. | [ ] |
| 3.4 | **Branches Overview, CRUD & Transfer/Close Modals** | `http://localhost:3000/superadmin/superadmin_branches/branches_overview` | `GET` / `POST /api/v1/superadmin/branches`<br>`GET .../branches/libraries`<br>`GET .../branches/:id/audit-logs`<br>`PATCH .../branches/:id`<br>`PATCH .../branches/:id/status`<br>`POST .../branches/close`<br>`POST .../branches/transfer-manager` | **Search & Null-Safety:** Search partial string across nullable fields with zero `.toLowerCase()` errors. **Create:** select Library (`GET .../branches/libraries` with quota display), **State/UT SearchableCombobox**, shift/seat capacity (`POST 201`). **Edit:** `branch.code` read-only, pincode renders cleanly without `toLocaleString` crash (`PATCH 200`). Test **Activity/Audit Logs Modal** (`GET .../:id/audit-logs`), **Transfer Manager Modal** (`POST .../transfer-manager`), **Suspend/Reactivate Modal** (`PATCH .../:id/status`), **Close Safety Modal** (`POST .../close`), Refresh & pagination. | [ ] |

---

## Phase 4: Users, Library Admins & RBAC Permissions

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 4.1 | **Users Directory — Provisioning, Edit, Status, Delete & WhatsApp** | `http://localhost:3000/superadmin/superadmin_users/users_directory` | `GET` / `POST /api/v1/superadmin/users/directory`<br>`GET .../directory/libraries`<br>`PATCH .../directory/:id`<br>`PATCH .../directory/:id/status`<br>`DELETE .../directory/:id`<br>`POST .../whatsapp-dispatch` | **Negative:** submit empty Provision User modal → required errors block submit; invalid email/phone or duplicate username/email (`409`) handled cleanly; omitting `libraryId` for tenant admin blocked cleanly; self-delete returns `400`/`403`. **Positive:** KPI percentages compute from DB (zero dummy fallback), Library dropdown searches 1:1 `/users/directory/libraries`, create Library Admin with **realistic `> 35` char email & full name** (verify no `maxLength={30}` truncation, `POST 201`), edit user (`PATCH .../:id`), toggle Active ↔ Suspended (`PATCH .../status`), soft-delete scratch user via confirmation modal (`DELETE .../:id` + session revocation + reload persistence), test **Bulk WhatsApp Modal** (`POST .../whatsapp-dispatch`, clean live copy without `"Preview"`), **Export CSV**, Refresh & pagination. | [ ] |
| 4.1.1 | **Cross-Portal Handoff: Temp Password -> First Login** | `/superadmin/superadmin_users/users_directory` → `/auth/login` → `/admin/admin_settings/settings_profile` | `POST /api/v1/superadmin/users/directory` → `POST /api/auth/login` → `PATCH /api/v1/admin/settings/profile/password` | Create Admin user with temporary password + mandatory `libraryId` (`201`) → Admin logs in (`mustChangePassword: true`) → forced password update (`200`) → re-login works cleanly. | [ ] |
| 4.1.2 | **Cross-Portal Sync: Manager Provision / Role Assignment → Admin Staff Directory** | `/superadmin/superadmin_users/users_directory` → `/admin/admin_staff/staff_directory` → `/auth/login` | `PATCH /api/v1/superadmin/users/directory/:id`, `PATCH .../status`, `DELETE .../:id` ↔ `GET /api/v1/admin/staff_users` | Ensure a Manager assigned via Superadmin Users Directory (role `Manager` + `libraryId`/branch) or seeded into `public.users` + `public.role_user_assignments` automatically syncs into `public.admin_staff` and appears in Admin **Staff & Managers**; verify status toggle (`Suspended`), soft-delete (`DELETE`), and Manager sign-in stay consistent across all 3 portals after hard reload. | [ ] |
| 4.2 | **Roles & Permissions — Matrix CRUD** | `http://localhost:3000/superadmin/superadmin_users/users_roles_permissions` | `GET` / `POST /api/v1/superadmin/users/roles-permissions`<br>`PUT .../matrix`<br>`DELETE .../:roleKey` | **Negative:** create role with duplicate name or `<3` chars blocked; deleting system role or role with active users blocked. **Positive:** create custom role (`POST 201`), duplicate an existing role preserving matrix (`Clone Base Permissions From SearchableCombobox`), toggle module×action permissions & save (`PUT .../matrix`), soft-delete scratch custom role (`DELETE .../:roleKey`), test category filters, search, Refresh & `<SuperadminTablePagination>`, hard-reload to confirm DB state. | [ ] |
| 4.3 | **User Security Accounts & Sessions Controls** | `users_roles_permissions` → **User Security & Sessions** tab | `GET /api/v1/superadmin/users/roles-permissions/users`<br>`POST /api/v1/superadmin/users/security-accounts/lock`<br>`POST .../temp-elevation`<br>`POST .../password-reset`<br>`POST .../reset-mfa`<br>`POST .../sessions/revoke`<br>`POST .../sessions/revoke-all` | Test search, status filter (`all`/`active`/`locked`), and pagination. Open **Security & Sessions Modal**: **Negative:** attempting self-lock or self-elevation returns safe `400`/`403` error with rollback. **Positive:** test **Lock / Unlock Account** (terminates live sessions in Postgres on lock), **Send Password Reset Link**, **Reset MFA Token** (with confirmation step), **Grant Temporary Elevation** (`1–168h`), **Terminate Single Session**, and **Terminate All Sessions**; hard-reload and verify state persists in `public.users`, `public.user_sessions`, `public.user_mfa_enrollments`, `public.superadmin_security_account_locks`, `public.superadmin_security_account_elevations`, and `public.audit_logs`. | [ ] |

---

## Phase 5: Subscriptions, Billing & Usage/Quotas

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 5.1 | **Subscriptions Overview** | `http://localhost:3000/superadmin/superadmin_subscriptions/subscriptions_overview` | `GET` / `POST /api/v1/superadmin/subscriptions/overview`<br>`GET .../summary`, `.../plans`, `.../promotions/validate`<br>`GET .../:id`, `.../:id/history`, `PATCH .../:id`, `POST .../actions` | Plan selector loads live DB plans (`.../plans`, zero hardcoded array). **Promo Negative & Positive:** Enter an invalid/expired promo code and click **Apply** (`GET .../promotions/validate` `400`/`404`) → inline error; enter Phase `2.2` active Promo (`E2EPROMO`) and click **Apply** (`200 OK`) → preview reflects exact DB `%` / `FIXED` discount (never hardcoded `LAUNCH50`/`10`). Create subscription linking Phase 3 Library + Phase 2 Plan + Promo (`POST 201`), test direct **Edit/Update** (`PATCH .../:id`), Pause/Resume/Change Plan/Cancel via **Actions Modal** (`POST .../actions`), view **History Modal** (`GET .../:id/history`), Refresh, pagination, hard-reload persistence. | [ ] |
| 5.2 | **Active Subscribers & Bulk WhatsApp** | `http://localhost:3000/superadmin/superadmin_subscriptions/subscriptions_active_subscribers` | `GET /api/v1/superadmin/subscriptions/active-subscribers`<br>`POST .../whatsapp-dispatch` | Confirm Phase 5.1 active subscriber appears with plan & renewal info; test Plan/Status `SearchableCombobox` filters, search, pagination, Refresh, and **Bulk WhatsApp Modal** (`POST .../whatsapp-dispatch`). | [ ] |
| 5.3 | **Billing & Invoices** | `http://localhost:3000/superadmin/superadmin_billing/billing_invoices` | `GET` / `POST /api/v1/superadmin/billing/invoices`<br>`GET` / `PATCH .../invoices/:id`, `GET .../libraries`<br>`POST .../credit-notes`<br>`GET` / `PUT .../failure-policy`<br>`GET /api/v1/superadmin/accounting/financial-ledger/journals` | **Negative:** empty line items, negative rate, invalid GSTIN blocked cleanly. **Positive:** search/select Library (`GET .../libraries`), create/draft GST invoice (`POST 201`) & edit draft (`PATCH .../invoices/:id`) verifying minor-unit INR formatting, inspect **Detail Modal** (`GET .../:id`), issue **Credit Note** (`POST .../credit-notes`), update **Payment Failure Policy** (`PUT .../failure-policy`), verify **Financial Ledger Journals** (`GET .../accounting/financial-ledger/journals` and `?format=rag` returning `text/markdown; charset=utf-8` with PII redacted), pagination, hard-reload persistence. | [ ] |
| 5.3A | **Outstanding Revenue Reports** | `http://localhost:3000/superadmin/superadmin_billing/billing_revenue_reports` | `GET /api/v1/superadmin/billing/outstanding-revenue-reports`<br>`POST .../late-fee` | Verify aging KPIs, `SearchableCombobox` filters, Refresh, Retry on error banner, pagination, and **Apply Late Fee** action with confirmation & persistence after reload. | [ ] |
| 5.3B | **Transactions Ledger** | `http://localhost:3000/superadmin/superadmin_billing/billing_transactions` | `GET /api/v1/superadmin/billing/transactions-ledger` | Verify platform ledger rows, minor-unit INR display, status/method filters, search, Reset Filters, Refresh, Retry on error, and pagination. | [ ] |
| 5.4 | **Usage Overview** | `http://localhost:3000/superadmin/superadmin_usage/usage_overview` | `GET /api/v1/superadmin/usage/overview`<br>`GET .../overview/summary`<br>`GET .../overview/libraries/:libraryId` | Verify aggregate 12-resource KPI summary matches DB totals, test planTier/severity filters & server pagination, Refresh, and open **Usage Detail Drawer** (`GET .../libraries/:libraryId`) checking charts/bars render without overflow on mobile (`375px`). | [ ] |
| 5.5 | **Usage Quota Requests** | `http://localhost:3000/superadmin/superadmin_usage/usage_quota_requests` | `GET /api/v1/superadmin/usage/quota-requests`<br>`GET .../kpis`<br>`POST .../:id/approve`<br>`POST .../:id/reject` | Verify quota KPIs (`pendingReviewCount`, `branchExpansionRequestsCount`), status/resourceType filters, search, Refresh, pagination. **Negative:** blank rejection reason blocked cleanly. **Positive:** approve and reject requests with confirmation modals and hard-reload persistence. | [ ] |

---

## Phase 6: Communication & Support

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 6.1 | **Platform Notices** | `http://localhost:3000/superadmin/superadmin_communication/communication_notices` | `GET` / `POST /api/v1/superadmin/communication/notices`<br>`PATCH` / `DELETE .../:id`<br>`POST .../:id/broadcast` | **Negative:** empty title/content or expiry before publish blocked cleanly. **Positive:** create notice (`POST 201`), edit (`PATCH .../:id`), open **Broadcast Modal** (test both **Share via WhatsApp Web** and **Broadcast** `POST .../:id/broadcast`), delete scratch notice (`DELETE .../:id`), pagination, Refresh, hard-reload persistence. | [ ] |
| 6.2 | **Notification Center, Templates & Wallets** | `http://localhost:3000/superadmin/superadmin_communication/communication_notification_center` | `GET /api/v1/superadmin/communication/notifications`<br>`POST .../dispatch`, `POST .../:id/retry`<br>`GET` / `PUT /api/v1/superadmin/communication/templates`, `PATCH .../templates/:id`<br>`GET .../usage`, `GET .../accounts`<br>`GET .../wallets` (alias `.../messaging-wallets/credit-overview`), `POST .../wallets/:libraryId/top-up` | Switch across Feed, Compose, Templates, Delivery Logs, Usage & Wallets tabs. **Negative:** choosing `Account-Specific` scope without selecting a library focuses `#compose-target-account` (`SearchableCombobox`). **Compose & Dispatch** (`POST .../dispatch` with empty `testRecipient` omitted cleanly, for `ALL_ROLES` / `LIBRARY_ADMIN` / `BRANCH_MANAGER` / `STAFF`, writes cross-portal alerts into `public.admin_notifications` atomically and renders `DISPATCHED` status in Overview without crashing); **Retry Failed** (`POST .../:id/retry`); **Create/Update Template** (`PUT .../templates`, `PATCH .../templates/:id`); **Top-Up Tenant Messaging Wallet** (`POST .../wallets/:libraryId/top-up`) checking balance updates & persists after reload. | [ ] |
| 6.3 | **Support Tickets** | `http://localhost:3000/superadmin/superadmin_support/support_tickets` | `GET` / `POST /api/v1/superadmin/support/tickets`<br>`PATCH /api/v1/superadmin/support/tickets/:ticketId/transition` | Create ticket (`POST 201`), filter by status/priority/library, open **Detail Panel & Tabs**, change **Assignee** (`SearchableCombobox`), test **Grant Access Modal** (verify live action labels, zero `"Preview"` copy), transition `OPEN` → `IN_PROGRESS` → `RESOLVED` (`PATCH .../transition`), pagination, Refresh, hard-reload persistence. | [ ] |

---

## Phase 7: Integrations, Data Operations & Security Suite

### 7A. Integrations & Data Operations
| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 7.1 | **Integrations Overview (Gateways, Webhooks, API Keys, Rate Limits, Logs)** | `http://localhost:3000/superadmin/superadmin_integrations/integrations_overview` | `GET /api/v1/superadmin/integrations/summary`, `/entitlements`, `/libraries`, `/logs`, `/logs/:logId`<br>`GET`/`POST`/`PATCH` `/gateways`, `/gateways/:id/test`, `/toggle`<br>`GET`/`POST`/`DELETE` `/webhooks`, `/:id/ping`, `/retries`, `/:deliveryId/retry`<br>`GET`/`POST`/`DELETE` `/api-keys`, `/:keyId/rotate`<br>`GET`/`PUT` `/rate-limits`, `POST /api-guard-probe` | **Negative:** non-HTTPS webhook URL, missing API key name/scopes, or negative rate limits blocked cleanly. **Positive:** switch across **all 5 tabs** (`Providers`, `Webhooks`, `API Keys`, `Rate Limits` including `globalIpAllowlist`, `Live Logs`) verifying zero render crashes; configure & test/toggle Gateway, generate API key (secret shown **once** + Rotate + Revoke), create Webhook + **Ping** + retry failed delivery, update Rate Limits, run **API Guard Probe**, view Integration Logs & **Plan Entitlements** (confirm toggle knob Power icon renders crisply with zero `â »` mojibake), Refresh, pagination, reload persistence. | [ ] |
| 7.2 | **Data Overview** | `http://localhost:3000/superadmin/superadmin_data/data_overview` | `GET /api/v1/superadmin/data/overview/metrics`, `/rpo-rto-status`, `/recent-activity`, `/storage-breakdown`<br>`POST /api/v1/superadmin/data/overview/quick-backup`<br>`POST /api/v1/superadmin/data/overview/restore-drill` | Verify RPO/RTO cards, storage breakdown & recent activity load cleanly; trigger **Quick Backup Modal** (`POST .../quick-backup`) and **Restore Drill** (`POST .../restore-drill`, also aliased on `/api/v1/superadmin/data-resilience/restore-drill`), hard-reload to confirm both actions persist in activity logs & `audit_logs`. | [ ] |
| 7.3 | **Backup Operations** | `http://localhost:3000/superadmin/superadmin_data/data_backup_operations` | `GET` / `POST /api/v1/superadmin/data/backup-operations/schedules`<br>`PATCH .../schedules/:id`, `.../schedules/:id/toggle`<br>`POST /api/v1/superadmin/data/backup-operations/full-platform-backup` | Create/edit backup schedule (`POST`/`PATCH`), toggle enabled/paused (`PATCH .../toggle`), trigger **Full Platform Backup Modal** (`POST .../full-platform-backup`), test pagination, Refresh & reload persistence. | [ ] |
| 7.4 | **Export Management** | `http://localhost:3000/superadmin/superadmin_data/data_export_management` | `GET .../exports/overview`, `/jobs`, `/tenants`, `/branches`<br>`POST .../exports/trigger`<br>`POST .../jobs/:id/cancel`, `GET .../jobs/:id/download` | Select Tenant/Branch (`SearchableCombobox`), trigger async export (`POST .../trigger`), inspect job queue table + pagination, test **Cancel Job** (`POST .../cancel`) & **Download** (`GET .../download`), hard-reload persistence. | [ ] |
| 7.5 | **Import & Migration** | `http://localhost:3000/superadmin/superadmin_data/data_import_migration` | `GET .../imports/overview`, `/batches`, `/libraries`, `/batches/:batchId/errors.csv`<br>`POST .../imports/validate`, `/commit`, `/batches/:batchId/rollback` | **Negative:** invalid CSV/bad rows flagged in **Validate** step (`POST .../validate`) with downloadable `errors.csv`. **Positive:** commit valid migration batch (`POST .../commit`), test **Rollback** confirmation (`POST .../rollback`), pagination & reload persistence. | [ ] |
| 7.6 | **Archive & Retention** | `http://localhost:3000/superadmin/superadmin_data/data_archive_retention` | `GET` / `PUT /api/v1/superadmin/data/retention/overview`<br>`GET` / `POST /api/v1/superadmin/data/retention/rules`, `PATCH .../rules/:id`<br>`GET .../archive/records`, `POST .../:id/unarchive`, `.../legal-hold` | Create/edit retention rule (`POST`/`PATCH`), toggle archive **Legal Hold** (`POST .../legal-hold`) & **Unarchive** (`POST .../unarchive`), test pagination, Refresh & reload persistence. | [ ] |
| 7.7 | **Restore Operations** | `http://localhost:3000/superadmin/superadmin_data/data_restore_operations` | `GET .../restore-operations/overview`, `/snapshots`, `/drills`<br>`POST .../snapshots/:id/verify-checksum`<br>`POST .../sandbox-drill`, `POST .../restore` | Verify snapshot checksum (`POST .../verify-checksum`), run **Sandbox Drill** (`POST .../sandbox-drill`), test **Restore Modal** checksum confirmation guard (negative mismatched checksum blocked), pagination & reload persistence. | [ ] |

### 7B. Security Suite
| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 7.8 | **Security Overview** | `http://localhost:3000/superadmin/superadmin_security/security_overview` | `GET /api/v1/superadmin/security/overview`, `/libraries`, `/admins`<br>`POST .../isolation-probe`, `.../impersonation` | Inspect posture KPIs, run **Tenant Isolation Probe** (`POST .../isolation-probe`), inspect privileged admins table, test **Impersonation Control** with justification (`POST .../impersonation`). | [ ] |
| 7.9 | **Active Sessions** | `http://localhost:3000/superadmin/superadmin_security/security_active_sessions` | `GET /api/v1/superadmin/security/active-sessions`<br>`DELETE /api/v1/superadmin/security/active-sessions/:sessionId`<br>`POST / DELETE .../revoke-all` | Filter by user/library/status (`SearchableCombobox`), test pagination & Refresh, revoke single session (`DELETE .../:sessionId`) and confirm **Terminate All Non-Current Sessions** (`revoke-all`); reload confirms revoked sessions gone. | [ ] |
| 7.10 | **IP Firewall** | `http://localhost:3000/superadmin/superadmin_security/security_ip_firewall` | `GET` / `POST /api/v1/superadmin/security/ip-firewall`<br>`DELETE /api/v1/superadmin/security/ip-firewall/:id` | **Negative:** invalid IP/CIDR (`999.999.1.1`) blocked cleanly. **Positive:** block valid IP/CIDR (`POST 201`), search/filter rule types & scopes (`SearchableCombobox`), remove rule (`DELETE .../:id`), pagination & reload persistence. | [ ] |
| 7.11 | **Login Security** | `http://localhost:3000/superadmin/superadmin_security/security_login_security` | `GET` / `PUT /api/v1/superadmin/security/login-security`<br>`GET .../locked-accounts`, `POST .../:id/unlock`, `POST .../:id/recovery-link` | **Negative:** out-of-range `maxFailed` (`0` / `99`) blocked cleanly. **Positive:** save policy (`PUT 200`), hard-reload confirms DB persistence with zero `beforeunload` warning. Inspect **Locked Accounts** table, **Unlock** (`POST .../unlock`), and dispatch **Recovery Link** (`POST .../recovery-link`). | [ ] |
| 7.12 | **Password Policy** | `http://localhost:3000/superadmin/superadmin_security/security_password_policy` | `GET` / `PUT /api/v1/superadmin/security/password-policy` | **Negative:** `minLength < 6` or negative expiry rejected cleanly. **Positive:** update min length, complexity flags, history count, expiry (`PUT 200`), hard-reload → verify persisted values render cleanly. | [ ] |
| 7.13 | **MFA Enforcement & Enrollments** | `http://localhost:3000/superadmin/superadmin_security/security_mfa` | `GET` / `PUT /api/v1/superadmin/security/mfa`<br>`GET .../recovery-codes`, `POST .../recovery-codes/regenerate`<br>`GET .../enrollments`, `POST .../enrollments/:id/test-auth` | Toggle global & admin MFA enforcement (`PUT 200`), switch method radio cleanly (fires once), **View Codes** modal + **Regenerate 10 Codes** (`POST .../regenerate`), search/filter Enrollments table + pagination, run **Test Auth** (`POST .../:id/test-auth`), hard-reload persistence check. | [ ] |
| 7.14 | **Threats & Mitigation** | `http://localhost:3000/superadmin/superadmin_security/security_threats` | `GET /api/v1/superadmin/security/threats`<br>`POST /api/v1/superadmin/security/threats/:id/mitigate` | Filter by severity/status/date, inspect threat card/table spacing on mobile & desktop, click **Mitigate** (`POST .../mitigate`) with confirmation, reload to confirm mitigated status persists. | [ ] |
| 7.15 | **Security Audit Logs** | `http://localhost:3000/superadmin/superadmin_security/security_audit_logs` | `GET /api/v1/superadmin/security/audit-logs` | Filter by action/resource/actor/dateRange/search, inspect pagination & Refresh, open detail drawer to verify before/after metadata and IP address. | [ ] |

---

## Phase 8: Analytics, System Health, Audit & Final Sign-Off

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 8.1 | **Platform Reports** | `http://localhost:3000/superadmin/superadmin_analytics/analytics_platform_reports` | `GET /api/v1/superadmin/analytics/platform-reports`<br>`POST .../export` | Filter via `SearchableCombobox` (Library, Branch, Admin, Plan, Status, DateRange), verify charts/tables + pagination, test **Export Modal** (`POST .../export`), Refresh & mobile check. | [ ] |
| 8.2 | **Billing Reports** | `http://localhost:3000/superadmin/superadmin_analytics/analytics_billing_reports` | `GET /api/v1/superadmin/analytics/billing-reports`<br>`POST .../export` | Verify MRR/revenue/GST charts match Phase 5 data, test filter bar + pagination + **Detail Modal** + **Export Modal** (`POST .../export`). | [ ] |
| 8.3 | **Usage Reports** | `http://localhost:3000/superadmin/superadmin_analytics/analytics_usage_reports` | `GET /api/v1/superadmin/analytics/usage-reports/overview`<br>`POST .../export` | Verify storage/SMS/WhatsApp/API charts match Phase 5.4 data, test filter bar + pagination + **Detail Modal** + **Export Modal** (`POST .../export`). | [ ] |
| 8.4 | **Security Reports** | `http://localhost:3000/superadmin/superadmin_analytics/analytics_security_reports` | `GET /api/v1/superadmin/analytics/security-reports/overview`<br>`POST .../export` | Verify failed logins/blocked IPs/sessions match Phase 7 data, test filter bar + pagination + **Detail Modal** + **Export Modal** (`POST .../export`). | [ ] |
| 8.5 | **System Health Overview** | `http://localhost:3000/superadmin/superadmin_system/system_health_overview` | `GET /api/v1/superadmin/system/health-overview`<br>`POST .../diagnostics`<br>`POST .../actions` | Inspect service/DB/Redis/cron/integrations metrics, run **Diagnostics Modal** (`POST .../diagnostics`), open **Inspect Modal** & **Export Modal**, test **Restart / Runtime Action Modal** (`POST .../actions`), hard-reload to confirm persisted deployment/runtime control state. | [ ] |
| 8.6 | **System Audit Logs** | `http://localhost:3000/superadmin/superadmin_system/system_audit_logs` | `GET /api/v1/superadmin/system/audit-logs` | Confirm every mutation executed in Phases 1–8 appears in `public.audit_logs`, filter by action/IP/resource/actor/search, verify pagination & **Audit Detail Drawer**, and spot-check `?format=rag` strips sensitive PII fields. | [ ] |
| 8.7 | **Final Dashboard Overview Check** | `http://localhost:3000/superadmin/superadmin_dashboard/dashboard_overview` | `GET /api/v1/superadmin/dashboard/overview` | Confirm final KPI totals (Libraries, Branches, Admins, Active Subscriptions, MRR, Open Tickets) match created DB records with zero console errors or `[role="alert"]` failures. | [ ] |
| 8.8 | **Full Logout & Route Guard Enforcement** | Header Profile Menu → **Log out** → `/auth/login` | `POST /api/v1/superadmin/navigation/shell/sign-out`<br>`GET /api/v1/superadmin/dashboard/overview` (unauthenticated check) | Confirm logout modal, redirect to `/auth/login`, cleared session token, and direct request to `/api/v1/superadmin/dashboard/overview` returns `401 Unauthorized` (zero data leak). | [ ] |

---

## Phase 8B: Bidirectional Cross-Portal Add / Update / Lock / Delete Verification (`Superadmin ↔ Admin ↔ Manager`)

> **Why this section exists:** Creating records in one portal is not enough — Human QA / AI Agents must verify that **edits, status locks, session revocations, subscription changes, and soft-deletes propagate accurately across portals** in PostgreSQL:

| Step | Action in Source Portal | Target Portal Verification | Expected Result After Reload | Status |
|---|---|---|---|---|
| 8B.1 | **Superadmin Subscription / Plan Update** (`5.1` Pause/Upgrade Subscription) | Login as **Admin** → `/admin/admin_settings/settings_profile?view=subscription` | Admin subscription card displays updated SaaS Plan name, subscription status, and branch/seat/staff quota limits from `public.superadmin_saas_subscriptions`. | [ ] |
| 8B.2 | **Superadmin Suspends / Reactivates Branch** (`3.4` `branches_overview`) | **Admin** `/admin/admin_settings/settings_branches` & **Manager** `/manager/manager_settings/settings_branch_info` | Branch status reflects suspended/active state accurately; Manager branch info displays synced branch record. | [ ] |
| 8B.3 | **Superadmin Locks Account or Revokes All Sessions** (`4.1` `users_directory` `Suspended` OR `4.3` `Security & Sessions -> Lock / Revoke All`) | Active **Admin** / **Manager** browser session + `/auth/login` | Existing Admin/Manager session immediately fails protected API calls (`401`) and fresh sign-in is rejected while locked/suspended; after Superadmin **Unlocks / Reactivates**, Admin/Manager signs in cleanly again. | [ ] |
| 8B.4 | **Superadmin Publishes, Edits & Soft-Deletes Platform Notice + Dispatches Cross-Portal Notification** (`6.1` + `6.2`) | **Admin** `/admin/admin_settings/settings_support` (Announcements) + **Admin/Manager** `communication_notification_center` & Bell | Created notice appears in Admin Announcements, edited title/body updates after reload, soft-deleted notice (`DELETE`) disappears cleanly; Superadmin notification dispatched (`POST .../dispatch`) arrives in both Admin & Manager Notification Centers + Bell cleanly. | [ ] |
| 8B.5 | **Cross-Portal Handoff & Delete Lifecycle Check** (`3.1.2` + `4.1` + `4.1.1` + `ADMIN_E2E_TESTING_FLOW` + `MANAGER_E2E_TESTING_FLOW`) | Superadmin → Admin → Manager (`libraries`, `branches`, `plans`, `subscriptions`, `users`) | Verify Superadmin-deleted scratch library/user (`DELETE .../directory/:id`) and Admin-deleted scratch Branch Manager (`staff_directory`) cannot log in at `/auth/login`, reflect revoked sessions/status, and disappear from active directories. | [ ] |
| 8B.6 | **Manager 2FA Enable → Superadmin Reset MFA** (`public.user_mfa_enrollments`) | **Manager** `/manager/manager_settings/settings_security?tab=2fa` → **Superadmin** `users_roles_permissions` (**User Security & Sessions**) / `security_mfa` → **Manager** | Manager enrolls/enables TOTP 2FA → Superadmin confirms user is **`Enrolled & Verified`** (not `Pending Enrollment`) → Superadmin clicks **Reset MFA Token** (`POST .../security-accounts/reset-mfa` `201`) → Manager hard-reloads `settings_security?tab=2fa` and confirms MFA reverted to **OFF** (`Enable 2FA Now`, `mfaEnabled: false` even when library `mfaRequired` policy is true). | [ ] |
| 8B.7 | **Admin Profile Edit → Superadmin Directory Sync** (`public.superadmin_users_directory_records`) | **Admin** `/admin/admin_settings/settings_profile?view=edit` → **Superadmin** `users_directory` | Admin updates name/email/phone & saves (`PATCH /api/v1/admin/settings/profile`) → Superadmin hard-reloads `users_directory` and sees the updated Admin record from `public.superadmin_users_directory_records`. | [ ] |
| 8B.8 | **Cross-Portal Audit Log Sync** (`public.audit_logs`) | **Public Auth** + **Admin** + **Superadmin** → `system_audit_logs`, `security_audit_logs` & Admin `settings_security -> Audit Trail` | Verify login/signup/password-reset events, Admin mutations, and Superadmin mutations appear with accurate `actor_id`, operation, resource type, and timestamp; confirm `?format=rag` redacts PII fields. | [ ] |
| 8B.9 | **Superadmin Manager / Seeded User ↔ Admin `public.admin_staff` Sync** (`4.1.2` `users_directory` / seeded `role_user_assignments`) | **Admin** `/admin/admin_staff/staff_directory` + **Manager** `/auth/login` | Opening Admin **Staff & Managers** displays any `Manager` created/updated in Superadmin or seeded into `public.users` + `public.role_user_assignments` once a library branch exists (`public.admin_staff` backfilled); Superadmin status suspension or delete revokes active sessions and updates Admin `staff_directory` after reload. | [ ] |

---

## Phase 8C: Cross-Role RBAC Negative Matrix & Idempotency Replay Proof (Mandatory Security Gate)

| Step | Probe / Request | Expected HTTP / DB Result | Status |
|---|---|---|---|
| 8C.1 | **Unauthenticated Access** → `GET /api/v1/superadmin/dashboard/overview`, `GET /api/v1/superadmin/users/directory` | Strictly `401 Unauthorized` (zero data leak). | [ ] |
| 8C.2 | **Admin JWT → Superadmin API** (`GET /api/v1/superadmin/libraries/directory`, `POST /api/v1/superadmin/plans/catalog`) | Strictly `403 Forbidden` (role guard blocks privilege escalation). | [ ] |
| 8C.3 | **Manager JWT → Superadmin API** (`GET /api/v1/superadmin/dashboard/overview`, `POST /api/v1/superadmin/users/security-accounts/lock`) | Strictly `403 Forbidden`. | [ ] |
| 8C.4 | **Public Auth Brute-Force Lockout** (5 consecutive invalid passwords on `POST /api/auth/login`) | Returns `429 Too Many Requests` / locked account message; appears in `security_login_security` Locked Accounts and unlocks cleanly via Superadmin. | [ ] |
| 8C.5 | **Idempotency-Key Replay Proof** (replay identical `POST` with the same `Idempotency-Key` UUID header on **Billing Invoice**, **Create Plan**, and **Quick Backup**) | Both calls return consistent response without `500`, and PostgreSQL contains strictly **1** created row (zero duplicate invoices/plans/jobs). | [ ] |

---

## Phase 9: Visual UI, Layout Geometry, Button Shape, Spacing & Responsive Mobile Audit (Mandatory Client-Signoff Gate)

> **Why this phase exists:** Functional APIs are only half of production readiness — before handing off to the client, Human QA or Browser Subagent (`chrome-devtools-mcp`) MUST execute these layout, visual polish, and multi-device checks across key representative routes (Dashboard, Libraries, Branches, Users Directory, Roles & Permissions, Invoices, Communication, Integrations, Security MFA/Threats, System Health):

| Step | Audit Area | Viewports / Mode | Concrete Verification Criteria (Pass/Fail) | Status |
|---|---|---|---|---|
| 9.1 | **Mobile Portrait Layout (`375 × 812`)** | `375×812` + Chrome Touch Emulation | On Dashboard, Tables (Libraries, Users, Roles, Invoices, Audit Logs), and Settings pages: `document.documentElement.scrollWidth <= window.innerWidth` (**zero horizontal page overflow**); cards stack cleanly in `1` column; hero action buttons wrap cleanly below heading without clipping right edge. | [ ] |
| 9.2 | **Tablet Portrait & Small Laptop (`768 × 1024`, `1024 × 768`)** | `768×1024`, `1024×768` | KPI grids render clean 2–3 columns with equal min-height cards; filter toolbars wrap without colliding with pagination; sidebar opens as drawer `< 1024px` and stays docked `>= 1024px`. | [ ] |
| 9.3 | **Desktop (`1440 × 900`)** | `1440×900` | Full container breathing room, balanced max-width alignment, zero stretched single-line text blocks, clean sticky table headers when scrolling modals. | [ ] |
| 9.4 | **Button Shape, Sizing & Adjacent Spacing Check** | All Pages + Modals | Inspect button pairs (e.g., `Cancel` + `Save`, `Create` + `Refresh`, row `Edit`/`Permissions`/`Duplicate`/`Delete`/`Lock`/`Reset PWD`): verify matching corner radius (`rounded-lg`/`rounded-xl`), aligned baselines, **minimum `6px–12px` visual gap** between adjacent buttons, zero awkward text wrapping inside compact buttons (`whitespace-nowrap`), and clearly visible `disabled:opacity-50` states during requests. | [ ] |
| 9.5 | **Table Horizontal Scroll & Cell Spacing** | All Data Tables | Wide tables remain bounded inside `overflow-x-auto` card wrappers; header labels (`th`) stay single-line (`whitespace-nowrap`); row cells have breathable vertical (`py-3`) & horizontal (`px-4`) padding and clean `divide-border` lines. | [ ] |
| 9.6 | **Modal / Drawer Containment & Focus Order** | Create Library, Permission Matrix, User Security Audit, Invoice Detail, Diagnostics | Open each modal on both `1440×900` and `375×812`: dialog fits inside viewport (`max-h-[90vh]`), body scrolls internally while header/footer stay accessible, Close (`X`) + `Escape` + backdrop work, and `Tab` order never jumps behind the backdrop. | [ ] |
| 9.7 | **Light & Dark Theme Contrast + Bilingual (`en` ↔ `hi`)** | Both Themes & Locales | Verify headings, secondary labels, table cells, status badges (`ACTIVE`/`LOCKED`/`SUCCESS`/`FAILED`/`PENDING`), `SearchableCombobox` menus, and error banners stay readable in **both Light and Dark modes** and in **both `en` and `hi`** (zero raw `COPY.*` keys). | [ ] |
| 9.8 | **Error Recovery, Offline/500 Fallback & Invalid Routes** | Route boundaries (`not-found.tsx`, `error.tsx`, `loading.tsx`) | Simulate temporary `500` on list fetch → skeleton transitions cleanly to localized `role="alert"` banner with working **Retry** button; test `/superadmin/superadmin_users/nonexistent-subpage` → clean `404` / `not-found` view with Dashboard link. | [ ] |
| 9.9 | **Automated UI Geometry, Button Shape, Popover, Mojibake & Overflow Probe** | DevTools Console / `chrome-devtools-mcp evaluate_script` at `375×812`, `768×1024`, `1024×768`, `1440×900` | Run the snippet below on each representative route + open modal + open `SearchableCombobox`; confirm `overflowX === false`, `clippedButtons.length === 0`, `crowdedPairs.length === 0`, `overlappingPairs.length === 0`, `alerts.length === 0`, `missingAria.length === 0`, `clippedListboxes === 0`, and `mojibakeHits.length === 0`. | [ ] |
| 9.10 | **End-of-Test Cleanup & Client `GO / NO-GO` Sign-Off** | Test Data + Mutated Policies/Theme/Locale | Delete all scratch `E2E*` records (coupons, notices, custom roles, test users, overrides, firewall rules); restore modified global settings, password policy, MFA enforcement, theme, and locale (`en`); fill sign-off sheet below. | [ ] |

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

### Final Client Hand-Off Sign-Off Sheet (Superadmin)
| Gate | Status (`PASS` / `FAIL`) | Evidence / Reviewer Notes | Date |
|---|---|---|---|
| All `45/45` Submodules + `4/4` Public Auth Verified | `[ ] PASS  [ ] FAIL` | | |
| Bidirectional Cross-Portal Sync (`8B.1`–`8B.9`) Verified | `[ ] PASS  [ ] FAIL` | | |
| RBAC Negative Matrix & Idempotency Replay (`8C.1`–`8C.5`) Verified | `[ ] PASS  [ ] FAIL` | | |
| UI Geometry, Button Shape, Spacing & Mobile (`9.1`–`9.9`) Verified | `[ ] PASS  [ ] FAIL` | | |
| Scratch Test Data Cleaned & Policies Restored (`9.10`) | `[ ] PASS  [ ] FAIL` | | |
| **Release Recommendation** | **`[ ] GO  [ ] NO-GO`** | **Tester / Approver:** | |

---

## Complete Coverage Ledger
- **Frontend Leaf Pages Covered:** `45 / 45` Superadmin submodules (`18` domain containers, `44` business pages + `navigation_shell`, plus `18` domain root redirects) & `4 / 4` `public_auth` screens (`/auth/login`, `/auth/signup`, `/auth/forgot-password`, `/auth/reset-password`).
- **Backend Architecture Verified:** `1:1` owning controller endpoints (`/api/v1/superadmin/...`), zero RAM `Map`/`.seed()` state, fail-closed PostgreSQL persistence, transactional `public.audit_logs` + `public.outbox_events`, Zod validation, `Idempotency-Key` enforcement.

---

## Backend Search, Filter & Mutation Verification Matrix (1:1 Verified Prefix Map)

| Submodule (FE ↔ BE) | Primary Owning Endpoints | Supported Query Params / Key Actions | Phase |
|---|---|---|---|
| `navigation_shell` | `GET /api/v1/superadmin/navigation/shell/context`, `/alerts`, `PATCH .../alerts/:id/read`, `POST .../alerts/read-all`, `PATCH .../preferences`, `POST .../sign-out` | `page`, `limit`, `density`, idempotent sign-out | Phase 0.6 |
| `dashboard_overview` | `GET /api/v1/superadmin/dashboard/overview` | `timeRange` (`today`, `7d`, `30d`, `this_month`, `custom`) | Phase 0.2 / 8.7 |
| `settings_general` | `GET` / `PATCH /api/v1/superadmin/settings/general`, `POST .../reset` | Full settings object + factory reset | Phase 1.1 |
| `settings_library_configuration` | `GET` / `PUT /api/v1/superadmin/settings/library-configuration`, `POST .../test-connection` | Defaults + connection test | Phase 1.2 |
| `settings_branding` | `GET` / `PUT /api/v1/superadmin/settings/branding` | Hex colors, tagline, logo metadata | Phase 1.3 |
| `features_overview` | `GET` `/api/v1/superadmin/features/overview`, `/libraries`, `/tenant-overrides`, `POST .../toggle`, `PUT .../plan-entitlements`, `POST .../simulate-guard`, `POST`/`DELETE .../tenant-overrides` | `category`, `enabled`, `search`, overrides | Phase 1.4 |
| `plans_pricing_catalog` | `GET` / `POST /api/v1/superadmin/plans/catalog`, `PUT .../:id` | `page`, `limit`, `tier`, `status`, `search` | Phase 2.1 |
| `plans_promotions` | `GET` / `POST /api/v1/superadmin/plans/promotions`, `PUT .../:id` | `page`, `limit`, `status`, `search` | Phase 2.2 |
| `libraries_overview` | `GET` / `POST /api/v1/superadmin/libraries/directory`, `GET .../plans`, `.../organization`, `PUT .../:id`, `.../status`, `.../settings`, `POST .../admin-account`, `.../impersonate` | `page`, `limit`, `search`, `plan`, `status` | Phase 3.1 |
| `libraries_onboarding_setup` | `GET /api/v1/superadmin/libraries/onboarding/:libraryId`, `POST .../save` | `libraryId`, 5-step onboarding payload | Phase 3.2 |
| `libraries_profile_configuration` | `GET` / `PUT /api/v1/superadmin/libraries/profile`, `POST .../password` | `libraryId`, password verification + update | Phase 3.3 |
| `branches_overview` | `GET` / `POST /api/v1/superadmin/branches`, `GET .../libraries`, `.../:id/audit-logs`, `PATCH .../:id`, `.../status`, `POST .../close`, `.../transfer-manager` | `page`, `limit`, `libraryId`, `status`, `search`, `sortBy`, `sortOrder` | Phase 3.4 |
| `users_directory` | `GET` / `POST /api/v1/superadmin/users/directory`, `GET .../libraries`, `PATCH .../:id`, `.../status`, `POST .../whatsapp-dispatch` | `page`, `limit`, `search`, `role`, `status`, `twoFactor`, `branch` | Phase 4.1 |
| `users_roles_permissions` | `GET`/`POST`/`DELETE /api/v1/superadmin/users/roles-permissions`, `PUT .../matrix`, `GET .../users`, `POST /api/v1/superadmin/users/security-accounts/{lock,temp-elevation,password-reset,reset-mfa,sessions/revoke,sessions/revoke-all}` | `page`, `limit`, `search`, `roleCategory`, `status` | Phase 4.2–4.3 |
| `subscriptions_overview` | `GET` / `POST /api/v1/superadmin/subscriptions/overview`, `GET .../summary`, `.../plans`, `.../promotions/validate`, `.../:id`, `.../:id/history`, `PATCH .../:id`, `POST .../actions` | `page`, `limit`, `status`, `search`, promo validation | Phase 5.1 |
| `subscriptions_active_subscribers` | `GET /api/v1/superadmin/subscriptions/active-subscribers`, `POST .../whatsapp-dispatch` | `page`, `limit`, `plan`, `status`, `search` | Phase 5.2 |
| `billing_invoices` | `GET` / `POST /api/v1/superadmin/billing/invoices`, `GET` / `PATCH .../:id`, `.../libraries`, `POST .../credit-notes`, `GET` / `PUT .../failure-policy`, `GET /api/v1/superadmin/accounting/financial-ledger/journals` | `page`, `limit`, `status`, `libraryId`, `format=rag`, `search` | Phase 5.3 |
| `billing_revenue_reports` | `GET /api/v1/superadmin/billing/outstanding-revenue-reports`, `POST .../late-fee` | `page`, `limit`, `status`, `libraryId`, `search` | Phase 5.3A |
| `billing_transactions` | `GET /api/v1/superadmin/billing/transactions-ledger` | `page`, `limit`, `status`, `method`, `search` | Phase 5.3B |
| `usage_overview` | `GET /api/v1/superadmin/usage/overview`, `.../summary`, `.../libraries/:libraryId` | `page`, `limit`, `planTier`, `severity`, `search` | Phase 5.4 |
| `usage_quota_requests` | `GET /api/v1/superadmin/usage/quota-requests`, `.../kpis`, `POST .../:id/approve`, `.../:id/reject` | `page`, `limit`, `status`, `resourceType`, `search` | Phase 5.5 |
| `communication_notices` | `GET` / `POST /api/v1/superadmin/communication/notices`, `PATCH` / `DELETE .../:id`, `POST .../:id/broadcast` | `page`, `limit`, `status`, `type`, `search` | Phase 6.1 |
| `communication_notification_center` | `GET /api/v1/superadmin/communication/notifications`, `POST .../dispatch`, `.../:id/retry`, `GET` / `PUT .../templates`, `PATCH .../templates/:id`, `GET .../usage`, `.../accounts`, `.../wallets`, `POST .../wallets/:libraryId/top-up` | `page`, `limit`, `channel`, `status`, `search` | Phase 6.2 |
| `support_tickets` | `GET` / `POST /api/v1/superadmin/support/tickets`, `PATCH .../:ticketId/transition` | `page`, `limit`, `status`, `priority`, `libraryId`, `assigneeId`, `search` | Phase 6.3 |
| `integrations_overview` | `GET /api/v1/superadmin/integrations/{summary,gateways,webhooks,webhooks/retries,api-keys,rate-limits,logs,entitlements,libraries}`, `POST`/`PUT`/`PATCH`/`DELETE` mutations + `api-guard-probe` | `page`, `limit`, `status`, `search` | Phase 7.1 |
| `data_overview` | `GET /api/v1/superadmin/data/overview/{metrics,rpo-rto-status,recent-activity,storage-breakdown}`, `POST .../{quick-backup,restore-drill}` | Dashboard telemetry + backup/restore-drill triggers | Phase 7.2 |
| `data_backup_operations` | `GET` / `POST /api/v1/superadmin/data/backup-operations/schedules`, `PATCH .../schedules/:id`, `.../toggle`, `POST .../full-platform-backup` | `page`, `limit`, `status`, `type`, `dateRange` | Phase 7.3 |
| `data_export_management` | `GET /api/v1/superadmin/data/exports/{overview,jobs,tenants,branches}`, `POST .../trigger`, `.../jobs/:id/cancel`, `GET .../jobs/:id/download` | `page`, `limit`, `status`, `scope`, `dateRange` | Phase 7.4 |
| `data_import_migration` | `GET /api/v1/superadmin/data/imports/{overview,batches,libraries,batches/:batchId/errors.csv}`, `POST .../{validate,commit,batches/:batchId/rollback}` | `page`, `limit`, `status`, `entityType`, `dateRange` | Phase 7.5 |
| `data_archive_retention` | `GET` / `PUT /api/v1/superadmin/data/retention/overview`, `GET` / `POST` / `PATCH .../rules`, `GET .../archive/records`, `POST .../{unarchive,legal-hold}` | `page`, `limit`, `entityType`, `status` | Phase 7.6 |
| `data_restore_operations` | `GET /api/v1/superadmin/data/restore-operations/{overview,snapshots,drills}`, `POST .../verify-checksum`, `.../sandbox-drill`, `.../restore` | `page`, `limit`, `status`, `dateRange` | Phase 7.7 |
| `security_overview` | `GET /api/v1/superadmin/security/overview`, `.../libraries`, `.../admins`, `POST .../isolation-probe`, `.../impersonation` | Tenant isolation & posture telemetry | Phase 7.8 |
| `security_active_sessions` | `GET /api/v1/superadmin/security/active-sessions`, `DELETE .../:sessionId`, `DELETE /api/v1/superadmin/security/active-sessions/revoke-all` | `page`, `limit`, `userId`, `libraryId`, `status`, `search` | Phase 7.9 |
| `security_ip_firewall` | `GET` / `POST /api/v1/superadmin/security/ip-firewall`, `DELETE .../:id` | `page`, `limit`, `type`, `scope`, `search` | Phase 7.10 |
| `security_login_security` | `GET` / `PUT /api/v1/superadmin/security/login-security`, `GET .../locked-accounts`, `POST .../:id/{unlock,recovery-link}` | Policy + locked-accounts actions | Phase 7.11 |
| `security_password_policy` | `GET` / `PUT /api/v1/superadmin/security/password-policy` | Complexity, rotation, breach checks | Phase 7.12 |
| `security_mfa` | `GET` / `PUT /api/v1/superadmin/security/mfa`, `GET .../recovery-codes`, `POST .../regenerate`, `GET .../enrollments`, `POST .../:id/test-auth` | `page`, `limit`, `search`, `role` | Phase 7.13 |
| `security_threats` | `GET /api/v1/superadmin/security/threats`, `POST .../:id/mitigate` | `page`, `limit`, `severity`, `status`, `dateRange` | Phase 7.14 |
| `security_audit_logs` | `GET /api/v1/superadmin/security/audit-logs` | `page`, `limit`, `action`, `resource`, `actorId`, `dateRange`, `search` | Phase 7.15 |
| `analytics_platform_reports` | `GET /api/v1/superadmin/analytics/platform-reports`, `POST .../export` | `dateRange`, `libraryId`, `branchId`, `plan`, `status`, `adminId` | Phase 8.1 |
| `analytics_billing_reports` | `GET /api/v1/superadmin/analytics/billing-reports`, `POST .../export` | `dateRange`, `libraryId`, `branchId`, `plan`, `paymentStatus` | Phase 8.2 |
| `analytics_usage_reports` | `GET /api/v1/superadmin/analytics/usage-reports/overview`, `POST .../export` | `dateRange`, `libraryId`, `branchId`, `plan`, `status` | Phase 8.3 |
| `analytics_security_reports` | `GET /api/v1/superadmin/analytics/security-reports/overview`, `POST .../export` | `dateRange`, `libraryId`, `branchId`, `status`, `adminId` | Phase 8.4 |
| `system_health_overview` | `GET /api/v1/superadmin/system/health-overview`, `POST .../diagnostics`, `POST .../actions` | `service`, `dateRange`, `format` | Phase 8.5 |
| `system_audit_logs` | `GET /api/v1/superadmin/system/audit-logs` | `page`, `limit`, `action`, `resource`, `actorId`, `dateRange`, `search` | Phase 8.6 |
