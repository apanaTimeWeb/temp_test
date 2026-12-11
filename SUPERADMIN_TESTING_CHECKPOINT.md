# Superadmin E2E Testing Checkpoint

- **Frontend:** `http://localhost:3000` (`next dev`)
- **Backend:** `http://127.0.0.1:4000` (`npm run start:plans-host`)
- **Account:** `superadmin@library.com` / `Password@123` (`SUPERADMIN`)
- **Overall Status:** `ALL PHASES (0–8) PASS`

| Phase | Scope | Status | Notes & Fixes Verified |
| :--- | :--- | :--- | :--- |
| **Phase 0** | Auth & Baseline Dashboard | `PASS` | `POST /api/auth/login` 200 OK; `GET /api/v1/superadmin/dashboard/overview` 200 OK |
| **Phase 1** | Settings & Feature Matrix | `PASS` | Fixed `POST /api/v1/superadmin/settings/library-configuration/test-connection` bare response -> `ApiSuccess` + `@HttpCode(HttpStatus.OK)` (200 OK) |
| **Phase 2** | Plans & Promotions | `PASS` | `POST /api/v1/superadmin/plans/catalog` (201), `POST /api/v1/superadmin/plans/promotions` (201), both persisted on reload |
| **Phase 3** | Libraries, Onboarding, Profile & Branches | `PASS` | Fixed `useSuperadminLibrariesOverview` + `SuperadminLibrariesOverviewPageClient` (`POST /api/v1/superadmin/libraries/directory` 201); fixed `branches_overview` `managerPhone` default & async `createBranch` error handling (`PATCH /api/v1/superadmin/branches/:id` 200 OK) |
| **Phase 4** | Users Directory & Roles/Permissions | `PASS` | `POST /api/v1/superadmin/users/directory` (201), `GET /api/v1/superadmin/users/roles-permissions` (200) |
| **Phase 5** | Subscriptions, Billing & Usage | `PASS` | Fixed `SuperadminUsageModule` import order (`UsageQuotaRequestsModule` before `UsageOverviewModule`) so `GET /api/v1/superadmin/usage/quota-requests` returns 200 OK instead of 404 |
| **Phase 6** | Communication Notices, Notification Center & Support | `PASS` | Fixed `SuperadminCommunicationNoticesModals` `<p><div>` hydration warning; seeded missing `superadmin.communication.notices.update` & `superadmin.communication.notices.delete` permissions in DB; verified `POST /notices` (201), `POST /notices/:id/broadcast` (201), `Share via WhatsApp Web (Free)` button, `DELETE /notices/:id` (200), `communication_notification_center` (200), `support_tickets` (200) |
| **Phase 7** | Integrations, Data & Security (15 pages) | `PASS` | Fixed missing `@Get('retention/rules')` in `SuperadminDataArchivalRetentionPolicyQueryController` (`GET /api/v1/superadmin/data/retention/rules` 200 OK); all `integrations`, `data_*`, and `security_*` pages 200 OK |
| **Phase 8** | Analytics, System Health & Final Dashboard | `PASS` | All 4 `analytics_*` pages, `system_audit_logs`, `system_health_overview`, and `dashboard_overview` 200 OK |
