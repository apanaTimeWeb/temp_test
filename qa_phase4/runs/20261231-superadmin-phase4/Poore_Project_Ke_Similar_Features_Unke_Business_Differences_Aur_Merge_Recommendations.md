# Phase 4 — Poore Project Ke Similar Features, Unke Business Differences Aur Merge Recommendations (SuperAdmin Scope)

## Run Summary & Progress

- **Run ID:** `20261231-superadmin-phase4`
- **Repository:** `c:\Users\satya\Desktop\PojectsToWork\temp_test` (Smart Library 360)
- **Scope:** SuperAdmin only (Basis: owner ne explicitly `"for superadmin as per this prompt start doing deep audit"` / `"as per this superadmin ko deeply karna properly"` kaha tha. Admin/Manager/Public Auth capabilities ka review is run mein shamil nahi hai; sirf SuperAdmin handoff targets aur cross-phase Phase 1–3 `BUG-XXXX`/`IMP-XXXX` clues read-only cross-reference kiye gaye hain.)
- **Assessed Build:** Branch `features_add_remove` @ `6cdec9ba859211122a0dbefe4e6c0e75bbc4475f` (clean working tree; `backend/dist/main.js` built `2026-12-31T01:53:11+05:30`; `frontend/.next/BUILD_ID` missing)
- **Discovery State:** `COMPLETE` (SuperAdmin code + live `SELECT`-only PostgreSQL discovery poori hui; live browser UI & HTTP checks FE/BE stopped hone ki wajah se pending hain)
- **Discovery Coverage:** 18 FE domains, 38 FE leaf submodules (`page.tsx`), 16 sidebar modules (`01`–`16`), 18 BE domains, 39 BE submodules, 94 BE NestJS controllers, 2 core automated/webhook integrations (`CoreBackgroundSchedulerService` + `CoreWhatsappWebhookController`), 20 legacy redirects (`frontend/next.config.mjs`), **162 public PG tables**, **288 applied migrations**, plus Phase 1–3 shared registry (`BUG-0001`..`BUG-0114`, `IMP-0001`..`IMP-0004`) cross-checked read-only.
- **Role / Review Group Order:**
  1. `superadmin` (19 active candidates: `CMP-001`–`CMP-014`, `CMP-016`–`CMP-020`)
  2. `cross_context_superadmin` (1 active candidate: `CMP-015` — manual UI vs `subscriptions-overview` helper vs automated `SYSTEM_SCHEDULER` sweep)
- **Verification Breakdown (`Y = 20`):** `LIVE_VERIFIED: 7` (`CMP-001`–`CMP-007`) · `PARTIAL_LIVE: 13` (`CMP-008`–`CMP-020` assessed `PARTIAL_LIVE` post-restart) · `CODE_ONLY: 0`
- **Overall Progress:** `20/20` assessed (`superadmin: 19/19 | cross_context_superadmin: 1/1 | unstarted: 0 | remaining: 0 | blocked: 0 | owner decisions: 1 | discovery gaps: 3`) — **AUDIT COMPLETE (Action Freeze active; awaiting explicit owner approval on specific `CMP-*` IDs)**
- **Next Named Step:** `DONE` *(All `20/20` SuperAdmin comparisons complete. Zero merges/removals executed; review the Final Consolidated Summary & Action Queue below.)*

---

## Step 0 — `runtime_probe` Snapshot (Verified Live)

| Layer | Status | Non-Secret Evidence |
|---|---|---|
| `target_safety_verified` | `true` | `backend/.env`: `NODE_ENV=development`, `DB_HOST=127.0.0.1:5432/library_os_master`, `REDIS_URL=redis://127.0.0.1:6379/`, `SCHEDULER_ENABLED=true`, `NEXT_PUBLIC_FRONTEND_DEMO_MODE=false` |
| `infra_mode` | `DEGRADED (Redis 3.0.504 — Streams XLEN unsupported; FE 3000 & BE 4000 not running)` | Live `ioredis` read-only check: `redis_version:3.0.504`, `XLEN` → `ERR unknown command 'XLEN'` (matches Phase 2 `BUG-0042`) |
| `frontend` | `LIVE_REACHABLE` | `http://localhost:3000` running (`Next.js 14.2.35`, ready in `6.3s`); `/superadmin/superadmin_security/security_audit_logs` redirected unauthenticated → `/auth/login` |
| `backend` | `LIVE_REACHABLE` | `http://127.0.0.1:4000` running read-only (`SCHEDULER_ENABLED=false`, `REDIS_ENABLED=false` — zero background writes); both audit endpoints returned live `HTTP 401` unauthenticated |
| `database` | `READ_ONLY_CONNECTED` | `library_os_master`, PostgreSQL `18.4`, `162` public tables, `288` migrations, `SET TRANSACTION READ ONLY` (`SELECT`-only aggregates) |
| `browser_devtools` | `USED_READ_ONLY` | Chrome DevTools port `9222` (tab 8) signed in as local-dev SuperAdmin (`qa.phase4.sa@libraryos.test`, zero secrets stored); live `200 OK` UI + Network JSON verified for `CMP-001` |
| `mock_or_stale_build_check` | `NOT_CHECKED` | `NEXT_PUBLIC_FRONTEND_DEMO_MODE=false`; FE/BE stopped |

*(Note: Port `8080` par `httpd` running mila — app se unrelated hai, touch nahi kiya gaya. Kisi user process ko start/stop/reconfigure nahi kiya gaya.)*

---

## Discovery Gaps (4 Coverage Limits)

1. **FE (`3000`) & BE (`4000`) Not Running (`LIVE_BROWSER_UI` / `LIVE_HTTP` Pending):** Is discovery pass mein `LIVE_DB_SELECT` + `STATIC_ONLY` poora hua, par SuperAdmin browser UI & DevTools Network checks FE/BE start + authorized SuperAdmin login ke baad hi complete honge.
2. **Redis `3.0.504` Streams Incompatible (`BLOCKED_BY_INFRA`):** Outbox draining/Streams verification live nahi chal sakti jab tak Redis `5.0+/7+` upgrade na ho (`BUG-0042`).
3. **Mobile Client Absent:** Repo mein koi mobile app source folder nahi hai (sirf rule documentation maujood hai).
4. **Production Usage / External Callers Unknown:** Local dev DB (`library_os_master`) ke row counts sirf dev/QA state dikhate hain — production traffic, saved bookmarks, aur external webhook callers unknown hain.

---

## 4 Mandatory Overlap-Hunt Sweeps Summary (`LIVE_DB_SELECT` + `STATIC_ONLY`)

### 1. Sibling-Writer & Dual-Table Sweep (Proved in PG `18.4`)
- **Audit logs split:** `public.audit_logs` = **`2,023` rows** (all real ops) vs `public.superadmin_security_audit_logs_records` = **`0` rows** (sidebar `Platform Audit Trail`, sirf 1 mirror writer!).
- **Threat table split (live!):** `public.superadmin_security_threats_records` (plural) = **`1` row** vs `public.superadmin_security_threat_records` (singular) = **`0` rows**.
- **7 legacy non-`_records` tables all empty (`0` rows) alongside active `_records` tables:**
  `superadmin_security_ip_rules (0)` vs `ip_firewall_records (7)`, `login_policies (0)` vs `login_policy_records (1)`, `mfa_policies (0)` vs `mfa_policy_records (1)`, `password_policies (0)` vs `password_policy_records (1)`, `platform_settings (0)` vs `settings_general_records (1)`, `branding_settings (0)` vs `settings_branding_records (1)`, `library_configuration_defaults (0)` vs `settings_library_config_records (1)`.
- **Backup scope drift (live!):** `superadmin_backup_operations_records` has `kind='SCHEDULE', scope='FULL_PLATFORM'` (`PAUSED`) AND `kind='EXECUTION', scope='PLATFORM_FULL'` (`COMPLETED/VERIFIED`) — **same column mein reversed scope labels!**
- **3 Auto-Invoice Writers (found via `task-148` reader scan!):**
  1. `superadmin-billing-invoices-auto-generate.repository.ts` (manual `POST auto-generate`)
  2. `core-scheduler-sweeps.helper.ts` (`CoreBackgroundSchedulerService` automated sweep)
  3. `superadmin-subscriptions-overview-auto-invoice.helper.ts` (subscriptions helper!)
  *(All 3 read `superadmin_settings_general_records` GST config + `superadmin_billing_failure_policies` — cross-ref Phase 2 `BUG-0044` & `IMP-0001`!)*

### 2. Policy-Sync / Dead-Toggle Sweep (Live DB Values Proven!)
| Setting Concept | `settings_general_records` Value (Runtime Readers?) | Dedicated Policy Table Value (Runtime Readers?) | Live Drift? |
|---|---|---|---|
| **Password Policy** | `minPasswordLength: 10`, `passwordExpiryDays: 90` (**0** auth readers — only GST section is read!) | `security_password_policy_records`: `length: 12`, `expiry: 95`, `prevent_history_count: 5`, `Argon2id` (**6** runtime auth/security readers!) | **YES — `10/90` vs `12/95`!** *(Cross-ref `BUG-0114`)* |
| **Login Security** | `maxFailedLogins: 5`, `sessionTimeoutMinutes: 30` (**0** auth readers) | `security_login_policy_records`: `max_failed: 6`, `session_timeout: 15`, `lock_duration: 30`, `force_logout: true` (**2** readers incl. `auth-sign-in`) | **YES — `5/30` vs `6/15`!** |
| **MFA Enforcement** | `mfaEnforcement: "SUPERADMIN_ONLY"` (**0** auth readers) | `security_mfa_policy_records`: `enabled: false`, `enforced_for_superadmin: true`, `enforced_for_library_admin: false`, `grace_logins: 1` (**3** readers incl. `auth-sign-in`) | **YES — master `enabled: false`!** *(Cross-ref `BUG-0103`)* |
| **Subscription Grace** | `paymentGracePeriodDays: 7`, `autoSuspendOverdue: true`, `defaultTrialDays: 14` (**0** billing/scheduler readers) | `superadmin_billing_failure_policies`: **`0` rows** (**6** runtime readers incl. `CoreBackgroundSchedulerService` — using hardcoded defaults!) | **YES — configured in wrong store!** |
| **Maintenance Mode** | `maintenance.enabled: false`, `estimatedDowntime: "30 Minutes"` (**0** runtime gate readers) | `superadmin_system_health_overview_records`: **`0` rows** (UI explicitly says `"persisted only; does not block live traffic yet"`) | **YES — neither enforces!** |
| **Branding Identity** | `platform_name: "Library OS"`, `currency: "INR (₹)"`, `timezone: "Asia/Kolkata"` | `branding_records`: `"Library OS"`, `#6366F1` / `#4F46E5`, tagline `"E2E Knowledge Hub Verified"`; `library_config_records`: `"Library OS E2E Updated"`, `#4f46e5` / `#0ea5e9`, `grace_period: 5`, `penalty_per_day: 50.00` | **YES — 3-way drift!** |
| **Data Retention** | `memberLogsRetentionDays: 90`, `auditLogsRetentionYears: 3`, `autoBackupSchedule: "DAILY"` | `data_archival_policies_records`: **`0` rows**; legacy `superadmin_retention_rules`: **`0` rows** (scheduler evaluates both!) | **Unseeded / dual-store** |

### 3. Create/Preview vs Consume/Apply & Single vs Bulk Drift
- `libraries_overview` `validate-promotion` vs `subscriptions_overview` `promotions/validate` (`CMP-017`) — both read `superadmin_saas_promotions` (`12` rows, `4` redemptions).
- `billing_invoices` manual `auto-generate` vs `subscriptions_overview` auto-invoice helper vs `CoreBackgroundSchedulerService` (`CMP-015`).
- `data_overview` `quick-backup` / `restore-drill` vs `data_backup_operations` / `data_restore_operations` (`CMP-004`, `CMP-005`).

### 4. Degraded-Infra Honesty Check
- `REDIS_ENABLED=true` in `backend/.env` yet local Redis is `3.0.504` (`XLEN` fails). `BUG-0042` hardened `/health/ready` to return `ready: false, redis: false`. Live `outbox_events` shows historical backlog (`438` `DEAD_LETTER` + `380` `PENDING` `AUTH.SIGN_IN.SESSION_CREATED`, `84` `DEAD_LETTER` `LOGIN_FAILED`, `56` `DEAD_LETTER` `SESSION_REVOKED`).

---

## SuperAdmin Capability Inventory (`50` Distinct Outcomes — Verified Against PG + Code)

> Counting rule: Capabilities distinct observable business outcomes se count kiye gaye hain (50 outcomes: 38 FE leaf submodules ke 47 capabilities + 1 navigation shell + 2 core automated/webhook capabilities). Local DB row counts dev/QA state dikhate hain.

| Cap ID | Domain / Sidebar Module | Capability Outcome | Actor | Safe Relative Route / Trigger | Key Tables (Dev DB Rows) | Candidate IDs / Outside `Y` |
|---|---|---|---|---|---|---|
| `CAP-SA-001` | `01` Dashboard Overview | Platform KPIs, alerts, recent audit feed aur module shortcuts dekhna | SuperAdmin | `/superadmin/superadmin_dashboard/dashboard_overview` | Reads `libraries` (`117`), `branches` (`110`), `users` (`433`), `audit_logs` (`2023`) | Summary hub only (outside `Y`) |
| `CAP-SA-002` | `02` Library Account Management | Library tenants create/edit/status/soft-delete/settings aur admin account provision | SuperAdmin | `/superadmin/superadmin_libraries/libraries_overview` | `libraries` (`117`), `role_user_assignments`, `users` (`433`) | Core tenant CRUD *(cross-ref `BUG-0049`, `BUG-0058`)* |
| `CAP-SA-003` | `02` Library Account Management | Library onboarding promo code validate karna | SuperAdmin | `/superadmin/superadmin_libraries/libraries_overview` (`GET validate-promotion`) | `superadmin_saas_promotions` (`12`) | `CMP-017` |
| `CAP-SA-004` | `02` Library Account Management | Break-glass library impersonation audit session start | SuperAdmin | `/superadmin/superadmin_libraries/libraries_overview` (`POST :id/impersonate`) | Writes `audit_logs` (`LIBRARIES.IMPERSONATION.STARTED`) + `outbox_events` | `CMP-002` *(cross-ref `BUG-0054`, `BUG-0067`)* |
| `CAP-SA-005` | `02` My Profile (Account Menu) | Signed-in SuperAdmin ka apna profile, avatar, password update | SuperAdmin | `/superadmin/superadmin_libraries/libraries_profile_configuration` | `users`, `audit_logs`, `outbox_events` | Own profile *(cross-ref `BUG-0114`)* |
| `CAP-SA-006` | `02` My Profile (Account Menu) | Apna active session revoke karna | SuperAdmin | `/superadmin/superadmin_libraries/libraries_profile_configuration` (`DELETE sessions/:id`) | `user_sessions` (`555`) | `CMP-013` |
| `CAP-SA-007` | `03` Branch Management | Branches create/edit/status/close & branch audit logs | SuperAdmin | `/superadmin/superadmin_branches/branches_overview` | `branches` (`110`), `audit_logs` | Branch lifecycle |
| `CAP-SA-008` | `04` Admin & User Management | Admin users CRUD | SuperAdmin | `/superadmin/superadmin_users/users_directory` | `users` (`433`), `role_user_assignments` (`4` SA / `11` AD / `11` MA) | Core directory CRUD *(cross-ref `IMP-0003`)* |
| `CAP-SA-009` | `04` Admin & User Management | User lock, reset-password, reset-mfa, sessions revoke | SuperAdmin | `/superadmin/superadmin_users/users_directory` | `superadmin_security_account_locks` (`0`), `user_sessions` (`555`), `user_mfa_enrollments` (`13`) | `CMP-013`, `CMP-014` |
| `CAP-SA-010` | `04` Admin & User Management | Admin users ko bulk WhatsApp message dispatch | SuperAdmin | `/superadmin/superadmin_users/users_directory` (`POST whatsapp-dispatch`) | Targets `userIds` | `CMP-020` |
| `CAP-SA-011` | `05` Plans & Subscription | SaaS pricing plans catalog CRUD | SuperAdmin | `/superadmin/superadmin_plans/plans_pricing_catalog` | `superadmin_saas_plans` (`80`) | Single owner *(cross-ref `BUG-0055`)* |
| `CAP-SA-012` | `05` Plans & Subscription | Promotions & coupons CRUD | SuperAdmin | `/superadmin/superadmin_plans/plans_promotions` | `superadmin_saas_promotions` (`12`), redemptions (`4`) | Single owner |
| `CAP-SA-013` | `05` Plans & Subscription | Active subscriptions lifecycle manage | SuperAdmin | `/superadmin/superadmin_subscriptions/subscriptions_overview` | `superadmin_saas_subscriptions` (`81`) | Core owner *(cross-ref `BUG-0047`, `BUG-0056`, `BUG-0104`)* |
| `CAP-SA-014` | `05` Plans & Subscription | Subscription promo code validate | SuperAdmin | `/superadmin/superadmin_subscriptions/subscriptions_overview` (`GET promotions/validate`) | `superadmin_saas_promotions` (`12`) | `CMP-017` |
| `CAP-SA-015` | `05` Plans & Subscription | Overdue/active subscribers WhatsApp reminder | SuperAdmin | `/superadmin/superadmin_subscriptions/subscriptions_overview` (`POST whatsapp-dispatch`) | Targets `subscriberIds` (`templateKey`, `includeOverdueOnly`) | Distinct renewal reminder (channel-only match; outside `Y`) |
| `CAP-SA-016` | `06` Billing & Payments | Tax invoices CRUD, credit notes, financial ledger | SuperAdmin | `/superadmin/superadmin_billing/billing_invoices` | `invoices_records` (`14`: `10` Pending, `3` Paid), `credit_note_records` (`1`), `ledger_journals` (`0`) | Core owner |
| `CAP-SA-017` | `06` Billing & Payments | Monthly/cycle GST invoices manual auto-generate | SuperAdmin | `/superadmin/superadmin_billing/billing_invoices` (`POST auto-generate`) | `invoices_records` + `audit_logs` (`AUTO_GENERATED: 4`) | `CMP-015` *(cross-ref `BUG-0044`, `IMP-0001`)* |
| `CAP-SA-018` | `06` Billing & Payments | Billing dunning/failure policy config | SuperAdmin | `/superadmin/superadmin_billing/billing_invoices` (`PUT failure-policy`) | `superadmin_billing_failure_policies` (`0` rows!) | `CMP-011` |
| `CAP-SA-019` | `06` Billing & Payments | Payment transactions ledger read | SuperAdmin | `/superadmin/superadmin_billing/billing_transactions` | Reads `invoices_records` (`14`) | Distinct ledger view |
| `CAP-SA-020` | `06` Billing & Payments | Outstanding aging & revenue summary + late fee | SuperAdmin | `/superadmin/superadmin_billing/billing_revenue_reports` | Reads `invoices_records`, credit notes; `POST late-fee` | `CMP-003` |
| `CAP-SA-021` | `07` Feature & Module Control | Global modules toggle, plan entitlements, tenant overrides, simulate guard | SuperAdmin | `/superadmin/superadmin_features/features_overview` | `features_overview_records` (`4`), `plan_feature_entitlements` (`0`), `tenant_feature_overrides` (`0`) | `CMP-018` |
| `CAP-SA-022` | `08` Usage & Limit Monitoring | All-library 12-resource usage vs plan quotas | SuperAdmin | `/superadmin/superadmin_usage/usage_overview` | Reads tenant/quota tables | Distinct read telemetry |
| `CAP-SA-023` | `09` Security & Audit Logs | Security posture, isolation probe, admin impersonation | SuperAdmin | `/superadmin/superadmin_security/security_overview` | Reads `user_login_attempts` (`983`), `user_sessions` (`555`), `support_access_grants` (`1`); mirrors to `security_audit_logs_records` (`0`) | `CMP-002` |
| `CAP-SA-024` | `09` Security & Audit Logs | Threats list/create/mitigate | SuperAdmin | `/superadmin/superadmin_security/security_threats` | `security_threat_records` (`0`) vs `security_threats_records` (`1`)! | Distinct queue (table split observation below!) |
| `CAP-SA-025` | `09` Security & Audit Logs | IP firewall allow/deny rules | SuperAdmin | `/superadmin/superadmin_security/security_ip_firewall` | `ip_firewall_records` (`7`) vs `ip_rules` (`0`) | Distinct firewall |
| `CAP-SA-026` | `09` Security & Audit Logs | Global active user sessions list/revoke/revoke-all | SuperAdmin | `/superadmin/superadmin_security/security_active_sessions` | `user_sessions` (`555`) | `CMP-013` |
| `CAP-SA-027` | `09` Security & Audit Logs | Login security policy + locked account unlock/recovery | SuperAdmin | `/superadmin/superadmin_security/security_login_security` | `login_policy_records` (`1`: `max_failed=6, session_timeout=15`) | `CMP-008`, `CMP-014` |
| `CAP-SA-028` | `09` Security & Audit Logs | MFA policy, enrollments, recovery codes, personal TOTP | SuperAdmin | `/superadmin/superadmin_security/security_mfa` *(direct URL / Profile link)* | `mfa_policy_records` (`1`: `enabled=false, enforced_sa=true`), `user_mfa_enrollments` (`13`), `backup_codes` (`0`) | `CMP-008` *(cross-ref `BUG-0103`)* |
| `CAP-SA-029` | `09` Security & Audit Logs | Password complexity & expiry policy | SuperAdmin | `/superadmin/superadmin_security/security_password_policy` *(direct URL)* | `password_policy_records` (`1`: `length=12, expiry=95, history=5`) | `CMP-007` *(cross-ref `BUG-0114`)* |
| `CAP-SA-030` | `09` Security & Audit Logs | Platform Audit Trail | SuperAdmin | `/superadmin/superadmin_security/security_audit_logs` | `superadmin_security_audit_logs_records` (**`0` rows!**) | `CMP-001` |
| `CAP-SA-031` | `10` Reports & Analytics | Executive platform growth/retention reports & export | SuperAdmin | `/superadmin/superadmin_analytics/analytics_platform_reports` | Writes `audit_logs` (`ANALYTICS_PLATFORM_REPORT_EXPORTED: 1`) | `CMP-016` |
| `CAP-SA-032` | `10` Reports & Analytics | Billing & financial analytics reports & export | SuperAdmin | `/superadmin/superadmin_analytics/analytics_billing_reports` | Reads invoices/credit notes/plans; `audit_logs` (`ANALYTICS_BILLING_REPORT_EXPORTED: 1`) | `CMP-003`, `CMP-016` |
| `CAP-SA-033` | `11` Support & Ticket Management | Support tickets + ticket-scoped `support_access_grants` lease | SuperAdmin | `/superadmin/superadmin_support/support_tickets` | `support_tickets_records` (`15`), `support_access_grants` (`1` total / `0` active), `audit_logs` | Ticket-scoped context *(cross-ref `BUG-0039`, `BUG-0060`)* |
| `CAP-SA-034` | `12` Notification Management | Platform notices CRUD & broadcast | SuperAdmin | `/superadmin/superadmin_communication/communication_notices` | `notices_records` (`8`: `1` ACTIVE), `admin_notices` (`33`), `admin_notifications` (`24`) | `CMP-019` |
| `CAP-SA-035` | `12` Notification Management | Notification Center (dispatch, retry, templates, logs, usage, wallets) | SuperAdmin | `/superadmin/superadmin_communication/communication_notification_center` | `dispatch_records` (`1`), `delivery_logs` (`1 SENT`), `templates` (`0`), `wallets` (`0`) | `CMP-019`, `CMP-020` *(cross-ref `BUG-0038`)* |
| `CAP-SA-036` | `13` Integration & API Management | Gateways, webhooks & retries, API keys, rate limits, logs, plan entitlements, probe | SuperAdmin | `/superadmin/superadmin_integrations/integrations_overview` | `providers` (`0`), `webhooks` (`1`), `deliveries` (`0`), `api_keys` (`0`), `rate_limits` (`0`), `entitlements` (`0`) | `CMP-012`, `CMP-018` *(cross-ref `BUG-0102`)* |
| `CAP-SA-037` | `14` Data, Backup & DR | DR cockpit (RPO/RTO, quick-backup, restore-drill, download) | SuperAdmin | `/superadmin/superadmin_data/data_overview` | `backup_ops` (`2`), `restore_ops` (`1`), `audit_logs` (`QUICK_BACKUP: 1`, `RESTORE_DRILL: 1`) | `CMP-004`, `CMP-005` |
| `CAP-SA-038` | `14` Data, Backup & DR | Backup schedules CRUD, toggle, full-platform backup, download | SuperAdmin | `/superadmin/superadmin_data/data_backup_operations` | `backup_ops` (`SCHEDULE/FULL_PLATFORM` vs `EXECUTION/PLATFORM_FULL`) | `CMP-004` *(cross-ref `BUG-0036`)* |
| `CAP-SA-039` | `14` Data, Backup & DR | Point-in-time restore, sandbox drill, verify checksum | SuperAdmin | `/superadmin/superadmin_data/data_restore_operations` | `restore_ops` (`1`), `backup_ops` (`2`) | `CMP-005` |
| `CAP-SA-040` | `14` Data, Backup & DR | Async tenant/branch data export jobs | SuperAdmin | `/superadmin/superadmin_data/data_export_management` | `export_management_jobs` (`1 READY`), `audit_logs` (`EXPORT.JOB.*`) | `CMP-016` |
| `CAP-SA-041` | `14` Data, Backup & DR | Data import/migration validate, commit, rollback, error CSV | SuperAdmin | `/superadmin/superadmin_data/data_import_migration` | `import_migration_batches` (`0`) | Distinct bulk migration |
| `CAP-SA-042` | `14` Data, Backup & DR | Archive & retention rules, legal hold, unarchive, sweep | SuperAdmin | `/superadmin/superadmin_data/data_archive_retention` | `archival_policies_records` (`0`), `retention_rules` (`0`), `archive_records` (`0`), `legal_holds` (`0`) | `CMP-006` |
| `CAP-SA-043` | `15` System Health & Monitoring | Telemetry, diagnostics, releases & runtime policy flags | SuperAdmin | `/superadmin/superadmin_system/system_health_overview` | `system_health_overview_records` (`0`), reads `pg_stat_activity` | `CMP-010` |
| `CAP-SA-044` | `15` System Health & Monitoring *(Hidden)* | System audit logs listing (`public.audit_logs`) | SuperAdmin | `/superadmin/superadmin_system/system_audit_logs` *(error/not-found links only)* | `public.audit_logs` (**`2,023` rows!**) | `CMP-001` |
| `CAP-SA-045` | `16` Global Settings | Platform Rules & Defaults (9 policy sections) | SuperAdmin | `/superadmin/superadmin_settings/settings_general` | `settings_general_records` (`1` row — GST read by 5 files; security/grace/maintenance unread!) | `CMP-006`–`CMP-012` |
| `CAP-SA-046` | `16` Global Settings | Platform Branding & White-label | SuperAdmin | `/superadmin/superadmin_settings/settings_branding` | `settings_branding_records` (`1` row) | `CMP-009` |
| `CAP-SA-047` | `16` Global Settings | Library Configuration Defaults | SuperAdmin | `/superadmin/superadmin_settings/settings_library_configuration` | `settings_library_config_records` (`1` row) | `CMP-009` |
| `CAP-SA-048` | Navigation Shell | Preferences, bell alerts read/read-all, sign-out | SuperAdmin | Global topbar/sidebar (`navigation_shell`) | `shell_preferences` (`2`), `shell_alerts` (`0`) | Own chrome inbox |
| `CAP-SA-049` | Core Scheduler *(Automated)* | Scheduled backups, GST auto-invoice, dunning auto-suspend, archival evaluation | `SYSTEM_SCHEDULER` | `CoreBackgroundSchedulerService` (`SCHEDULER_ENABLED=true`) | Reads `failure_policies` (`0`), `settings_general` GST, `retention_rules` (`0`); writes `invoices`, `audit_logs`, `outbox_events` | `CMP-015` (+ `CMP-006`, `CMP-011`) |
| `CAP-SA-050` | Core Public Webhook | Meta WhatsApp delivery status webhook challenge & sync | Meta Graph API | `GET/POST /api/v1/webhooks/whatsapp` | HMAC-SHA256 verified callback | External callback (downstream, outside `Y`) |

---

## Inventory Notes (Non-Candidate Aliases, Redirects & Related Paths)

- **Redirect alias:** `/superadmin/superadmin_settings/settings_general?view=settings_library_configuration` server-side directly redirect hota hai `/superadmin/superadmin_settings/settings_library_configuration` par (`settings_general/page.tsx:24-33`). Isliye `Y` ke bahar rakha gaya hai.
- **20 legacy redirects (`frontend/next.config.mjs`):** Backup legacy routes, `security_user_sessions`, `billing_overview`, `analytics_*`, `usage_quota_requests`, `libraries_onboarding_setup`, `users_roles_permissions`, `subscriptions_active_subscribers`, `support_complaints`, `communication_whatsapp_logs`/`templates` canonical pages par redirect hote hain.
- **Ticket-scoped Support Access Lease:** `support_tickets` (`support_access_grants`: `1` total / `0` active) `CMP-002` mein context ke roop mein verify hoga.
- **Channel-only WhatsApp match:** `subscriptions_overview` overdue reminder dispatch (`subscriberIds`, `templateKey`, `includeOverdueOnly`) `Y` ke bahar hai.

---

## Active Comparison Queue (`Y = 20`)

> Group sum check: `superadmin` (`19`) + `cross_context_superadmin` (`1`) = **`20`**. Verification tag: sabhi **`PARTIAL_LIVE`** (`LIVE_DB_SELECT` + `STATIC_ONLY`; `LIVE_BROWSER_UI` / `LIVE_HTTP` pending because FE `3000` & BE `4000` not running).

| ID | Group | Features Compared | Safe Routes / Entry Points | Verification Tag | Status | Owner Question / Live DB Signal |
|---|---|---|---|---|---|---|
| `CMP-001` | `superadmin` | Security Audit Trail vs System Audit Logs | `/superadmin/superadmin_security/security_audit_logs` vs `/superadmin/superadmin_system/system_audit_logs` | `LIVE_VERIFIED` | `[x] ASSESSED` | **`PARTIAL_OVERLAP`** · **`Merge candidate for owner review`** *(live `200 OK` proved Path A = `0` rows vs Path B = `2,024` rows incl. our own live login event!)* |
| `CMP-002` | `superadmin` | Library Impersonation vs Security Dashboard Impersonation | `/superadmin/superadmin_libraries/libraries_overview` vs `/superadmin/superadmin_security/security_overview` | `LIVE_VERIFIED` | `[x] ASSESSED` | **`PARTIAL_OVERLAP`** · **`Owner decision or evidence needed`** *(Path A logs audit only — NO JWT, NO `support_access_grants` check; Path B mints real HS256 JWT + enforces read-only/support grant!)* |
| `CMP-003` | `superadmin` | Billing Outstanding & Revenue vs Analytics Billing Reports | `/superadmin/superadmin_billing/billing_revenue_reports` vs `/superadmin/superadmin_analytics/analytics_billing_reports` | `LIVE_VERIFIED` | `[x] ASSESSED` | **`PARTIAL_OVERLAP`** · **`Keep both`** *(same `₹3,540` collected live; Path A = overdue dunning + `POST late-fee`, Path B = MRR/ARR BI + trend + 8-filter ledger + export!)* |
| `CMP-004` | `superadmin` | DR Cockpit Quick Backup vs Backup Schedules & Operations | `/superadmin/superadmin_data/data_overview` vs `/superadmin/superadmin_data/data_backup_operations` | `LIVE_VERIFIED` | `[x] ASSESSED` | **`PARTIAL_OVERLAP`** · **`Merge candidate for owner review`** *(2 forked backup engines + BOTH have broken `PLATFORM_FULL` vs `FULL_PLATFORM` string mismatch!)* |
| `CMP-005` | `superadmin` | DR Cockpit Restore Drill vs Restore & Sandbox Drills | `/superadmin/superadmin_data/data_overview` vs `/superadmin/superadmin_data/data_restore_operations` | `LIVE_VERIFIED` | `[x] ASSESSED` | **`PARTIAL_OVERLAP`** · **`Merge candidate for owner review`** *(same SHA-256 + `pg_restore --list` drill, forked 3rd helper, live `1 min` vs `—` RTO drift & `COMPLETED` vs `VERIFIED_READY` status drift!)* |
| `CMP-006` | `superadmin` | Global Settings Data Retention vs Archive & Retention Rules | `/superadmin/superadmin_settings/settings_general` vs `/superadmin/superadmin_data/data_archive_retention` | `LIVE_VERIFIED` | `[x] ASSESSED` | **`CONFLICTING_COPY_OR_DEAD_TOGGLE`** · **`Merge candidate for owner review`** *(`settings_general.data_retention` has **0** runtime readers & dishonest S3 copy; Path B is scheduler-read & honest non-destructive!)* |
| `CMP-007` | `superadmin` | Global Settings Password Policy vs Security Password Policy | `/superadmin/superadmin_settings/settings_general` vs `/superadmin/superadmin_security/security_password_policy` | `LIVE_VERIFIED` | `[x] ASSESSED` | **`CONFLICTING_COPY_OR_DEAD_TOGGLE`** · **`Merge candidate for owner review`** *(live **`10/90`** dead store vs **`12/95`** active policy; PLUS Path B claims `Argon2id` while code uses `scryptSync`!)* |
| `CMP-008` | `superadmin` | Global Settings Security Policy vs Login Security & MFA | `/superadmin/superadmin_settings/settings_general` vs `/superadmin/superadmin_security/security_login_security` & `security_mfa` | `PARTIAL_LIVE` | `[x] ASSESSED` | **`CONFLICTING_COPY_OR_DEAD_TOGGLE`** · **`Merge candidate for owner review`** *(3-way live DB conflict: `5/30` dead store vs `6/15` active login policy vs `mfa enabled=false`! B1/B2 browser DOM pending re-login after restart)* |
| `CMP-009` | `superadmin` | Platform Branding vs Library Config Defaults vs General Platform Identity | `settings_branding` vs `settings_library_configuration` vs `settings_general` | `PARTIAL_LIVE` | `[x] ASSESSED` | **`CONFLICTING_COPY_OR_DEAD_TOGGLE`** · **`Merge candidate for owner review`** *(3-way live brand/color/timezone drift + **`0` cross-module readers** on `branding` & `library_config`!)* |
| `CMP-010` | `superadmin` | Global Settings Maintenance Mode vs System Health Gate Flag | `/superadmin/superadmin_settings/settings_general` vs `/superadmin/superadmin_system/system_health_overview?tab=releases` | `PARTIAL_LIVE` | `[x] ASSESSED` | **`CONFLICTING_COPY_OR_DEAD_TOGGLE`** · **`Merge candidate for owner review`** *(BOTH toggles have **0** runtime readers / zero 503 blocking; Path A dishonestly claims reverse-proxy intercept!)* |
| `CMP-011` | `superadmin` | Global Settings Subscription Grace vs Billing Failure Policy | `/superadmin/superadmin_settings/settings_general` vs `/superadmin/superadmin_billing/billing_invoices` (`failure-policy`) | `PARTIAL_LIVE` | `[x] ASSESSED` | **`CONFLICTING_COPY_OR_DEAD_TOGGLE`** · **`Merge candidate for owner review`** *(`settings_general` `7d` = **0** readers, `billing_failure_policies` = **`0` rows → scheduler dunning silently no-ops!**)* |
| `CMP-012` | `superadmin` | Global Settings Email/SMS Providers vs Integration Gateways | `/superadmin/superadmin_settings/settings_general` vs `/superadmin/superadmin_integrations/integrations_overview?tab=gateways` | `PARTIAL_LIVE` | `[x] ASSESSED` | **`CONFLICTING_COPY_OR_DEAD_TOGGLE`** · **`Merge candidate for owner review`** *(`settings_general.api_config` = `Twilio/AWS SES`, `providers_records` = `0` rows, AND **neither has any dispatcher readers!**)* |
| `CMP-013` | `superadmin` | Session Revocation (Profile vs Active Sessions vs Users Directory) | `libraries_profile_configuration` vs `security_active_sessions` vs `users_directory` | `PARTIAL_LIVE` | `[x] ASSESSED` | **`DIFFERENT_TASKS`** · **`Keep both`** *(all 3 scopes cleanly distinct: self / platform-wide / target user on same `user_sessions` table; minor self-lockout & expiry guard drift in Path C!)* |
| `CMP-014` | `superadmin` | Locked Account Recovery (Login Security vs Users Directory) | `security_login_security` vs `users_directory` | `PARTIAL_LIVE` | `[x] ASSESSED` | **`PARTIAL_OVERLAP`** · **`Merge candidate for owner review`** *(**Split-brain lock tables!** `locked:%` vs `superadmin_security_account_locks`, PLUS Path A returns `sent: true` with no email while Path B honestly returns `emailDispatched: false`!)* |
| `CMP-015` | `cross_context_superadmin` | Auto-Invoice Generation (Billing Manual vs Subscriptions Helper vs Daily Scheduler) | `billing_invoices` (`auto-generate`) vs `subscriptions-overview` helper vs `CoreBackgroundSchedulerService` | `PARTIAL_LIVE` | `[ ] UNSTARTED` | **3 writers found** (cross-ref `BUG-0044`, `IMP-0001`); kya cycle/tax/duplicate guards 100% parity rakhte hain? |
| `CMP-016` | `superadmin` | Analytics Report Exports vs Data Export Management Jobs | `analytics_platform_reports` & `analytics_billing_reports` vs `data_export_management` | `PARTIAL_LIVE` | `[x] ASSESSED` | **`DIFFERENT_TASKS`** · **`Keep both`** *(ephemeral BI snapshot export vs persisted SHA-256 disk-artifact tenant/branch export jobs!)* |
| `CMP-017` | `superadmin` | Promo Code Validation (Library Onboarding vs Active Subscriptions) | `libraries_overview` vs `subscriptions_overview` | `PARTIAL_LIVE` | `[x] ASSESSED` | **`PARTIAL_OVERLAP`** · **`Merge candidate for owner review`** *(3 forked promo validators: minor-unit server-priced vs major-unit caller-priced, `2dp` vs `4dp`, `400` vs `409` on exhausted!)* |
| `CMP-018` | `superadmin` | Plan Entitlements (Feature Control vs Integration Entitlements) | `features_overview` vs `integrations_overview?tab=entitlements` | `PARTIAL_LIVE` | `[x] ASSESSED` | **`DIFFERENT_TASKS`** · **`Keep both`** *(distinct objects: app modules w/ 5 core readers & tenant overrides vs external API providers w/ 0 readers!)* |
| `CMP-019` | `superadmin` | Platform Notices Broadcast vs Notification Center Dispatch | `communication_notices` vs `communication_notification_center` | `PARTIAL_LIVE` | `[x] ASSESSED` | **`DIFFERENT_TASKS`** · **`Keep both`** *(editable/expiring Notice Board syncing `admin_notices`+Bell vs insert-only multi-channel dispatch/logs/templates/wallets!)* |
| `CMP-020` | `superadmin` | Users Directory WhatsApp Dispatch vs Notification Center Dispatch | `users_directory` vs `communication_notification_center` | `PARTIAL_LIVE` | `[ ] UNSTARTED` | Same Library Admin ko dono jagah se message jaata hai; shortcut hai ya alag unlogged path? |

---

## Detailed Comparisons

### `CMP-001` — Security Audit Logs vs System Audit Logs (`[x] ASSESSED`)

- **Verification Basis:** **`VERIFIED_LIVE`** (`LIVE_BROWSER_UI` + `LIVE_HTTP` `200 OK` & `401` + `LIVE_DB_SELECT` + `STATIC_ONLY`; `0` console errors on both pages!)
- **`OVERLAP_CLASS`:** **`PARTIAL_OVERLAP`** *(NOT `EXACT_DUPLICATE` — Path A = `0` rows vs Path B = `2,024` rows; security ops sit inside `public.audit_logs`, NOT `superadmin_security_audit_logs_records`!)*
- **Recommendation:** **`Merge candidate for owner review`** *(Audit-All-First Freeze: zero changes until all `20/20` complete + explicit owner approval!)*
- **Assessed on Build:** `features_add_remove @ 6cdec9ba859211122a0dbefe4e6c0e75bbc4475f`

| Path A | Path B | Shared kya | Alag kya | User par asar | OVERLAP_CLASS | Faisla |
|---|---|---|---|---|---|---|
| **Security Audit Logs** (`/superadmin/superadmin_security/security_audit_logs` — sidebar `09 → Platform Audit Trail`) | **System Audit Logs** (`/superadmin/superadmin_system/system_audit_logs` — hidden; only `error.tsx`/`not-found.tsx` links) | Read-only audit list + `?format=rag` + Refresh + CSV export + pagination + Security Overview link | **Alag DB tables** (`0` vs **`2,024`** rows live!), filters (`2` vs `5` + URL sync), cols (`5` vs `6` + drawer + KPIs + print), CSV safety (Path A escapes formula injection & fetches up to 100 rows; Path B current page only, labelled `"sample"`), sidebar visibility | **Live prove hua:** Hamara apna fresh SuperAdmin login (`2026-12-31 06:37:14`) turant Path B mein Row 1 par dikha (`2,023→2,024`), jabki sidebar wala Path A **`0 records`** hi raha! | `PARTIAL_OVERLAP` | **Merge candidate for owner review** *(surviving unified view should keep Path A's sidebar route + mobile card stack + formula-safe CSV, backed by Path B's `public.audit_logs` + KPIs/filters/drawer)* |

#### Walkthroughs
- **Path A (`Security Audit Logs`):** SuperAdmin login → Left sidebar **`09 Security & Audit Logs`** → **`Platform Audit Trail`** → `http://localhost:3000/superadmin/superadmin_security/security_audit_logs` → Heading: **`Security Audit Logs`**, subtitle `(0 records)`, empty state **`No Security Audit Events Found`**. *(Status: **`"browser mein dekha (live)"`** — `0` console errors.)*
- **Path B (`System Audit Logs`):** Direct URL only (sidebar mein item **nahi** hai — `15 System Health & Monitoring` mein sirf 5 tabs hain; sirf `superadmin_system` error/not-found page links) → `http://localhost:3000/superadmin/superadmin_system/system_audit_logs` → Heading: **`System Audit Logs`**, KPIs **`2024` / `1349` / `72` / `374`**, Row 1 = live `AUTH.SIGN_IN.SESSION_CREATED` (`user_session`), click **`View`** → Drawer **`Audit Record Inspection`**. *(Status: **`"browser mein dekha (live)"`** — `0` console errors.)*

#### Complete Field-by-Field UI + API + DB Side-by-Side Diff Table

| Layer | Field / Control / API Key / Rule | Path A (`security_audit_logs`) | Path B (`system_audit_logs`) | Match? |
|---|---|---|---|---|
| **Nav / Route** | Sidebar entry | `09 Security & Audit Logs → Platform Audit Trail` | None (only `superadmin_system/error.tsx` & `not-found.tsx`) | `A_ONLY` |
| **Nav / Route** | Back/cross link | Link → `Security Overview` | Link → `Security Center` (`security_overview`) | `EXACT` |
| **UI Layout** | Heading | `Security Audit Logs` (`subtitle` with `{total}`) | `COPY.SYSTEM_AUDIT_LOGS_SAMPLE` + `HMAC SHA-256 Tamper-Proof Active` badge | `DIFF` |
| **UI Layout** | KPI summary cards | None | 4 KPI cards (`Total Audit Logs`, `Created Records`, `Deleted Records`, `Distinct Actors`) | `B_ONLY` |
| **UI Layout** | Mobile layout | Dedicated card stack (`md:hidden`) | Horizontal `overflow-x-auto` table wrapper | `A_ONLY` |
| **UI Filter** | Operation / Action | Free-text debounced (`300ms`) `operation` input (`ILIKE`) | Dropdown (`All Actions`, `Created`, `Updated`, `Deleted`, `Fee_Collected`) | `DIFF` |
| **UI Filter** | Actor ID | Free-text debounced (`300ms`) `actorId` input (`ILIKE`) | API supports exact `actorId`, UI has no dedicated input (uses global `search`) | `DIFF` |
| **UI Filter** | Global Search | None | Free-text `search` across 8 fields (`id`, `operation`, `actor_id`, `resource_type`, `resource_id`, `ip`, `detail`, `reason`) | `B_ONLY` |
| **UI Filter** | Library ID filter | None | API supports `libraryId` exact match | `B_ONLY` |
| **UI Filter** | Date range (`dateFrom` / `dateTo`) | None | Two `type="date"` inputs + `Clear Dates` + `YYYY-MM-DD` validation | `B_ONLY` |
| **UI Filter** | URL query sync (`popstate`) | None | Syncs `action`, `dateFrom`, `dateTo`, `page`, `pageSize` into URL | `B_ONLY` |
| **UI Filter** | Reset / Refresh | `Reset Filters` + `Refresh` | `Reset` + `Refresh` | `EXACT` |
| **UI Export** | CSV Export | Formula-injection safe (`^[=+\-@\t\r]` escape), fetches up to `100` rows, toast feedback | `buildSuperadminAuditLogsSampleCsv` (current page only, labelled `"sample"`) | `DIFF` |
| **UI Action** | Print | None | `Print` (`window.print()`) | `B_ONLY` |
| **UI Table** | Columns displayed | 5 cols: `Timestamp`, `Operation`, `Actor ID`, `Resource Type`, `Resource ID` | 6 cols: `Timestamp`, `Performed By`, `Target Entity` (entity+target), `Action`, `IP Address`, `Details (View)` | `DIFF` |
| **UI Detail** | Inspection drawer | None | Portal drawer: `Operation`, `Summary/Detail`, `Reason`, `Before/After`, `Actor`, `Target`, `Entity`, `IP`, `Device`, `Request ID`, `Copy ID`, `Copy JSON` | `B_ONLY` |
| **UI Pagination** | Page size selector | Fixed `limit = 20` (`Prev`/`Next`) | Selectable `pageSize` options + pagination | `DIFF` |
| **API** | Endpoint | `GET /api/v1/superadmin/security/audit-logs` | `GET /api/v1/superadmin/system/audit-logs` | `DIFF` |
| **API** | Unauthenticated live HTTP | **`401 Unauthorized`** (verified live) | **`401 Unauthorized`** (verified live) | `EXACT` |
| **API** | `?format=rag` support | Yes (`superadmin-security-audit-logs`) | Yes (`SuperadminSystemAuditLogsRagMapper`) | `EXACT` |
| **API Response** | Top-level keys | `total`, `items`, `meta{total,page,limit,totalPages,hasNextPage,hasPrevPage}` | `total`, `page`, `limit`, `summary{total,createdCount,deletedCount,uniqueActors}`, `items` | `B_ONLY` |
| **API Response** | Item fields | 6: `id`, `actorId`, `operation`, `resourceType`, `resourceId`, `occurredAt` | 13: `id`, `actorId`, `actorRole`, `action`, `occurredAt`, `outcome`, `resourceType`, `resourceId`, `libraryId`, `requestId`, `ip`, `reason`, `detail` | `B_ONLY` |
| **API Response** | Live `200 OK` JSON payload | `{"success":true,"data":{"total":0,"items":[],"meta":{"total":0,"page":1,"limit":20,"totalPages":1,"hasNextPage":false,"hasPrevPage":false}}}` | `{"success":true,"data":{"total":2024,"page":1,"limit":10,"summary":{"total":2024,"createdCount":1349,"deletedCount":72,"uniqueActors":374},"items":[{id,actorId,actorRole,action,occurredAt,outcome,resourceType,resourceId,libraryId,requestId,ip,reason,detail}]}}` | `DIFF` |
| **UI Rendered** | Live authenticated DOM + console | `Security Audit Logs` · `No Security Audit Events Found` · `0` console errors | `System Audit Logs` · KPIs `2024/1349/72/374` · `10` rows (Row 1 = live login!) · Drawer `Audit Record Inspection` · `0` console errors | `DIFF` |
| **DB Schema** | Backing table | `public.superadmin_security_audit_logs_records` | `public.audit_logs` | `DIFF` |
| **DB Schema** | Column count | **7** (`id:text`, `actor_id:text`, `operation`, `resource_type`, `resource_id`, `occurred_at`, `deleted_at`) | **17** (adds `actor_role`, `outcome`, `request_id:uuid`, `reason`, `library_id:uuid`, `created_at`, `old_value:jsonb`, `new_value:jsonb`, `ip_address:inet`, `device`, `detail`) | `B_ONLY` |
| **DB Schema** | Indexes | `3` indexes | `8` indexes (incl. `actor_id`, `library_id`, `request_id`, `resource_type_id`) | `B_ONLY` |
| **DB Data (Dev)** | Total rows | **`0` rows** (`MIN/MAX = null`) | **`2,024` rows** live (`2,023` pre-login + `1` fresh login `2026-12-31 06:37:14`) | `B_ONLY` |
| **DB Data (Dev)** | Security ops (`MFA`, `PASSWORD`, `FIREWALL`, `THREAT`, `SESSION`) | **`0` rows** | **Present!** (`SESSION_CREATED: 786`, `SESSION_REVOKED: 77`, `PASSWORD_CHANGED: 11+6+3`, `SECURITY_POLICY_UPDATED: 5`, `IP_FIREWALL: 5+3`, `MFA_ENABLED: 5`, `MFA_RESET: 4`, `THREAT: 1+1`) | `B_ONLY` |
| **DB Writers** | Writer count in codebase | **1** (`security-overview-read.repository.ts:206-208`, debt comment!) | All modules across SA/AD/MA/Auth/Scheduler | `B_ONLY` |
| **DB Note** | Soft-delete column | Has `deleted_at` (filtered `WHERE deleted_at IS NULL`) | Append-only (no `deleted_at`) | `A_ONLY` |
| **Extra (`B_ONLY`)** | `outcome`, `actorRole`, `libraryId`, `requestId`, `ip`, `device`, `reason`, `detail` | Absent | Present (note: `old_value`/`new_value` exist in DB; SQL SELECT omits them — drawer `beforeValue`/`afterValue` won't populate unless mapped!) | `B_ONLY` |

**Match Summary: `Exact: 4 | Diff: 10 | A-Only: 3 | B-Only: 15 | Unverified: 0`** *(total: 32 rows — `EXACT_DUPLICATE` disqualified!)*

#### Decisive Divergence Case & Survival Check
- **Divergence proven live:** Logging in as SuperAdmin (`qa.phase4.sa@libraryos.test`) incremented **Path B (`public.audit_logs`)** from `2,023 → 2,024` and immediately rendered `AUTH.SIGN_IN.SESSION_CREATED` in Row 1 + inspection drawer — while **Path A (`Platform Audit Trail`)** remained at **`0` records**!
- **What must survive a future owner-approved merge:** Path A's sidebar route (`09 → Platform Audit Trail`), mobile card stack (`md:hidden`), formula-injection-safe CSV export (`^[=+\-@\t\r]` escape), `?format=rag` endpoint compatibility, `error.tsx`/`not-found.tsx` links, and any historical row check on `superadmin_security_audit_logs_records` (currently `0` rows in dev DB; production count unknown).

#### Incidental Findings Noted Inside `CMP-001` (Not Bug Counts)
- `system_audit_logs` has leftover `"sample"` copy keys **visible even in live ARIA labels**: `"Sample audit entry 734b6d28-..."` and `"Close sample audit entry"` (plus `COPY.SYSTEM_AUDIT_LOGS_SAMPLE`, `COPY.SAMPLE_ENTRIES`, `COPY.CSV_SAMPLE_NOTICE`).
- `system_audit_logs` drawer supports `log.beforeValue`/`log.afterValue`, yet `SuperadminSystemAuditLogsStoreRepository.listPaginated()` does **not** SELECT `old_value`/`new_value` from `public.audit_logs`.
- `system_audit_logs` CSV export does **not** formula-escape `^[=+\-@\t\r]` like `security_audit_logs` does.
- `system_audit_logs` renders `raw UUID` in `Performed By` column (`77ac0764-...`) and `IP Address` is `—` (`null`) on session login events.
- **Note on local-dev account seeded (owner explicitly requested):** `qa.phase4.sa@libraryos.test` (`userId: 77ac0764-ff0c-4fa6-98a7-3d95cbaaefdc`) created for live read-only Phase 4 verification; password NOT stored in any report/file.

---

### `CMP-002` — Library Impersonation vs Security Dashboard Impersonation (`[x] ASSESSED`)

- **Verification Basis:** **`VERIFIED_LIVE`** (`LIVE_BROWSER_UI` modal/form read-only inspection + `LIVE_HTTP` GET `200`/`304` + `LIVE_DB_SELECT` + `STATIC_ONLY` for `POST` handlers; **zero impersonations submitted!**)
- **`OVERLAP_CLASS`:** **`PARTIAL_OVERLAP`** *(NOT `EXACT_DUPLICATE` — radically different security contracts, target types, JWT minting & audit writes!)*
- **Recommendation:** **`Owner decision or evidence needed`** *(Pending owner policy: Kya Library Account Management se hone wali impersonation ko bhi Path B ki tarah signed JWT + `readOnly` default + `support_access_grants` gate use karna chahiye?)*
- **Assessed on Build:** `features_add_remove @ 6cdec9ba859211122a0dbefe4e6c0e75bbc4475f`
- **Last Proven Write Step:** `NOT_EXECUTED_READ_ONLY` (`0` impersonation rows in `audit_logs` & `superadmin_security_audit_logs_records`; `support_access_grants`: `1` total / `0` active).

| Path A | Path B | Shared kya | Alag kya | User par asar | OVERLAP_CLASS | Faisla |
|---|---|---|---|---|---|---|
| **Library Account Management** → row button **`Login as Library Admin (Impersonate)`** (`POST /api/v1/superadmin/libraries/directory/:id/impersonate`) | **Security & Audit Logs → Security Dashboard** → **`Time-Limited & Logged Admin Impersonation`** (`POST /api/v1/superadmin/security/overview/impersonation`) | Both require verified SuperAdmin + mandatory audit reason + time-bounded audit entry in `public.audit_logs` + `outbox_events` | **Path A** logs audit only (NO signed JWT, NO `support_access_grants` check, fixed `30m`, RW copy, requires `ticketRef`, opens `?impersonateTenant=<id>`); **Path B** targets specific admin/manager email, mints real HS256 JWT, defaults `readOnly=true`, enforces `support_access_grants` for RW, caps `5–60m`, mirror-writes `superadmin_security_audit_logs_records` | Security team aur Library Ops **do alag security guarantees** par kaam kar rahe hain — Path A ka modal `"cryptographically signed"` bolta hai par koi token mint nahi karta! | `PARTIAL_OVERLAP` | **Owner decision or evidence needed** *(Audit-All-First Freeze active)* |

#### Walkthroughs
- **Path A (`Library Impersonation` — `"browser mein dekha (live)"`, modal opened read-only & cancelled):** SuperAdmin login → Sidebar **`02 Library Account Management`** → `http://localhost:3000/superadmin/superadmin_libraries/libraries_overview` → Row action button **`Login as Library Admin (Impersonate)`** → Modal **`Login as Library Admin (Impersonation Mode)`** → **`Cancel`** (zero submit).
- **Path B (`Security Dashboard Impersonation` — `"browser mein dekha (live)"`, form inspected read-only):** SuperAdmin login → Sidebar **`09 Security & Audit Logs`** → **`Security Dashboard`** → `http://localhost:3000/superadmin/superadmin_security/security_overview` → Card **`SuperAdmin Governance & Four-Eyes Safeguards`** → **`Time-Limited & Logged Admin Impersonation`** form (`GET .../admins` → `304`, `0` console errors; zero submit).

#### Complete Field-by-Field UI + API + DB Side-by-Side Diff Table

| Layer | Field / Control / API Key / Rule | Path A (`libraries_overview` impersonate) | Path B (`security_overview` impersonation) | Match? |
|---|---|---|---|---|
| **Nav / UI Entry** | Entry point & container | Row icon button inside `Library Account Management` → Modal dialog | Inline form card inside `Security Dashboard` | `DIFF` |
| **UI Copy** | Heading / mode promise | `Login as Library Admin (Impersonation Mode)` · `"Secure Read/Write Administrative Delegation Session"` | `Time-Limited & Logged Admin Impersonation` · `"Enforce Read-Only Mode (Recommended)"` | `DIFF` |
| **UI Input** | Target selector | Pre-filled library (`name` + raw UUID + `owner` + `email`) | Dropdown **`Target Admin Account`** from live `GET .../admins` (`email (role · branch)`) | `DIFF` |
| **UI Input** | Support Reason | Required (`min 5`, FE `maxLength=250`, BE `max 500`) | Required (`min 10`, FE `maxLength=250`, BE `max 250`) | `DIFF` |
| **UI Input** | `ticketRef` / `ticketId` | FE required **`Linked Support Ticket Reference`** (`maxLength=100`); BE accepts optional `ticketRef`, `ticketId`, `targetUserId` | Absent | `A_ONLY` |
| **UI Input** | Session Duration selector | Absent (hardcoded `30m` on BE) | Dropdown: `15` (Default) / `30` / `60` Minutes (`"Requires VP Approval"` label) | `B_ONLY` |
| **UI Input** | Read-Only Mode checkbox | Absent (RW copy only) | Checkbox **`Enforce Read-Only Mode (Recommended)`** (checked by default) | `B_ONLY` |
| **UI Post-Action** | Tab / launch behavior | Opens new tab `?impersonateTenant=<libraryId>` | Calls mutation; shows toast / returns `accessToken` | `DIFF` |
| **API** | Verb + route | `POST /api/v1/superadmin/libraries/directory/:id/impersonate` | `POST /api/v1/superadmin/security/overview/impersonation` | `DIFF` |
| **API Security** | Target existence check | Validates `libraries` row inside `REPEATABLE READ` (`BUG-0067`) | Validates `superadmin_users_directory_records` by `LOWER(email)` | `DIFF` |
| **API Security** | `support_access_grants` lease check | **None!** (bypasses ticket lease even for RW) | **Enforced when `readOnly=false`** (`SECURITY.OVERVIEW.SUPPORT_GRANT_REQUIRED`) | `B_ONLY` |
| **API Security** | Signed JWT minting | **None!** (returns `{libraryId, auditLogged, requestId, expiresAt}`) | **Real HS256 JWT** (`impersonation:true, impersonatedBy, readOnly, supportGrantId, exp`) | `B_ONLY` |
| **API Security** | VP approval check on 60m | N/A | **None in BE** (label-only; caps `1..60`) | `B_ONLY` |
| **API Response** | `POST` keys returned | `libraryId`, `auditLogged`, `requestId`, `expiresAt` | `sessionId`, `targetEmail`, `durationMinutes`, `readOnly`, `expiresAt`, `loggedAt`, `impersonation`, `supportGrantId`, `accessToken?` | `DIFF` |
| **DB Write** | `public.audit_logs` | Yes — **`LIBRARIES.IMPERSONATION.STARTED`** (`LIBRARY`) | Yes — **`IMPERSONATION_STARTED`** (`ADMIN_IMPERSONATION`) | `EXACT` |
| **DB Write** | `public.outbox_events` | Yes — `LIBRARIES.LIBRARY.UPDATED` | Yes — overview outbox event | `EXACT` |
| **DB Write** | `superadmin_security_audit_logs_records` | **No** | **Yes** (mirror debt write — comment line 206!) | `B_ONLY` |
| **DB Data (Dev)** | Impersonation rows observed (`SELECT`) | `0` rows | `0` rows (`support_access_grants`: `1` total / `0` active) | `EXACT` |
| **Cross-Ref** | Known prior bugs / context | `BUG-0054` (UUID validation), `BUG-0067` (`REPEATABLE READ`) | Context: `support_tickets` ticket-scoped lease (`support_access_grants`) | `DIFF` |

**Match Summary: `Exact: 3 | Diff: 9 | A-Only: 1 | B-Only: 6 | Unverified: 0`** *(total: 19 rows — `EXACT_DUPLICATE` disqualified!)*

#### Decisive Divergence & Owner Question
- **Divergence:** Under **`readOnly=false`** with **zero active `support_access_grants`** (current dev DB state!), **Path B blocks** impersonation (`SECURITY.OVERVIEW.SUPPORT_GRANT_REQUIRED`), while **Path A succeeds** with an audit log row and opens `?impersonateTenant=<id>` **without minting a signed impersonation JWT**.
- **Concrete Owner Question:** *"Kya Library Account Management ka `Login as Library Admin` button bhi Path B ki tarah signed JWT + `readOnly` default + `support_access_grants` lease gate ke saath chale? (Haan hua toh dono ek canonical signed flow use karenge; Nahi hua toh Path A ka `'cryptographically signed'` copy misleading hai.)"*

#### Incidental Findings Noted Inside `CMP-002` (Not Bug Counts)
- **Copy vs code mismatch (Path A):** Modal says `"Impersonation sessions are cryptographically signed"`, yet BE does not mint or sign any JWT token.
- **Label vs code mismatch (Path B):** Dropdown says `"60 Minutes (Requires VP Approval)"`, yet BE only caps `1..60` with zero VP-approval check.
- **Hardcoded break-glass cards (Path B):** `SuperadminSecurityOverviewGovernanceCard.tsx:24-37` renders 2 hardcoded emergency emails (`breakglass.primary@libraryos.internal`, `breakglass.secondary@libraryos.internal`) and masked fingerprints not queried from DB.
- **Raw UUID in UI (Path A):** `Target Facility` displays `MFA Lib 781D94 (a52325b3-d165-4838-84f3-eb9e3e07ff7b)`.
- **Pre-`BUG-0039` lowercase outbox events:** `outbox_events` still has 1 `PENDING` `support.access_lease.granted` and 1 `PENDING` `support.access_lease.revoked`.
- **Console issue (Path A page):** `libraries_overview` logged `1` Chrome issue: `"A form field element should have an id or name attribute (count: 2)"`.

---

### `CMP-003` — Billing Outstanding & Revenue vs Analytics Billing Reports (`[x] ASSESSED`)

- **Verification Basis:** **`VERIFIED_LIVE`** (`LIVE_BROWSER_UI` + `LIVE_HTTP` `200 OK` on both + `LIVE_DB_SELECT` + `STATIC_ONLY` for `POST late-fee` & `POST export`; `0` console errors on both pages!)
- **`OVERLAP_CLASS`:** **`PARTIAL_OVERLAP`** *(NOT `EXACT_DUPLICATE` — same `₹3,540` collected revenue base, distinct workflows!)*
- **Recommendation:** **`Keep both`** *(Path A = overdue dunning & late-fee action queue; Path B = executive MRR/ARR BI reporting & full invoice ledger!)*
- **Assessed on Build:** `features_add_remove @ 6cdec9ba859211122a0dbefe4e6c0e75bbc4475f`

| Path A | Path B | Shared kya | Alag kya | User par asar | OVERLAP_CLASS | Faisla |
|---|---|---|---|---|---|---|
| **Billing & Payments → Outstanding & Revenue** (`/superadmin/superadmin_billing/billing_revenue_reports`) | **Reports & Analytics → Billing & Financial Reports** (`/superadmin/superadmin_analytics/analytics_billing_reports`) | Both read `superadmin_billing_invoices_records` & show **exact same collected total `₹3,540`** live (`3` Paid invoices, `₹540` GST) + Refresh + Export | **Path A** is an **overdue dunning queue** (`0-7d`/`8-30d`/`31-60d`/`60+d`, contact info, **`POST late-fee` write**, `0` pending shown when none past due); **Path B** is **executive BI** (`MRR ₹25,594`, `ARR ₹307,128`, `Pending ₹34,215.28`, `Failed`, `Refunds`, charts, plan-wise breakdown, **8 filters**, **13-row full ledger**, invoice detail modal, audited export) | Finance ops uses Path A to chase overdue tenants & apply late fees; leadership uses Path B for MRR/ARR, trends & full invoice breakdown — removing either breaks a real job! | `PARTIAL_OVERLAP` | **`Keep both`** *(Audit-All-First Freeze active)* |

#### Walkthroughs
- **Path A (`Outstanding & Revenue` — `"browser mein dekha (live)"`):** SuperAdmin login → Sidebar **`06 Billing & Payments`** → **`Outstanding & Revenue`** → `http://localhost:3000/superadmin/superadmin_billing/billing_revenue_reports` → Heading: **`Outstanding Receivables & Revenue Reports`**, KPIs `₹3,540.00` / `₹3,540.00` (`₹540.00 GST Collected`) / `₹0.00` / `₹0.00`, queue **`0 Pending Collections`** (`GET .../outstanding-revenue-reports` → **`200 OK`**, `0` console errors).
- **Path B (`Billing & Financial Reports` — `"browser mein dekha (live)"`):** SuperAdmin login → Sidebar **`10 Reports & Analytics`** → **`Billing & Financial Reports`** → `http://localhost:3000/superadmin/superadmin_analytics/analytics_billing_reports` → Heading: **`Billing & Financial Reports`**, KPIs `₹3,540` / `₹25,594` / `₹307,128` / `₹34,215.28` / `₹0` / `₹0`, **13 records** ledger (`GET .../analytics/billing-reports?...last_30_days...` → **`200 OK`**, `0` console errors).

#### Complete Field-by-Field UI + API + DB Side-by-Side Diff Table

| Layer | Field / Control / API Key / Rule | Path A (`billing_revenue_reports`) | Path B (`analytics_billing_reports`) | Match? |
|---|---|---|---|---|
| **Nav / Siblings** | Top sub-navigation | Billing tabs: `Tax Invoices`, `Transactions & Ledger`, `Outstanding & Revenue` | Analytics tabs: `Platform Reports`, `Billing Reports` | `DIFF` |
| **UI KPI** | Collected Revenue | `MONTHLY COLLECTIONS: ₹3,540.00` + `ANNUAL REVENUE (YTD): ₹3,540.00` | `GROSS PLATFORM REVENUE: ₹3,540` *(selected period)* | `EXACT` |
| **UI KPI** | GST Collected | Shown (`₹540.00 GST Collected`) | Not shown as KPI (per-invoice `taxMinor` in API) | `A_ONLY` |
| **UI KPI** | Overdue Aging Buckets | `0-30 DAYS OVERDUE (₹0.00)`, `31-60+ DAYS OVERDUE (₹0.00)` | Absent | `A_ONLY` |
| **UI KPI** | `MRR` & `ARR` | Absent | **`₹25,594` MRR**, **`₹307,128` YRR/ARR** | `B_ONLY` |
| **UI KPI** | `PENDING INVOICES` (all pending) | Absent *(only counts past-due!)* | **`₹34,215.28` (`10 awaiting payment`)** | `B_ONLY` |
| **UI KPI** | `FAILED PAYMENTS` & `REFUNDS` | Absent | **`₹0` / `₹0`** | `B_ONLY` |
| **UI Visuals** | Charts & Plan breakdown | None | `Revenue Collection & Outstanding Trend` + `Plan-Wise Income Breakdown` | `B_ONLY` |
| **UI Filters** | Filter controls | 2 dropdowns: `Aging Bucket` (`0-7d`/`8-30d`/`31-60d`/`60+d`), `Status` (`Overdue`/`Failed`/`Partially Paid`) | 8 controls: `Search`, `Reset`, `Date Range`, `Library`, `Branch`, `Plan`, `Status`, `Admin`, `Payment` | `DIFF` |
| **UI Table** | Columns & live rows | 6 cols (`Tenant Library`, `Invoice ID`, `Overdue Days`, `Outstanding Amount`, `Primary Contact`, `Dunning Actions`) — **`0` rows** live | 7 cols (`Invoice #`, `Library & Branch`, `Subscription Plan`, `Amount`, `Status`, `Invoice Date`, `Action: View`) — **`13` rows** live | `DIFF` |
| **UI Write** | Apply Late Fee | **`POST .../late-fee`** (double-confirmed penalty write!) | Read-only (no billing mutation) | `A_ONLY` |
| **UI Export** | Export & Print | `Export Aging CSV` | `Export & Print` modal (`POST .../export` audit) | `DIFF` |
| **API** | Live `GET` endpoint | `GET /api/v1/superadmin/billing/outstanding-revenue-reports` (`200 OK`) | `GET /api/v1/superadmin/analytics/billing-reports?dateRange=last_30_days...` (`200 OK`) | `DIFF` |
| **API Live Proof** | Collected amount on same DB | `monthlyCollectionsInr: 3540`, `annualRevenueInr: 3540`, `annualGstInr: 540` | `GROSS: ₹3,540`, `PENDING: ₹34,215.28`, `13` records | `EXACT` |
| **DB Source** | Primary table | `superadmin_billing_invoices_records` (`13` active, `1` soft-deleted Partially Paid) + credit notes | `superadmin_billing_invoices_records` (`13` active) + `libraries` + `plans` + `subscriptions` | `EXACT` |

**Match Summary: `Exact: 3 | Diff: 5 | A-Only: 3 | B-Only: 4 | Unverified: 0`** *(total: 15 rows — `EXACT_DUPLICATE` disqualified!)*

#### Decisive Divergence & Survival Check
- **Divergence proven live today:** All `10` active `Pending` invoices (**`₹34,215.28`**) are **invisible** in Path A (`0 Pending Collections` because none are overdue yet!), while **Path B** displays all **`₹34,215.28`** and **`13` total invoices** + `MRR ₹25,594`!
- **Why `Keep both`:** Removing Path A loses overdue aging buckets + late-fee penalty workflow; removing Path B loses executive MRR/ARR, trend charts, plan breakdown, and multi-filter analytics!

#### Incidental Findings Noted Inside `CMP-003` (Not Bug Counts)
- **Plan attribution:** Live `Plan-Wise Income Breakdown` shows **`Custom / Direct` = 100% (`₹3,540`)** even on named library invoices (`INV-2026-4AAD22`, etc.) — `plan_name` fallback on invoices worth checking separately.
- **Currency decimal formatting drift:** Path B shows `₹3,540` (no paise) on Gross/MRR/ARR but `₹34,215.28` (with paise) on Pending Invoices; Path A consistently displays `.00`.
- **1 soft-deleted `Partially Paid` invoice (`₹944.00`, paid `₹100.00`)** exists in DB (`del: true`) — both screens cleanly exclude it (`deleted_at IS NULL`).

---

### `CMP-004` — DR Cockpit Quick Backup vs Backup Schedules & Policies (`[x] ASSESSED`)

- **Verification Basis:** **`VERIFIED_LIVE`** (`LIVE_BROWSER_UI` pages + both backup modals opened read-only & cancelled via Escape + `LIVE_HTTP` `200 OK` on all 6 GET endpoints + `LIVE_DB_SELECT` + `STATIC_ONLY` for `POST`/engine/scheduler paths; **zero backups triggered**, `0` console errors on both pages!)
- **`OVERLAP_CLASS`:** **`PARTIAL_OVERLAP`** *(NOT `EXACT_DUPLICATE` — Path A = DR cockpit telemetry + broken forked quick-backup engine; Path B = full schedule CRUD + authoritative scheduler-wired engine supporting `TENANT_SNAPSHOT` & optional encryption!)*
- **Recommendation:** **`Merge candidate for owner review`** *(Audit-All-First Freeze active: zero code/UI edits until all `20/20` complete + explicit owner approval! Future cleanup: keep both pages for their distinct jobs — Cockpit vs Schedules — OR point Path A's `Create Local Backup` CTA to Path B's single canonical backup engine & fix the `PLATFORM_FULL` vs `FULL_PLATFORM` mismatch!)*
- **Assessed on Build:** `features_add_remove @ 6cdec9ba859211122a0dbefe4e6c0e75bbc4475f`
- **Last Proven Write Step:** `NOT_EXECUTED_READ_ONLY` (DB shows `2` historical rows — both soft-deleted `deleted_at IS NOT NULL`, `DISK_DUMP_EXISTS: false`; zero writes performed).

| Path A | Path B | Shared kya | Alag kya | User par asar | OVERLAP_CLASS | Faisla |
|---|---|---|---|---|---|---|
| **Data, Backup & DR → Disaster Recovery Cockpit** (`/superadmin/superadmin_data/data_overview` — `Create Local Backup` modal) | **Data, Backup & DR → Backup Schedules & Policies** (`/superadmin/superadmin_data/data_backup_operations` — `Trigger Full Platform Backup` + Schedule CRUD) | Both share the 6-tab DR nav, write to **same PG table** `public.superadmin_backup_operations_records`, run `pg_dump --format=custom` + SHA-256 + `pg_restore --list`, and honestly show `0` active records live | **2 forked backup engines (`99`L vs `199`L) & 2 forked `pg-env` helpers (`63`L vs `75`L)!** Path B is wired into `main.ts:51` scheduler + supports `TENANT_SNAPSHOT` (`18` tables JSONL, `32` live libraries) + `BACKUP_ENCRYPTION_KEY` + Schedule CRUD; Path A has RPO/RTO gauges, storage breakdown & unified activity feed. **Both paths also have a critical `PLATFORM_FULL` vs `FULL_PLATFORM` bug!** | SuperAdmin gets **two backup trigger modals** writing incompatible column sets into the same table; Path A's `Create Local Backup` button **currently fails 100%** because `service.ts:79` maps `FULL_PLATFORM` → `'PLATFORM_FULL'` while its engine checks `!== 'FULL_PLATFORM'`! | `PARTIAL_OVERLAP` | **`Merge candidate for owner review`** *(Audit-All-First Freeze active)* |

#### Walkthroughs
- **Path A (`Disaster Recovery Cockpit` — `"browser mein dekha (live)"`, modal opened read-only & closed via Escape):** SuperAdmin login → Sidebar **`14 Data, Backup & Disaster Recovery`** → **`Disaster Recovery Cockpit`** → `http://localhost:3000/superadmin/superadmin_data/data_overview` → Heading: **`Disaster Recovery & Data Health Cockpit Local Backup & Integrity`**, KPIs **`25%` DR Readiness Score**, **`0` Verified Backups (`0 Policies`)**, **`29.4 MB`**, **`NO_BACKUP` RPO**, **`COMPLIANT` / `1 min` RTO** (`Verify Latest Backup` disabled), `Storage Allocation`, `2` recent activity items (`Export AUDIT_LOGS (CSV)` & `SANDBOX_DRILL`), clicked **`Create Local Backup`** → inspected modal **`Create Local PostgreSQL Backup Snapshot`** → `Escape` (zero submit; 4 `GET`s → `200 OK`, `0` console errors).
- **Path B (`Backup Schedules & Policies` — `"browser mein dekha (live)"`, modal opened read-only & closed via Escape):** SuperAdmin login → Sidebar **`14 Data, Backup & Disaster Recovery`** → **`Backup Schedules & Policies`** → `http://localhost:3000/superadmin/superadmin_data/data_backup_operations` → Heading: **`Automated Backup Schedules & Policies RPO Governance`**, **`Full Platform Disaster Recovery Snapshot`** card, empty state **`No Automated Backup Schedules Configured`**, clicked **`Trigger Full Platform Backup`** → inspected modal **`Trigger Full Platform Backup`** → `Escape` (zero submit; `GET .../schedules` `total:0` + `GET .../libraries` `32` items → `200 OK`, `0` console errors).

#### Complete Field-by-Field UI + API + DB Side-by-Side Diff Table

| Layer | Field / Control / API Key / Rule | Path A (`data_overview` Quick Backup) | Path B (`data_backup_operations`) | Match? |
|---|---|---|---|---|
| **Nav / Siblings** | Sub-navigation tabs | Same 6 tabs under `Data, Backup and Disaster Recovery Navigation` | Same 6 tabs under `Data, Backup and Disaster Recovery Navigation` | `EXACT` |
| **UI Telemetry** | RPO/RTO gauges, storage breakdown & unified activity feed | Present (`25%` score, `29.4 MB`, `pg_stat_user_tables` breakdown, 5-type activity feed) | Absent (links to `data_restore_operations` for history) | `A_ONLY` |
| **UI Purpose** | Primary workflow | DR health cockpit + on-demand local snapshot trigger | Automated schedule CRUD governance + manual platform/tenant backup trigger | `DIFF` |
| **UI Button** | Trigger CTA & Modal Title | `Create Local Backup` → `Create Local PostgreSQL Backup Snapshot` / `Run Local Backup` | `Trigger Full Platform Backup` → `Trigger Full Platform Backup` / `Start Full Backup` | `DIFF` |
| **UI Modal** | Snapshot Name / Label | `Snapshot Identifier *` (`snapshotName`, min 3 / max 64) | `Snapshot Label` (`snapshotLabel`, min 3 / max 64) | `EXACT` |
| **UI Modal** | Backup Scope options | 3 options: `FULL_PLATFORM`, `TENANT_DATABASE_ONLY`, `BLOB_STORAGE_ONLY` | 4 options: `FULL_PLATFORM`, `TENANT_DATABASES`, `TENANT_SNAPSHOT`, `BINARY_BLOBS` | `DIFF` |
| **UI Modal** | Single-Tenant Library Picker | Absent | Conditional `Target Library` dropdown (`GET .../libraries`, **`32` live libraries**) for `TENANT_SNAPSHOT` | `B_ONLY` |
| **UI Modal** | `Dual-Cloud Replication Sync` toggle | Absent in UI (hardcoded `false` in RHF defaults) | Visible checkbox (copy admits writes to `LOCAL_DISK` only; BE hardcodes `dualCloudSync: false`) | `B_ONLY` |
| **UI Modal** | `Include Full Audit Logs Trail` toggle | Absent | Visible checkbox (default checked; **metadata-only** — `pg_dump` always dumps whole DB) | `B_ONLY` |
| **UI Modal** | Audit Reason field | `Audit Reason / Change Memo *` (FE max `255`, BE Zod max `500`) | `Audit Reason / Justification` (FE textarea `maxLength=1000` vs FE Zod/BE DTO max `255`!) | `DIFF` |
| **UI Modal** | Honest Local-Mode Note | Explicitly states `backend/uploads/platform/backups/`, `pg_dump`, SHA-256, `pg_restore --list`, no cloud/KMS | Card & checkbox state `LOCAL_DISK` / cloud & KMS pending | `EXACT` |
| **UI Schedules** | Policy CRUD (Create/Edit/Toggle/Delete) | Absent (`0` controls) | Full CRUD (`Create Backup Policy`, `Create First Backup Policy`, edit, toggle, soft-delete) | `B_ONLY` |
| **API** | Live GET & Command endpoints | `GET metrics`, `rpo-rto-status`, `recent-activity`, `storage-breakdown` (`200 OK`); `POST quick-backup` | `GET /schedules`, `GET /libraries` (`200 OK`); `POST full-platform-backup`, `schedules` CRUD | `DIFF` |
| **BE RBAC** | Permission strings | `superadmin.data_resilience.view` / `.manage` | `superadmin.backup.view` / `.trigger` | `DIFF` |
| **BE Scope Bug** | **`PLATFORM_FULL` vs `FULL_PLATFORM` guard** | **`service.ts:79` maps `FULL_PLATFORM`→`'PLATFORM_FULL'`, `backup-engine.helper.ts:71` rejects `!== 'FULL_PLATFORM'`** (`TENANT_SNAPSHOT_NOT_IMPLEMENTED` — **100% broken!**) | **`command.controller.ts:110` defaults omitted scope→`'PLATFORM_FULL'`, `engine.helper.ts:101` rejects `!== 'FULL_PLATFORM'`** (`TENANT_LIBRARY_ID_REQUIRED` — also breaks `TENANT_DATABASES` & `BINARY_BLOBS`!) | `DIFF` |
| **BE Engine** | Helper module & capabilities | Forked `superadmin-data-resilience-backup-engine.helper.ts` (`99`L) — **NO** encryption, **NO** tenant snapshot | Authoritative `superadmin-backup-operations-engine.helper.ts` (`199`L) — `BACKUP_ENCRYPTION_KEY` + 18-table `TENANT_SNAPSHOT` JSONL | `DIFF` |
| **BE Env Helper** | `pg-env.helper.ts` (forked!) | `63`L: checks `PG_BIN_DIR`, `MASTER_DB_NAME`, `DB_USERNAME`, `PATH` first | `75`L: checks `PG_DUMP_PATH`/`PG_RESTORE_PATH`/`PSQL_PATH`, `POSTGRES_DB`/`USER`/`PASSWORD`, fixed dirs first | `DIFF` |
| **BE Encryption** | At-rest encryption handling | Always plaintext `.dump`, `encryption_mode: 'NONE'` (ignores DTO `'AES_256_GCM'`); regex allows `.dump` only | Supports `.dump.enc`/`.jsonl.enc` when `BACKUP_ENCRYPTION_KEY` set (**currently `False` in `.env`**); `service.ts:99-100` STILL hardcodes `encryptionMode: 'NONE'`! | `DIFF` |
| **Scheduler** | Automated execution (`main.ts:51`) | Not wired (manual UI only) | **Wired** to `CoreBackgroundSchedulerService` (`onBackupScheduleDue`) | `B_ONLY` |
| **Audit / Outbox** | Event naming & live DB rows | `DATA_OVERVIEW_QUICK_BACKUP_COMPLETED` (`backup_snapshot`), outbox `DATA_OVERVIEW.QUICK_BACKUP.QUEUED` (`1` `DEAD_LETTER`) | `BACKUP.OPERATION.COMPLETED`/`FAILED` (`BACKUP_OPERATION`), `BACKUP.SCHEDULE.*` (`BACKUP_SCHEDULE`), outbox `BACKUP.SCHEDULE.DELETED` (`1` `DEAD_LETTER`) | `DIFF` |
| **DB Schema** | Shared table & overloaded columns | Same table `public.superadmin_backup_operations_records` — writes `snapshot_name`, `backup_type`, `encryption_mode`, `dual_region_sync`, `encryption_algorithm` | Same table — writes `snapshot_label`, `snapshot_number`, `storage_target`, `encryption_standard`, `dual_cloud_sync`, `include_audit_logs`, `database_version` | `DIFF` |
| **Live Consistency** | Active records on dev DB | `0` Verified Backups, `0` Policies, `NO_BACKUP`, `25%` DR score (`0` console errors; both DB rows soft-deleted) | `0` Schedules (`total: 0`), `32` libraries (`0` console errors) | `EXACT` |
| **Download** | Archive stream headers & filename | `GET backup/:id/download` (`X-Checksum-Sha256`, `<sanitized-name>.dump`) | `GET :id/download` (`X-Checksum-Sha256`, `SNP-XXXXXXXX.dump` — wrong ext for `.dump.enc`/`.jsonl`!) | `DIFF` |

**Match Summary: `Exact: 4 | Diff: 13 | A-Only: 1 | B-Only: 5 | Unverified: 0`** *(total: 23 rows — `EXACT_DUPLICATE` disqualified!)*

#### Decisive Divergence & Survival Check
- **Decisive code + DB proof:** Same PG table `superadmin_backup_operations_records` holds **two incompatible column vocabularies** and **two reversed scope strings** (`PLATFORM_FULL` on `EXECUTION` vs `FULL_PLATFORM` on `SCHEDULE`), powered by **two forked engines**. Worse, `main.ts:51` uses Path B's engine, while Path A's `service.ts:79` breaks its own `FULL_PLATFORM` quick-backup call!
- **What must survive any future owner-approved consolidation:** Path A's DR telemetry cockpit (RPO/RTO gauges, `pg_stat_user_tables` storage breakdown, 5-type activity feed), Path B's schedule CRUD + `TENANT_SNAPSHOT` JSONL + `BACKUP_ENCRYPTION_KEY` support + scheduler integration, and a **single** canonical backup engine helper with normalized `scope = 'FULL_PLATFORM'`.

#### Incidental Findings Noted Inside `CMP-004` (Not Bug Counts)
- **Path A `Quick Backup` 100% scope mismatch bug:** `superadmin-data-resilience.service.ts:79` rewrites `'FULL_PLATFORM'` to `'PLATFORM_FULL'`, while `superadmin-data-resilience-backup-engine.helper.ts:71` rejects anything `!== 'FULL_PLATFORM'`!
- **Path B `TENANT_DATABASES` / `BINARY_BLOBS` / default `'PLATFORM_FULL'` mismatch:** `superadmin-backup-operations-engine.helper.ts:101` sends every non-`'FULL_PLATFORM'` scope into the `TENANT_SNAPSHOT` branch requiring `libraryId`.
- **Path A dead RTO query (`read.repository.ts:50-54`):** `SELECT MAX(duration_seconds) AS rto_sec FROM (SELECT 0::int AS duration_seconds WHERE false) d` always returns `null`, causing UI to display hardcoded **`1 min`** whenever `passedDrills > 0`!
- **Path B `maxLength=1000` vs Zod `255`** on `Audit Reason / Justification` textarea; **metadata-only `includeAuditLogs`** toggle; **hardcoded `.dump`** download filename even for `.dump.enc`/`.jsonl`.
- **Cross-ref `BUG-0036`** (Phase 2 fixed `BACKUP.SCHEDULE.DELETED` outbox registry); `BACKUP_ENCRYPTION_KEY_SET: False` in local `backend/.env`.
- **`DISK_DUMP_EXISTS: false`** — historical `2026-12-24` dump row (`dc76c33d-...`) is soft-deleted and absent from disk.

---

### `CMP-005` — DR Cockpit Restore Drill vs Restore & Sandbox Drills (`[x] ASSESSED`)

- **Verification Basis:** **`VERIFIED_LIVE`** (`LIVE_BROWSER_UI` both pages + `LIVE_HTTP` `200 OK` on all 7 `GET`s + `LIVE_DB_SELECT` + `STATIC_ONLY` for `POST`/verification engines; **zero drills/restores triggered**, `0` console errors on both pages!)
- **`OVERLAP_CLASS`:** **`PARTIAL_OVERLAP`** *(NOT `EXACT_DUPLICATE` — both run identical read-only SHA-256 + `pg_restore --list` verification into the same table, while Path B also owns the Snapshot Catalog, per-snapshot checksum verify, and `CONFIRM-RESTORE` verification modal!)*
- **Recommendation:** **`Merge candidate for owner review`** *(Audit-All-First Freeze active: zero code/UI edits until all `20/20` complete + explicit owner approval! Future cleanup: keep both pages for Cockpit vs Restore Console, unify the verification engine & `pg-env` helper into **one** canonical implementation, and align drill status/RTO reporting so Path A & B stop contradicting each other on the exact same DB row!)*
- **Assessed on Build:** `features_add_remove @ 6cdec9ba859211122a0dbefe4e6c0e75bbc4475f`
- **Last Proven Write Step:** `NOT_EXECUTED_READ_ONLY` (`1` historical `SANDBOX_DRILL` row `ba1fe4c8-...` written `2026-12-24` by Path A; zero writes executed).

| Path A | Path B | Shared kya | Alag kya | User par asar | OVERLAP_CLASS | Faisla |
|---|---|---|---|---|---|---|
| **Data, Backup & DR → Disaster Recovery Cockpit** (`/superadmin/superadmin_data/data_overview` — `Verify Latest Backup`) | **Data, Backup & DR → Restore & Sandbox Drills** (`/superadmin/superadmin_data/data_restore_operations` — `Trigger Disaster Drill` + Snapshot Catalog + Restore Modal) | Both share 6-tab DR nav, write `SANDBOX_DRILL` to **same PG table** `public.superadmin_restore_operations_records`, run identical **read-only** SHA-256 + `pg_restore --list` (no destructive restore!), and honestly disable the drill button when `0` active snapshots exist | **3rd forked `pg-env` + `engine` helper!** Path A writes `status='COMPLETED'` (shows **`1 min`** RTO from dead `WHERE false` query!), auto-picks latest backup; Path B writes `status='VERIFIED_READY'` (shows **`—` / `Not tested yet`** RTO!), accepts explicit `{ snapshotId, notes }`, and owns **Snapshot Catalog + `verify-checksum` + `CONFIRM-RESTORE` modal** | **Live same-row contradiction!** Row `ba1fe4c8-...` reads **`1 min` / `COMPLIANT`** on Path A vs **`—` / `Not tested yet` / `VERIFIED & PASSED`** on Path B! | `PARTIAL_OVERLAP` | **`Merge candidate for owner review`** *(Audit-All-First Freeze active)* |

#### Walkthroughs
- **Path A (`DR Cockpit` — `"browser mein dekha (live)"`):** Sidebar **`14 Data, Backup & Disaster Recovery`** → **`Disaster Recovery Cockpit`** → `Archive Verification Drill (RTO)` card → **`COMPLIANT`**, **`VERIFIED DRILL TIME: 1 min`**, **`Pass Rate: 100%`**, button **`Verify Latest Backup`** disabled (`"Create a local backup snapshot first to enable verification."`; `0` console errors).
- **Path B (`Restore & Sandbox Drills` — `"browser mein dekha (live)"`):** Sidebar **`14 Data, Backup & Disaster Recovery`** → **`Restore & Sandbox Drills`** → `http://localhost:3000/superadmin/superadmin_data/data_restore_operations` → Heading: **`Point-in-Time Restore & Verification Drills`**, KPIs `0` / `0` / **`VERIFIED & PASSED`**, **`Measured Drill Time (RTO): — (Not tested yet)`**, **`SHA-256 Bit-Identical`**, button **`Trigger Disaster Drill`** disabled, empty catalog **`No Backup Snapshots Yet`** (`GET .../overview`, `/snapshots`, `/drills` → **`200 OK`**, `0` console errors).

#### Complete Field-by-Field UI + API + DB Side-by-Side Diff Table

| Layer | Field / Control / API Key / Rule | Path A (`data_overview` `Verify Latest Backup`) | Path B (`data_restore_operations`) | Match? |
|---|---|---|---|---|
| **Nav / Siblings** | Sub-navigation tabs | Same 6 tabs under `Data, Backup and Disaster Recovery Navigation` | Same 6 tabs under `Data, Backup and Disaster Recovery Navigation` | `EXACT` |
| **UI Purpose** | Primary workflow | DR health cockpit (`RPO/RTO`, storage breakdown, unified feed) + quick verify shortcut | Dedicated restore/verification console (drill card + snapshot catalog + `CONFIRM-RESTORE` modal) | `DIFF` |
| **UI Drill Button** | Label & empty-backup disabled state | `Verify Latest Backup` (disabled when `0` backups) | `Trigger Disaster Drill` (disabled when `0` snapshots) | `EXACT` |
| **UI Payload** | Target snapshot selection | Empty body — auto-picks latest `COMPLETED` backup | Explicit `{ snapshotId, notes }` | `DIFF` |
| **UI Catalog** | Snapshot History & filters | Absent (only recent 10-per-type activity feed) | Dedicated catalog (`All`/`Full Snapshots`/`Incremental`/`Tenant Scoped`, debounced search, pagination) | `B_ONLY` |
| **UI Actions** | Per-snapshot verify & `CONFIRM-RESTORE` modal | Absent | `POST snapshots/:id/verify-checksum` + double-verified `CONFIRM-RESTORE` modal | `B_ONLY` |
| **UI Telemetry** | RPO/RTO gauges & storage breakdown | Present (`25%` score, `29.4 MB`, `pg_stat_user_tables`, 5-type feed) | Absent (only Drill Card RTO tile) | `A_ONLY` |
| **Live Drill Status** | Same DB row (`ba1fe4c8-...`) | `COMPLIANT` / `Pass Rate: 100%` | `VERIFIED & PASSED` (`overview.lastDrillResult.status = "PASSED"`) | `DIFF` |
| **Live RTO Value** | **Same DB row (`ba1fe4c8-...`)** | **`1 min`** *(hardcoded fallback — dead SQL `WHERE false` in `read.repository.ts:50-54`!)* | **`—` (`Not tested yet`)** *(`simulatedRtoMinutes: null` hardcoded in `read.repository.ts:88`!)* | `DIFF` |
| **API** | Live GET & Command endpoints | `GET metrics`, `rpo-rto-status`, `recent-activity`, `storage-breakdown` (`200 OK`); `POST .../overview/restore-drill` | `GET overview`, `snapshots`, `drills` (`200 OK`); `POST .../sandbox-drill`, `/restore`, `/snapshots/:id/verify-checksum` | `DIFF` |
| **BE RBAC** | Permission strings | `superadmin.data_resilience.view` / `.manage` | `superadmin.restore.view` / `.execute` | `DIFF` |
| **BE Engine** | Verification algorithm | Streaming SHA-256 + `pg_restore --list` (`.dump` only; `99`L helper) | Streaming SHA-256 + `pg_restore --list` (`.dump` only; `69`L **3rd forked helper!**) | `EXACT` |
| **BE Env Helper** | `pg-env.helper.ts` | Fork #1 (`63`L — `PG_BIN_DIR`, `PATH` first) | Fork #3 (`41`L — `PG_RESTORE_PATH`, fixed dirs first) | `DIFF` |
| **BE Status Written** | New drill row `status` | **`COMPLETED`** (looks "PASSED" in Path B reader!) | **`VERIFIED_READY`** (mapped to `'VERIFICATION_ONLY'` — honest!) | `DIFF` |
| **BE Safety** | Destructive restore / isolation | Read-only check only (no DB restore) | Read-only check only (`sandboxIsolationVerified: false`, `tenantIsolationPass: false`, `tenantIsolationGuarantee: false`) | `EXACT` |
| **BE Scope Norm.** | `PLATFORM_FULL` vs `FULL_PLATFORM` | N/A (ignores `scope`, picks latest `COMPLETED`) | Explicitly normalizes `FULL`, `FULL_PLATFORM`, `PLATFORM_FULL`, `GLOBAL` in `listSnapshotsAsync`! | `B_ONLY` |
| **Audit / Outbox** | Event naming & DB rows | `DATA_OVERVIEW_RESTORE_DRILL_EXECUTED` (`restore_drill`), outbox `DATA_OVERVIEW.RESTORE_DRILL.EXECUTED` (`1` `DEAD_LETTER`) | `RESTORE_SANDBOX_DRILL_TRIGGERED` / `RESTORE_OPERATION_REQUESTED` / `RESTORE_SNAPSHOT_CHECKSUM_VERIFIED`, outbox `RESTORE.*` | `DIFF` |
| **DB Schema** | Shared table | `public.superadmin_restore_operations_records` (`1` live row `ba1fe4c8-...`, `SANDBOX_DRILL`) | Same table `public.superadmin_restore_operations_records` | `EXACT` |

**Match Summary: `Exact: 5 | Diff: 9 | A-Only: 1 | B-Only: 3 | Unverified: 0`** *(total: 18 rows — `EXACT_DUPLICATE` disqualified!)*

#### Decisive Divergence & Survival Check
- **Decisive live proof:** Exact same DB row `ba1fe4c8-7d74-47fc-94cc-929c33247fe9` renders **`1 min` RTO** on Path A vs **`—` (`Not tested yet`)** on Path B — and new drills write **`COMPLETED`** (Path A) vs **`VERIFIED_READY`** (Path B), making Path A's drill appear stronger than Path B's own!
- **What must survive a future owner-approved consolidation:** Keep Path A's DR telemetry cockpit & Path B's Snapshot Catalog / `verify-checksum` / `CONFIRM-RESTORE` modal, unify **all 3** forked `pg-env.helper.ts` + verification helpers inside `superadmin-data` into one canonical engine, and report real measured `durationMs` + consistent `'VERIFIED_READY'` status everywhere.

#### Incidental Findings Noted Inside `CMP-005` (Not Bug Counts)
- **3 forked `pg-env.helper.ts` files inside `superadmin-data`** (`data-overview` `63`L, `data-backup-operations` `75`L, `data-restore-operations` `41`L) with inconsistent env var precedence.
- **Path B `POST /restore` is verification-only:** Even after typing `CONFIRM-RESTORE`, `executeRestore()` only runs SHA-256 + `pg_restore --list` and writes `VERIFIED_READY` (explicitly documented in audit note & UI banner — honest, though modal button reads destructive!).
- **`.dump`-only regex in Path B (`engine.helper.ts:17`):** Cannot verify `.dump.enc`, `.jsonl`, or `.jsonl.enc` created by `data_backup_operations` when `BACKUP_ENCRYPTION_KEY` is enabled or `TENANT_SNAPSHOT` is chosen.
- **Dead RTO SQL query in Path A (`read.repository.ts:50-54`)** and hardcoded `simulatedRtoMinutes: null` in Path B (`read.repository.ts:88`) — neither displays the real `duration_seconds`/`durationMs`!
- **`restore-operations/drills` live response** shows `durationSeconds: 0` while `reason` contains `"in 36ms"`.

---

### `CMP-006` — Global Settings Data Retention vs Archive & Retention Rules (`[x] ASSESSED`)

- **Verification Basis:** **`VERIFIED_LIVE`** (`LIVE_BROWSER_UI` both pages + `LIVE_HTTP` `200 OK` on all 4 `GET`s + `LIVE_DB_SELECT` + `STATIC_ONLY` reader grep & scheduler audit; **zero saves/sweeps executed!**)
- **`OVERLAP_CLASS`:** **`CONFLICTING_COPY_OR_DEAD_TOGGLE`** *(NOT `EXACT_DUPLICATE` — Path A Section 6 is a dead settings store with **0** backend runtime readers & dishonest S3 Glacier/replication copy; Path B is the actual scheduler-evaluated retention governance console!)*
- **Recommendation:** **`Merge candidate for owner review`** *(Audit-All-First Freeze active: zero edits until all `20/20` complete + explicit owner approval! Future cleanup: keep Path B as the sole authoritative retention console; convert Path A Section 6 into a read-only summary/redirect link pointing to Path B & remove dead `autoBackupSchedule` dropdown that duplicates `data_backup_operations`!)*
- **Assessed on Build:** `features_add_remove @ 6cdec9ba859211122a0dbefe4e6c0e75bbc4475f`
- **Last Proven Write Step:** `NOT_EXECUTED_READ_ONLY` (`1` historical `DATA_ARCHIVAL.SWEEP.EXECUTED` audit log `2026-12-24`; zero writes executed).

| Path A | Path B | Shared kya | Alag kya | User par asar | OVERLAP_CLASS | Faisla |
|---|---|---|---|---|---|---|
| **Global Settings → Platform Rules & Defaults** (`/superadmin/superadmin_settings/settings_general` — Section `6. Data Retention, Compliance & Automated Backups`) | **Data, Backup & DR → Archive & Retention Rules** (`/superadmin/superadmin_data/data_archive_retention`) | Both reference data retention & `3 years` / `1095 days` audit trail baseline; Path A literally links **`Open Data Module 14`** → Path B | **Path A** saves `data_retention` JSONB (`90d` member logs, `3y` audit, `180d` punch, `14d` trash purge, `DAILY` backup) with **0 runtime readers** & claims S3 Glacier auto-purge; **Path B** manages per-entity rules (`CLOSED_PATRONS`, `SECURITY_AUDIT_TRAILS`, etc.), legal holds, archive catalog & **is read by `CoreBackgroundSchedulerService`** in honest **`NON_DESTRUCTIVE_EVALUATION`** mode | An admin changing retention days or backup frequency in Global Settings believes S3 Glacier purge/backup changed — **nothing actually reads those values!** | `CONFLICTING_COPY_OR_DEAD_TOGGLE` | **`Merge candidate for owner review`** *(Audit-All-First Freeze active)* |

#### Walkthroughs
- **Path A (`settings_general` Section 6 — `"browser mein dekha (live)"`):** Sidebar **`16 Global Settings`** → **`Platform Rules & Defaults`** → Section **`6. Data Retention, Compliance & Automated Backups`** (`90 Days`, `3 Years`, `180 Days`, `14 Days`, `Daily at 02:00 AM UTC (Recommended)`, link `Open Data Module 14` → `data_archive_retention`; `GET /api/v1/superadmin/settings/general` → `200 OK`; `1` Chrome form-label issue `[issue] No label associated with a form field`).
- **Path B (`data_archive_retention` — `"browser mein dekha (live)"`):** Sidebar **`14 Data, Backup & Disaster Recovery`** → **`Archive & Retention Rules`** → KPIs `0` / `0 B` / `0` / `0`, honest banner (`"Sweeps evaluate eligible record counts non-destructively — automatic S3/Glacier offload or hard-purge cron workers are not enabled."`), empty rules table (`Run Archival Sweep` disabled), empty Archive Catalog (`GET .../retention/overview`, `/rules`, `/archive/records` → **`200 OK`**, `0` console errors).

#### Complete Field-by-Field UI + API + DB Side-by-Side Diff Table

| Layer | Field / Control / API Key / Rule | Path A (`settings_general` Sec 6) | Path B (`data_archive_retention`) | Match? |
|---|---|---|---|---|
| **Nav / Cross-Link** | Navigation to Path B | Section 6 header link **`Open Data Module 14`** → `data_archive_retention` | Sidebar `14 Data, Backup & DR → Archive & Retention Rules` | `EXACT` |
| **UI Purpose** | Primary workflow | 1 of 9 flat form sections inside `Platform Rules & Defaults` | Dedicated console: KPI cards, rules CRUD table, `Run Archival Sweep`, Archive Catalog, legal holds | `DIFF` |
| **UI Field** | `Member Access Logs Retention` | `90 Days` (`7–3650`, persisted in JSONB) | Absent as flat field (modeled per-entity rule) | `A_ONLY` |
| **UI Field** | `SuperAdmin Audit Trail Retention` | `3 Years` (`1–10` years = `1095` days) | Default API fallback `purgeAfterDays: 1095` (`archiveAfterDays: 365`) | `EXACT` |
| **UI Field** | `Member Biometric & Punch Logs` | `180 Days` (`30–1825`) | Absent (closest rule type: `ARCHIVED_SEAT_LOGS`) | `A_ONLY` |
| **UI Field** | `Soft-Deleted Records Auto-Purge` | `14 Days` (`1–90`) | Absent (minimum `purgeAfterDays` in Zod is **`90` days** — contradicts `14`!) | `DIFF` |
| **UI Field** | `Automated DB Snapshot Frequency` | `DAILY` (`HOURLY`/`DAILY`/`WEEKLY` — dead toggle, overlaps `CMP-004`!) | Absent (Path B only has `autoPurgeSchedule`: `DAILY`/`WEEKLY`/`MONTHLY`) | `A_ONLY` |
| **UI Honesty** | Cloud / S3 Glacier & purge copy | **Dishonest claim:** `"automatically moved to cold S3 Glacier storage or permanently purged"` + `"multi-region cold buckets"` | **Honest banner:** `"non-destructively — automatic S3/Glacier offload or hard-purge cron workers are not enabled"` + `"(Policy Label)"` | `DIFF` |
| **UI Actions** | Rules CRUD, Sweep & Archive Catalog | Absent | `Create Retention Rule`, `Run Archival Sweep` (disabled at `0` rules), filters, Legal Hold, Unarchive | `B_ONLY` |
| **API** | Live `GET` endpoints | `GET /api/v1/superadmin/settings/general` (`200 OK`) | `GET .../retention/overview`, `/rules`, `/archive/records` (`200 OK`) | `DIFF` |
| **DB Live Rows** | Table row counts (`library_os_master`) | `superadmin_settings_general_records`: **`1` row** (`data_retention` populated) | `policies_records`: **`0`**, `retention_rules`: **`0`**, `archive_records`: **`0`**, `legal_holds`: **`0`** | `DIFF` |
| **BE Readers** | Backend runtime readers | **`0` readers** of `data_retention` / `autoBackupSchedule` outside `settings_general` itself! | Read by **`CoreBackgroundSchedulerService`** (`core-scheduler-sweeps.helper.ts:199`) | `DIFF` |
| **Scheduler Mode** | Execution behavior | Never read or executed by scheduler | `NON_DESTRUCTIVE_EVALUATION` (updates `last_run_at`, counts old `audit_logs`, `archivedRecords: 0`) | `B_ONLY` |
| **Audit / Outbox** | Retention history in DB | `0` retention-specific audit logs | `DATA_ARCHIVAL.SWEEP.EXECUTED` (`1` `audit_logs` + `1` `DEAD_LETTER` outbox row from `2026-12-24`) | `B_ONLY` |
| **Legal Holds** | Hold tracking & double-count risk | Absent | `superadmin_legal_holds` + `policies_records` (`record:%`) — `getOverviewStatsAsync()` sums **both**! | `B_ONLY` |
| **Legacy Tables** | Secondary table alongside active | `superadmin_settings_platform_settings` (`0` rows, unused legacy) | `superadmin_retention_rules` (`0` rows, still read as fallback by Path B & scheduler!) | `DIFF` |

**Match Summary: `Exact: 2 | Diff: 7 | A-Only: 3 | B-Only: 4 | Unverified: 0`** *(total: 16 rows — `EXACT_DUPLICATE` disqualified!)*

#### Decisive Divergence & Survival Check
- **Decisive proof:** Changing any value in `settings_general` Section 6 (`90d` / `3y` / `180d` / `14d` / `DAILY` backup) writes JSONB that **no runtime service, scheduler, backup engine, or archival sweep ever reads** (`0` readers in `backend/src`), while Path B (`data_archive_retention`) is wired to `CoreBackgroundSchedulerService` and honestly warns that sweeps are non-destructive!
- **What must survive a future owner-approved consolidation:** Keep Path B's per-entity retention rules, legal hold tracking, archive catalog & honest non-destructive banner; keep Path A's cross-link (`Open Data Module 14`) but replace dead editable inputs (or wire them explicitly) and remove the dishonest S3 Glacier / multi-region copy.

#### Incidental Findings Noted Inside `CMP-006` (Not Bug Counts)
- **`settings_general` dead `autoBackupSchedule` dropdown** also duplicates `data_backup_operations` (`CMP-004`) with **0** scheduler readers.
- **`settings_general` Chrome DevTools `[issue]`:** `No label associated with a form field (count: 1)`.
- **Path B `getOverviewStatsAsync()` double-count risk:** Sums `holdStats` (`superadmin_legal_holds`) + `jsonHoldStats` (`policies_records` `record:%`) without deduplicating `archive_record_id`.
- **Dual-store fallback:** Path B and scheduler still read both `superadmin_data_archival_policies_records` (`rule:%`) and `superadmin_retention_rules` (`0` rows in both currently).
- **Outbox:** `DATA_ARCHIVAL.SWEEP.EXECUTED` has `1` historical `DEAD_LETTER` row (`2026-12-24`).

---

### `CMP-007` — Global Settings Password Policy vs Security Password Policy (`[x] ASSESSED`)

- **Verification Basis:** **`VERIFIED_LIVE`** (`LIVE_BROWSER_UI` both pages + `LIVE_HTTP` `200 OK` on both `GET`s + `LIVE_DB_SELECT` + `STATIC_ONLY` `core-password-policy.helper.ts` & reader grep; **zero saves executed!**)
- **`OVERLAP_CLASS`:** **`CONFLICTING_COPY_OR_DEAD_TOGGLE`** *(NOT `EXACT_DUPLICATE` — live **`10 chars / 90 days`** in dead Path A vs **`12 chars / 95 days`** in active Path B, PLUS `Argon2id` label vs actual `scryptSync` hashing!)*
- **Recommendation:** **`Merge candidate for owner review`** *(Audit-All-First Freeze active: zero edits until all `20/20` complete + explicit owner approval! Future cleanup: make Path B the single authoritative password policy — add it to sidebar or link cleanly from `Login Security & MFA`, remove duplicate editable password inputs from Path A Section 3 keeping only `Open Security Module 09`, and align hashing label with actual `scrypt` or migrate engine!)*
- **Assessed on Build:** `features_add_remove @ 6cdec9ba859211122a0dbefe4e6c0e75bbc4475f`
- **Last Proven Write Step:** `NOT_EXECUTED_READ_ONLY` (`settings_general` updated `2026-12-24`; `password_policy_records` updated `2026-12-14`; zero writes executed).

| Path A | Path B | Shared kya | Alag kya | User par asar | OVERLAP_CLASS | Faisla |
|---|---|---|---|---|---|---|
| **Global Settings → Platform Rules & Defaults** (`/superadmin/superadmin_settings/settings_general` — Section `3. Password & MFA Security Policies`, password fields) | **Security → Password Policy** *(direct URL / Section 3 cross-link: `/superadmin/superadmin_security/security_password_policy`)* | Both store `upper`, `numbers`, `symbol` = `true` and have empty legacy non-`_records` tables (`0` rows); Path A links **`Open Security Module 09`** → Path B | **Path A** shows **`10` chars / `90` days** (**`0` auth readers!**); **Path B** shows **`12` chars / `95` days**, `require_lowercase`, `prevent_history_count: 5`, **`Argon2id` selector** & live strength simulator — **and IS read by `core-password-policy.helper.ts`!** *(MFA/session/lockout fields in Sec 3 are tracked separately in `CMP-008`.)* | SuperAdmin editing min length (`10→14`) or expiry (`90→60`) in Global Settings sees **zero effect** on real password enforcement! Meanwhile Path B promises **`Argon2id (RFC 9106)`** while backend actually hashes with **`scryptSync`**! | `CONFLICTING_COPY_OR_DEAD_TOGGLE` | **`Merge candidate for owner review`** *(Audit-All-First Freeze active)* |

#### Walkthroughs
- **Path A (`settings_general` Sec 3 — `"browser mein dekha (live)"`):** Sidebar **`16 Global Settings`** → **`Platform Rules & Defaults`** → Section **`3. Password & MFA Security Policies`** (`Min Length: 10`, `Upper/Numbers/Special: checked`, `Expiry: Every 90 Days`, link **`Open Security Module 09`** → `security_password_policy`; `GET .../settings/general` → `200 OK`).
- **Path B (`security_password_policy` — `"browser mein dekha (live)"`):** Direct URL / Path A link (**not listed in left sidebar!**) → `http://localhost:3000/superadmin/superadmin_security/security_password_policy` → Heading: **`Password & Credential Policy`**, KPIs **`12 Chars` / `4 / 4 Factors` / `95 Days` / `Argon2id`**, `Prevent History Reuse: 5`, **`Argon2id (Winner PHC)`** pressed (`bcrypt` inactive), strength simulator (`GET /api/v1/superadmin/security/password-policy` → **`200 OK`**, `1` verbose DOM note: `Password field is not contained in a form`).

#### Complete Field-by-Field UI + API + DB Side-by-Side Diff Table

| Layer | Field / Control / API Key / Rule | Path A (`settings_general` Sec 3 — pw fields) | Path B (`security_password_policy`) | Match? |
|---|---|---|---|---|
| **Nav / Cross-Link** | Navigation & sidebar visibility | In sidebar (`16 → Platform Rules & Defaults`); links **`Open Security Module 09`** → Path B | **Hidden from sidebar** (only reachable via Path A link or direct URL) | `DIFF` |
| **UI Purpose** | Scope of screen | 1 of 9 sections (mixes password + MFA + session + failed login) | Dedicated password complexity, rotation, history & hashing page | `DIFF` |
| **UI Field** | `Minimum Password Length` | **`10` chars** (`8–32` spinbutton) | **`12` chars** (`8–128` spinbutton) | `DIFF` |
| **UI Field** | `Require Uppercase` | `true` (checked) | `true` (checked) | `EXACT` |
| **UI Field** | `Require Numeric Digits` | `true` (checked) | `true` (checked) | `EXACT` |
| **UI Field** | `Require Special Characters` | `true` (checked) | `true` (checked) | `EXACT` |
| **UI Field** | `Require Lowercase` | Absent | `true` (checked) | `B_ONLY` |
| **UI Field** | `Password Expiry (Days)` | **`90` days** (dropdown: `Never`/`30`/`60`/`90`/`180`) | **`95` days** (spinbutton `1–365`) | `DIFF` |
| **UI Field** | `Prevent History Reuse` | Absent | **`5` passwords** (`1–24`, enforced in `core-password-policy.helper.ts`!) | `B_ONLY` |
| **UI Field** | `Hashing Engine` (`Argon2id`/`bcrypt`) | Absent | Prominent selector + `64 MiB` card (**dead toggle**: backend uses `scryptSync`!) | `B_ONLY` |
| **UI Tool** | `Strength & Entropy Simulator` | Absent | Live textbox + eye toggle (`[DOM]` verbose warning) | `B_ONLY` |
| **API** | Live `GET` endpoint | `GET /api/v1/superadmin/settings/general` (`200 OK`) | `GET /api/v1/superadmin/security/password-policy` (`200 OK`) | `DIFF` |
| **DB Source** | Active table & `updated_at` | `superadmin_settings_general_records.security_policy` (`2026-12-24`) | `superadmin_security_password_policy_records` (`2026-12-14`) | `DIFF` |
| **DB Legacy** | Empty non-`_records` twin | `superadmin_settings_platform_settings` (`0` rows) | `superadmin_security_password_policies` (`0` rows) | `EXACT` |
| **BE Readers** | Active auth/policy readers | **`0` auth readers** of `settings_general.security_policy`! | **`core-password-policy.helper.ts`** reads `length`, `upper`, `require_lowercase`, `require_numbers`, `symbol`, `prevent_history_count` *(cross-ref `BUG-0114`)* | `DIFF` |
| **Runtime Gap** | Expiry & Hashing algorithm | Not loaded anywhere | `expiry` (`95`) **not selected** in `loadCorePlatformPasswordPolicy()`; `hashing_algorithm` (`Argon2id`) **ignored** (`scryptSync` used!) | `DIFF` |

**Match Summary: `Exact: 4 | Diff: 8 | A-Only: 0 | B-Only: 4 | Unverified: 0`** *(total: 16 rows — `EXACT_DUPLICATE` disqualified!)*

#### Decisive Divergence & Survival Check
- **Decisive live + code proof:** Same dev DB simultaneously holds **`10 chars / 90 days`** in `settings_general` (**0** readers) AND **`12 chars / 95 days / Argon2id`** in `security_password_policy_records` (read by `core-password-policy.helper.ts` — matching Phase 3 `BUG-0114`'s `12`-char policy!). Worse, `core-password-policy.helper.ts` runs **`scryptSync`** and doesn't load `expiry` or `hashing_algorithm`!
- **What must survive a future owner-approved consolidation:** Keep Path B as the sole password policy editor (linked cleanly from sidebar or Security module), replace Path A's editable password fields with a read-only summary + `Open Security Module 09` link, and either align the hashing UI copy to `scrypt` or implement `Argon2id`/`bcrypt` + expiry enforcement.

#### Incidental Findings Noted Inside `CMP-007` (Not Bug Counts)
- **`Argon2id` / `bcrypt` selector is display-only:** `core-password-policy.helper.ts` exclusively verifies/hashes via Node `crypto.scryptSync`.
- **`expiry` (`95` days) not loaded** by `loadCorePlatformPasswordPolicy()` (`core-password-policy.helper.ts:45`).
- **`security_password_policy` missing from left sidebar** (`09 Security & Audit Logs` skips it).
- **Cross-ref `BUG-0114`:** Phase 3 aligned FE stale `8`-char checks to match Path B's `12`-char policy (confirming Path B is authoritative!).
- **Verbose Chrome DOM message** on Path B simulator: `Password field is not contained in a form`.

---

### `CMP-008` — Global Settings Security Policy vs Login Security & MFA (`[x] ASSESSED`)

- **Verification Basis:** **`PARTIAL_LIVE`** (Path A `LIVE_BROWSER_UI` + `LIVE_HTTP 200 OK` from `CMP-006`; Path B1/B2 **`LIVE_HTTP 401` unauth gate** + **`LIVE_DB_SELECT`** + **`STATIC_ONLY`** source/reader proof; **Path B1/B2 authenticated DOM pending owner re-login after server restart!**)
- **`OVERLAP_CLASS`:** **`CONFLICTING_COPY_OR_DEAD_TOGGLE`** *(NOT `EXACT_DUPLICATE` — **3-way live DB conflict**: `settings_general` `5/30/SUPERADMIN_ONLY` dead store vs active `login_policy_records` `6/15` vs active `mfa_policy_records` `enabled=false`!)*
- **Recommendation:** **`Merge candidate for owner review`** *(Audit-All-First Freeze active: zero edits until all `20/20` complete + explicit owner approval! Future cleanup: keep B1 & B2 as authoritative security policies, expose `security_mfa` clearly in sidebar or tab inside `Login Security & MFA`, remove duplicate editable MFA/timeout/lockout fields from Path A Section 3, and verify/wire the 7 unconsumed toggles in B1!)*
- **Assessed on Build:** `features_add_remove @ 6cdec9ba859211122a0dbefe4e6c0e75bbc4475f`
- **Last Proven Write Step:** `NOT_EXECUTED_READ_ONLY` (`MFA_ENABLED: 5`, `SECURITY_MFA_RESET: 4` in `audit_logs`; zero writes executed).

| Path A | Path B1 / B2 | Shared kya | Alag kya | User par asar | OVERLAP_CLASS | Faisla |
|---|---|---|---|---|---|---|
| **Global Settings → Platform Rules & Defaults** (`/superadmin/superadmin_settings/settings_general` — Sec 3 MFA/timeout/lockout fields) | **B1:** Security → **Login Security & MFA** (`/superadmin/superadmin_security/security_login_security`)<br>**B2:** **MFA** *(hidden route: `/superadmin/superadmin_security/security_mfa`)* | All 3 represent login/MFA policy and each has an empty legacy non-`_records` twin (`0` rows) | **Path A** (`5` fails, `30m` timeout, `"SUPERADMIN_ONLY"`) has **`0` auth readers!** **B1** (`6` fails, `15m` timeout, `30m` lock, `force_logout=true`) & **B2** (`enabled=false`, `enforced_for_superadmin=true`, `13` enrollments) **ARE read by `public-auth-sign-in-read.repository.ts`**! Plus B1 holds **7 unconsumed toggles** (`progressive_delay`, `ip_auto_quarantine`, `captcha_trigger`, `single_concurrent_session`, `invite_expiry_hours`, `reset_token_expiry_mins`, `suspicious_travel_alert`) | **3 contradictory truths in PG!** Editing MFA, timeout, or failed-login lockout in Global Settings does **nothing**; meanwhile sidebar `"Login Security & MFA"` never exposes `security_mfa`! | `CONFLICTING_COPY_OR_DEAD_TOGGLE` | **`Merge candidate for owner review`** *(Audit-All-First Freeze active)* |

#### Walkthroughs
- **Path A (`settings_general` Sec 3 — `"browser mein dekha (live)"` during `CMP-006`):** `MFA Enforcement Level: SuperAdmin Only (Recommended)`, `Session Inactivity Timeout: 30 Minutes`, `Max Failed Login Lockout: 5 Attempts` (`GET .../settings/general` → `200 OK`).
- **Path B1 (`security_login_security` — `PARTIAL_LIVE`: live `401` auth gate + DB + code; authenticated browser DOM pending re-login after server restart):** Route mounted at `/superadmin/superadmin_security/security_login_security` (`GET /api/v1/superadmin/security/login-security` → **`401 Unauthorized`** unauth). Zero links to `security_mfa`.
- **Path B2 (`security_mfa` — `PARTIAL_LIVE`: live `401` auth gate + DB + code; authenticated browser DOM pending re-login after server restart):** Hidden direct URL `/superadmin/superadmin_security/security_mfa` (`GET /api/v1/superadmin/security/mfa` → **`401 Unauthorized`** unauth). Cross-ref `BUG-0103`.

#### Complete Field-by-Field UI + API + DB Side-by-Side Diff Table

| Layer | Field / Control / API Key / Rule | Path A (`settings_general` Sec 3) | Path B1 (`security_login_security`) / Path B2 (`security_mfa`) | Match? |
|---|---|---|---|---|
| **Nav / Sidebar** | Sidebar visibility & cross-link | In sidebar (`16 → Platform Rules & Defaults`) | B1 in sidebar (`09 → Login Security & MFA`); **B2 hidden from sidebar, `0` links from B1!** | `DIFF` |
| **UI Live Check** | Authenticated DOM post-restart | Verified live in `CMP-006` (`200 OK`) | **Pending re-login after server restart** (`401` unauth gate verified live; source components read!) | `UNVERIFIED` |
| **UI Field** | `MFA Enforcement` | `"SUPERADMIN_ONLY"` (`Disabled`/`Optional`/`SuperAdmin Only`/`All Admins`) | B2: `enabled: false`, `enforced_for_superadmin: true`, `enforced_for_library_admin: false` *(`BUG-0103`)* | `DIFF` |
| **UI Field** | `MFA Methods` | Static `"TOTP / Authenticator"` badge | B2: 4 radio methods (`TOTP`, `FIDO2`, `Email OTP`, `SMS OTP`; DB `["TOTP"]`) | `DIFF` |
| **UI Field** | `Step-Up Auth & Grace Logins` | Absent | B2: `step_up_auth: false`, `grace_logins: 1` | `B_ONLY` |
| **UI Field** | `Recovery Codes & Enrollments` | Absent | B2: recovery modal (`0` backup codes) + enrollment table (`13` rows in `user_mfa_enrollments`) | `B_ONLY` |
| **UI Field** | `Session Inactivity Timeout` | **`30` mins** (`15`/`30`/`60`/`120`/`240`) | B1: **`15` mins** (`1–10080` spinbutton) | `DIFF` |
| **UI Field** | `Max Failed Login Lockout` | **`5` attempts** (`3`/`5`/`10`) | B1: **`6` attempts** (`1–20` spinbutton) | `DIFF` |
| **UI Field** | `Account Lockout Duration` | Absent | B1: **`30` mins** (`1–1440`) | `B_ONLY` |
| **UI Field** | `Force Logout on Password Reset` | Absent | B1: **`true`** (enforced via `findPlatformLoginPolicy()`) | `B_ONLY` |
| **UI Toggles** | 7 extra security flags in B1 | Absent | B1: `progressive_delay=true`, `ip_auto_quarantine=true`, `captcha_trigger=false`, `single_concurrent_session=false`, `invite_expiry_hours=48`, `reset_token_expiry_mins=30`, `suspicious_travel_alert=true` (**`0` auth readers!**) | `B_ONLY` |
| **UI Table** | `Locked Accounts Manager` | Absent | B1: unlock & recovery link table (`account_locks: 0`; overlaps `CMP-014`) | `B_ONLY` |
| **API** | Live endpoint check | `GET .../settings/general` (`200 OK` in `CMP-006`) | B1: `GET .../security/login-security` (`401` unauth); B2: `GET .../security/mfa` (`401` unauth) | `DIFF` |
| **DB Active** | Table & `updated_at` | `settings_general_records.security_policy` (`1` row, `2026-12-24`) | B1: `login_policy_records` (`1` row, `2026-12-14`); B2: `mfa_policy_records` (`1` row, `2026-12-14`) | `DIFF` |
| **DB Legacy** | Empty non-`_records` twin | `platform_settings` (`0`) | B1: `login_policies` (`0`); B2: `mfa_policies` (`0`) | `EXACT` |
| **BE Readers** | `auth-sign-in` runtime readers | **`0` auth readers!** | B1: **`public-auth-sign-in-read.repository.ts:246` + `session-refresh.service.ts:188`** (4 cols only); B2: **`public-auth-sign-in-read.repository.ts:295`** (3 cols) | `DIFF` |
| **Audit Logs** | Security policy/MFA history | `0` MFA/lockout policy audit rows | B2: `MFA_ENABLED: 5`, `SECURITY_MFA_RESET: 4` | `B_ONLY` |
| **Cross-Link** | Related password policy link | Links `Open Security Module 09` → `security_password_policy` (`CMP-007`) | Related module `CMP-007` | `EXACT` |

**Match Summary: `Exact: 2 | Diff: 8 | A-Only: 0 | B-Only: 7 | Unverified: 1`** *(total: 18 rows — `EXACT_DUPLICATE` disqualified; `1` `UNVERIFIED` row = authenticated B1/B2 browser DOM pending re-login!)*

#### Decisive Divergence & Survival Check
- **Decisive live DB + code proof:** Auth enforces **`max_failed=6` / `session_timeout=15`** (`login_policy_records`) and **`enabled=false`** (`mfa_policy_records`), completely ignoring **`maxFailedLogins=5` / `sessionTimeoutMinutes=30` / `mfaEnforcement="SUPERADMIN_ONLY"`** in `settings_general`!
- **What must survive a future owner-approved consolidation:** Keep B1 & B2 as the authoritative login/MFA policies, expose B2 in the sidebar (or tab inside `"Login Security & MFA"`), replace Path A's editable MFA/timeout/lockout controls with read-only links, and audit/wire B1's 7 unconsumed toggles.

#### Incidental Findings Noted Inside `CMP-008` (Not Bug Counts)
- **7 unconsumed policy toggles in `superadmin_security_login_policy_records`:** `progressive_delay`, `ip_auto_quarantine`, `captcha_trigger`, `single_concurrent_session`, `invite_expiry_hours`, `reset_token_expiry_mins`, `suspicious_travel_alert` have **0** readers outside `security-login-security`.
- **`security_mfa` missing from sidebar & unlinked from `security_login_security`** despite sidebar item label `"Login Security & MFA"`.
- **Cross-ref `BUG-0103`:** Phase 3 fixed contradictory `"Mandatory"` KPI on `security_mfa` when master `enabled=false`.
- **Server restart note:** Re-login in Chrome tab 1 (`http://localhost:3000/auth/login`) needed to upgrade `CMP-008` B1/B2 and upcoming comparisons to `LIVE_VERIFIED`.

---

### `CMP-009` — Platform Branding vs Library Config Defaults vs General Platform Identity (`[x] ASSESSED`)

- **Verification Basis:** **`PARTIAL_LIVE`** (Path C `LIVE_BROWSER_UI` + `LIVE_HTTP 200 OK` from `CMP-006`; Path A/B **`LIVE_HTTP 401` unauth gate** + **`LIVE_DB_SELECT`** across all 3 active + 3 legacy tables + **`STATIC_ONLY`** cross-module reader grep; **Path A/B authenticated DOM pending owner re-login after server restart!**)
- **`OVERLAP_CLASS`:** **`CONFLICTING_COPY_OR_DEAD_TOGGLE`** *(NOT `EXACT_DUPLICATE` — **3-way live drift** on app name, primary/accent colors, logo, and timezone format, AND **`0` cross-module runtime readers** of either `branding_records` or `library_config_records`!)*
- **Recommendation:** **`Merge candidate for owner review`** *(Audit-All-First Freeze active: zero edits until all `20/20` complete + explicit owner approval! Future cleanup: decide one canonical owner for platform identity/branding vs tenant onboarding defaults — wire actual consumers or clearly label non-enforced fields!)*
- **Assessed on Build:** `features_add_remove @ 6cdec9ba859211122a0dbefe4e6c0e75bbc4475f`
- **Last Proven Write Step:** `NOT_EXECUTED_READ_ONLY` (`branding`: `2026-12-16T18:21Z`, `library_config`: `2026-12-16T13:32Z`, `general`: `2026-12-24T20:31Z`; zero writes executed).

| Path A | Path B | Path C | Shared kya | Alag kya | OVERLAP_CLASS | Faisla |
|---|---|---|---|---|---|---|
| **Platform Branding & White-label** (`/superadmin/superadmin_settings/settings_branding`) | **Library Configuration Defaults** (`/superadmin/superadmin_settings/settings_library_configuration`) | **Platform Rules & Defaults** (`/superadmin/superadmin_settings/settings_general` — identity fields) | All 3 live in sidebar `16 Global Settings`, store `"Library OS"`, hold `1` active row + `1` empty legacy twin (`0` rows), and expose `GET/PUT` (`401` unauth) | **A:** `#6366F1` / `#4F46E5` + `tagline` (**`0` readers!**); **B:** `"Library OS E2E Updated"`, `#4f46e5` / `#0ea5e9`, `"Asia/Kolkata (IST)"`, **PLUS** `grace_period=5` / `penalty=50` / UPI / payment / notification defaults (**`0` readers!**); **C:** `platform_name`, `support_email`/`phone`, `"Asia/Kolkata"`, `default_language` (**only `gst_tax_config` read!**) | `CONFLICTING_COPY_OR_DEAD_TOGGLE` | **`Merge candidate for owner review`** *(Audit-All-First Freeze active)* |

#### Walkthroughs
- **Path A (`settings_branding` — `PARTIAL_LIVE`):** `GET /api/v1/superadmin/settings/branding` → live **`401 Unauthorized`** unauth; authenticated DOM pending re-login.
- **Path B (`settings_library_configuration` — `PARTIAL_LIVE`):** `GET /api/v1/superadmin/settings/library-configuration` → live **`401 Unauthorized`** unauth; redirect alias `settings_general?view=settings_library_configuration` verified in `settings_general/page.tsx:24-33`; authenticated DOM pending re-login.
- **Path C (`settings_general` — `"browser mein dekha (live)"` in `CMP-006`):** `GET /api/v1/superadmin/settings/general` → `200 OK` (and `401` unauth post-restart).

#### Complete Field-by-Field UI + API + DB Side-by-Side Diff Table

| Layer | Field / Control / API Key / Rule | Path A (`settings_branding`) | Path B (`settings_library_configuration`) | Path C (`settings_general`) | Match? |
|---|---|---|---|---|---|
| **Nav / Sidebar** | Sidebar entry | `16 → Platform Branding & White-label` | `16 → Library Configuration Defaults` *(+ redirect alias)* | `16 → Platform Rules & Defaults` | `EXACT` |
| **UI Live Check** | Authenticated DOM post-restart | **Pending re-login** (`401` live!) | **Pending re-login** (`401` live!) | Verified live in `CMP-006` (`200 OK`) | `UNVERIFIED` |
| **Data** | App / Platform / Library Name | `library_name: "Library OS"` | **`app_name: "Library OS E2E Updated"`** & `library_name: "Library OS"` | `platform_name: "Library OS"` | `DIFF` |
| **Data** | `Tagline` | `"E2E Knowledge Hub Verified"` | Absent | Absent | `A_ONLY` |
| **Data** | `Primary Color` | **`"#6366F1"`** (Indigo-500) | **`"#4f46e5"`** (Indigo-600) | Absent | `DIFF` |
| **Data** | `Accent / Secondary Color` | **`accent_color: "#4F46E5"`** | **`secondary_color: "#0ea5e9"`** (Sky-500) | Absent | `DIFF` |
| **Data** | `Logo / Favicon URL` | `logo_url: null` | `logo_url: null` | `platform_logo_url: ""`, `favicon_url: ""` | `DIFF` |
| **Data** | `Timezone` | Absent | **`"Asia/Kolkata (IST)"`** (display suffix!) | **`"Asia/Kolkata"`** (IANA string!) | `DIFF` |
| **Data** | `Currency` | Absent | `"INR (₹)"` | `"INR (₹)"` | `EXACT` |
| **Data** | `Support Contact & Language` | Absent | Absent | `support_email`, `support_phone`, `default_language: "en"` | `DIFF` |
| **Data** | `Grace / Penalty / Auto-Suspend` | Absent | **`grace_period: 5`**, `penalty_per_day: 50.00`, `days_before: 10`, `enable_late_fees/auto_suspend/auto_restore: true` | `subscription_grace.paymentGracePeriodDays: 7` *(see `CMP-011`)* | `DIFF` |
| **Data** | `Payments & Notifications` | Absent | `upi_id`, `upi_qr_url`, `accept_cash/upi/card/bank`, `notifications_enabled`, `notification_channel: "EMAIL"` | `api_config` (`Twilio`/`AWS SES` — see `CMP-012`) | `DIFF` |
| **API** | Live endpoint check | `GET/PUT .../settings/branding` (`401` unauth) | `GET/PUT .../settings/library-configuration` (`401` unauth) | `GET/PUT .../settings/general` (`200 OK` live in `CMP-006`, `401` unauth) | `DIFF` |
| **DB Active** | Table & `updated_at` | `branding_records` (`1` row, `2026-12-16T18:21Z`) | `library_config_records` (`1` row, `2026-12-16T13:32Z`) | `settings_general_records` (`1` row, `2026-12-24T20:31Z`) | `DIFF` |
| **DB Legacy** | Empty non-`_records` twin | `branding_settings` (`0`) | `library_configuration_defaults` (`0`) | `platform_settings` (`0`) | `EXACT` |
| **BE Readers** | Cross-module backend readers | **`0` readers!** | **`0` readers!** | **`4` readers** (`gst_tax_config` **only** — `0` readers of brand/currency/timezone!) | `DIFF` |

**Match Summary: `Exact: 3 | Diff: 11 | A-Only: 1 | B-Only: 0 | Unverified: 1`** *(total: 16 rows — `EXACT_DUPLICATE` disqualified; `1` `UNVERIFIED` row = Path A/B authenticated DOM pending re-login!)*

#### Decisive Divergence & Survival Check
- **Decisive DB + grep proof:** Same dev DB stores **`#6366F1`/`#4F46E5` + `"Library OS"`** (`branding_records`) vs **`#4f46e5`/`#0ea5e9` + `"Library OS E2E Updated"` + `"Asia/Kolkata (IST)"`** (`library_config_records`) vs **`"Library OS"` + `"Asia/Kolkata"`** (`settings_general_records`) — and **zero** cross-module runtime readers consume any of those branding/name/color/timezone fields!
- **What must survive a future owner-approved consolidation:** Keep one single source of truth for **platform brand identity** (name, logo, favicon, colors, tagline, support contact, IANA timezone, currency) and keep tenant onboarding defaults cleanly scoped & actually read during library/branch provisioning.

#### Incidental Findings Noted Inside `CMP-009` (Not Bug Counts)
- **Grace period 3-way conflict preview:** `library_config_records` stores `grace_period: 5`, `settings_general` stores `paymentGracePeriodDays: 7`, and `billing_failure_policies` has `0` rows (covered further in `CMP-011`).
- **Timezone format mismatch:** `"Asia/Kolkata (IST)"` (Path B) vs `"Asia/Kolkata"` IANA (Path C).
- **`app_name` test residue:** `"Library OS E2E Updated"` left in `library_config_records`.
- **`settings_general` cross-module reader grep proof:** Only `gst_tax_config` is consumed by 4 files (`billing-invoices-auto-generate`, `billing-invoices-promo.helper`, `subscriptions-overview-auto-invoice.helper`, `core-scheduler-sweeps.helper`).

---

### `CMP-010` — Global Settings Maintenance Mode vs System Health Gate Flag (`[x] ASSESSED`)

- **Verification Basis:** **`PARTIAL_LIVE`** (Path A `LIVE_BROWSER_UI` + `200 OK` from `CMP-006`; Path B **`LIVE_HTTP 401` unauth gate** on `/superadmin/system/health-overview` & `/api/v1/...` + **`LIVE_DB_SELECT`** + **`STATIC_ONLY`** source + `middleware.ts` + reader grep; **Path B authenticated DOM pending owner re-login after restart!**)
- **`OVERLAP_CLASS`:** **`CONFLICTING_COPY_OR_DEAD_TOGGLE`** *(NOT `EXACT_DUPLICATE` — **double dead toggle**: neither blocks HTTP traffic, Path A dishonestly claims reverse-proxy intercept, Path B honestly warns `"not auto-enforced at runtime"`!)*
- **Recommendation:** **`Merge candidate for owner review`** *(Audit-All-First Freeze active: zero edits until all `20/20` complete + explicit owner approval! Future cleanup: keep ONE single maintenance switch (either wire real middleware/guard enforcement or clearly mark as policy-only), and remove the dishonest `"Instantly switch the edge reverse proxy"` copy from Path A!)*
- **Assessed on Build:** `features_add_remove @ 6cdec9ba859211122a0dbefe4e6c0e75bbc4475f`
- **Last Proven Write Step:** `NOT_EXECUTED_READ_ONLY` (`settings_general`: `enabled=false`; `system_health_overview_records`: `0` rows; `0` platform maintenance-mode audit rows!).

| Path A | Path B | Shared kya | Alag kya | User par asar | OVERLAP_CLASS | Faisla |
|---|---|---|---|---|---|---|
| **Global Settings → Platform Rules & Defaults** (`/superadmin/superadmin_settings/settings_general` — Sec `5. Global Maintenance Mode & Emergency Controls`) | **System Health & Monitoring → Releases & Feature Controls** (`/superadmin/superadmin_system/system_health_overview?tab=releases` — `Emergency Maintenance Gate`) | Both persist a maintenance flag in PG (`0` runtime readers in BE or `middleware.ts`!), `0` audit events, Path A links **`Open System Health 15`** → Path B | **Path A** adds `message`, `estimatedDowntime`, `emergencyBypassKey`, `whitelistedIps` & **dishonestly claims** `"Instantly switch the edge reverse proxy into maintenance intercept mode"`; **Path B** stores boolean `maintenance_gate` inside 6-flag killswitch grid & **honestly warns** `"does not block live traffic yet"` | **Emergency incident risk!** An operator flipping either switch during an outage gets **zero traffic blocking** — and Path A gives false confidence that the edge proxy locked out users! | `CONFLICTING_COPY_OR_DEAD_TOGGLE` | **`Merge candidate for owner review`** *(Audit-All-First Freeze active)* |

#### Walkthroughs
- **Path A (`settings_general` Sec 5 — `"browser mein dekha (live)"` in `CMP-006`):** `Enable Global Maintenance Mode` (unchecked), `Estimated Downtime: 30 Minutes`, empty `message` / `emergencyBypassKey` / `whitelistedIps`, link **`Open System Health 15`** → `system_health_overview` (`200 OK`).
- **Path B (`system_health_overview?tab=releases` — `PARTIAL_LIVE`):** `GET /api/v1/superadmin/system/health-overview` → live **`401 Unauthorized`** unauth (also note `/system/health` & `/system/health/overview` are `404`!); authenticated DOM pending re-login.

#### Complete Field-by-Field UI + API + DB Side-by-Side Diff Table

| Layer | Field / Control / API Key / Rule | Path A (`settings_general` Sec 5) | Path B (`system_health_overview?tab=releases`) | Match? |
|---|---|---|---|---|
| **Nav / Cross-Link** | Navigation | Sec 5 links **`Open System Health 15`** → `system_health_overview` | Sidebar `15 → Releases & Feature Controls` (`?tab=releases`) | `EXACT` |
| **UI Live Check** | Authenticated DOM post-restart | Verified live in `CMP-006` (`200 OK`) | **Pending re-login** (`401` auth gate verified live; TSX read!) | `UNVERIFIED` |
| **UI Control** | Maintenance toggle | Checkbox `Enable Global Maintenance Mode` inside 9-section form | Toggle switch `Emergency Maintenance Gate` (`High-Impact`) in 6-flag grid | `DIFF` |
| **UI Copy Honesty** | Runtime enforcement claim | **Dishonest:** `"Instantly switch the edge reverse proxy into maintenance intercept mode"` | **Honest:** `"persisted only; does not block live traffic yet"` / `"Policy Flags Only"` | `DIFF` |
| **UI Extra Fields** | Message / Downtime / Bypass / IPs | `message`, `estimatedDowntime: "30 Minutes"`, `emergencyBypassKey`, `whitelistedIps` | Absent (boolean flag only) | `A_ONLY` |
| **UI Siblings** | Other flags & deployments | Absent | 5 other flags (`apiRateLimiter`, `queueWorkers`, `dbReadReplicaRouter`, `webhookEgress`, `apmDistributedTracing`) + deployments/rollback grid | `B_ONLY` |
| **API** | Live endpoint check | `GET/PUT .../settings/general` (`200 OK` in `CMP-006`, `401` unauth) | `GET/POST .../system/health-overview` (`401` unauth live!) | `DIFF` |
| **DB Active** | Table & row count | `settings_general_records.maintenance` (**`1` row**, `enabled: false`) | `system_health_overview_records.maintenance_gate` (**`0` rows**!) | `DIFF` |
| **Enforcement** | BE + `frontend/src/middleware.ts` | **`0` runtime readers!** | **`0` runtime readers!** | `EXACT` |
| **Sync** | Cross-table sync between A & B | Independent isolated DB column (no sync with B) | Independent isolated DB column (no sync with A) | `DIFF` |
| **Audit Logs** | Platform maintenance history | `0` platform maintenance-mode audit rows *(only `ASSET_MAINTENANCE_*` for physical assets!)* | `0` platform maintenance-mode audit rows | `EXACT` |
| **Other Flags** | Policy-only metadata pattern | N/A | All 6 Path B flags explicitly `"Policy Flags Only (Not Auto-Enforced)"` | `B_ONLY` |

**Match Summary: `Exact: 3 | Diff: 5 | A-Only: 1 | B-Only: 2 | Unverified: 1`** *(total: 12 rows — `EXACT_DUPLICATE` disqualified; `1` `UNVERIFIED` row = Path B authenticated DOM pending re-login!)*

#### Decisive Divergence & Survival Check
- **Decisive code + DB proof:** Neither `superadmin_settings_general_records.maintenance` nor `superadmin_system_health_overview_records.maintenance_gate` is read by ANY guard, controller, service, scheduler, or Next.js `middleware.ts` (`0` hits). Path A misleads operators into believing it switches an edge reverse proxy; Path B honestly discloses policy-only status.
- **What must survive a future owner-approved consolidation:** Keep ONE maintenance-mode configuration (combining Path A's `message`/`estimatedDowntime`/`whitelistedIps`/`bypassKey` fields with Path B's clear operational home & honest status banner) — and wire real enforcement before claiming HTTP 503 blocking!

#### Incidental Findings Noted Inside `CMP-010` (Not Bug Counts)
- **All 6 killswitches in `SuperadminSystemHealthKillswitchesConfig.ts` are honestly labeled policy-only** (persisted metadata, zero runtime guards).
- **`system_health_overview_records` is currently empty (`0` rows)** — UI displays `INITIAL_FLAGS` / `INITIAL_DEPLOYMENTS` defaults until saved.
- **`emergencyBypassKey` field** is stored inside `settings_general.maintenance` JSONB (empty string in dev DB) — if ever wired, requires constant-time comparison + vault/secret handling rather than plaintext JSONB.

---

### `CMP-011` — Global Settings Subscription Grace vs Billing Failure Policy (`[x] ASSESSED`)

- **Verification Basis:** **`PARTIAL_LIVE`** (Path A `LIVE_BROWSER_UI` + `200 OK` from `CMP-006`; Path B **`LIVE_HTTP 401` unauth gate** + **`LIVE_DB_SELECT`** across all 3 grace stores + **`STATIC_ONLY`** `core-background-scheduler.service.ts:264-267` & reader grep; **Path B authenticated DOM pending owner re-login after restart!**)
- **`OVERLAP_CLASS`:** **`CONFLICTING_COPY_OR_DEAD_TOGGLE`** *(NOT `EXACT_DUPLICATE` — `settings_general.subscription_grace` has **0** billing/scheduler readers, `superadmin_billing_failure_policies` has **`0` rows causing silent dunning no-op**, AND `library_config_records` stores a **3rd** conflicting grace period of **`5` days**!)*
- **Recommendation:** **`Merge candidate for owner review`** *(Audit-All-First Freeze active: zero edits until all `20/20` complete + explicit owner approval! Future cleanup: keep `superadmin_billing_failure_policies` as single authoritative dunning/grace store (seed `'default'` row!), link Path A Sec 7 directly to `billing_invoices` instead of `plans_pricing_catalog`, and reconcile/remove dead grace controls in Path A & `library_config_records`!)*
- **Assessed on Build:** `features_add_remove @ 6cdec9ba859211122a0dbefe4e6c0e75bbc4475f`
- **Last Proven Write Step:** `NOT_EXECUTED_READ_ONLY` (`superadmin_billing_failure_policies`: `0` rows; zero writes executed).

| Path A | Path B | Shared kya | Alag kya | User par asar | OVERLAP_CLASS | Faisla |
|---|---|---|---|---|---|---|
| **Global Settings → Platform Rules & Defaults** (`/superadmin/superadmin_settings/settings_general` — Sec `7. Subscription Lifecycle & Grace Period Rules`) | **Billing & Payments → Tax Invoices & Billing** (`/superadmin/superadmin_billing/billing_invoices` — `failure-policy`) | Both default to `7` grace days & `autoSuspend = true` (and `library_config_records` holds a 3rd value: **`5` days**) | **Path A** (`1` row, `14d` trial, `3d` reminder, `readOnlyDuringGrace`, `proratePlanUpgrades`) has **`0` billing/scheduler readers** & links to `plans_pricing_catalog`! **Path B** (`max_retries=3`, `retry_interval_hours=24`, WhatsApp/Email failure toggles) IS read by **4 production files incl. `CoreBackgroundSchedulerService`** — **but table has `0` rows today!** | **Silent billing failure!** `runBillingDunningSweep()` executes `if (!policy) return { retried: 0, suspended: 0 }` — **auto-dunning & auto-suspend are completely OFF today** despite Path A showing `autoSuspendOverdue: true`! | `CONFLICTING_COPY_OR_DEAD_TOGGLE` | **`Merge candidate for owner review`** *(Audit-All-First Freeze active)* |

#### Walkthroughs
- **Path A (`settings_general` Sec 7 — `"browser mein dekha (live)"` in `CMP-006`):** `Default Free Trial: 14 Days`, `Overdue Grace Period: 7 Days`, `Renewal Reminder Lead: 3 Days`, `Auto-Suspend`, `Read-Only During Grace`, `Prorate Upgrades` all checked; header link **`Open Plans Module 05`** → `plans_pricing_catalog` (`200 OK`).
- **Path B (`billing_invoices` `failure-policy` — `PARTIAL_LIVE`):** `GET /api/v1/superadmin/billing/invoices/failure-policy` → live **`401 Unauthorized`** unauth; authenticated DOM pending re-login.

#### Complete Field-by-Field UI + API + DB Side-by-Side Diff Table

| Layer | Field / Control / API Key / Rule | Path A (`settings_general` Sec 7) | Path B (`billing_invoices` `failure-policy`) | Match? |
|---|---|---|---|---|
| **Nav / Cross-Link** | Related module link | Links **`Open Plans Module 05`** → `plans_pricing_catalog` *(NOT `billing_invoices`!)* | Lives inside `06 Billing & Payments → Tax Invoices & Billing` | `DIFF` |
| **UI Live Check** | Authenticated DOM post-restart | Verified live in `CMP-006` (`200 OK`) | **Pending re-login** (`401` auth gate verified live!) | `UNVERIFIED` |
| **Data** | `Grace Period Days` | **`7` days** (`0–60`) | Schema default **`7` days** *(table `0` rows; 3rd store `library_config_records`: **`5` days**!)* | `EXACT` |
| **Data** | `Auto-Suspend Overdue` | **`true`** (checked) | Schema default **`true`** *(`0` rows in DB → inactive!)* | `EXACT` |
| **Data** | `Default Free Trial Days` | `14` days (`0–90`, **0** readers) | Absent | `A_ONLY` |
| **Data** | `Renewal Reminder Lead Days` | `3` days (`1–30`, **0** readers; 3rd store `library_config_records`: **`10` days**!) | Absent | `A_ONLY` |
| **Data** | `Read-Only During Grace` | `true` (**0** readers) | Absent | `A_ONLY` |
| **Data** | `Prorate Plan Upgrades` | `true` (**0** readers) | Absent | `A_ONLY` |
| **Data** | `Max Retries & Retry Interval` | Absent | `max_retries: 3`, `retry_interval_hours: 24` | `B_ONLY` |
| **Data** | `Failure Notify (WhatsApp/Email)` | Absent | `notify_whatsapp_on_failure: true`, `notify_email_on_failure: true` | `B_ONLY` |
| **API** | Live endpoint check | `GET/PUT .../settings/general` (`200 OK` in `CMP-006`, `401` unauth) | `GET/PUT .../billing/invoices/failure-policy` (`401` unauth live!) | `DIFF` |
| **DB Active** | Table & live rows | `settings_general_records.subscription_grace` (**`1` row**, `2026-12-24`) | `superadmin_billing_failure_policies` (**`0` rows!**) | `DIFF` |
| **BE Readers** | Production runtime readers | **`0` billing/scheduler readers!** | **`4` prod modules** (`auto-generate`, `search`, `subscriptions-overview-auto-invoice`, `core-background-scheduler`, `core-scheduler-sweeps`) | `DIFF` |
| **Scheduler Bug** | Empty-table behavior | Not read by scheduler | **`if (!policy) return { retried: 0, suspended: 0 }`** (`core-background-scheduler.service.ts:267`) — **dunning silently OFF!** | `B_ONLY` |
| **Layer Note** | Tenant member auto-suspend | Distinct from tenant-level `FINANCE.AUTO_SUSPEND.RULE_UPDATED` (`1` audit row — member fee layer) | Same platform-SaaS billing scope | `EXACT` |

**Match Summary: `Exact: 3 | Diff: 4 | A-Only: 4 | B-Only: 3 | Unverified: 1`** *(total: 15 rows — `EXACT_DUPLICATE` disqualified; `1` `UNVERIFIED` row = Path B authenticated DOM pending re-login!)*

#### Decisive Divergence & Survival Check
- **Decisive code + DB proof:** `runBillingDunningSweep()` (`core-background-scheduler.service.ts:264-267`) queries ONLY `superadmin_billing_failure_policies WHERE id = 'default'`, which has **`0` rows** in `library_os_master` today — returning `{ retried: 0, suspended: 0 }` silently while `settings_general` shows `autoSuspendOverdue: true` and `library_config_records` shows `grace_period: 5, enable_auto_suspend: true`!
- **What must survive a future owner-approved consolidation:** Keep `superadmin_billing_failure_policies` as single source of truth (seed `'default'` row so scheduler works!), explicitly wire or remove Path A's 4 dead toggles (`trial`, `reminder`, `readOnly`, `prorate`), and fix Path A's header link to point to `billing_invoices`.

#### Incidental Findings Noted Inside `CMP-011` (Not Bug Counts)
- **3-way grace period drift:** `settings_general` (`7d`), `billing_failure_policies` (`0` rows / default `7d`), `library_config_records` (`5d`).
- **3-way reminder lead drift:** `settings_general` (`3d`) vs `library_config_records` (`10d`), both with `0` readers.
- **`runScheduledAutoInvoiceSweep` fallback:** Still generates invoices using `?? 7` grace days even when `superadmin_billing_failure_policies` is empty, unlike `runBillingDunningSweep()` which silently returns `{0, 0}`!

---

### `CMP-012` — Global Settings Email/SMS Providers vs Integration Gateways (`[x] ASSESSED`)

- **Verification Basis:** **`PARTIAL_LIVE`** (Path A `LIVE_BROWSER_UI` + `200 OK` from `CMP-006`; Path B **`LIVE_HTTP 401` unauth gate** on `/providers` & `/gateways` + **`LIVE_DB_SELECT`** + **`STATIC_ONLY`** reader grep; **Path B authenticated DOM pending owner re-login after restart!**)
- **`OVERLAP_CLASS`:** **`CONFLICTING_COPY_OR_DEAD_TOGGLE`** *(NOT `EXACT_DUPLICATE` — Path A stores name-only Email/SMS enums, Path B stores encrypted multi-category provider credentials, **zero sync**, and **neither store is read by any actual email/SMS sender**!)*
- **Recommendation:** **`Merge candidate for owner review`** *(Audit-All-First Freeze active: zero edits until all `20/20` complete + explicit owner approval! Future cleanup: keep Path B as canonical provider & credentials registry, remove dead name-only `api_config` dropdowns from Path A — and wire real notification dispatchers when ready!)*
- **Assessed on Build:** `features_add_remove @ 6cdec9ba859211122a0dbefe4e6c0e75bbc4475f`
- **Last Proven Write Step:** `NOT_EXECUTED_READ_ONLY` (`integrations_providers_records`: `0` rows; `0` provider/gateway audit rows).

| Path A | Path B | Shared kya | Alag kya | User par asar | OVERLAP_CLASS | Faisla |
|---|---|---|---|---|---|---|
| **Global Settings → Platform Rules & Defaults** (`/superadmin/superadmin_settings/settings_general` — `api_config` Email/SMS) | **Integration & API Management → Payment Gateways & Providers** (`/superadmin/superadmin_integrations/integrations_overview?tab=gateways`) | Both have `0` cross-module dispatcher readers, `0` audit rows, and empty legacy twin tables (`0` rows) | **Path A** saves bare provider names (`"AWS SES"`, `"Twilio"`; **`1` row**, no credentials!); **Path B** manages encrypted provider records (`credentials_masked`, `encrypted_credentials`, `environment`, `enabled`, `notes`, payment/email/SMS categories — **`0` rows!**) | Selecting `SendGrid` or `Msg91` in Global Settings neither creates a provider record in Integrations nor changes outbound email/SMS routing! | `CONFLICTING_COPY_OR_DEAD_TOGGLE` | **`Merge candidate for owner review`** *(Audit-All-First Freeze active)* |

#### Walkthroughs
- **Path A (`settings_general` `apiConfig` — `"browser mein dekha (live)"` in `CMP-006`):** `emailProvider: "AWS SES"`, `smsProvider: "Twilio"` persisted in `superadmin_settings_general_records.api_config` (`200 OK`).
- **Path B (`integrations_overview?tab=gateways` — `PARTIAL_LIVE`):** `GET /api/v1/superadmin/integrations/providers` & `/gateways` → live **`401 Unauthorized`** unauth; authenticated DOM pending re-login.

#### Complete Field-by-Field UI + API + DB Side-by-Side Diff Table

| Layer | Field / Control / API Key / Rule | Path A (`settings_general` `apiConfig`) | Path B (`integrations_overview?tab=gateways`) | Match? |
|---|---|---|---|---|
| **Nav / Sidebar** | Sidebar entry | `16 → Platform Rules & Defaults` | `13 → Payment Gateways & Providers` (`?tab=gateways`) | `DIFF` |
| **UI Live Check** | Authenticated DOM post-restart | Verified live in `CMP-006` (`200 OK`) | **Pending re-login** (`401` auth gate verified live!) | `UNVERIFIED` |
| **Data** | `Email Provider` | Enum (`AWS SES`, `SendGrid`, `SMTP Custom` — DB: **`"AWS SES"`**) | Provider catalog rows (`provider_key`, `category`, **`0` rows**) | `DIFF` |
| **Data** | `SMS Provider` | Enum (`Twilio`, `Fast2SMS`, `Msg91` — DB: **`"Twilio"`**) | Provider catalog rows (**`0` rows**) | `DIFF` |
| **Data** | `Credentials Vault` | Absent (name-only dropdown!) | `credentials_masked`, `encrypted_credentials`, `environment`, `enabled`, `notes` | `B_ONLY` |
| **Data** | `Payment Gateways & Extra Tabs` | Absent (Email & SMS only) | Multi-category providers + webhooks, API keys, rate limits, entitlements | `B_ONLY` |
| **API** | Live endpoint check | `GET/PUT .../settings/general` (`200 OK` in `CMP-006`, `401` unauth) | `GET/POST .../integrations/providers` & `/gateways` (`401` unauth live!) | `DIFF` |
| **DB Active** | Table & live rows | `settings_general_records.api_config` (**`1` row**, `2026-12-24`) | `superadmin_integrations_providers_records` (**`0` rows!**) | `DIFF` |
| **DB Legacy** | Empty non-`_records` twin | `superadmin_settings_platform_settings` (`0`) | `superadmin_integrations_integration_providers` (`0`) | `EXACT` |
| **BE Readers** | Real outbound sender readers | **`0` readers** outside `settings-general`! | **`0` readers** outside `integrations-overview`! | `EXACT` |
| **Sync** | Cross-table sync between A & B | Independent isolated DB store (no sync with B) | Independent isolated DB store (no sync with A) | `DIFF` |
| **Audit Logs** | Provider/gateway history | `0` audit rows (`[]`) | `0` audit rows (`[]`) | `EXACT` |

**Match Summary: `Exact: 3 | Diff: 6 | A-Only: 0 | B-Only: 2 | Unverified: 1`** *(total: 12 rows — `EXACT_DUPLICATE` disqualified; `1` `UNVERIFIED` row = Path B authenticated DOM pending re-login!)*

#### Decisive Divergence & Survival Check
- **Decisive DB + grep proof:** `settings_general_records.api_config` holds `"AWS SES"` / `"Twilio"` while `superadmin_integrations_providers_records` holds **`0` rows** — and **zero** outbound email/SMS dispatchers read either table!
- **What must survive a future owner-approved consolidation:** Keep Path B's encrypted provider vault (`encrypted_credentials` + `credentials_masked` + `environment`), retire bare name-only `api_config` dropdowns from Path A (link to `integrations_overview?tab=gateways`), and wire real dispatchers to read enabled providers.

#### Incidental Findings Noted Inside `CMP-012` (Not Bug Counts)
- **3rd notification default store (`CMP-009` overlap):** `superadmin_settings_library_config_records` also stores `notifications_enabled`, `notification_channel: "EMAIL"`, `notification_sender_id` (`0` cross-module readers!).
- **Dual route alias:** Both `/integrations/providers` and `/integrations/gateways` map to the same providers controller (`401` live).
- **Cross-ref `BUG-0102`:** Phase 3 fixed Webhooks create modal SSRF error swallow in `integrations_overview`.

---

### `CMP-013` — Session Revocation: Profile vs Active Sessions vs Users Directory (`[x] ASSESSED`)

- **Verification Basis:** **`PARTIAL_LIVE`** (**`LIVE_HTTP 401` unauth gate** verified on all 3 endpoints + **`LIVE_DB_SELECT`** on `user_sessions` & `audit_logs` + **`STATIC_ONLY`** all 3 repositories; **authenticated DOM pending owner re-login after restart!**)
- **`OVERLAP_CLASS`:** **`DIFFERENT_TASKS`** *(NOT `EXACT_DUPLICATE` — three legitimately distinct operational scopes sharing the exact same authoritative `public.user_sessions` table!)*
- **Recommendation:** **`Keep both`** *(keep all three scopes: self-service profile security, platform-wide SOC session monitoring, and per-user admin controls! Minor additive parity note for Path C: add current-session exclusion & `ACTIVE`/unexpired SQL guard to match Path A/B.)*
- **Assessed on Build:** `features_add_remove @ 6cdec9ba859211122a0dbefe4e6c0e75bbc4475f`
- **Last Proven Write Step:** `NOT_EXECUTED_READ_ONLY` (`user_sessions`: `556` total / `0` active right now / `264` revoked; `SECURITY.ACTIVE_SESSIONS.REVOKED: 1` row; zero writes executed).

| Path A | Path B | Path C | Shared kya | Alag kya | OVERLAP_CLASS | Faisla |
|---|---|---|---|---|---|---|
| **My Profile** (`/superadmin/superadmin_libraries/libraries_profile_configuration`) | **Active User Sessions** (`/superadmin/superadmin_security/security_active_sessions`) | **Admin Users Directory** (`/superadmin/superadmin_users/users_directory`) | All 3 mutate **same `public.user_sessions` table**, write atomic `audit_logs` + `outbox_events`, and invalidate `CoreAuthorizationContextService` **after** DB commit | **A:** own sessions only (blocks self-revoke `409`); **B:** platform-wide SOC view (excludes own session on `revoke-all`); **C:** single target user (**missing** self-lockout & `ACTIVE`/expiry SQL guard!) | `DIFFERENT_TASKS` | **`Keep both`** *(all 3 scopes valid; Audit-All-First Freeze active)* |

#### Walkthroughs
- **Path A (`libraries_profile_configuration` — `PARTIAL_LIVE`):** `GET /api/v1/superadmin/libraries/profile` → live **`401 Unauthorized`** (note: `/libraries/profile-configuration` is `404` — actual BE prefix is `/libraries/profile`!). Authenticated DOM pending re-login.
- **Path B (`security_active_sessions` — `PARTIAL_LIVE`):** `GET /api/v1/superadmin/security/active-sessions` → live **`401 Unauthorized`**. Authenticated DOM pending re-login.
- **Path C (`users_directory` — `PARTIAL_LIVE`):** `GET /api/v1/superadmin/users/directory` → live **`401 Unauthorized`**. Authenticated DOM pending re-login.

#### Complete Field-by-Field UI + API + DB Side-by-Side Diff Table

| Layer | Field / Control / API Key / Rule | Path A (`libraries_profile_configuration`) | Path B (`security_active_sessions`) | Path C (`users_directory`) | Match? |
|---|---|---|---|---|---|
| **Nav / Entry** | Where user accesses it | Header Account Menu → `My Profile` | `09 Security & Audit Logs → Active User Sessions` | `04 Admin & User Management → Admin Users Directory` | `DIFF` |
| **UI Live Check** | Authenticated DOM post-restart | **Pending re-login** (`401` live) | **Pending re-login** (`401` live) | **Pending re-login** (`401` live) | `UNVERIFIED` |
| **Scope** | Target session ownership | **Own sessions only** (`user_id = actorId`) | **Platform-wide** (SuperAdmin + Library Admins) | **Single target user** (`user_id = :id`) | `DIFF` |
| **Safety Guard** | Current-session self-lockout | **Blocks self** (`409 CURRENT_SESSION_LOCKED`; excludes on password change) | **Excludes current** on `revoke-all` | **Missing** on `revoke-all`/single (can revoke own session!) | `DIFF` |
| **SQL Predicate** | `status` & `expires_at` filter | `status='ACTIVE' AND revoked_at IS NULL AND (expires_at IS NULL OR expires_at > NOW())` | Same `ACTIVE` + unexpired filter | Missing `status='ACTIVE'` & `expires_at > NOW()` (touches expired rows!) | `DIFF` |
| **Bulk Action** | `Revoke All` behavior | Auto-triggered on password change only | Explicit `POST .../revoke-all` (platform-wide minus current) | Explicit `POST .../:id/sessions/revoke-all` (target user) | `DIFF` |
| **Cache Hygiene** | Post-commit cache invalidation | `authContext.invalidateSession()` after commit | `authContext.invalidateSession()` after commit | `authContext.invalidateSession()` / `invalidateUser()` after commit | `EXACT` |
| **API** | HTTP verb & route | `DELETE .../libraries/profile/sessions/:sessionId` (`401` live) | `DELETE .../security/active-sessions/:sessionId` + `POST revoke-all` (`401` live) | `POST .../users/directory/:id/sessions/revoke` & `/revoke-all` (`401` live) | `DIFF` |
| **DB Table** | Authoritative table | `public.user_sessions` (`556` total, `0` active, `264` revoked) | Same `public.user_sessions` | Same `public.user_sessions` | `EXACT` |
| **Shadow Table** | Unused `_records` table | None | `superadmin_security_active_sessions_records` (**`0` rows** unused!) | None | `B_ONLY` |
| **Audit Events** | `operation` name & DB count | Profile session event | `SECURITY.ACTIVE_SESSIONS.REVOKED` (`1` row) | `SECURITY_SESSION_REVOKED` / `SECURITY_ALL_SESSIONS_REVOKED` (`0` rows) | `DIFF` |
| **Outbox** | Transactional audit + outbox | Same-tx `audit_logs` + `outbox_events` | Same-tx `audit_logs` + `outbox_events` | Same-tx `audit_logs` + `outbox_events` | `EXACT` |

**Match Summary: `Exact: 3 | Diff: 7 | A-Only: 0 | B-Only: 1 | Unverified: 1`** *(total: 12 rows — `EXACT_DUPLICATE` disqualified; `1` `UNVERIFIED` row = authenticated DOM pending re-login!)*

#### Decisive Divergence & Survival Check
- **Why `Keep both` (all 3 valid scopes):** Removing Path A breaks self-service device logout; removing Path B breaks platform-wide SOC incident monitoring; removing Path C breaks per-user admin security drawer. All 3 cleanly write to the single canonical `public.user_sessions` table with post-commit cache invalidation!

#### Incidental Findings Noted Inside `CMP-013` (Not Bug Counts)
- **Path C `revoke-all` lacks self-session exclusion & `ACTIVE`/unexpired SQL filter** — revoking on a user's expired unrevoked rows inflates `revokedCount` and could terminate an admin's own active session if invoked on self.
- **Unused shadow table:** `superadmin_security_active_sessions_records` has `0` rows (queries read `public.user_sessions`).
- **Minor HTTP verb style inconsistency:** `DELETE` on Path A/B vs `POST` on Path C.

---

### `CMP-014` — Locked Account Recovery: Login Security vs Users Directory (`[x] ASSESSED`)

- **Verification Basis:** **`PARTIAL_LIVE`** (live `HTTP 401` auth gates verified on both `/security/login-security` & `/users/directory` + **`LIVE_DB_SELECT`** on `account_locks`, `users`, `user_login_attempts`, `audit_logs` + **`STATIC_ONLY`** both repositories; **authenticated DOM pending owner re-login after restart!**)
- **`OVERLAP_CLASS`:** **`PARTIAL_OVERLAP`** *(NOT `EXACT_DUPLICATE` — **split-brain lock storage**: Path A uses `locked:%` rows in `login_policy_records` while Path B uses `superadmin_security_account_locks`, neither sees the other's locks!)*
- **Recommendation:** **`Merge candidate for owner review`** *(Audit-All-First Freeze active: zero edits until all `20/20` complete + explicit owner approval! Future cleanup: unify account lock state onto a single authoritative table + sync `users.status`, `user_login_attempts`, `users_directory_records`, session revocation & `authContext.invalidateUser()`, and replace Path A's `{ sent: true }` lie with honest `emailDispatched: false` until SMTP is configured!)*
- **Assessed on Build:** `features_add_remove @ 6cdec9ba859211122a0dbefe4e6c0e75bbc4475f`
- **Last Proven Write Step:** `NOT_EXECUTED_READ_ONLY` (`account_locks: 0`, `users ACTIVE: 142`, `login_attempts: 151 FAILED / 836 SUCCESS`, `ACCOUNT_LOCKED: 1`, `ACCOUNT_UNLOCKED: 1`, `SECURITY_MFA_RESET: 4`; zero writes executed).

| Path A | Path B | Shared kya | Alag kya | User par asar | OVERLAP_CLASS | Faisla |
|---|---|---|---|---|---|---|
| **Security → Login Security & MFA** (`/superadmin/superadmin_security/security_login_security` — `Locked Accounts` unlock & recovery link) | **Admin & User Management → Admin Users Directory** (`/superadmin/superadmin_users/users_directory` — lock/unlock, reset password, reset MFA) | Both write `audit_logs` + `outbox_events` atomically & update `public.users.status` | **Split-brain lock tables!** Path A uses `login_policy_records` (`policy_key LIKE 'locked:%'`), clears `FAILED` attempts, **does NOT sync `users_directory_records` or invalidate cache**, & returns **`{ sent: true }` without emailing!** Path B uses `superadmin_security_account_locks`, revokes sessions + invalidates cache, adds `reset-mfa`, & **honestly returns `emailDispatched: false`**, but **doesn't clear prior `FAILED` attempts!** | **Account locked via Users Directory won't show up in Security's Locked Accounts table** (and vice versa)! Plus Path A falsely says recovery link `"sent: true"` when no email is dispatched! | `PARTIAL_OVERLAP` | **`Merge candidate for owner review`** *(Audit-All-First Freeze active)* |

#### Walkthroughs
- **Path A (`security_login_security` — `PARTIAL_LIVE`):** `GET /api/v1/superadmin/security/login-security` → live **`401 Unauthorized`** (verified in `CMP-008`); authenticated DOM pending re-login.
- **Path B (`users_directory` — `PARTIAL_LIVE`):** `GET /api/v1/superadmin/users/directory` → live **`401 Unauthorized`** (verified in `CMP-013`); authenticated DOM pending re-login.

#### Complete Field-by-Field UI + API + DB Side-by-Side Diff Table

| Layer | Field / Control / API Key / Rule | Path A (`security_login_security`) | Path B (`users_directory`) | Match? |
|---|---|---|---|---|
| **Nav / Sidebar** | Sidebar entry | `09 Security & Audit Logs → Login Security & MFA` | `04 Admin & User Management → Admin Users Directory` | `DIFF` |
| **UI Live Check** | Authenticated DOM post-restart | **Pending re-login** (`401` live) | **Pending re-login** (`401` live) | `UNVERIFIED` |
| **Lock Store** | **Split-brain lock table!** | `superadmin_security_login_policy_records` (`policy_key LIKE 'locked:%'`, `0` rows) | `public.superadmin_security_account_locks` (`0` rows) | `DIFF` |
| **User Status** | `public.users.status` mutation | Unlock only (`LOCKED → ACTIVE`; no manual lock route!) | Both Lock & Unlock (`ACTIVE ↔ LOCKED`) | `DIFF` |
| **Attempts Reset** | `public.user_login_attempts` | **Resets `FAILED → RESET`** on unlock (`151` `FAILED` rows in DB) | Inserts audit attempt row; does **NOT** clear old `FAILED` rows! | `DIFF` |
| **Directory Sync** | `superadmin_users_directory_records` | Not updated | Updated (`status = 'Locked' / 'Active'`) | `B_ONLY` |
| **Session & Cache** | Revoke sessions + `authContext` | Not performed on unlock | Revokes active `user_sessions` on lock + `invalidateUser()` | `B_ONLY` |
| **Recovery Copy** | Password recovery / reset honesty | **`{ sent: true }`** — only writes `recovery_sent_at`, **NO email sent!** | **`emailDispatched: false`** — honest message + sets `is_temporary_password = true` | `DIFF` |
| **MFA Reset** | Admin MFA reset | Absent | `POST .../:id/reset-mfa` (`SECURITY_MFA_RESET: 4` audit rows!) | `B_ONLY` |
| **API** | Endpoints (live `401` auth gate) | `GET locked-accounts`, `POST .../unlock`, `POST .../recovery-link` | `GET .../:id/security`, `POST .../lock`, `.../reset-password`, `.../reset-mfa` | `DIFF` |
| **Audit Events** | `operation` name & DB count | `ACCOUNT_UNLOCKED` (`1`), recovery | `SECURITY_ACCOUNT_LOCKED`/`UNLOCKED` (`0`), `SECURITY_MFA_RESET` (`4`) | `DIFF` |
| **Outbox** | Transactional audit + outbox | Same-tx `audit_logs` + `outbox_events` | Same-tx `audit_logs` + `outbox_events` | `EXACT` |

**Match Summary: `Exact: 1 | Diff: 7 | A-Only: 0 | B-Only: 3 | Unverified: 1`** *(total: 12 rows — `EXACT_DUPLICATE` disqualified; `1` `UNVERIFIED` row = authenticated DOM pending re-login!)*

#### Decisive Divergence & Survival Check
- **Decisive code proof:** Path A queries `superadmin_security_login_policy_records WHERE policy_key LIKE 'locked:%'` while Path B writes `public.superadmin_security_account_locks` — two completely blind lock stores! Path A returns `{ sent: true }` without emailing; Path B honestly reports `emailDispatched: false`.
- **What must survive a future owner-approved consolidation:** One canonical lock state (`superadmin_security_account_locks` + `users.status`), clearing `FAILED` login attempts on unlock, revoking sessions + invalidating cache on lock, `reset-mfa` + `is_temporary_password`, and honest `emailDispatched: false` until SMTP is active.

#### Incidental Findings Noted Inside `CMP-014` (Not Bug Counts)
- **Dishonest `{ sent: true }` on Path A `POST locked-accounts/:id/recovery-link`:** Only updates `recovery_sent_at` in DB; sends zero emails.
- **Path B unlock doesn't clear `FAILED` rows in `user_login_attempts`** (`151` `FAILED` rows in dev DB).
- **Zero currently locked accounts in dev DB** (`ACTIVE: 142`, `account_locks: 0`).

---

### `CMP-016` — Analytics Report Exports vs Data Export Management Jobs (`[x] ASSESSED`)

- **Verification Basis:** **`PARTIAL_LIVE`** (`analytics_billing_reports` live verified in `CMP-003`; live `HTTP 401` auth gate verified on all 3 routes + **`LIVE_DB_SELECT`** on `superadmin_export_management_jobs`, `audit_logs`, `outbox_events` + **`STATIC_ONLY`** all 3 command controllers/services; **`platform_reports` & `data_export_management` authenticated DOM pending re-login!**)
- **`OVERLAP_CLASS`:** **`DIFFERENT_TASKS`** *(NOT `EXACT_DUPLICATE` — ephemeral BI report snapshot export vs persisted, SHA-256-verified, downloadable tenant/branch data extraction!)*
- **Recommendation:** **`Keep both`** *(distinct user outcomes; removing Path A breaks executive PDF/CSV/print exports on BI screens, removing Path B breaks audited tenant/branch raw data extraction with checksum-verified downloads!)*
- **Assessed on Build:** `features_add_remove @ 6cdec9ba859211122a0dbefe4e6c0e75bbc4475f`
- **Last Proven Write Step:** `NOT_EXECUTED_READ_ONLY` (`superadmin_export_management_jobs`: `1` `READY` row `AUDIT_LOGS/CSV/4130B`; `audit_logs`: `ANALYTICS_PLATFORM_REPORT_EXPORTED: 1`, `ANALYTICS_BILLING_REPORT_EXPORTED: 1`, `EXPORT.JOB.READY: 1`; zero writes executed).

| Path A | Path B | Shared kya | Alag kya | User par asar | OVERLAP_CLASS | Faisla |
|---|---|---|---|---|---|---|
| **Reports & Analytics** (`analytics_platform_reports` & `analytics_billing_reports` — `POST .../export`) | **Data, Backup & DR → Tenant & Branch Exports** (`/superadmin/superadmin_data/data_export_management` — `/api/v1/superadmin/data/exports`) | Both run **synchronously** inside HTTP request, write transactional `audit_logs` + `outbox_events`, and enforce SuperAdmin auth (`401` live) | **Path A** returns an ephemeral BI report snapshot (no job table, no disk file, no SHA-256, no cancel/download); **Path B** persists `superadmin_export_management_jobs`, enforces `branchBelongsToLibrary`, writes local file + **`sha256_checksum` (`4,130 B` live!)**, and supports `download` & `cancel` | BI leadership exports filtered dashboard summaries from Path A; compliance/ops extracts verifiable raw tenant/branch datasets from Path B | `DIFFERENT_TASKS` | **`Keep both`** *(Audit-All-First Freeze active)* |

#### Walkthroughs
- **Path A (`analytics_platform_reports` / `analytics_billing_reports` — `PARTIAL_LIVE`):** `analytics_billing_reports` visited live in `CMP-003` (`200 OK`); both endpoints returned live **`401 Unauthorized`** unauth post-restart.
- **Path B (`data_export_management` — `PARTIAL_LIVE`):** `GET /api/v1/superadmin/data/exports` → live **`401 Unauthorized`** unauth (note: `/data/export-management` is `404`!); authenticated DOM pending re-login.

#### Complete Field-by-Field UI + API + DB Side-by-Side Diff Table

| Layer | Field / Control / API Key / Rule | Path A (`analytics_*_reports` export) | Path B (`data_export_management`) | Match? |
|---|---|---|---|---|
| **Nav / Sidebar** | Sidebar entry | `10 Reports & Analytics → Platform / Billing Reports` | `14 Data, Backup & DR → Tenant & Branch Exports` | `DIFF` |
| **UI Live Check** | Authenticated DOM post-restart | Billing live in `CMP-003`; Platform **pending re-login** (`401` live) | **Pending re-login** (`401` live) | `UNVERIFIED` |
| **Purpose / Scope** | What gets exported | Executive BI metrics/trends/filtered reports | Raw tenant/branch datasets (`SUBSCRIPTIONS`, `INVOICES`, `USAGE`, `AUDIT_LOGS`) + `branchBelongsToLibrary` guard | `DIFF` |
| **Job Table** | Persistence & status lifecycle | None (no job table) | `superadmin_export_management_jobs` (`PROCESSING → READY/FAILED/CANCELLED`, **`1` live `READY` row**) | `B_ONLY` |
| **Artifact / Hash** | Local file & SHA-256 | None | Disk artifact + **`sha256_checksum` + `size_bytes`** (`4,130` bytes live!) | `B_ONLY` |
| **Actions** | Download & Cancel | Absent | `downloadJob` (verified stream) + `cancelExport` | `B_ONLY` |
| **Exec Model** | Sync vs Async queue worker | Synchronous inline inside `POST .../export` | **Synchronous inline** inside `POST .../data/exports` (`PROCESSING→READY` before response!) | `EXACT` |
| **Formats** | Supported formats | Report snapshot (`exportFormat`/`format`) | `CSV` / `JSON` (`EXPORT_FORMATS`) | `DIFF` |
| **API** | Route prefix (live `401`) | `POST .../analytics/{platform,billing}-reports/export` | `GET/POST .../data/exports` *(alias `/export/management`)* | `DIFF` |
| **RBAC** | Permission strings | Analytics report perms | `superadmin.export.view` / `.create` / `.cancel` | `DIFF` |
| **Audit Events** | `operation` name & DB count | `ANALYTICS_PLATFORM_REPORT_EXPORTED` (`1`), `ANALYTICS_BILLING_REPORT_EXPORTED` (`1`) | `EXPORT.JOB.QUEUED` (`1`), `EXPORT.JOB.READY` (`1`) | `DIFF` |
| **Outbox** | Transactional outbox rows | Both write outbox (`DEAD_LETTER: 1` each) | Both write outbox (`DEAD_LETTER: 1` each) | `EXACT` |

**Match Summary: `Exact: 2 | Diff: 6 | A-Only: 0 | B-Only: 3 | Unverified: 1`** *(total: 12 rows — `EXACT_DUPLICATE` disqualified; `1` `UNVERIFIED` row = authenticated DOM pending re-login!)*

#### Decisive Divergence & Survival Check
- **Why `Keep both`:** Path A serves ad-hoc filtered BI exports (KPIs, trends, invoice summaries) with zero job overhead; Path B serves compliance-grade tenant/branch dataset extracts with persistent job history, SHA-256 verification, and downloadable artifacts!

#### Incidental Findings Noted Inside `CMP-016` (Not Bug Counts)
- **Path B runs synchronously despite "async job" framing:** `requestExport()` transitions `PROCESSING → READY` inline inside the HTTP request rather than offloading to BullMQ/worker.
- **4 historical `DEAD_LETTER` outbox rows** across `ANALYTICS.*.EXPORTED` and `EXPORT.JOB.*` (`2026-12-24`, Redis `3.0.504` incompatibility).

---

### `CMP-017` — Promo Code Validation: Library Onboarding vs Active Subscriptions (`[x] ASSESSED`)

- **Verification Basis:** **`PARTIAL_LIVE`** (live `HTTP 401` auth gate verified on both endpoints + **`LIVE_DB_SELECT`** on `superadmin_saas_promotions` & `superadmin_plans_promotion_redemptions` + **`STATIC_ONLY`** all **3** promo validator files; **authenticated DOM pending owner re-login after restart!**)
- **`OVERLAP_CLASS`:** **`PARTIAL_OVERLAP`** *(NOT `EXACT_DUPLICATE` — same core eligibility & BigInt formula, but **3 forked implementations** with contract drift: server-derived minor-unit strings vs caller-supplied major-unit floats, `2dp` vs `4dp`, `currency` field bug, and `400` vs `409`!)*
- **Recommendation:** **`Merge candidate for owner review`** *(Audit-All-First Freeze active: zero edits until all `20/20` complete + explicit owner approval! Future cleanup: keep both endpoints for onboarding vs subscription UX, OR align contract strictly to server-derived minor-unit amounts, `targetCurrency`, regex code guard, `409` exhausted, and `ON CONFLICT DO NOTHING`!)*
- **Assessed on Build:** `features_add_remove @ 6cdec9ba859211122a0dbefe4e6c0e75bbc4475f`
- **Last Proven Write Step:** `NOT_EXECUTED_READ_ONLY` (`superadmin_saas_promotions`: `12` total / `4` active `PERCENT` / `0` plan-scoped; `superadmin_plans_promotion_redemptions`: `4` rows; zero writes executed).

| Path A | Path B | Shared kya | Alag kya | User par asar | OVERLAP_CLASS | Faisla |
|---|---|---|---|---|---|---|
| **Library Account Management** (`/superadmin/superadmin_libraries/libraries_overview` — `validate-promotion`) | **Plans & Subscription → Active Subscriptions** (`/superadmin/superadmin_subscriptions/subscriptions_overview` — `promotions/validate`) | Both read `superadmin_saas_promotions` + `redemptions`, run identical 5 eligibility checks & BigInt `PERCENT`/`FIXED` math | **Path A** derives `baseAmountMinor` from `superadmin_saas_plans` & returns minor-unit strings (`2dp` pct, `targetCurrency`); **Path B** accepts caller `basePriceMajor` float & returns rupees (`4dp` pct, **`promoCurrency`**!) + has `FOR UPDATE` redemption writer. Plus **3rd forked helper** in `billing-invoices-promo.helper.ts` (`409` exhausted + `planName` fallback + GST)! | Subtle money rounding & contract drift across onboarding, subscriptions, and invoice creation — caller-supplied `basePriceMajor` on Path B preview can diverge from real plan pricing! | `PARTIAL_OVERLAP` | **`Merge candidate for owner review`** *(Audit-All-First Freeze active)* |

#### Walkthroughs
- **Path A (`libraries_overview` — `PARTIAL_LIVE`):** `GET /api/v1/superadmin/libraries/directory/validate-promotion?code=TEST` → live **`401 Unauthorized`** unauth; authenticated DOM pending re-login.
- **Path B (`subscriptions_overview` — `PARTIAL_LIVE`):** `GET /api/v1/superadmin/subscriptions/overview/promotions/validate?code=TEST` → live **`401 Unauthorized`** unauth; authenticated DOM pending re-login.

#### Complete Field-by-Field UI + API + DB Side-by-Side Diff Table

| Layer | Field / Control / API Key / Rule | Path A (`libraries_overview`) | Path B (`subscriptions_overview`) | Match? |
|---|---|---|---|---|
| **Nav / Context** | Sidebar module | `02 Library Account Management` (onboarding) | `05 Plans & Subscription → Active Subscriptions` | `DIFF` |
| **UI Live Check** | Authenticated DOM post-restart | **Pending re-login** (`401` live) | **Pending re-login** (`401` live) | `UNVERIFIED` |
| **Base Price** | Where price comes from | **Authoritative DB lookup** (`superadmin_saas_plans`, 4 billing cycles) | **Caller-supplied `basePriceMajor`** float! | `DIFF` |
| **Input Guard** | `code` & `planId` validation | Strict regex `^[A-Z0-9][A-Z0-9_-]{0,31}$` + required `planId` UUID | `trim()` only + optional `planId` (checked only if plan-scoped) | `DIFF` |
| **Eligibility** | 5 core rules | `active`, `expires_at`, `max_uses`, `applicable_plan_ids`, `FIXED` currency | Identical 5 checks | `EXACT` |
| **Discount Math** | BigInt scaled formula | Scaled `PERCENT` (`toFixed(4)/1e6`) + capped `FIXED` minor units | Identical BigInt formula | `EXACT` |
| **Pct Rounding** | `effectiveDiscountPercent` | Rounded to **`2` decimals** (`toFixed(2)`) | Rounded to **`4` decimals** (`toFixed(4)`) | `DIFF` |
| **Return Shape** | Money units & currency field | Minor-unit strings (`baseAmountMinor`, `computedDiscountMinor`, `finalAmountMinor`, `currency: targetCurrency`) | Major-unit floats (`computedDiscountRupees`, `finalAmountRupees`, `description`, `expiresAt`, **`currency: promoCurrency`**!) | `DIFF` |
| **HTTP Errors** | Missing / Exhausted status | Missing `404` / Exhausted `400` | Missing `404` / Exhausted `400` *(3rd consumer returns **`409`**!)* | `EXACT` |
| **Redemption** | `FOR UPDATE` + insert | Read-only preview only | Includes `lockAndQuotePromotionInTx` + `recordPromotionRedemptionInTx` (**no `ON CONFLICT DO NOTHING`**) | `B_ONLY` |
| **API** | Route (live `401` gate) | `GET .../libraries/directory/validate-promotion` (`401` live) | `GET .../subscriptions/overview/promotions/validate` (`401` live) | `DIFF` |
| **DB Tables** | Shared promo & redemption tables | `superadmin_saas_promotions` (`12` total / `4` active `PERCENT`) + `redemptions` (`4`) | Exact same tables & counts | `EXACT` |
| **3rd Consumer** | `billing-invoices-promo.helper.ts` | N/A | Adds `planName` fallback + `manualDiscount` stacking + GST recompute + `ON CONFLICT DO NOTHING` + **`409` exhausted**! | `B_ONLY` |

**Match Summary: `Exact: 4 | Diff: 6 | A-Only: 0 | B-Only: 2 | Unverified: 1`** *(total: 13 rows — `EXACT_DUPLICATE` disqualified; `1` `UNVERIFIED` row = authenticated DOM pending re-login!)*

#### Decisive Divergence & Survival Check
- **Decisive code proof:** Path A prices from `superadmin_saas_plans` returning integer minor-unit strings (`2dp`, `targetCurrency`), whereas Path B accepts caller-supplied `basePriceMajor` returning rupee floats (`4dp`, `promoCurrency`) — and `billing-invoices-promo.helper.ts` is a **3rd** copy returning `409 Conflict` on exhaustion!
- **What must survive a future owner-approved alignment:** Keep both onboarding & subscription routes, enforce server-side plan pricing + integer minor-unit arithmetic + `targetCurrency` + `ON CONFLICT DO NOTHING` + consistent `409` exhaustion semantics everywhere.

#### Incidental Findings Noted Inside `CMP-017` (Not Bug Counts)
- **Path B returns `currency: promoCurrency`** even when `discount_kind = 'PERCENT'` (mismatch if `promo.currency` differs from `expectedCurrency`).
- **Path B `recordPromotionRedemptionInTx` lacks `ON CONFLICT DO NOTHING`**, unlike `billing-invoices-promo.helper.ts:178`.
- **0 of 4 active promos have `applicable_plan_ids` set** (`plan_scoped: 0`).

---

### `CMP-018` — Plan Entitlements: Feature Control vs Integration Entitlements (`[x] ASSESSED`)

- **Verification Basis:** **`PARTIAL_LIVE`** (live `HTTP 401` auth gate verified on both endpoints + **`LIVE_DB_SELECT`** across all **8** feature/entitlement tables + **`STATIC_ONLY`** cross-module reader scan; **authenticated DOM pending owner re-login after restart!**)
- **`OVERLAP_CLASS`:** **`DIFFERENT_TASKS`** *(NOT `EXACT_DUPLICATE` — same phrase `"Plan Entitlements"`, completely different domain objects: **App Modules/Features** vs **External Third-Party Providers**!)*
- **Recommendation:** **`Keep both`** *(distinct business resources — keep both screens; optionally clarify Path B's label as `"Provider Access by Plan"` so operators don't confuse it with Module `07`!)*
- **Assessed on Build:** `features_add_remove @ 6cdec9ba859211122a0dbefe4e6c0e75bbc4475f`
- **Last Proven Write Step:** `NOT_EXECUTED_READ_ONLY` (`features_overview_records: 4`, `tenant_overrides_records: 4`, `integration_entitlements_records: 0`; zero writes executed).

| Path A | Path B | Shared kya | Alag kya | User par asar | OVERLAP_CLASS | Faisla |
|---|---|---|---|---|---|---|
| **Feature & Module Control** (`/superadmin/superadmin_features/features_overview`) | **Integration & API Management → Plan Entitlements** (`/superadmin/superadmin_integrations/integrations_overview?tab=entitlements`) | Both gate capabilities by SaaS plan tier and carry unused normalized twin tables (`0` rows) | **Path A** gates **application modules & UI features** (`mod_dashboard`, `mod_lockers`, `mod_api_access`, `admin:dashboard-reports` + **`4` tenant overrides**) and is **actively enforced by `5` core/module readers**! **Path B** maps `(plan_code, provider_key)` for **external providers** (`0` rows, **`0` external readers!**) | Naming confusion only (`"Plan Entitlements"`); merging them would mix internal portal RBAC/module gating with third-party provider credentials/access! | `DIFFERENT_TASKS` | **`Keep both`** *(rename label optional; Audit-All-First Freeze active)* |

#### Walkthroughs
- **Path A (`features_overview` — `PARTIAL_LIVE`):** `GET /api/v1/superadmin/features/overview` → live **`401 Unauthorized`** unauth; authenticated DOM pending re-login.
- **Path B (`integrations_overview?tab=entitlements` — `PARTIAL_LIVE`):** `GET /api/v1/superadmin/integrations/entitlements` → live **`401 Unauthorized`** unauth; authenticated DOM pending re-login.

#### Complete Field-by-Field UI + API + DB Side-by-Side Diff Table

| Layer | Field / Control / API Key / Rule | Path A (`features_overview`) | Path B (`integrations_overview?tab=entitlements`) | Match? |
|---|---|---|---|---|
| **Nav / Sidebar** | Sidebar entry | `07 Feature & Module Control` | `13 Integration & API Management → Plan Entitlements` (`?tab=entitlements`) | `DIFF` |
| **UI Live Check** | Authenticated DOM post-restart | **Pending re-login** (`401` live) | **Pending re-login** (`401` live) | `UNVERIFIED` |
| **Domain Object** | What gets gated | **App Modules / UI Features** (`mod_dashboard`, `mod_lockers`, `mod_api_access`, `admin:dashboard-reports`) | **External Providers** (`plan_code` × `provider_key` → `allowed`) | `DIFF` |
| **Tenant Override** | Per-library/branch overrides | **Yes** (`tenant_overrides_records`: **`4` rows**, `override_status`, `expires_at`, `reason`) | Absent (plan-level only) | `A_ONLY` |
| **Schema Model** | Plan columns | Explicit `starter`/`professional`/`enterprise`/`custom_plan_allowed`, `is_core`, `portal_scope` | Normalized `(plan_code, provider_key, allowed)` | `DIFF` |
| **BE Enforcement** | Cross-module runtime readers | **Widely enforced (`5` external modules):** `CoreFeatureEntitlementService`, `CorePlanCapabilityService`, `CorePlanCapabilitySyncHelper`, `branches-overview`, `libraries-overview` | **`0` external runtime readers!** | `DIFF` |
| **API** | Route prefix (live `401` gate) | `GET/PUT .../features/overview` (`401` live) | `GET/PUT .../integrations/entitlements` *(alias `/integration-entitlements/plan-access`)* | `DIFF` |
| **DB Active** | Active table & rows | `features_overview_records` (**`4`**) + `tenant_overrides_records` (**`4`**) | `integration_entitlements_records` (**`0`**) | `DIFF` |
| **DB Empty Twins** | Unused normalized/legacy tables | **`4` empty tables** (`feature_definitions`, `plan_feature_entitlements`, `platform_feature_defaults`, `tenant_feature_overrides`) | **`1` empty table** (`plan_provider_entitlements`) | `DIFF` |
| **Naming** | Shared label risk | `"Plan Entitlements"` (module gating) | `"Plan Entitlements"` (provider gating) | `EXACT` |
| **Touchpoint** | `mod_api_access` module row | `mod_api_access` (`Enterprise` only, `platform_default: false`) | Adjacent to API Keys / Integrations domain | `A_ONLY` |

**Match Summary: `Exact: 1 | Diff: 7 | A-Only: 2 | B-Only: 0 | Unverified: 1`** *(total: 11 rows — `EXACT_DUPLICATE` disqualified; `1` `UNVERIFIED` row = authenticated DOM pending re-login!)*

#### Decisive Divergence & Survival Check
- **Decisive DB + reader proof:** Path A (`superadmin_features_overview_records`, `4` rows + `4` overrides) powers **`CoreFeatureEntitlementService` & `CorePlanCapabilityService`** across the platform, while Path B (`superadmin_integration_entitlements_records`, `0` rows) models external provider access per plan with `0` external readers yet.
- **Why `Keep both`:** Distinct domain objects — only rename Path B tab label optionally (`"Provider Access by Plan"`) to reduce confusion.

#### Incidental Findings Noted Inside `CMP-018` (Not Bug Counts)
- **5 empty normalized entitlement tables (`0` rows)** remain in `library_os_master` alongside the `_records` tables (`feature_definitions`, `plan_feature_entitlements`, `platform_feature_defaults`, `tenant_feature_overrides`, `plan_provider_entitlements`).
- **Path B (`integration_entitlements_records`) has `0` external runtime enforcement readers** today.

---

### `CMP-019` — Platform Notices Broadcast vs Notification Center Dispatch (`[x] ASSESSED`)

- **Verification Basis:** **`PARTIAL_LIVE`** (live `HTTP 401` auth gate verified on both `/communication/notices` & `/communication/notifications` + **`LIVE_DB_SELECT`** across all **11** notice/notification/template/wallet tables + **`STATIC_ONLY`** sync & fan-out helpers; **authenticated DOM pending owner re-login after restart!**)
- **`OVERLAP_CLASS`:** **`DIFFERENT_TASKS`** *(NOT `EXACT_DUPLICATE` — persistent editable/expiring Notice Board vs one-shot multi-channel dispatch, retry, templates, delivery logs & wallets hub!)*
- **Recommendation:** **`Keep both`** *(both touch `public.admin_notifications` for in-app Bell delivery, yet own distinct business lifecycles!)*
- **Assessed on Build:** `features_add_remove @ 6cdec9ba859211122a0dbefe4e6c0e75bbc4475f`
- **Last Proven Write Step:** `NOT_EXECUTED_READ_ONLY` (`notices_records: 8`, `admin_notices: 33`, `admin_notifications: 24`, `dispatch_records: 1`, `delivery_logs: 1`, `templates: 0`, `wallets: 0`; zero writes executed).

| Path A | Path B | Shared kya | Alag kya | User par asar | OVERLAP_CLASS | Faisla |
|---|---|---|---|---|---|---|
| **Notification Management → Platform Notices** (`/superadmin/superadmin_communication/communication_notices`) | **Notification Management → Notification Center & Logs** (`/superadmin/superadmin_communication/communication_notification_center`) | Both live in sidebar `12`, write `public.admin_notifications` (Notification Bell), and write atomic `audit_logs` + `outbox_events` | **Path A** is a full CRUD Notice Board (`valid_till` tenant-TZ expiry, edit, soft-delete, broadcast) syncing **`admin_notices` (`33`) + Bell** idempotently via `source_notice_id`. **Path B** is an insert-only dispatch hub (retry, `MEMBER`/`STAFF`/branch scopes, templates, delivery logs honestly marked **`PENDING`**, usage, wallets) | Announcements that can be edited, expired, or retracted belong in **Path A**; targeted operational messages & delivery tracking belong in **Path B**! | `DIFFERENT_TASKS` | **`Keep both`** *(Audit-All-First Freeze active)* |

#### Walkthroughs
- **Path A (`communication_notices` — `PARTIAL_LIVE`):** `GET /api/v1/superadmin/communication/notices` → live **`401 Unauthorized`** unauth; authenticated DOM pending re-login.
- **Path B (`communication_notification_center` — `PARTIAL_LIVE`):** `GET /api/v1/superadmin/communication/notifications` → live **`401 Unauthorized`** unauth *(note: `/notification-center` is `404`!)*; authenticated DOM pending re-login.

#### Complete Field-by-Field UI + API + DB Side-by-Side Diff Table

| Layer | Field / Control / API Key / Rule | Path A (`communication_notices`) | Path B (`communication_notification_center`) | Match? |
|---|---|---|---|---|
| **Nav / Sidebar** | Sidebar group | `12 Notification Management → Platform Notices` | `12 Notification Management → Notification Center & Logs` | `EXACT` |
| **UI Live Check** | Authenticated DOM post-restart | **Pending re-login** (`401` live) | **Pending re-login** (`401` live) | `UNVERIFIED` |
| **Lifecycle** | CRUD & expiry | Full CRUD (`create`, `edit`, `soft-delete`, `broadcast`, `valid_till` tenant-TZ expiry) | Dispatch + `retry` only (no edit/retract of sent messages) | `DIFF` |
| **Notice Board** | `public.admin_notices` (`33` rows) | Upserts + soft-deletes synced copies by `superadmin_notice_id` | Does **NOT** touch `admin_notices` | `A_ONLY` |
| **Bell Sync** | `public.admin_notifications` (`24` rows) | Idempotent upsert/update/soft-delete via **`source_notice_id`** | Insert-only fan-out (**`source_notice_id = NULL`**; no update/revoke) | `DIFF` |
| **Target Scope** | Roles & scopes | `ADMIN`/`MANAGER` (`ALL` or `SPECIFIC_LIBRARIES`) | `ALL_ROLES`, `LIBRARY_ADMIN`, `BRANCH_MANAGER`, `STAFF`, `MEMBER` (`GLOBAL`/`ROLE`/`ACCOUNT`/`BRANCH`) | `DIFF` |
| **Ext. Channels** | `EMAIL`/`SMS`/`WHATSAPP` | Saves JSON array; only `IN_APP` synced to DB | Inserts `delivery_logs` rows **honestly marked `'PENDING'`** (no transport wired!) | `DIFF` |
| **Sub-Features** | Sibling tabs / capabilities | Absent | Templates (`0`), Delivery Logs (`1`), Usage, Tenant Wallets (`0`) | `B_ONLY` |
| **API** | Route prefix (live `401` gate) | `.../communication/notices` (`401` live) | `.../communication/notifications` (`401` live; `/notification-center` is `404`) | `DIFF` |
| **DB Tables** | Active owner tables & counts | `notices_records` (`8`) | `dispatch_records` (`1`) + `delivery_logs` (`1`) | `DIFF` |
| **Audit Events** | `operation` name & DB count | `COMMUNICATION.NOTICE.{CREATED,UPDATED,DELETED,BROADCASTED}` (`17` total) | `COMMUNICATION.NOTIFICATION.{CREATED,DISPATCHED,DISMISSED,READ,UNREAD}` (`8` total) | `DIFF` |
| **Outbox** | Transactional audit + outbox | Same-tx `audit_logs` + `outbox_events` | Same-tx `audit_logs` + `outbox_events` | `EXACT` |

**Match Summary: `Exact: 2 | Diff: 7 | A-Only: 1 | B-Only: 1 | Unverified: 1`** *(total: 12 rows — `EXACT_DUPLICATE` disqualified; `1` `UNVERIFIED` row = authenticated DOM pending re-login!)*

#### Decisive Divergence & Survival Check
- **Decisive code proof:** Path A (`syncNoticeToAdminNoticesAsync` + `syncNoticeToBellNotificationsAsync`) maintains a **live synchronized mirror** across both `admin_notices` and `admin_notifications` with expiry & soft-delete propagation; Path B (`fanOutToTenantNotifications`) is an **insert-only** dispatch engine plus honest `'PENDING'` delivery logs, templates, usage, and wallets!

#### Incidental Findings Noted Inside `CMP-019` (Not Bug Counts)
- **External transport honestly unwired:** `overview-dispatch-write.helpers.ts:24` comments `"No external SMTP/SMS/WhatsApp transport is wired in this runtime; record honestly as PENDING"`.
- **Cross-ref `BUG-0038`** (`communication_notification_center` fixed earlier in Phase 2).

---

### `CMP-020` — Users Directory Bulk WhatsApp Dispatch vs Notification Center Dispatch (`[x] ASSESSED`)

- **Verification Basis:** **`PARTIAL_LIVE`** (live `HTTP 401` auth gate verified on both `/api/v1/superadmin/users/directory` & `/api/v1/superadmin/communication/notifications` + **`LIVE_DB_SELECT`** on `superadmin_notifications_delivery_logs_records`, `audit_logs`, and `outbox_events` + **`STATIC_ONLY`** controller/service/DTO/repo code proof; **authenticated DOM pending owner re-login after restart!**)
- **`OVERLAP_CLASS`:** **`PARTIAL_OVERLAP`** *(NOT `EXACT_DUPLICATE` — Path A writes an audit/outbox-only bulk WhatsApp campaign returning `dispatchedCount` with zero delivery logs or Bell fan-out; Path B persists dispatch records, honest `'PENDING'` delivery logs, Bell fan-out, retry, templates, and wallets!)*
- **Recommendation:** **`Merge candidate for owner review`** *(Keep the quick multi-select UX on `users_directory`, but route WhatsApp dispatch execution & delivery logging through Notification Center so there is one honest delivery tracker and zero audit-only `"dispatched"` counts!)*
- **Assessed on Build:** `features_add_remove @ 6cdec9ba859211122a0dbefe4e6c0e75bbc4475f`
- **Last Proven Write Step:** `NOT_EXECUTED_READ_ONLY` (`audit_logs` `BULK_WHATSAPP_DISPATCH = 0`; `delivery_logs = 1` [`EMAIL/SENT`], `0` `WHATSAPP`; `outbox_events` `COMMUNICATION.NOTIFICATION.DISPATCHED = 1 DEAD_LETTER`; zero writes executed).

| Path A | Path B | Shared kya | Alag kya | User par asar | OVERLAP_CLASS | Faisla |
|---|---|---|---|---|---|---|
| **Admin & User Management → Admin Users Directory** (`/superadmin/superadmin_users/users_directory`, `POST .../whatsapp-dispatch`) | **Notification Management → Notification Center & Logs** (`/superadmin/superadmin_communication/communication_notification_center`, `POST .../communication/notifications`) | Same SuperAdmin actor role (`SUPERADMIN`/`PLATFORM_ADMIN`), both write atomic same-tx `audit_logs` + `outbox_events`, and **neither** has a live Meta WhatsApp transport wired | **Path A** accepts `{ userIds (1..200), message (1..1000) }`, filters non-empty `phone`, writes **only** `audit_logs` (`BULK_WHATSAPP_DISPATCH`) + `outbox_events` (no `dispatch_records`, no `delivery_logs`, no Bell fan-out, no retry), yet returns `{ dispatchedCount: eligibleUserIds.length }`. **Path B** accepts full scope/category/channel/priority schema, persists `dispatch_records` + honest `'PENDING'` `delivery_logs` + `admin_notifications` Bell fan-out + supports `/:id/retry`, templates, usage, and wallets | Admin who sends WhatsApp from **Path A** gets a `dispatchedCount` confirmation with **zero record** in Notification Center or `delivery_logs` and no retry; **Path B** keeps durable history and honestly marks transport logs `'PENDING'`! | `PARTIAL_OVERLAP` | **`Merge candidate for owner review`** *(Audit-All-First Freeze active)* |

#### Walkthroughs
- **Path A (`users_directory` `whatsapp-dispatch` — `PARTIAL_LIVE`):** `GET /api/v1/superadmin/users/directory` → live **`401 Unauthorized`** unauth; `POST whatsapp-dispatch` verified in `superadmin-users-directory-command.controller.ts:50-58` (not called read-only); authenticated DOM pending re-login.
- **Path B (`communication_notification_center` — `PARTIAL_LIVE`):** `GET /api/v1/superadmin/communication/notifications` → live **`401 Unauthorized`** unauth; `POST /`, `POST /dispatch`, `POST /:id/retry` verified in `superadmin-notifications-overview-dispatch-command.controller.ts:29-58` (not called read-only); authenticated DOM pending re-login.

#### Complete Field-by-Field UI + API + DB Side-by-Side Diff Table

| Layer | Field / Control / API Key / Rule | Path A (`users_directory` WhatsApp Dispatch) | Path B (`communication_notification_center`) | Match? |
|---|---|---|---|---|
| **Nav / Sidebar** | Sidebar group | `04 Admin & User Management → Admin Users Directory` | `12 Notification Management → Notification Center & Logs` | `DIFF` |
| **UI Live Check** | Authenticated DOM post-restart | **Pending re-login** (`401` live) | **Pending re-login** (`401` live) | `UNVERIFIED` |
| **API Route** | HTTP command endpoint(s) | `POST .../superadmin/users/directory/whatsapp-dispatch` (`401` live on GET) | `POST .../superadmin/communication/notifications` (+ `/dispatch`, `/:id/retry`; `401` live on GET) | `DIFF` |
| **Permission** | Required RBAC code | `superadmin.users.directory.whatsapp_dispatch` (`constants.ts:12`) | `superadmin.notifications.dispatch.create` (`service.ts:96,155`) | `DIFF` |
| **Request Payload** | Zod body contract | `{ userIds (1..200), message (1..1000) }` | `{ category (10-enum), title (3..150), message (10..2000), targetScope (4-enum), targetAccountId?, targetRole (6-enum), channels (EMAIL\|SMS\|WHATSAPP, min 1), priority (4-enum), testRecipient? }` | `DIFF` |
| **Targeting Model** | Recipient selection | Deduplicated `userIds`, filtered by `phone.trim().length > 0` (`eligibleUserIds`, `skippedCount`) | Scope-based (`GLOBAL`, `ACCOUNT_SPECIFIC`, `BRANCH_SPECIFIC`, `ROLE_SPECIFIC` + `targetRole`) | `DIFF` |
| **Channels** | Supported channels | `WHATSAPP` only | Multi-channel (`EMAIL`, `SMS`, `WHATSAPP`) | `DIFF` |
| **Dispatch Record DB** | `superadmin_notifications_dispatch_records` | **Not written** (returns `{ dispatchedCount, skippedCount, eligibleUserIds }`) | **Written** (persisted campaign record; supports `/:id/retry`) | `B_ONLY` |
| **Delivery Logs DB** | `superadmin_notifications_delivery_logs_records` | **Not written** (`0` `WHATSAPP` rows!) | **Written** per channel honestly marked `'PENDING'` *(1 historical `EMAIL/SENT` row)* | `B_ONLY` |
| **Bell Fan-out** | `public.admin_notifications` | **Not written** | Calls `fanOutToTenantNotifications` (`source_notice_id = NULL`) | `B_ONLY` |
| **External Transport** | Live SMTP / SMS / Meta WhatsApp API | **None wired** | **None wired** (`overview-dispatch-write.helpers.ts:24`) | `EXACT` |
| **Status / Honesty** | Return / log semantics | Returns `dispatchedCount: eligibleUserIds.length` with zero delivery log | Persists `delivery_logs` as `'PENDING'`, though dispatch record `status` is `'DISPATCHED'` | `DIFF` |
| **Audit + Outbox** | Transactional atomicity | Same-tx `audit_logs` + `outbox_events` (`BULK_WHATSAPP_DISPATCH`: `0` rows) | Same-tx `audit_logs` + `outbox_events` (`COMMUNICATION.NOTIFICATION.DISPATCHED`: `1 DEAD_LETTER` outbox) | `EXACT` |
| **Retry & Sub-Features** | Retry / templates / wallets | Absent (one-shot audit/outbox insert) | `POST /:id/retry`, Templates (`0`), Usage, Tenant Wallets (`0`) | `B_ONLY` |

**Match Summary: `Exact: 2 | Diff: 7 | A-Only: 0 | B-Only: 4 | Unverified: 1`** *(total: 14 rows — `EXACT_DUPLICATE` disqualified; `1` `UNVERIFIED` row = authenticated DOM pending re-login!)*

#### Decisive Divergence & Survival Check
- **Decisive code proof:** `superadmin-users-directory-search.repository.ts:233-248` (`recordWhatsappDispatchAsync`) writes **only** `audit_logs` (`operation: 'BULK_WHATSAPP_DISPATCH'`) + `outbox_events` (`campaignId`, `eligibleUserIds`, `actorId`) — zero `dispatch_records`, zero `delivery_logs`, zero `admin_notifications`, and zero external WhatsApp API call — yet `superadmin-users-directory-bulk-whatsapp-dispatch.service.ts:53-57` returns `{ dispatchedCount: eligibleUserIds.length, skippedCount, eligibleUserIds }`. Meanwhile `superadmin-notifications-overview-dispatch-write.helpers.ts:20-26` records honest `'PENDING'` rows in `superadmin_notifications_delivery_logs_records` alongside `dispatch_records`, Bell fan-out, and `POST /:id/retry`.
- **Why `Merge candidate for owner review`:** Keep the convenient bulk user-selection UI on `users_directory`, but delegate execution & tracking to Notification Center so every campaign appears in one honest delivery log instead of vanishing into `audit_logs`/`outbox_events`.

#### Incidental Findings Noted Inside `CMP-020` (Not Bug Counts)
- **Historical pre-fix `SENT` row:** `superadmin_notifications_delivery_logs_records` still contains `1` historical row (`EMAIL`, `SENT`) alongside `0` `WHATSAPP` rows; `outbox_events` also holds `COMMUNICATION.WHATSAPP_LOG.DISPATCHED` (`2 DEAD_LETTER`), `STATUS_UPDATED` (`4 DEAD_LETTER`), `TEMPLATE.CREATED` (`3 PENDING`), and `COMMUNICATION.NOTIFICATION.*` (`7 DEAD_LETTER`) under Redis `3.0.504` (`BUG-0042`).
- **Path A returns `dispatchedCount` without sending:** Even with zero Meta WhatsApp transport, `users_directory` returns `dispatchedCount = eligibleUserIds.length` while writing no `delivery_logs` row.

---

### `CMP-015` — Auto-Invoice Generation: Manual `billing_invoices` vs `CoreBackgroundSchedulerService` Sweep *(+ `subscriptions_overview` Inline Helper)* (`[x] ASSESSED`)

- **Verification Basis:** **`PARTIAL_LIVE`** (live `HTTP 401` auth gates verified on `/api/v1/superadmin/billing/invoices` & `/api/v1/superadmin/subscriptions/overview` + **`LIVE_DB_SELECT`** across `superadmin_billing_invoices_records`, `superadmin_saas_subscriptions`, `superadmin_billing_failure_policies`, `superadmin_settings_general_records.gst_tax_config`, `audit_logs`, and `outbox_events` + **`STATIC_ONLY`** code trace of all 3 writers; **authenticated DOM pending owner re-login & scheduler disabled read-only!**)
- **`OVERLAP_CLASS`:** **`PARTIAL_OVERLAP`** *(NOT `EXACT_DUPLICATE` — **3 separate SQL writers** exist with real drift in transaction scope, cutoff date, currency guard, idempotency, `outbox_events` event name, and missing invoice audit/outbox on Path C!)*
- **Recommendation:** **`Merge candidate for owner review`** *(Keep all 3 business trigger modes — manual preview/month run, daily scheduler sweep, and initial signup invoice — **BUT** consolidate SQL, GST config (`sacCode`/`invoicePrefix`), `currency='INR'` guard, duplicate-window logic, and `audit_logs`/`outbox_events` into one shared invoicing contract/service so they cannot drift!)*
- **Assessed on Build:** `features_add_remove @ 6cdec9ba859211122a0dbefe4e6c0e75bbc4475f`
- **Last Proven Write Step:** `NOT_EXECUTED_READ_ONLY` (`13` active invoices [`10` Pending, `3` Paid], `38` active/cancelled subs, `failure_policies: 0`, `audit_logs`: `SYSTEM_SCHEDULER` `BILLING.INVOICE.AUTO_GENERATED = 4`, `SUPERADMIN` `AUTO_GENERATED = 0`, `outbox_events`: `AUTO_GENERATED = 0`; zero writes executed).

| Path A | Path B | Shared kya | Alag kya | User par asar | OVERLAP_CLASS | Faisla |
|---|---|---|---|---|---|---|
| **Billing & Payments → Tax Invoices** (`POST .../superadmin/billing/invoices/auto-generate`, `SUPERADMIN`) | **Core Background Scheduler** (`runScheduledAutoInvoiceSweep`, `SYSTEM_SCHEDULER` — *plus **Path C** inline `subscriptions_overview` `createInitialInvoiceForSubscriptionTx`*) | All 3 write `superadmin_billing_invoices_records` (`Pending`, `Direct Transfer`), read `gst_tax_config` + `failure_policies` (`0` rows → fallback `7`d), use BigInt `9/9/18` math, `ON CONFLICT (invoice_number) WHERE deleted_at IS NULL DO NOTHING`, and hardcode **`sacCode='998314'`** + **`INV-YYYYMM-shortSub`** (ignoring live **`998313`** & **`INV-2026-`**!) | **Path A** accepts selectable `billingMonth` + `dryRun`, uses **one outer tx**, looks ahead to **`monthEndIso + graceDays`**, misses `SuperadminIdempotencyInterceptor`, and emits outbox `BILLING.INVOICE.AUTO_GENERATED`. **Path B** runs daily (`00:05 UTC+`) via PG advisory lock + in-memory `lastRunUtcDate`, uses **per-sub tx**, looks ahead to **`now + graceDays`**, and emits outbox **`BILLING.INVOICE.CREATED`**. **Path C** fires inline on new `ACTIVE` sub (`revision===0`) with **no `currency='INR'` guard**, **no cycle-window dup check**, and **no `BILLING.INVOICE.*` audit/outbox** | Same subscription can be invoiced differently depending on trigger date (`monthEndIso` vs `now`), downstream outbox consumers miss scheduler invoices (`CREATED` vs `AUTO_GENERATED`), non-INR subs in Path C would get INR GST taxes, and one bad row in Path A rolls back the whole manual batch! | `PARTIAL_OVERLAP` | **`Merge candidate for owner review`** *(Audit-All-First Freeze active)* |

#### Walkthroughs
- **Path A (`billing_invoices` manual — `PARTIAL_LIVE`):** `GET /api/v1/superadmin/billing/invoices` → live **`401 Unauthorized`** unauth; `POST auto-generate` verified at `superadmin-billing-invoices-command.controller.ts:108-114` & `superadmin-billing-invoices-auto-generate.repository.ts:81-251` (not executed read-only); authenticated DOM pending re-login.
- **Path B (`CoreBackgroundSchedulerService` — `PARTIAL_LIVE`):** Wired at `core-background-scheduler.service.ts:136-138` → `core-scheduler-sweeps.helper.ts:58-194` (`SCHEDULER_ENABLED=false` in read-only run; live DB shows `4` historical `SYSTEM_SCHEDULER` `BILLING.INVOICE.AUTO_GENERATED` audits, last `2026-12-26T07:59:56.574Z`).
- **Path C (`subscriptions_overview` inline helper — `PARTIAL_LIVE`):** `GET /api/v1/superadmin/subscriptions/overview` → live **`401 Unauthorized`** unauth; `createInitialInvoiceForSubscriptionTx` (`superadmin-subscriptions-overview-auto-invoice.helper.ts:39-132`) called inside `superadmin-subscriptions-overview-search.repository.ts:97-99` (not executed read-only).

#### Complete Field-by-Field UI + API + DB Side-by-Side Diff Table (Path A Manual vs Path B Scheduler)

| Layer | Field / Control / API Key / Rule | Path A (`billing_invoices` Manual) | Path B (`CoreBackgroundSchedulerService` Daily Sweep) | Match? |
|---|---|---|---|---|
| **Trigger / Actor** | Who runs it | Manual `POST .../auto-generate` (`SUPERADMIN`, perm `AUTO_GENERATE`) | Daily cron tick `hour > 0 \|\| minute >= 5` UTC (`SYSTEM_SCHEDULER`); *Path C: inline on new `ACTIVE` sub* | `DIFF` |
| **UI Live Check** | Authenticated DOM / live tick | **Pending re-login** (`401` live on `/billing/invoices`) | **Non-UI background job** (`SCHEDULER_ENABLED=false` in read-only run; *Path C: `401` live*) | `UNVERIFIED` |
| **Billing Month & Dry-Run** | Parameters | Selectable `billingMonth` + **`dryRun`** preview (`service.ts:27-32`) | Always current UTC month (`now`), **no `dryRun`**; *Path C: uses `startsAt` month* | `DIFF` |
| **Transaction Scope** | Commit granularity | **Single outer `ds.transaction`** wrapping full `subRows` loop (all-or-nothing) | **Per-subscription `dataSource.transaction`** (isolated failures); *Path C: parent sub tx* | `DIFF` |
| **Date Cutoff Window** | Renewal/expiry lookahead | `monthEndIso + graceDays` (full month lookahead) | `now.toISOString() + graceDays` (today lookahead); *Path C: no window (`revision===0`)* | `DIFF` |
| **Currency Guard** | Non-INR protection | Enforces `UPPER(currency) = 'INR'` (`repo.ts:141`) | Enforces `UPPER(currency) = 'INR'` (`sweeps.helper.ts:89`) *(Path C **MISSING** — see matrix below!)* | `EXACT` |
| **GST Config & Math** | Tax rates & rounding | Reads `settings_general.gst_tax_config`; BigInt basis-point `9/9/18` fallback | Same DB read + BigInt basis-point `9/9/18` fallback *(Path C: same)* | `EXACT` |
| **SAC & Invoice Prefix** | Live `gst_tax_config` sync | Hardcodes **`sacCode='998314'`** & **`INV-YYYYMM-shortSub`** (ignores live **`998313`** & **`INV-2026-`**!) | Same hardcoded drift *(Path C: same)* | `EXACT` |
| **Grace Days Policy** | `superadmin_billing_failure_policies` | Reads `'default'`; live **`0` rows** → fallback **`7`** days | Same DB read; live **`0` rows** → fallback **`7`** days *(Path C: same)* | `EXACT` |
| **Duplicate Guard** | Collision check | `invoice_number` + cycle-window SQL + `ON CONFLICT (invoice_number) WHERE deleted_at IS NULL DO NOTHING` | Same SQL + `ON CONFLICT ... DO NOTHING` *(Path C: `ON CONFLICT` only — see matrix below!)* | `EXACT` |
| **Idempotency Key** | Request / run dedupe | **Missing** `SuperadminIdempotencyInterceptor` on `@Post('auto-generate')` (`controller.ts:108`) | PG advisory lock (`libraryos:core_background_scheduler`) + in-memory `lastRunUtcDate` Map | `DIFF` |
| **Audit Operation** | `public.audit_logs.operation` | `BILLING.INVOICE.AUTO_GENERATED` (**`0`** manual rows in DB) | `BILLING.INVOICE.AUTO_GENERATED` (**`4`** `SYSTEM_SCHEDULER` rows in DB) *(Path C: nested in `SUBSCRIPTION_OVERVIEW`)* | `EXACT` |
| **Outbox Event Name** | `public.outbox_events.event_type` | **`BILLING.INVOICE.AUTO_GENERATED`** (**`0`** rows in DB!) | **`BILLING.INVOICE.CREATED`** (`5 DEAD_LETTER`, `8 PENDING`!) *(Path C: **NONE** emitted!)* | `DIFF` |

**Match Summary: `Exact: 6 | Diff: 6 | A-Only: 0 | B-Only: 0 | Unverified: 1`** *(total: 13 rows — `EXACT_DUPLICATE` disqualified; `1` `UNVERIFIED` row = authenticated DOM / live scheduler disabled in read-only run!)*

#### 3-Way Check — Path C (`subscriptions_overview` Inline Helper) Specific Gaps
| Rule | Path A (Manual) | Path B (Scheduler) | Path C (`createInitialInvoiceForSubscriptionTx`) |
|---|---|---|---|
| `currency = 'INR'` filter | YES (`repo.ts:141`) | YES (`sweeps.helper.ts:89`) | **NO** — creates GST invoice even for non-INR subs! |
| Cycle-window duplicate SQL | YES | YES | **NO** — `ON CONFLICT (invoice_number)` only |
| `auto_renewal` requirement | YES (for `ACTIVE`) | YES (for `ACTIVE`) | **NO** — emits initial invoice for manual `ACTIVE` signups |
| Own `BILLING.INVOICE.*` audit + outbox | YES + YES (`AUTO_GENERATED`) | YES (`AUTO_GENERATED`) + YES (`CREATED`) | **NO** — only adds `autoInvoiceNumber` inside parent `SUBSCRIPTION_OVERVIEW` audit; **zero** invoice outbox |

#### Decisive Divergence & Survival Check
- **Decisive code + DB proof:** All 3 writers independently copy-paste GST reading, `INV-${YYYYMM}-${shortSub}` formatting, hardcoded `sacCode: '998314'`, and `grace_days` fallback `7`, ignoring live `gst_tax_config.sacCode = "998313"` and `invoicePrefix = "INV-2026-"`. Live DB confirms `4` `SYSTEM_SCHEDULER` `BILLING.INVOICE.AUTO_GENERATED` audit rows with **`0`** `BILLING.INVOICE.AUTO_GENERATED` outbox rows (because Path B emits `BILLING.INVOICE.CREATED` instead!). Meanwhile Path C omits the `currency='INR'` filter, cycle-window check, and invoice outbox event.
- **Why `Merge candidate for owner review`:** Keep all 3 trigger entrypoints (`manual dryRun/month`, `daily cron`, `initial signup`), but extract a single canonical invoice builder/policy contract so GST config, currency guards, duplicate rules, transaction isolation, and outbox event names stay 100% unified.

#### Incidental Findings Noted Inside `CMP-015` (Not Bug Counts)
- **Live DB snapshot note:** `superadmin_billing_invoices_records` currently holds `13` active non-deleted rows (`10` Pending, `3` Paid): `8` Pending Monthly intra (`₹15,336.46`), `3` Paid Monthly intra (`₹3,540.00`), `1` Pending Monthly inter (`₹1,178.82` — `INV-202612-8500940D`), `1` Pending Annual intra (`₹17,700.00`). Sample `INV-202612-42119E12` (`intra`, `₹5,898.82`, `due=2027-01-02`) confirms live `INV-YYYYMM-shortSub` format.
- **`superadmin_saas_subscriptions`:** `38` non-deleted rows (`28` ACTIVE `auto_renewal=false`, `6` ACTIVE `auto_renewal=true`, `4` CANCELLED; all `INR`/`MONTHLY` and billable).
- **Cross-ref:** Phase 2 `BUG-0044` & `IMP-0001`.

---

## Observations for Follow-up (Incidental — Outside Confirmed Bug Counts)

1. **Live threat table split confirmed in PG:** `superadmin_security_threats_records` (plural) has `1` row while `superadmin_security_threat_records` (singular, entity) has `0` rows (`security-overview-read.repository.ts` vs `security-threats`). Verify canonical owner before cleanup.
2. **7 empty legacy non-`_records` tables remain in DB:** `superadmin_security_ip_rules`, `login_policies`, `mfa_policies`, `password_policies`, `superadmin_settings_platform_settings`, `branding_settings`, `library_configuration_defaults` (all `0` rows). Check if safe to keep or schedule owner-approved retirement.
3. **Audit mirror debt comment:** `superadmin-security-overview-read.repository.ts:206` explicitly notes `P0-OWN debt preserved for compatibility`; `superadmin_security_audit_logs_records` has `0` rows vs `public.audit_logs` `2,023` rows.
4. **Unlinked UI page:** `superadmin_system/system_audit_logs` has full FE/BE stack reading `public.audit_logs` (`2,023` rows), yet zero sidebar links (only `error.tsx` & `not-found.tsx`).
5. **Non-enforced policy flags:** `SuperadminSystemHealthOverviewReleasesControlsCard.tsx` explicitly labels runtime flags (incl. Emergency Maintenance Gate) `"persisted only; does not block live traffic yet"`.
6. **Outbox historical backlog (`INFRA_MODE: DEGRADED`):** `outbox_events` holds `438` `DEAD_LETTER` + `380` `PENDING` `AUTH.SIGN_IN.SESSION_CREATED` (and `84` `LOGIN_FAILED`, `56` `SESSION_REVOKED`) linked to local Redis `3.0.504` Streams incompatibility (`BUG-0042`).
7. **Cross-phase resolved refs:** `BUG-0036`, `BUG-0038`, `BUG-0039`, `BUG-0042`, `BUG-0044`, `BUG-0047`, `BUG-0049`, `BUG-0054`, `BUG-0055`, `BUG-0056`, `BUG-0058`, `BUG-0060`, `BUG-0067`, `BUG-0102`, `BUG-0103`, `BUG-0104`, `BUG-0114`, `IMP-0001`, `IMP-0003` referenced read-only from `qa/Poore_Project_Ke_Confirmed_Bugs_Severity_Fix_Status_Aur_Report_Links.md`. *(Prior suspected mojibake in `superadmin-settings-general.dto.ts:13` retracted — DB and file both show clean UTF-8 `INR (₹)`.)*

---

## Final Consolidated Summary & Action Queue (`20/20` Complete — Audit-All-First Freeze Active)

> **Reconciliation Check:** `superadmin (19/19) + cross_context_superadmin (1/1) = 20/20` ✅  
> **Verification Breakdown:** `LIVE_VERIFIED: 7` (`CMP-001`–`CMP-007`) · `PARTIAL_LIVE: 13` (`CMP-008`–`CMP-020` — server restart cleared Chrome session; authenticated DOM re-check optional before editing) · `CODE_ONLY: 0`  
> **`OVERLAP_CLASS` Breakdown:** `EXACT_DUPLICATE: 0` · `PARTIAL_OVERLAP: 9` · `CONFLICTING_COPY_OR_DEAD_TOGGLE: 7` · `DIFFERENT_TASKS: 4`  
> **Recommendation Breakdown:** `Merge candidate for owner review: 14` · `Keep both: 5` · `Owner decision or evidence needed: 1`  
> **Application Tree Status:** Strictly read-only — **ZERO** code/route/DB/feature removals executed. Every change below waits for explicit owner approval by specific `CMP-*` ID.

### Group A — `Merge candidate for owner review` (`14` IDs)
| ID | Verification | `OVERLAP_CLASS` | Short Title | Core Risk / Why Consolidate |
|---|---|---|---|---|
| `CMP-001` | `LIVE_VERIFIED` | `PARTIAL_OVERLAP` | Security Audit Logs vs System Audit Logs | Sidebar `Platform Audit Trail` table has `0` rows while real ops write `public.audit_logs` (`2,023+`) |
| `CMP-004` | `LIVE_VERIFIED` | `PARTIAL_OVERLAP` | DR Cockpit Quick Backup vs Backup Schedules & Policies | 3 forked engine helpers; `PLATFORM_FULL` vs `FULL_PLATFORM` string mismatch breaks both paths |
| `CMP-005` | `LIVE_VERIFIED` | `PARTIAL_OVERLAP` | DR Cockpit Restore Drill vs Restore & Sandbox Drills | Dead RTO SQL (`WHERE false`) shows hardcoded `1 min` vs `—` on exact same DB row; verify-only restore |
| `CMP-006` | `LIVE_VERIFIED` | `CONFLICTING_COPY_OR_DEAD_TOGGLE` | Settings Data Retention vs Archive & Retention Rules | `settings_general` has `0` readers; Path B `NON_DESTRUCTIVE_EVALUATION` vs S3 Glacier copy |
| `CMP-007` | `LIVE_VERIFIED` | `CONFLICTING_COPY_OR_DEAD_TOGGLE` | Settings Password Policy vs Security Password Policy | `10/90` (dead) vs `12/95/history=5` (live); `Argon2id` UI vs `scryptSync` code |
| `CMP-008` | `PARTIAL_LIVE` | `CONFLICTING_COPY_OR_DEAD_TOGGLE` | Settings Security Policy vs Login Security & MFA | `5/30/SUPERADMIN_ONLY` (dead) vs `6/15` + `mfa enabled=false`; 7 unconsumed toggles |
| `CMP-009` | `PARTIAL_LIVE` | `CONFLICTING_COPY_OR_DEAD_TOGGLE` | Branding vs Library Config Defaults vs General Identity | 3-way identity/color drift; `0` readers on `branding` & `library_config` |
| `CMP-010` | `PARTIAL_LIVE` | `CONFLICTING_COPY_OR_DEAD_TOGGLE` | Settings Maintenance Mode vs System Health Gate Flag | Double dead toggle — neither blocks live traffic or `middleware.ts` |
| `CMP-011` | `PARTIAL_LIVE` | `CONFLICTING_COPY_OR_DEAD_TOGGLE` | Settings Subscription Grace vs Billing Failure Policy | `settings_general` has `0` readers; `billing_failure_policies` has `0` rows → dunning returns `{ retried: 0, suspended: 0 }` |
| `CMP-012` | `PARTIAL_LIVE` | `CONFLICTING_COPY_OR_DEAD_TOGGLE` | Settings Email/SMS Providers vs Integration Gateways | Both stores have `0` dispatcher readers |
| `CMP-014` | `PARTIAL_LIVE` | `PARTIAL_OVERLAP` | Locked Account Recovery (Login Security vs Users Directory) | Split-brain lock tables; Path A `recovery-link` lies `{ sent: true }` with no email |
| `CMP-015` | `PARTIAL_LIVE` | `PARTIAL_OVERLAP` | Auto-Invoice Generation (Manual vs Scheduler vs Sub Helper) | 3 forked writers; `sacCode='998314'` / `INV-YYYYMM` ignores live `998313` / `INV-2026-`; outbox `AUTO_GENERATED` vs `CREATED`; Path C missing INR guard/dup window/outbox |
| `CMP-017` | `PARTIAL_LIVE` | `PARTIAL_OVERLAP` | Promo Code Validation (Onboarding vs Subscriptions) | 3 forked promo validators (`targetCurrency` minor-unit vs caller-priced float `promoCurrency` vs `billing-invoices-promo.helper.ts`) |
| `CMP-020` | `PARTIAL_LIVE` | `PARTIAL_OVERLAP` | Users Directory WhatsApp Dispatch vs Notification Center | Path A returns `dispatchedCount` with audit/outbox only (zero `delivery_logs` / Bell / retry) |

### Group B — `Keep both` (`5` IDs)
| ID | Verification | `OVERLAP_CLASS` | Short Title | Reason to Keep Separate |
|---|---|---|---|---|
| `CMP-003` | `LIVE_VERIFIED` | `PARTIAL_OVERLAP` | Billing Revenue Reports vs Analytics Billing Reports | Operational late-fee aging vs executive BI reports *(align `₹34,215.28` Pending visibility separately if desired)* |
| `CMP-013` | `PARTIAL_LIVE` | `DIFFERENT_TASKS` | Session Revocation (Profile vs Active Sessions vs Directory) | 3 distinct scopes on `public.user_sessions` *(harden Path C self-exclusion & `ACTIVE`/unexpired SQL separately)* |
| `CMP-016` | `PARTIAL_LIVE` | `DIFFERENT_TASKS` | Analytics Report Exports vs Data Export Management Jobs | Ephemeral BI download vs persisted SHA-256 disk-artifact jobs |
| `CMP-018` | `PARTIAL_LIVE` | `DIFFERENT_TASKS` | Plan Entitlements (Feature Control vs Integration Entitlements) | App modules (`4` rows, `5` readers) vs external providers (`0` rows, `0` readers) *(optional label rename)* |
| `CMP-019` | `PARTIAL_LIVE` | `DIFFERENT_TASKS` | Platform Notices Broadcast vs Notification Center Dispatch | Editable/expiring Notice Board (`admin_notices` + `source_notice_id`) vs insert-only multi-channel dispatch/logs/wallets |

### Group C — `Owner decision or evidence needed` (`1` ID)
| ID | Verification | `OVERLAP_CLASS` | Short Title | Pending Owner Question |
|---|---|---|---|---|
| `CMP-002` | `LIVE_VERIFIED` | `PARTIAL_OVERLAP` | Library Impersonation vs Security Dashboard Impersonation | Kya Library Account Management ka `'Login as Library Admin'` button bhi Security Dashboard ki tarah signed JWT + `readOnly` default + `support_access_grants` lease gate ke saath chale? |

### Operational Cleanup Notes (Optional — Owner Approval Required)
- **Seeded local-dev QA account:** `qa.phase4.sa@libraryos.test` (`userId: 77ac0764-ff0c-4fa6-98a7-3d95cbaaefdc`, `ruaId: 8f59ec6e-da63-4bfe-8ace-95da9f623e52`) in `127.0.0.1:5432/library_os_master` (password never stored).
- **Read-only daemons started for Phase 4:** BE `127.0.0.1:4000` (`SCHEDULER_ENABLED=false`, `REDIS_ENABLED=false`, `task-610`) and FE `localhost:3000` (`task-611`).
- **Optional DOM upgrade before acting:** Re-login on Chrome tab `1` (`http://localhost:3000/auth/login`) if you want authenticated UI DOM screenshots/checks upgraded from `PARTIAL_LIVE` to `LIVE_VERIFIED` for `CMP-008`–`CMP-020`.

---

## Developer Proof (Discovery Anchors)

- **FE nav & route registries:** `SuperadminNavigationShellItems.ts`, `SuperadminNavigationShellItemsSecondary.ts`, `superadmin_navigation_core_routes.ts`, `superadmin_navigation_extended_routes.ts`, `frontend/next.config.mjs`
- **Merged locale bundles present:** `frontend/src/lib/locales/superadmin_merged_{en,hi}.json` (to cross-check during live UI comparisons)
- **BE wiring & core automated entry points:** `backend/src/app.module.ts`, `backend/src/main.ts`, `backend/src/backend-superadmin/backend-superadmin.module.ts`, `backend/src/core/scheduler/core-background-scheduler.service.ts`, `backend/src/core/scheduler/core-scheduler-sweeps.helper.ts`, `backend/src/core/notifications/controllers/core-whatsapp-webhook.controller.ts`
- **Runtime DB probe:** Read-only Node `pg` (`SET TRANSACTION READ ONLY`) against `library_os_master` (PG `18.4`, `162` tables, `288` migrations); Redis `ioredis` read-only `INFO server` (`3.0.504`, `XLEN` unsupported)
- **Policy-reader grep proof:** `superadmin_settings_general_records` (`5` files — GST only outside owner), `superadmin_security_password_policy_records` (`6` files), `superadmin_security_mfa_policy_records` (`3` files), `superadmin_security_login_policy_records` (`2` files), `superadmin_billing_failure_policies` (`6` files)
- **Key overlap anchors:** `superadmin-system-audit-logs-store.repository.ts`, `superadmin-security-audit-logs.repository.ts`, `superadmin-security-overview-read.repository.ts:206-208`, `superadmin-libraries-overview-runtime.factory.ts:204-216`, `superadmin-security-overview-query.controller.ts:132-137`, `superadmin-data-resilience.repository.ts:16-35`, `superadmin-restore-operations.service.ts:102-190`, `superadmin-settings-general.dto.ts:6-111`, `superadmin-subscriptions-overview-auto-invoice.helper.ts`, `SuperadminSystemHealthOverviewReleasesControlsCard.tsx`

---

`group cross_context_superadmin assessed 1/1 | overall assessed 20/20 | remaining 0 | blocked 0 | owner decisions 1 | discovery gaps 3 | next: DONE`
