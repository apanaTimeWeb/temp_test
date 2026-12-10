# UI Test Report — Library OS (Super Admin)

- **URL:** http://localhost:3000
- **Login:** /auth/login (Super Admin role, prefilled data)
- **Tester:** Buffy (browser agent)
- **Started:** 2026-12-10
- **Last updated:** 2026-12-10

---

## 1. Checkpoint (read this first)

| Field | Value |
|---|---|
| Status | IN PROGRESS |
| Current module | 02 Library Account Management |
| Current page | /superadmin/superadmin_libraries/libraries_overview |
| Last finished step | Module 01 (Dashboard) done. Libraries Overview: search/filters/export/actions still to test |
| Next step | Finish libraries_overview (plan + status filters, CSV/Excel/Print, row action buttons, Create New Library Account). Then libraries_profile_configuration |
| Modules done | 01 Dashboard |
| Failed checks found | 4 (F-01 to F-04), see section 3 |

**How to resume:** open http://localhost:3000/auth/login, click "Sign In" (data is prefilled),
then continue from the "Next step" above. Sidebar map is in section 4.

---

## 2. Sidebar map (Super Admin)

16 modules, tested one by one in this order.

1. Dashboard Overview — /superadmin/superadmin_dashboard/dashboard_overview
2. Library Account Management
   - All Library Accounts — /superadmin/superadmin_libraries/libraries_overview
   - Profile & Configuration — /superadmin/superadmin_libraries/libraries_profile_configuration
   - Onboarding & Admin Setup — /superadmin/superadmin_libraries/libraries_onboarding_setup
3. Branch Management — /superadmin/superadmin_branches/branches_overview
4. Admin & User Management
   - Admin Users Directory — /superadmin/superadmin_users/users_directory
   - Roles & Permissions Matrix — /superadmin/superadmin_users/users_roles_permissions
5. Plans & Subscription
   - Pricing Plans Catalog — /superadmin/superadmin_plans/plans_pricing_catalog
   - Promotions & Coupons — /superadmin/superadmin_plans/plans_promotions
   - Active Subscriptions — /superadmin/superadmin_subscriptions/subscriptions_overview
   - Subscribers Registry — /superadmin/superadmin_subscriptions/subscriptions_active_subscribers
6. Billing & Payments — /superadmin/superadmin_billing/billing_invoices (tabs: invoices, transactions, reports)
7. Feature & Module Control — /superadmin/superadmin_features/features_overview
8. Usage & Limit Monitoring
   - Usage Overview & Quotas — /superadmin/superadmin_usage/usage_overview
   - Branch & Quota Requests — /superadmin/superadmin_usage/usage_quota_requests
9. Security & Audit Logs
   - Security Dashboard — /superadmin/superadmin_security/security_overview
   - Suspicious Activities & Threats — /superadmin/superadmin_security/security_threats
   - IP Firewall & Access Rules — /superadmin/superadmin_security/security_ip_firewall
   - Active User Sessions — /superadmin/superadmin_security/security_active_sessions
   - Login Security & MFA — /superadmin/superadmin_security/security_login_security
   - Platform Audit Trail — /superadmin/superadmin_security/security_audit_logs
10. Reports & Analytics
    - Platform Reports — /superadmin/superadmin_analytics/analytics_platform_reports
    - Billing & Financial Reports — /superadmin/superadmin_analytics/analytics_billing_reports
    - Usage Reports — /superadmin/superadmin_analytics/analytics_usage_reports
    - Security Reports — /superadmin/superadmin_analytics/analytics_security_reports
11. Support & Ticket Management — /superadmin/superadmin_support/support_tickets
12. Notification Management
    - Notification Center & Logs — /superadmin/superadmin_communication/communication_notification_center
    - Platform Notices — /superadmin/superadmin_communication/communication_notices
13. Integration & API Management — /superadmin/superadmin_integrations/integrations_overview (tabs: gateways, webhooks, api-keys, logs, entitlements)
14. Data, Backup & Disaster Recovery
    - Disaster Recovery Cockpit — /superadmin/superadmin_data/data_overview
    - Backup Schedules & Policies — /superadmin/superadmin_data/data_backup_operations
    - Restore & Sandbox Drills — /superadmin/superadmin_data/data_restore_operations
    - Tenant & Branch Exports — /superadmin/superadmin_data/data_export_management
    - Data Import & Migration — /superadmin/superadmin_data/data_import_migration
    - Archive & Retention Rules — /superadmin/superadmin_data/data_archive_retention
15. System Health & Monitoring — /superadmin/superadmin_system/system_health_overview (tabs: server, database, queues, security, releases)
16. Global Settings
    - Platform Rules & Defaults — /superadmin/superadmin_settings/settings_general
    - GST & Legal Tax Configuration — /superadmin/superadmin_settings/settings_general?section=gst_tax
    - Platform Branding & White-label — /superadmin/superadmin_settings/settings_branding
    - Library Configuration Defaults — /superadmin/superadmin_settings/settings_library_configuration

---

## 3. Failures found

Format: ID | URL | Element | What I did | What happened | Expected | Severity

| ID | URL | Element | Steps | Actual | Expected | Severity |
|---|---|---|---|---|---|---|
| F-01 | /superadmin/superadmin_libraries/libraries_overview | Search box "Search by library name, owner, city, code..." | Type any text that matches no library (e.g. `zzzzzz`) | Page crashes: "This feature could not be displayed — The page encountered an unexpected rendering error. Retry this route." Console: `TypeError: Cannot read properties of undefined (reading 'toLowerCase')` in `SuperadminLibrariesOverviewPageClient.tsx` | Show the empty state / "no matching libraries" | **High (crash)** |
| F-02 | same page | Root cause of F-01 | Code: `SuperadminLibrariesOverviewPageClient.tsx:146-148` | Filter does `lib.owner.toLowerCase()`, `lib.location.toLowerCase()`, `lib.plan.toLowerCase()`, `lib.status.toLowerCase()` with no null check. The seeded library "DS Demo Study Library" has no owner and no location (both cells are empty), so the owner/location check throws as soon as the name does not match | Use optional chaining, e.g. `(lib.owner ?? '').toLowerCase()` | **High (crash)** |
| F-03 | /superadmin/superadmin_dashboard | Filter pill "Custom Date" | Click "Custom Date" | Button becomes active (indigo) but no date inputs, popover or dialog appear. `SuperadminDashboardOverviewFiltersBar.tsx` only sets `timeRange: 'custom'` and has no date pickers | Show from/to date fields to pick a custom range | **Medium** |
| F-04 | /superadmin/superadmin_dashboard | KPI cards "TOTAL ADMINS" and "TOTAL MANAGERS / STAFF" | Click the card | Goes to /superadmin/superadmin_users/users_roles_permissions | Go to the user list: /superadmin/superadmin_users/users_directory | **Low** |
| F-05 | /superadmin/superadmin_libraries/libraries_overview | Status badge in the table row | Open the row action "View" | Row badge says **Maintenance** but the details panel says **ACTIVE (Active)** for the same library. Code compares `p.data?.status === 'Active'` (case sensitive), the backend sends `ACTIVE` | Show the real status, compare case-insensitively (`status?.toLowerCase() === 'active'`) | **Medium** |
| F-06 | same page | Filter dropdown "Filter by operating status" → "Under Maintenance" | Select "Under Maintenance" | Table shows "No rows available. 0 rows" although the only row shows badge Maintenance | Row must stay visible (or the badge must be fixed per F-05) | **Medium** |
| F-07 | same page | Filter dropdown "Filter by plan" | Options are Enterprise Plan / Pro Plan / Starter Plan, the live library has plan `BASIC` | No option can ever match the live data, so any plan selection hides all rows | Use the real plan values from the backend, or map them | **Medium** |
| F-08 | same page | Row action button "Send WhatsApp" | aria-label reads "Send WhatsApp to undefined" | Owner is empty for this library, so the name is undefined | Use the library name as fallback | **Low** |
| F-09 | same page | All modals/panels (View, Edit, Manage Branches, Configure Modules, Create wizard) | Press Escape | Dialog stays open. Stacked dialogs also stay open. Only "Close" / "×" work | Escape must close the top dialog | **Medium** |
| F-10 | /superadmin/superadmin_libraries/libraries_onboarding_setup | API calls on load and on save | Open the page | `GET /api/v1/superadmin/libraries/onboarding/00000000-0000-4000-8000-000000000000` → **500**, `POST /api/v1/superadmin/libraries/onboarding/save` → **500**. Error toast "Request failed with status 500" shows | Page must load and save without 500 | **High** |
| F-11 | same page | Error toast over the footer | Click "Next Step" while the toast shows | The toast `<li>` is on top of the button (`document.elementFromPoint`), so the click hits the toast and nothing happens | Toast must not block clicks (`pointer-events: none` on the container) | **Medium** |
| F-12 | same page | "Next Step" submit button | Real mouse click on "Next Step" did not advance the wizard in 3 tries (step 1 fields filled). `form.requestSubmit()` did advance | Confirm the overlay/toast issue, or add an onClick fallback | **Medium (needs confirm)** |
| F-13 | same page | Step 1 form | Click "Next Step" with empty Library Name / Address / City | Nothing happens, no error text, no red border, no `aria-invalid` | Show the zod error under each field | **Medium** |

---

## 4. Test log (module by module)

### 0. Login (/auth/login)
- [x] Page loads, form prefilled with superadmin@library.com
- [x] Sign In works, goes to /superadmin/superadmin_dashboard
- Note: first click did nothing, second click on the submit button logged in. Watch this.

### 1. Dashboard Overview — DONE
URL: /superadmin/superadmin_dashboard
- [x] Page loads, 12 KPI cards render with values
- [x] Time range pills: Today / 7 Days / 30 Days / This Month change the active state. "7 Days" also showed "Reset Filters" and data refetched
- [x] Reset Filters: clears all 4 dropdowns back to "all" and hides itself
- [x] Dropdowns Account (5 libs), Branch (5), Plan Tier (3), Account Status (3) open and change state
- [ ] Filter values do not change the KPI numbers (data set has 1 lib), could not judge
- [x] "Custom Date" sets active state but shows no date picker — **FAIL F-03**
- [x] 12 KPI card links exist and point to the right module pages (2 point to roles page — F-04)
- [x] Critical Alerts: tabs All(7) / Payment Failures(0) / Expiring(0) / Failed Logins(7) / Job Failures(0) filter the cards correctly
- [ ] Alert header count stays "7 Action Items" on every tab (it is the total, not the filtered count) — minor, not filed
- [x] Recent Library Accounts table: "Filter rows" search shows "No rows match the current filters" and restores on clear; sort toggles ascending/descending
- [x] Refresh button fires GET /api/v1/superadmin/dashboard/overview (200)
- [x] "View Audit Logs" link opens /superadmin/superadmin_system/system_audit_logs
- [x] Command palette (Ctrl K) opens, has search input, closes on Esc
- [x] Notifications bell opens PLATFORM ALERTS panel, "Mark read" clears badge (label changes to "System notifications", shows "All caught up")
- [x] Account menu opens: My Profile / Log out
- [x] Theme toggle switches dark <-> light, label changes
- [x] Sidebar Collapse/Expand works
- Note: navigation in dev is slow (3-5 s per page, Fast Refresh rebuilds).

### 2. Library Account Management

#### 2.1 All Library Accounts — /superadmin/superadmin_libraries/libraries_overview
- [x] Page loads, 1 library row (DS Demo Study Library), pagination, search, 2 filters, CSV/Excel/Print
- [ ] Search with no match crashes the page — **FAIL F-01 / F-02**
- [x] Plan filter and Status filter change, but both hide the only row — **FAIL F-05/F-06/F-07**
- [x] Row action buttons (9): View opens Facility Details panel, Edit opens the same panel in edit mode
- [x] Edit form validation works: empty owner/email shows "Enter the owner name." and "Enter a valid email address.", dialog stays open
- [x] Valid save shows toast "…updated. Your server data was not changed." (preview mode)
- [x] Manage Branches opens branch modal (Add Branch, Turn Admin Panel OFF, Close)
- [x] Configure Manager Modules opens module permission modal (9 / 10 active, closes with its close button)
- [x] Toggle status opens a confirm dialog (status did not change while unconfirmed)
- [x] Create New Library Account wizard opens, Section A form, "Auto-Generate" fills code NEW-1204, Continue stays disabled until required fields are filled (good)
- [!] Escape does not close any of these dialogs — **FAIL F-09**
- [!] CSV / Excel buttons clicked, no error in console; could not confirm the downloaded file (browser download)
- [ ] Print button not tested (opens a print dialog)
- [ ] Impersonate / Duplicate / Turn Admin Panel OFF not tested
- [!] Create wizard inputs have no name/id, only placeholders (autofill and a11y weak)

#### 2.2 Profile & Configuration — not tested yet
#### 2.3 Onboarding & Admin Setup — not tested yet
