# Superadmin End-to-End Testing Flow (Phase-Wise Master Playbook)

> **Purpose:** Complete, dependency-ordered testing guide for **100% of Superadmin** (all **18 Domain Containers**, **41 Submodule UI Pages**, and **Backend APIs**) — usable by both **Human QA** and **Autonomous AI Agents**.
> **Base URLs:**
> - Frontend: `http://localhost:3000`
> - Backend API: `/api/v1/superadmin/...` (Auth: `/api/auth/login`)

---

## Pre-Flight Checklist (Before Phase 0)
- [ ] Backend & Frontend servers running (`http://localhost:3000` reachable).
- [ ] `MASTER_DB` has `superadmin` user + `roles` + `permissions` + `permission_role_assignments` seeded (including `superadmin.dashboard.overview.view`).
- [ ] All seeded feature data cleared (fresh baseline) if testing from scratch.

---

## Phase 0: Authentication & Empty Baseline Verification

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 0.1 | **Public Auth Sign In** | `http://localhost:3000/auth/login` | `POST /api/auth/login` | Sign in as `superadmin@library.com` with role `superadmin`. Verify `200 OK`, JWT stored, redirect to `/superadmin/superadmin_dashboard`. | [ ] |
| 0.2 | **Dashboard Baseline** | `http://localhost:3000/superadmin/superadmin_dashboard/dashboard_overview` | `GET /api/v1/superadmin/dashboard/overview` | Verify `200 OK` (no `403`). On fresh DB, KPIs show `0` / `₹0` and tables show empty states (`—` / no crash). | [ ] |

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

---

## Phase 1: Platform Settings & Feature Flags (Foundation)

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 1.1 | **General Settings** | `http://localhost:3000/superadmin/superadmin_settings/settings_general` | `GET` / `PUT /api/v1/superadmin/settings/general` | Update platform general/maintenance settings, save, and refresh page to confirm persistence. | [ ] |
| 1.1.1 | **General Settings - Comboboxes & Modals** | `http://localhost:3000/superadmin/superadmin_settings/settings_general` | `SearchableCombobox` + Modals | Test section filter pills, `Default Timezone` / `Language` / `Currency` / `GST State & Code` `SearchableCombobox`es, **Export Settings Modal**, and **Reset Defaults Confirm Modal**. | [ ] |
| 1.2 | **Library Configuration** | `http://localhost:3000/superadmin/superadmin_settings/settings_library_configuration` | `GET` / `PUT /api/v1/superadmin/settings/library-configuration`<br>`POST /api/v1/superadmin/settings/library-configuration/test-connection` | Update default timezone (`Asia/Kolkata`), currency (`INR`), late fee, UPI ID and save. Click **Test Connection** button and verify success toast (`200`/`201`). | [ ] |
| 1.3 | **Branding & White-Label** | `http://localhost:3000/superadmin/superadmin_settings/settings_branding` | `GET` / `PUT /api/v1/superadmin/settings/branding` | Edit library name, tagline, primary/accent hex colors, click **Save Branding**. Test **Upload Logo** file picker (PNG/JPG/SVG `<= 5MB`), live preview tabs (`All Views`, `Smart ID`), and **Reset** button. | [ ] |
| 1.4 | **Feature Flags** | `http://localhost:3000/superadmin/superadmin_features/features_overview` | `GET` / `POST` / `PATCH /api/v1/superadmin/features` | Toggle platform feature flags, switch category tabs, select Library/Branch in **Governance Scope Selector** (`SearchableCombobox`), and create/delete a **Tenant/Branch Override Modal** entry. | [ ] |

---

## Phase 2: SaaS Plans & Promotions (Required Before Libraries & Subscriptions)

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 2.1 | **Plans Pricing Catalog** | `http://localhost:3000/superadmin/superadmin_plans/plans_pricing_catalog` | `GET` / `POST /api/v1/superadmin/plans/catalog`<br>`PUT /api/v1/superadmin/plans/catalog/:id` | Create 2 SaaS plans (e.g., `Starter`, `Pro`) with monthly/half-yearly/yearly prices, branch & member limits. Edit one plan and verify `Plan "..." updated successfully` toast + persistence after reload. | [ ] |
| 2.2 | **Promotions & Coupons** | `http://localhost:3000/superadmin/superadmin_plans/plans_promotions` | `GET` / `POST /api/v1/superadmin/plans/promotions`<br>`PUT /api/v1/superadmin/plans/promotions/:id` | Create promo code (e.g., `WELCOME20`), set discount, expiry, max uses. Verify it appears in table and persists after reload. | [ ] |

---

## Phase 3: Libraries, Onboarding Wizard & Branches (Core Tenant Provisioning)

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 3.1 | **Libraries Directory** | `http://localhost:3000/superadmin/superadmin_libraries/libraries_overview` | `GET` / `POST /api/v1/superadmin/libraries/directory`<br>`PUT /api/v1/superadmin/libraries/directory/:id` | Create a new library (select Phase 2 plan & State/UT `SearchableCombobox`). Verify it appears in directory & persists on reload. Test status/settings update. | [ ] |
| 3.1.1 | **Libraries Filter - Plan Dropdown** | `http://localhost:3000/superadmin/superadmin_libraries/libraries_overview` | Client filter (`SuperadminLibrariesOverviewFilterBar.tsx`) | `SearchableCombobox`: search & filter by plan tiers (`Starter`, `Pro`, `Enterprise`). | [ ] |
| 3.1.2 | **Libraries Filter - Status Dropdown** | `http://localhost:3000/superadmin/superadmin_libraries/libraries_overview` | Client filter (`SuperadminLibrariesOverviewFilterBar.tsx`) | `SearchableCombobox`: search & filter by operating status (`Active`, `Maintenance`) + Reset button. | [ ] |
| 3.1.3 | **Libraries Row Modals & Impersonation** | `http://localhost:3000/superadmin/superadmin_libraries/libraries_overview` | `POST .../impersonate`, `PUT .../settings`, `POST .../branches` | Test **Branch Manager Modal / Add Branch Form**, **Manager Modules Modal**, and **Impersonate Library Modal** (reason + ticket ref). | [ ] |
| 3.2 | **Onboarding Setup Wizard** | `http://localhost:3000/superadmin/superadmin_libraries/libraries_onboarding_setup` | `GET /api/v1/superadmin/libraries/onboarding/state`<br>`POST /api/v1/superadmin/libraries/onboarding/save` | Complete Steps 1–4 (Branch Details, Shifts, Seats, Plans) and click **Launch Library Setup** on Step 5; also test **Skip Setup Modal** (`?libraryId=<uuid>`). | [ ] |
| 3.3 | **Library Profile Config** | `http://localhost:3000/superadmin/superadmin_libraries/libraries_profile_configuration` | `GET` / `PUT /api/v1/superadmin/libraries/profile-configuration` | View and update library-level profile configuration. | [ ] |
| 3.4 | **Branches Overview** | `http://localhost:3000/superadmin/superadmin_branches/branches_overview` | `GET` / `POST /api/v1/superadmin/branches`<br>`PATCH /api/v1/superadmin/branches/:id` | Select the created library in dropdown, create a branch, then open **Edit Modal** (`branch.code` stays read-only) and update branch details. | [ ] |
| 3.4.1 | **Branch Create - Library Dropdown** | `http://localhost:3000/superadmin/superadmin_branches/branches_overview` | `GET /api/v1/superadmin/libraries` | `SearchableCombobox`: search by library name, verify quota display (`currentBranchCount` / `maxBranchesAllowed`). | [ ] |
| 3.4.2 | **Branch Create - State/UT Dropdown** | `http://localhost:3000/superadmin/superadmin_branches/branches_overview` | `POST /api/v1/superadmin/branches` (`state` enum) | `SearchableCombobox`: 36 Indian States & UTs, search by name (e.g., `"Mah"` → `Maharashtra`), verify backend persists `state`. | [ ] |
| 3.4.3 | **Branch Edit - State/UT Dropdown** | `http://localhost:3000/superadmin/superadmin_branches/branches_overview` | `PATCH /api/v1/superadmin/branches/:id` (`state` enum) | `SearchableCombobox`: 36 Indian States & UTs + legacy state fallback option if existing row is non-canonical. | [ ] |
| 3.4.4 | **Branch Operations Modals** | `http://localhost:3000/superadmin/superadmin_branches/branches_overview` | `POST .../transfer-manager`, `POST .../close`, `PATCH .../status` | Test **Details Modal**, **Activity Modal**, **Reports Modal**, **Transfer Manager Modal**, **Suspend Modal**, and **Close Safety Modal** (confirm no `toLocaleString` crash). | [ ] |

---

## Phase 4: Users, Library Admins & RBAC Permissions

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 4.1 | **Users Directory** | `http://localhost:3000/superadmin/superadmin_users/users_directory` | `GET` / `POST /api/v1/superadmin/users/directory`<br>`PATCH /api/v1/superadmin/users/directory/:id`<br>`PATCH .../status`, `POST .../whatsapp-dispatch` | Create a Library Admin/Manager user, edit details, toggle `Active` ↔ `Suspended`, test search/filters, export CSV/Excel, and WhatsApp dispatch. | [ ] |
| 4.1.1 | **Users Create - Library Dropdown** | `http://localhost:3000/superadmin/superadmin_users/users_directory` | `GET /api/v1/superadmin/libraries/directory?search=...` | `SearchableCombobox`: server-side search debounced 300ms (`200 OK`), filters by name/code/city, assigns `libraryId`. | [ ] |
| 4.1.2 | **Admin Temp Password -> First Login Reset** | `/superadmin/superadmin_users/users_directory` → `/auth/login` → `/admin/admin_settings/settings_profile` | `POST /api/v1/superadmin/users/directory` → `POST /api/auth/login` → `PATCH /api/v1/admin/settings/profile/password` | Superadmin creates Admin with temporary password + mandatory `libraryId` (`201`) → Admin signs in (`mustChangePassword: true`) → redirected to force password reset → updates password (`200`). | [ ] |
| 4.2 | **Roles & Permissions** | `http://localhost:3000/superadmin/superadmin_users/users_roles_permissions` | `GET` / `PUT /api/v1/superadmin/users/roles-permissions` | Inspect role-permission matrix, test **Create Role Modal** (`Clone Base Permissions From` `SearchableCombobox`), **Role Permission Editor Modal**, and **User Security Controls Tab & Audit Modal**. | [ ] |

---

## Phase 5: Subscriptions, Billing & Usage/Quotas

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 5.1 | **Subscriptions Overview** | `http://localhost:3000/superadmin/superadmin_subscriptions/subscriptions_overview` | `GET` / `POST /api/v1/superadmin/subscriptions` | Create subscription linking Library + Plan; test subscription actions and history modal. | [ ] |
| 5.2 | **Active Subscribers** | `http://localhost:3000/superadmin/superadmin_subscriptions/subscriptions_active_subscribers` | `GET /api/v1/superadmin/subscriptions/active-subscribers` | Confirm newly created active subscriber appears with plan & renewal info; test **Bulk WhatsApp Modal**. | [ ] |
| 5.3 | **Billing & Invoices** | `http://localhost:3000/superadmin/superadmin_billing/billing_invoices` | `GET /api/v1/superadmin/billing/invoices` | Verify invoices list, status filters, minor-unit INR formatting, **Invoice Detail Modal**, **Credit Note Modal**, and **Payment Failure Rules Modal**. | [ ] |
| 5.3.1 | **Invoice Create - Tenant/Library Dropdown** | `http://localhost:3000/superadmin/superadmin_billing/billing_invoices` | `POST /api/v1/superadmin/billing/invoices` | `SearchableCombobox`: search canonical library tenants by name/city + select `Other / Custom Library...` option. | [ ] |
| 5.4 | **Usage Overview** | `http://localhost:3000/superadmin/superadmin_usage/usage_overview` | `GET /api/v1/superadmin/usage/overview` | Verify storage, SMS/WhatsApp, and branch/member usage metrics load cleanly; open **Usage Detail Drawer**. | [ ] |
| 5.5 | **Usage Quota Requests** | `http://localhost:3000/superadmin/superadmin_usage/usage_quota_requests` | `GET` / `POST` / `PATCH /api/v1/superadmin/usage/quota-requests` | Test quota increase request listing and **Approve** / **Reject** confirmation modals. | [ ] |

---

## Phase 6: Communication & Support

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 6.1 | **Platform Notices** | `http://localhost:3000/superadmin/superadmin_communication/communication_notices` | `GET` / `POST /api/v1/superadmin/communication/notices`<br>`PATCH` / `DELETE /:id`, `POST /:id/broadcast` | Create notice → Edit notice → Open Broadcast modal (test **Share via WhatsApp Web (Free)** AND **Broadcast**) → Delete notice. | [ ] |
| 6.2 | **Notification Center** | `http://localhost:3000/superadmin/superadmin_communication/communication_notification_center` | `GET /api/v1/superadmin/communication/notifications` | Verify notification feed/tabs, **Compose Modal**, **Template Modal**, **Detail Modal**, and **Tenant Wallet View** (top-up selector). | [ ] |
| 6.3 | **Support Tickets** | `http://localhost:3000/superadmin/superadmin_support/support_tickets` | `GET` / `POST /api/v1/superadmin/support/tickets`<br>`PATCH /:ticketId/transition` | Create support ticket, open **Detail Panel & Tabs**, change **Assignee** (`SearchableCombobox`), test **Grant Access Modal**, and transition status (`OPEN` → `IN_PROGRESS` → `RESOLVED`). | [ ] |

---

## Phase 7: Integrations, Data Operations & Security Suite

### 7A. Integrations & Data Operations
| Step | Submodule / Screen | Frontend URL | What to Test | Status |
|---|---|---|---|---|
| 7.1 | **Integrations Overview** | `http://localhost:3000/superadmin/superadmin_integrations/integrations_overview` | Provider cards, **Gateway Config Modal**, **API Key Generate & Secret Modals**, **Webhook Create Modal**, **API Guard Simulator Modal**, **Rate Limit Form**, Entitlements & Logs panels | [ ] |
| 7.2 | **Data Overview** | `http://localhost:3000/superadmin/superadmin_data/data_overview` | Overall backup/export/retention summary + **Quick Backup Modal** | [ ] |
| 7.3 | **Backup Operations** | `http://localhost:3000/superadmin/superadmin_data/data_backup_operations` | Trigger/inspect **Full Backup Modal** and **Backup Schedule Modal** | [ ] |
| 7.4 | **Export Management** | `http://localhost:3000/superadmin/superadmin_data/data_export_management` | Async tenant/branch data export (`202 Accepted`), **Tenant & Branch Export Cards** (`SearchableCombobox`), **Export Modal**, and Job Queue table | [ ] |
| 7.5 | **Import & Migration** | `http://localhost:3000/superadmin/superadmin_data/data_import_migration` | Bulk import **Upload Wizard**, Validation Card, and Migration History table | [ ] |
| 7.6 | **Archive & Retention** | `http://localhost:3000/superadmin/superadmin_data/data_archive_retention` | Retention policies, **Rule Modal**, & archive catalog | [ ] |
| 7.7 | **Restore Operations** | `http://localhost:3000/superadmin/superadmin_data/data_restore_operations` | **Sandbox Drill Card**, **Restore Modal**, & snapshot confirmation checks | [ ] |

### 7B. Security Suite
| Step | Submodule / Screen | Frontend URL | What to Test | Status |
|---|---|---|---|---|
| 7.8 | **Security Overview** | `http://localhost:3000/superadmin/superadmin_security/security_overview` | Security posture KPIs & threat summary | [ ] |
| 7.9 | **Active Sessions** | `http://localhost:3000/superadmin/superadmin_security/security_active_sessions` | Verify live sessions, **Force Logout**, and **Terminate All Sessions** (`DELETE`/revoke) | [ ] |
| 7.10 | **IP Firewall** | `http://localhost:3000/superadmin/superadmin_security/security_ip_firewall` | Enter IP/CIDR, click **Block IP**, verify newly added rule renders in table | [ ] |
| 7.11 | **Login Security** | `http://localhost:3000/superadmin/superadmin_security/security_login_security` | Lockout window, max attempts policy update | [ ] |
| 7.12 | **Password Policy** | `http://localhost:3000/superadmin/superadmin_security/security_password_policy` | Min length, complexity & rotation policy update | [ ] |
| 7.13 | **MFA Settings** | `http://localhost:3000/superadmin/superadmin_security/security_mfa` | Platform MFA enforcement toggle, accounts table, and **MFA Recovery Modal** | [ ] |
| 7.14 | **Threats** | `http://localhost:3000/superadmin/superadmin_security/security_threats` | Threat feed & mitigation actions | [ ] |
| 7.15 | **Security Audit Logs** | `http://localhost:3000/superadmin/superadmin_security/security_audit_logs` | Security-specific audit trail & filters | [ ] |

---

## Phase 8: Analytics, System Health & Final Dashboard Verification

| Step | Submodule / Screen | Frontend URL | What to Test | Status |
|---|---|---|---|---|
| 8.1 | **Platform Reports** | `http://localhost:3000/superadmin/superadmin_analytics/analytics_platform_reports` | Library growth, active/suspended metrics & charts | [ ] |
| 8.1.1 | **Platform Reports - Filter Bar & Modals** | `http://localhost:3000/superadmin/superadmin_analytics/analytics_platform_reports` | `SearchableCombobox` for Library, Branch, Admin filters + Plan/Status/Date controls + **Export Modal** | [ ] |
| 8.2 | **Billing Reports** | `http://localhost:3000/superadmin/superadmin_analytics/analytics_billing_reports` | MRR, revenue & invoice analytics + **Detail Modal** | [ ] |
| 8.2.1 | **Billing Reports - Filter Bar & Modals** | `http://localhost:3000/superadmin/superadmin_analytics/analytics_billing_reports` | `SearchableCombobox` for Library, Branch, Admin filters + Plan/Status/Date controls + **Export Modal** | [ ] |
| 8.3 | **Usage Reports** | `http://localhost:3000/superadmin/superadmin_analytics/analytics_usage_reports` | Storage, SMS/WhatsApp & API consumption charts + **Detail Modal** | [ ] |
| 8.3.1 | **Usage Reports - Filter Bar & Modals** | `http://localhost:3000/superadmin/superadmin_analytics/analytics_usage_reports` | `SearchableCombobox` for Library, Branch, Admin filters + Plan/Status/Date controls + **Export Modal** | [ ] |
| 8.4 | **Security Reports** | `http://localhost:3000/superadmin/superadmin_analytics/analytics_security_reports` | Failed logins, blocked IPs & session analytics + **Detail Modal** | [ ] |
| 8.4.1 | **Security Reports - Filter Bar & Modals** | `http://localhost:3000/superadmin/superadmin_analytics/analytics_security_reports` | `SearchableCombobox` for Library, Branch, Admin filters + Plan/Status/Date controls + **Export Modal** | [ ] |
| 8.5 | **System Health** | `http://localhost:3000/superadmin/superadmin_system/system_health_overview` | DB, Redis, API latency, **Diagnostics Modal**, **Inspect Modal**, **Restart Microservice Modal**, **Export Modal**, and Releases/Maintenance controls | [ ] |
| 8.6 | **System Audit Logs** | `http://localhost:3000/superadmin/superadmin_system/system_audit_logs` | Verify all actions performed in Phases 1–7 appear in immutable audit logs; open **Audit Detail Drawer** | [ ] |
| 8.7 | **Final Dashboard Check** | `http://localhost:3000/superadmin/superadmin_dashboard/dashboard_overview` | Verify all KPIs (Libraries, Branches, Admins, Active Subscriptions, MRR, Open Tickets) match created test data | [ ] |

---

## Complete Coverage Ledger
- **Frontend Leaf Pages Covered:** `41 / 41` (100% of `src/app/frontend_superadmin/*/*/page.tsx` + `/auth/login`).
- **Domain Root Redirects (`18` domains + `superadmin_navigation`):** Automatically tested whenever navigating to `/superadmin/{domain}` (redirects to primary submodule).
- **Backend-Only Supporting Modules** (tested via API/integration or Phase 5–7 screens): `superadmin-accounting`, `superadmin-api-access`, `superadmin-api-rate-limits`, `superadmin-integration-entitlements`, `superadmin-messaging-wallets`, `superadmin-webhooks`, `superadmin-webhook-deliveries`.

---

## Backend Search & Filter API Verification Matrix

| Domain | Endpoint | Supported Query Params | Phase |
|---|---|---|---|
| Libraries Directory | `GET /api/v1/superadmin/libraries/directory` | `page`, `limit`, `search` | Phase 0.5 / 3.1 / 4.1 |
| Libraries Plans View | `GET /api/v1/superadmin/libraries` | `page`, `limit`, `search`, `plan`, `status` | Phase 3.1 |
| Branches Overview | `GET /api/v1/superadmin/branches` | `page`, `limit`, `libraryId`, `status`, `search`, `sortBy`, `sortOrder` | Phase 3.4 |
| Users Directory | `GET /api/v1/superadmin/users/directory` | `search` | Phase 4.1 |
| Plans Pricing Catalog | `GET /api/v1/superadmin/plans/catalog` | Pagination / catalog listing | Phase 2.1 |
| Subscriptions Overview | `GET /api/v1/superadmin/subscriptions` | Pagination / subscription listing | Phase 5.1 |
| Billing Invoices | `GET /api/v1/superadmin/billing/invoices` | Invoice listing & status filters | Phase 5.3 |
| Analytics Reports | `GET /api/v1/superadmin/analytics/*` | `dateRange`, `libraryId`, `branchId`, `plan`, `status`, `adminId`, `paymentStatus` | Phase 8.1–8.4 |
