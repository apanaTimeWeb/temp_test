# Library OS database and entity reference

Snapshot date: 2026-12-26. PostgreSQL 18.4. This file contains schema metadata, application source references and migration evidence. It contains no application records or connection credentials.

## Where to look

- [Master table directory](#master-table-directory) · [Master table definitions](#master-table-definitions) · [Master enum values](#master-enum-values)
- [Tenant table directory](#tenant-table-directory) · [Tenant table definitions](#tenant-table-definitions) · [Tenant trigger routines](#tenant-trigger-routines)
- [Pending master migrations](#pending-master-migrations) · [Source entities absent from the physical inventories](#source-entities-absent-from-the-physical-inventories) · [How to maintain this reference](#how-to-maintain-this-reference)

## Architecture and scope

The Next.js frontend calls role-specific NestJS HTTP endpoints. The backend bootstraps the configured PostgreSQL master data source and registers it with TypeORM as the default connection. Repositories also execute parameterized SQL directly. A table can therefore exist and be used without a matching TypeORM entity class. Table names, column names, defaults, constraints and indexes below come from PostgreSQL system catalogs. Class and source locations come from the working tree.

The master inventory covers every non-system schema in the configured local master database. All its application tables are in `public`. The tenant registry contained zero rows at capture. For the tenant inventory, the four migrations in `backend/src/core/database/tenant-schema.registry.ts` were executed in an isolated PostgreSQL 18 database, then its catalogs were read. The tenant binding UUID `00000000-0000-4000-8000-000000000001` in tenant check constraints is a verification fixture. A provisioned tenant uses its own library ID.

A master row can still be scoped by `library_id` and `branch_id`. For example, the admin and manager member directories read `public.admin_members` through the default connection. The separate tenant router uses a verified library identity and the master registry to select a database. The master and tenant versions of `branches` and `branch_manager_assignments` have separate entries. A PostgreSQL foreign key can only enforce a relationship within its own database.

Source entry points: `backend/src/main.ts`, `backend/src/app.module.ts`, `backend/src/core/database/typeorm-master-data-source.ts`, `backend/src/core/database/data-source-router.ts`, `backend/src/core/database/typeorm-tenant-data-source.ts`, `backend/src/core/database/run-master-migrations.ts`.

Common starting points for changes:

- **Identity and access** — `users`, `user_sessions`, `roles`, `permissions`, `role_user_assignments` and `permission_role_assignments`. Check both role scope and library scope in the consuming service.
- **Libraries and branches** — `libraries`, `tenant_database_registries`, `tenant_provisioning_attempts`, `branches`, `branch_manager_assignments` and `admin_branch_settings`. Check the data source before changing a branch query.
- **Membership and capacity** — `admin_members`, `admin_membership_plans`, `manager_member_subscriptions`, `admin_seats`, `admin_shifts` and `admin_lockers`. A manager workflow can update records consumed by admin screens.
- **Finance** — start with `admin_payments`, `admin_refunds`, `admin_expenses` and `ledger_entries` for library activity. Platform subscriptions, invoices and journals use separate `superadmin_*` tables. Inspect currency alongside minor-unit amounts.
- **Communication and history** — `admin_notices`, `admin_notifications`, `admin_whatsapp_logs`, `audit_logs`, `events_log` and `outbox_events`. Check recipients, read state and immutability triggers for the specific workflow.

Directory groups describe usage. Per-table source references distinguish entity mappings, creating migrations and repository consumers. A consumer does not establish exclusive ownership. Only constraints explicitly identified as foreign keys are enforced database relationships.

## Inventory totals

| Schema evidence | Tables incl. migration history | Columns | Foreign keys | Indexes incl. constraint indexes | Application triggers | Enum types | RLS-enabled tables |
| --- | --- | --- | --- | --- | --- | --- | --- |
| master | 158 | 2276 | 94 | 525 | 81 | 50 | 0 |
| tenant | 3 | 37 | 1 | 14 | 2 | 0 | 0 |

111 source classes declare a table using `@Entity`. 104 map to names in the master inventory. The remaining 7 appear in the source-only appendix. The tenant registry explicitly uses two of these mapped entities. The `migrations` table in each database is maintained by TypeORM.

### Independent coverage check · 26 December 2026

| Scope | Evidence checked | Result |
| --- | --- | --- |
| Local master | Compared the directory with PostgreSQL's live table list and per-table column counts. Compared each detailed column entry in table order with its catalog name, type, nullability and default. | All 158 directory entries matched. All 158 definition headings and 2,276 ordered column entries matched. This includes 157 application tables and TypeORM's migration history. |
| Registered tenant template | Reviewed the branch creation and alteration migrations against the tenant entries. The initial migration defines 19 branch columns and 10 assignment columns. The later migration adds five branch columns. The conditional addition of `state` does not add a second column. | `branches` has 24 columns, `branch_manager_assignments` has 10, and TypeORM's `migrations` has 3. The local master registry had zero tenant records at review time. |
| Pending fine-payment work | Compared the migration declarations with the local master inventory. | The live master has `manager_fines` with 17 columns and `manager_member_subscriptions` with 18. The proposed `manager_fines.paid_minor`, `manager_member_subscriptions.revision` and `manager_fine_payments` are absent from that snapshot. See the pending migrations before writing a query that needs them. |

Use the database scope together with the table name. For example, master and tenant both have a 24-column `branches` table, but the column order and constraints differ. Consult the individual definition for each scope.

The read-only comparison against the local `library_os_master` catalog also matched all 640 named constraints other than NOT NULL (including 94 foreign keys), 525 index definitions, 81 application trigger definitions and the ordered labels of 50 enum types. Column entries carry all 1,503 NOT NULL requirements. PostgreSQL reported 53 functions in `public`: 42 used by triggers and 11 [unattached trigger functions](#unattached-master-trigger-functions).

## Master table directory

| Table | Columns | PK | Outgoing FKs | Usage group |
| --- | --- | --- | --- | --- |
| [admin_assets](#master-admin-assets) | 27 | `(id)` | 0 | Library administration |
| [admin_auto_suspend_rules](#master-admin-auto-suspend-rules) | 12 | `(id)` | 0 | Library administration |
| [admin_blacklist_entries](#master-admin-blacklist-entries) | 30 | `(id)` | 0 | Library administration |
| [admin_branch_settings](#master-admin-branch-settings) | 22 | `(id)` | 0 | Library administration |
| [admin_complaints](#master-admin-complaints) | 21 | `(id)` | 0 | Library administration |
| [admin_coupons](#master-admin-coupons) | 15 | `(id)` | 0 | Library administration |
| [admin_daily_settlements](#master-admin-daily-settlements) | 28 | `(id)` | 0 | Library administration |
| [admin_enquiries](#master-admin-enquiries) | 17 | `(id)` | 0 | Library administration |
| [admin_enquiry_follow_ups](#master-admin-enquiry-follow-ups) | 11 | `(id)` | 1 | Library administration |
| [admin_expense_categories](#master-admin-expense-categories) | 11 | `(id)` | 0 | Library administration |
| [admin_expenses](#master-admin-expenses) | 25 | `(id)` | 1 | Library administration |
| [admin_library_pricing_rules](#master-admin-library-pricing-rules) | 7 | `(id)` | 0 | Library administration |
| [admin_locker_policies](#master-admin-locker-policies) | 12 | `(id)` | 0 | Library administration |
| [admin_lockers](#master-admin-lockers) | 18 | `(id)` | 0 | Library administration |
| [admin_member_metadata_options](#master-admin-member-metadata-options) | 6 | `(id)` | 0 | Library administration |
| [admin_member_renewal_reminders](#master-admin-member-renewal-reminders) | 7 | `(id)` | 1 | Library administration |
| [admin_member_waivers](#master-admin-member-waivers) | 13 | `(id)` | 1 | Library administration |
| [admin_members](#master-admin-members) | 41 | `(id)` | 6 | Library administration |
| [admin_membership_plans](#master-admin-membership-plans) | 16 | `(id)` | 0 | Library administration |
| [admin_notice_reads](#master-admin-notice-reads) | 5 | `(id)` | 1 | Library administration |
| [admin_notices](#master-admin-notices) | 22 | `(id)` | 0 | Library administration |
| [admin_notification_reads](#master-admin-notification-reads) | 9 | `(id)` | 1 | Library administration |
| [admin_notifications](#master-admin-notifications) | 16 | `(id)` | 0 | Library administration |
| [admin_payments](#master-admin-payments) | 23 | `(id)` | 0 | Library administration |
| [admin_profile_settings](#master-admin-profile-settings) | 19 | `(id)` | 0 | Library administration |
| [admin_referral_payout_vouchers](#master-admin-referral-payout-vouchers) | 17 | `(id)` | 1 | Library administration |
| [admin_referrals](#master-admin-referrals) | 13 | `(id)` | 1 | Library administration |
| [admin_refunds](#master-admin-refunds) | 25 | `(id)` | 0 | Library administration |
| [admin_seats](#master-admin-seats) | 13 | `(id)` | 0 | Library administration |
| [admin_security_deposits](#master-admin-security-deposits) | 17 | `(id)` | 1 | Library administration |
| [admin_security_fraud_alerts](#master-admin-security-fraud-alerts) | 17 | `(id)` | 0 | Library administration |
| [admin_security_policies](#master-admin-security-policies) | 10 | `(id)` | 0 | Library administration |
| [admin_shifts](#master-admin-shifts) | 14 | `(id)` | 0 | Library administration |
| [admin_staff](#master-admin-staff) | 20 | `(id)` | 0 | Library administration |
| [admin_staff_attendance](#master-admin-staff-attendance) | 17 | `(id)` | 0 | Library administration |
| [admin_staff_leave_requests](#master-admin-staff-leave-requests) | 14 | `(id)` | 0 | Library administration |
| [admin_staff_payrolls](#master-admin-staff-payrolls) | 21 | `(id)` | 1 | Library administration |
| [admin_staff_roster_slots](#master-admin-staff-roster-slots) | 11 | `(id)` | 0 | Library administration |
| [admin_support_tickets](#master-admin-support-tickets) | 24 | `(id)` | 0 | Library administration |
| [admin_whatsapp_logs](#master-admin-whatsapp-logs) | 16 | `(id)` | 0 | Library administration |
| [admin_whatsapp_templates](#master-admin-whatsapp-templates) | 13 | `(id)` | 0 | Library administration |
| [audit_logs](#master-audit-logs) | 17 | `(id)` | 2 | Shared platform / operations |
| [branch_manager_assignments](#master-branch-manager-assignments) | 10 | `(id)` | 1 | Shared platform / operations |
| [branches](#master-branches) | 24 | `(id)` | 0 | Shared platform / operations |
| [events_log](#master-events-log) | 10 | `(id)` | 1 | Shared platform / operations |
| [feature_definitions](#master-feature-definitions) | 12 | `(id)` | 0 | Shared platform / operations |
| [idempotency_keys](#master-idempotency-keys) | 12 | `(id)` | 1 | Shared platform / operations |
| [integration_diagnostic_events](#master-integration-diagnostic-events) | 10 | `(id)` | 1 | Shared platform / operations |
| [ledger_entries](#master-ledger-entries) | 13 | `(id)` | 0 | Shared platform / operations |
| [libraries](#master-libraries) | 21 | `(id)` | 0 | Shared platform / operations |
| [manager_admission_groups](#master-manager-admission-groups) | 16 | `(id)` | 0 | Branch operations |
| [manager_alumni_records](#master-manager-alumni-records) | 16 | `(id)` | 0 | Branch operations |
| [manager_asset_maintenance_logs](#master-manager-asset-maintenance-logs) | 16 | `(id)` | 0 | Branch operations |
| [manager_fines](#master-manager-fines) | 17 | `(id)` | 0 | Branch operations |
| [manager_idempotency_keys](#master-manager-idempotency-keys) | 10 | `(cache_key)` | 0 | Branch operations |
| [manager_member_attendances](#master-manager-member-attendances) | 21 | `(id)` | 0 | Branch operations |
| [manager_member_id_cards](#master-manager-member-id-cards) | 14 | `(id)` | 0 | Branch operations |
| [manager_member_subscriptions](#master-manager-member-subscriptions) | 18 | `(id)` | 0 | Branch operations |
| [manager_member_trust_scores](#master-manager-member-trust-scores) | 12 | `(id)` | 0 | Branch operations |
| [manager_payment_promises](#master-manager-payment-promises) | 14 | `(id)` | 0 | Branch operations |
| [manager_seat_allocation_history](#master-manager-seat-allocation-history) | 16 | `(id)` | 0 | Branch operations |
| [migrations](#master-migrations) | 3 | `(id)` | 0 | Migration history |
| [outbox_events](#master-outbox-events) | 12 | `(id)` | 0 | Shared platform / operations |
| [password_reset_otps](#master-password-reset-otps) | 13 | `(id)` | 1 | Shared platform / operations |
| [permission_role_assignments](#master-permission-role-assignments) | 6 | `(id)` | 2 | Shared platform / operations |
| [permissions](#master-permissions) | 8 | `(id)` | 0 | Shared platform / operations |
| [public_auth_registrations](#master-public-auth-registrations) | 13 | `(id)` | 1 | Shared platform / operations |
| [role_user_assignments](#master-role-user-assignments) | 9 | `(id)` | 3 | Shared platform / operations |
| [roles](#master-roles) | 11 | `(id)` | 0 | Shared platform / operations |
| [superadmin_accounting_ledger_accounts](#master-superadmin-accounting-ledger-accounts) | 9 | `(id)` | 1 | Platform administration |
| [superadmin_accounting_ledger_entries](#master-superadmin-accounting-ledger-entries) | 8 | `(id)` | 2 | Platform administration |
| [superadmin_accounting_ledger_journals](#master-superadmin-accounting-ledger-journals) | 10 | `(id)` | 2 | Platform administration |
| [superadmin_api_access_api_keys](#master-superadmin-api-access-api-keys) | 16 | `(id)` | 1 | Platform administration |
| [superadmin_api_access_keys_records](#master-superadmin-api-access-keys-records) | 13 | `(id)` | 0 | Platform administration |
| [superadmin_api_rate_limits_api_rate_limit_policies](#master-superadmin-api-rate-limits-api-rate-limit-policies) | 11 | `(id)` | 0 | Platform administration |
| [superadmin_api_rate_limits_records](#master-superadmin-api-rate-limits-records) | 8 | `(plan_code)` | 0 | Platform administration |
| [superadmin_archive_records](#master-superadmin-archive-records) | 15 | `(id)` | 2 | Platform administration |
| [superadmin_backup_operations_records](#master-superadmin-backup-operations-records) | 42 | `(id)` | 0 | Platform administration |
| [superadmin_billing_credit_note_records](#master-superadmin-billing-credit-note-records) | 9 | `(id)` | 0 | Platform administration |
| [superadmin_billing_credit_notes](#master-superadmin-billing-credit-notes) | 12 | `(id)` | 3 | Platform administration |
| [superadmin_billing_failure_policies](#master-superadmin-billing-failure-policies) | 9 | `(id)` | 0 | Platform administration |
| [superadmin_billing_invoice_items](#master-superadmin-billing-invoice-items) | 12 | `(id)` | 1 | Platform administration |
| [superadmin_billing_invoices](#master-superadmin-billing-invoices) | 25 | `(id)` | 2 | Platform administration |
| [superadmin_billing_invoices_records](#master-superadmin-billing-invoices-records) | 40 | `(id)` | 0 | Platform administration |
| [superadmin_billing_payment_receipts](#master-superadmin-billing-payment-receipts) | 15 | `(id)` | 2 | Platform administration |
| [superadmin_communication_notices_records](#master-superadmin-communication-notices-records) | 17 | `(id)` | 0 | Platform administration |
| [superadmin_data_archival_policies_records](#master-superadmin-data-archival-policies-records) | 25 | `(id)` | 0 | Platform administration |
| [superadmin_export_management_jobs](#master-superadmin-export-management-jobs) | 15 | `(id)` | 0 | Platform administration |
| [superadmin_features_overview_records](#master-superadmin-features-overview-records) | 16 | `(module_id)` | 0 | Platform administration |
| [superadmin_features_tenant_overrides_records](#master-superadmin-features-tenant-overrides-records) | 14 | `(id)` | 0 | Platform administration |
| [superadmin_import_migration_batches](#master-superadmin-import-migration-batches) | 20 | `(id)` | 0 | Platform administration |
| [superadmin_import_migration_errors](#master-superadmin-import-migration-errors) | 9 | `(id)` | 0 | Platform administration |
| [superadmin_integration_entitlements_plan_provider_entitlements](#master-superadmin-integration-entitlements-plan-provider-entitlements) | 8 | `(id)` | 2 | Platform administration |
| [superadmin_integration_entitlements_records](#master-superadmin-integration-entitlements-records) | 6 | `(id)` | 0 | Platform administration |
| [superadmin_integrations_integration_providers](#master-superadmin-integrations-integration-providers) | 13 | `(id)` | 0 | Platform administration |
| [superadmin_integrations_logs_records](#master-superadmin-integrations-logs-records) | 13 | `(id)` | 0 | Platform administration |
| [superadmin_integrations_providers_records](#master-superadmin-integrations-providers-records) | 9 | `(provider_key)` | 0 | Platform administration |
| [superadmin_legal_holds](#master-superadmin-legal-holds) | 7 | `(id)` | 2 | Platform administration |
| [superadmin_libraries_onboarding_setups](#master-superadmin-libraries-onboarding-setups) | 16 | `(id)` | 2 | Platform administration |
| [superadmin_messaging_tenant_wallets](#master-superadmin-messaging-tenant-wallets) | 7 | `(library_id)` | 1 | Platform administration |
| [superadmin_navigation_shell_alert_reads](#master-superadmin-navigation-shell-alert-reads) | 3 | `(alert_id, actor_id)` | 1 | Platform administration |
| [superadmin_navigation_shell_alerts](#master-superadmin-navigation-shell-alerts) | 7 | `(id)` | 0 | Platform administration |
| [superadmin_navigation_shell_preferences](#master-superadmin-navigation-shell-preferences) | 4 | `(actor_id)` | 0 | Platform administration |
| [superadmin_notifications_delivery_logs_records](#master-superadmin-notifications-delivery-logs-records) | 6 | `(id)` | 0 | Platform administration |
| [superadmin_notifications_dispatch_records](#master-superadmin-notifications-dispatch-records) | 23 | `(id)` | 0 | Platform administration |
| [superadmin_notifications_templates_records](#master-superadmin-notifications-templates-records) | 13 | `(id)` | 0 | Platform administration |
| [superadmin_plan_feature_entitlements](#master-superadmin-plan-feature-entitlements) | 11 | `(id)` | 3 | Platform administration |
| [superadmin_plans_promotion_redemptions](#master-superadmin-plans-promotion-redemptions) | 7 | `(id)` | 3 | Platform administration |
| [superadmin_platform_feature_defaults](#master-superadmin-platform-feature-defaults) | 10 | `(id)` | 1 | Platform administration |
| [superadmin_restore_operations_records](#master-superadmin-restore-operations-records) | 10 | `(id)` | 0 | Platform administration |
| [superadmin_retention_rules](#master-superadmin-retention-rules) | 13 | `(id)` | 0 | Platform administration |
| [superadmin_saas_plans](#master-superadmin-saas-plans) | 29 | `(id)` | 0 | Platform administration |
| [superadmin_saas_promotions](#master-superadmin-saas-promotions) | 15 | `(id)` | 0 | Platform administration |
| [superadmin_saas_subscriptions](#master-superadmin-saas-subscriptions) | 19 | `(id)` | 2 | Platform administration |
| [superadmin_security_account_elevations](#master-superadmin-security-account-elevations) | 5 | `(user_id)` | 0 | Platform administration |
| [superadmin_security_account_locks](#master-superadmin-security-account-locks) | 5 | `(user_id)` | 0 | Platform administration |
| [superadmin_security_active_sessions_records](#master-superadmin-security-active-sessions-records) | 11 | `(session_id)` | 0 | Platform administration |
| [superadmin_security_audit_logs_records](#master-superadmin-security-audit-logs-records) | 7 | `(id)` | 0 | Platform administration |
| [superadmin_security_ip_firewall_records](#master-superadmin-security-ip-firewall-records) | 7 | `(id)` | 0 | Platform administration |
| [superadmin_security_ip_rules](#master-superadmin-security-ip-rules) | 9 | `(id)` | 1 | Platform administration |
| [superadmin_security_login_policies](#master-superadmin-security-login-policies) | 11 | `(id)` | 1 | Platform administration |
| [superadmin_security_login_policy_records](#master-superadmin-security-login-policy-records) | 22 | `(policy_key)` | 0 | Platform administration |
| [superadmin_security_mfa_policies](#master-superadmin-security-mfa-policies) | 13 | `(id)` | 1 | Platform administration |
| [superadmin_security_mfa_policy_records](#master-superadmin-security-mfa-policy-records) | 20 | `(policy_key)` | 0 | Platform administration |
| [superadmin_security_password_policies](#master-superadmin-security-password-policies) | 12 | `(id)` | 1 | Platform administration |
| [superadmin_security_password_policy_records](#master-superadmin-security-password-policy-records) | 11 | `(policy_key)` | 0 | Platform administration |
| [superadmin_security_threat_records](#master-superadmin-security-threat-records) | 13 | `(id)` | 2 | Platform administration |
| [superadmin_security_threats_records](#master-superadmin-security-threats-records) | 16 | `(id)` | 0 | Platform administration |
| [superadmin_settings_branding_records](#master-superadmin-settings-branding-records) | 9 | `(branding_key)` | 0 | Platform administration |
| [superadmin_settings_branding_settings](#master-superadmin-settings-branding-settings) | 9 | `(id)` | 0 | Platform administration |
| [superadmin_settings_general_records](#master-superadmin-settings-general-records) | 19 | `(settings_key)` | 0 | Platform administration |
| [superadmin_settings_library_config_records](#master-superadmin-settings-library-config-records) | 27 | `(config_key)` | 0 | Platform administration |
| [superadmin_settings_library_configuration_defaults](#master-superadmin-settings-library-configuration-defaults) | 22 | `(id)` | 0 | Platform administration |
| [superadmin_settings_platform_settings](#master-superadmin-settings-platform-settings) | 26 | `(id)` | 0 | Platform administration |
| [superadmin_subscriptions_overview_history](#master-superadmin-subscriptions-overview-history) | 10 | `(id)` | 0 | Platform administration |
| [superadmin_subscriptions_overview_records](#master-superadmin-subscriptions-overview-records) | 25 | `(id)` | 0 | Platform administration |
| [superadmin_support_ticket_attachments](#master-superadmin-support-ticket-attachments) | 11 | `(id)` | 2 | Platform administration |
| [superadmin_support_ticket_escalations](#master-superadmin-support-ticket-escalations) | 7 | `(id)` | 2 | Platform administration |
| [superadmin_support_ticket_messages](#master-superadmin-support-ticket-messages) | 10 | `(id)` | 2 | Platform administration |
| [superadmin_support_tickets](#master-superadmin-support-tickets) | 22 | `(id)` | 4 | Platform administration |
| [superadmin_support_tickets_records](#master-superadmin-support-tickets-records) | 26 | `(id)` | 0 | Platform administration |
| [superadmin_system_health_overview_records](#master-superadmin-system-health-overview-records) | 10 | `(id)` | 0 | Platform administration |
| [superadmin_tenant_feature_overrides](#master-superadmin-tenant-feature-overrides) | 12 | `(id)` | 3 | Platform administration |
| [superadmin_users_directory_records](#master-superadmin-users-directory-records) | 14 | `(id)` | 0 | Platform administration |
| [superadmin_users_roles_records](#master-superadmin-users-roles-records) | 11 | `(role_key)` | 0 | Platform administration |
| [superadmin_webhook_deliveries_records](#master-superadmin-webhook-deliveries-records) | 13 | `(id)` | 0 | Platform administration |
| [superadmin_webhook_deliveries_webhook_deliveries](#master-superadmin-webhook-deliveries-webhook-deliveries) | 14 | `(id)` | 1 | Platform administration |
| [superadmin_webhook_deliveries_webhook_delivery_attempts](#master-superadmin-webhook-deliveries-webhook-delivery-attempts) | 7 | `(id)` | 1 | Platform administration |
| [superadmin_webhooks_endpoints_records](#master-superadmin-webhooks-endpoints-records) | 12 | `(id)` | 0 | Platform administration |
| [superadmin_webhooks_webhook_endpoints](#master-superadmin-webhooks-webhook-endpoints) | 11 | `(id)` | 0 | Platform administration |
| [support_access_grants](#master-support-access-grants) | 13 | `(id)` | 4 | Shared platform / operations |
| [tenant_database_registries](#master-tenant-database-registries) | 11 | `(id)` | 1 | Shared platform / operations |
| [tenant_provisioning_attempts](#master-tenant-provisioning-attempts) | 8 | `(id)` | 1 | Shared platform / operations |
| [user_invitations](#master-user-invitations) | 10 | `(id)` | 2 | Shared platform / operations |
| [user_login_attempts](#master-user-login-attempts) | 11 | `(id)` | 1 | Shared platform / operations |
| [user_mfa_enrollments](#master-user-mfa-enrollments) | 10 | `(id)` | 1 | Shared platform / operations |
| [user_sessions](#master-user-sessions) | 16 | `(id)` | 1 | Shared platform / operations |
| [users](#master-users) | 20 | `(id)` | 0 | Shared platform / operations |

## Master table definitions

Column order follows the catalog. “—” in Default means no database default. NOT NULL appears in the Required column. Constraint-backed indexes appear in both lists because their logical constraint and physical definition serve different purposes.

<a id="master-admin-assets"></a>

### Master · public.admin_assets

**27 columns** · 2 named constraints excluding NOT NULL · 3 indexes · 0 application triggers.

Entity: `AdminAssetsRegisterAssetEntity` in `backend/src/backend-admin/admin-modules/admin-assets/assets-register/register-repositories/admin-assets-register-asset.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-admin/admin-modules/admin-assets/assets-register/register-migrations/1796500000003-AdminAssetsRegister-CreateTable.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-assets/assets-register`, `backend-manager/manager-modules/manager-assets/assets-maintenance`, `backend-manager/manager-modules/manager-assets/assets-register`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | `gen_random_uuid()` |
| 2 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `library_id` | `uuid` | yes | — |
| 6 | `branch_id` | `uuid` | yes | — |
| 7 | `asset_code` | `character varying(40)` | yes | — |
| 8 | `name` | `character varying(120)` | yes | — |
| 9 | `category` | `character varying(64)` | yes | — |
| 10 | `location_within_branch` | `character varying(120)` | yes | — |
| 11 | `purchase_date` | `date` | yes | — |
| 12 | `purchase_cost_minor` | `bigint` | yes | — |
| 13 | `current_book_value_minor` | `bigint` | yes | — |
| 14 | `currency` | `character varying(3)` | yes | `'INR'::character varying` |
| 15 | `vendor_name` | `character varying(120)` | yes | — |
| 16 | `vendor_contact` | `character varying(64)` | no | — |
| 17 | `warranty_expiry_date` | `date` | no | — |
| 18 | `amc_status` | `admin_assets_amc_status_enum` | yes | `'NONE'::admin_assets_amc_status_enum` |
| 19 | `amc_vendor_name` | `character varying(120)` | no | — |
| 20 | `amc_vendor_contact` | `character varying(64)` | no | — |
| 21 | `amc_expiry_date` | `date` | no | — |
| 22 | `last_service_date` | `date` | no | — |
| 23 | `next_scheduled_service_date` | `date` | no | — |
| 24 | `status` | `admin_assets_status_enum` | yes | `'ACTIVE'::admin_assets_status_enum` |
| 25 | `serial_number` | `character varying(120)` | no | — |
| 26 | `notes` | `text` | no | — |
| 27 | `revision` | `integer` | yes | `0` |

**Constraints**

- `CHK_adm_assets_cost_nonneg` — `CHECK (purchase_cost_minor >= 0 AND current_book_value_minor >= 0)`
- `PK_b0f1d185ae9c464e2cee47d1338` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_adm_assets_gym_branch_status" ON public.admin_assets USING btree (library_id, branch_id, status);
CREATE UNIQUE INDEX "PK_b0f1d185ae9c464e2cee47d1338" ON public.admin_assets USING btree (id);
CREATE UNIQUE INDEX "UQ_adm_assets_gym_code" ON public.admin_assets USING btree (library_id, asset_code) WHERE (deleted_at IS NULL);
```

<a id="master-admin-auto-suspend-rules"></a>

### Master · public.admin_auto_suspend_rules

**12 columns** · 3 named constraints excluding NOT NULL · 3 indexes · 0 application triggers.

Entity: `AdminFinanceAutoSuspendRuleEntity` in `backend/src/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-repositories/admin-finance-auto-suspend-rule.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-migrations/1796500000009-AdminFinanceAutoSuspend-CreateTable.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-finance/finance-auto-suspend`, `backend-manager/manager-modules/manager-finance/finance-auto-suspend`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | `gen_random_uuid()` |
| 2 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `library_id` | `uuid` | yes | — |
| 6 | `branch_id` | `uuid` | yes | — |
| 7 | `enabled` | `boolean` | yes | `false` |
| 8 | `overdue_grace_days` | `integer` | yes | `7` |
| 9 | `max_consecutive_absent_days` | `integer` | yes | `14` |
| 10 | `release_seat_on_suspend` | `boolean` | yes | `false` |
| 11 | `revision` | `integer` | yes | `0` |
| 12 | `send_whatsapp_warning` | `boolean` | yes | `false` |

**Constraints**

- `CHK_adm_auto_susp_days` — `CHECK (overdue_grace_days >= 0 AND max_consecutive_absent_days >= 1)`
- `PK_e3224695cbff484c7ca54193133` — `PRIMARY KEY (id)`
- `UQ_adm_auto_susp_gym_branch` — `UNIQUE (library_id, branch_id)`

**Indexes**

```sql
CREATE UNIQUE INDEX "PK_e3224695cbff484c7ca54193133" ON public.admin_auto_suspend_rules USING btree (id);
CREATE UNIQUE INDEX "UQ_adm_auto_susp_gym_branch" ON public.admin_auto_suspend_rules USING btree (library_id, branch_id);
CREATE UNIQUE INDEX uq_adm_auto_susp_gym_branch ON public.admin_auto_suspend_rules USING btree (library_id, branch_id) WHERE (deleted_at IS NULL);
```

<a id="master-admin-blacklist-entries"></a>

### Master · public.admin_blacklist_entries

**30 columns** · 1 named constraints excluding NOT NULL · 2 indexes · 0 application triggers.

Entity: `AdminMembersBlacklistEntryEntity` in `backend/src/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-repositories/admin-members-blacklist-entry.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-migrations/1796500000015-AdminMembersBlacklist-CreateTable.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-members/members-blacklist`, `backend-admin/admin-modules/admin-members/members-directory`, `backend-manager/manager-modules/manager-attendance/attendance-daily`, `backend-manager/manager-modules/manager-attendance/attendance-qr-scanner`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | `gen_random_uuid()` |
| 2 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `library_id` | `uuid` | yes | — |
| 6 | `member_id` | `uuid` | no | — |
| 7 | `branch_id` | `uuid` | no | — |
| 8 | `student_name` | `character varying(120)` | yes | — |
| 9 | `phone` | `character varying(32)` | yes | — |
| 10 | `reason` | `text` | yes | — |
| 11 | `category` | `admin_blacklist_entries_category_enum` | yes | `'OTHER'::admin_blacklist_entries_category_enum` |
| 12 | `ban_scope` | `admin_blacklist_entries_ban_scope_enum` | yes | `'BRANCH_SPECIFIC'::admin_blacklist_entries_ban_scope_enum` |
| 13 | `ban_duration` | `admin_blacklist_entries_ban_duration_enum` | yes | `'PERMANENT'::admin_blacklist_entries_ban_duration_enum` |
| 14 | `blacklisted_by` | `character varying(120)` | yes | — |
| 15 | `blacklisted_on` | `date` | no | — |
| 16 | `previous_seat` | `character varying(32)` | no | — |
| 17 | `status` | `admin_blacklist_entries_status_enum` | yes | `'BLACKLISTED'::admin_blacklist_entries_status_enum` |
| 18 | `ban_valid_until` | `date` | no | — |
| 19 | `incident_date` | `date` | no | — |
| 20 | `incident_location` | `character varying(160)` | no | — |
| 21 | `fir_ref_no` | `character varying(80)` | no | — |
| 22 | `revoked_seat` | `boolean` | yes | `false` |
| 23 | `revoked_locker` | `boolean` | yes | `false` |
| 24 | `blocked_biometric` | `boolean` | yes | `false` |
| 25 | `confiscated_deposit` | `boolean` | yes | `false` |
| 26 | `incident_notes` | `text` | no | — |
| 27 | `revision` | `integer` | yes | `0` |
| 28 | `pardon_reason` | `text` | no | — |
| 29 | `pardon_date` | `date` | no | — |
| 30 | `pardoned_by` | `character varying(120)` | no | — |

**Constraints**

- `PK_a8bc8d81a614d87d4357d1a4479` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_adm_blk_gym_phone" ON public.admin_blacklist_entries USING btree (library_id, phone);
CREATE UNIQUE INDEX "PK_a8bc8d81a614d87d4357d1a4479" ON public.admin_blacklist_entries USING btree (id);
```

<a id="master-admin-branch-settings"></a>

### Master · public.admin_branch_settings

**22 columns** · 3 named constraints excluding NOT NULL · 3 indexes · 0 application triggers.

Entity: `AdminSettingsBranchesBranchSettingEntity` in `backend/src/backend-admin/admin-modules/admin-settings/settings-branches/branches-repositories/admin-settings-branches-branch-setting.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-admin/admin-modules/admin-settings/settings-branches/branches-migrations/1796500000021-AdminSettingsBranches-CreateTable.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-dashboard/dashboard-overview`, `backend-admin/admin-modules/admin-settings/settings-branches`, `backend-manager/manager-modules/manager-accounting/accounting-expenses`, `backend-manager/manager-modules/manager-assets/assets-register`, `backend-manager/manager-modules/manager-members/members-enquiries`, `backend-manager/manager-modules/manager-members/members-group-admission`, `backend-manager/manager-modules/manager-members/members-new-admission`, `backend-manager/manager-modules/manager-seats/seats-matrix`, `backend-manager/manager-modules/manager-settings/settings-branch-info`, `backend-manager/manager-modules/manager-settings/settings-help-support`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | `gen_random_uuid()` |
| 2 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `library_id` | `uuid` | yes | — |
| 6 | `branch_id` | `uuid` | yes | — |
| 7 | `manager_name` | `character varying(120)` | no | — |
| 8 | `timing_label` | `character varying(120)` | no | — |
| 9 | `total_capacity` | `integer` | yes | `0` |
| 10 | `total_floors` | `integer` | yes | `1` |
| 11 | `establishment_date` | `character varying(32)` | no | — |
| 12 | `library_type` | `character varying(32)` | yes | `'Private'::character varying` |
| 13 | `support_phone` | `character varying(32)` | no | — |
| 14 | `support_email` | `character varying(254)` | no | — |
| 15 | `wifi_ssid` | `character varying(120)` | no | — |
| 16 | `wifi_password` | `character varying(120)` | no | — |
| 17 | `wifi_security` | `character varying(32)` | yes | `'WPA'::character varying` |
| 18 | `wifi_frequency` | `character varying(80)` | no | — |
| 19 | `wifi_instructions` | `text` | no | — |
| 20 | `status` | `admin_branch_settings_status_enum` | yes | `'ACTIVE'::admin_branch_settings_status_enum` |
| 21 | `revision` | `integer` | yes | `0` |
| 22 | `address_override` | `text` | no | — |

**Constraints**

- `CHK_adm_br_set_cap` — `CHECK (total_capacity >= 0)`
- `PK_93d877e210d56617c31167fc391` — `PRIMARY KEY (id)`
- `UQ_adm_br_set_gym_branch` — `UNIQUE (library_id, branch_id)`

**Indexes**

```sql
CREATE INDEX "IDX_adm_br_set_gym_status" ON public.admin_branch_settings USING btree (library_id, status);
CREATE UNIQUE INDEX "PK_93d877e210d56617c31167fc391" ON public.admin_branch_settings USING btree (id);
CREATE UNIQUE INDEX "UQ_adm_br_set_gym_branch" ON public.admin_branch_settings USING btree (library_id, branch_id);
```

<a id="master-admin-complaints"></a>

### Master · public.admin_complaints

**21 columns** · 1 named constraints excluding NOT NULL · 2 indexes · 0 application triggers.

Entity: `AdminCommunicationComplaintsComplaintEntity` in `backend/src/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-repositories/admin-communication-complaints-complaint.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-migrations/1796500000004-AdminCommunicationComplaints-CreateTable.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-communication/communication-complaints`, `backend-admin/admin-modules/admin-dashboard/dashboard-overview`, `backend-manager/manager-modules/manager-communication/communication-complaints`, `backend-manager/manager-modules/manager-dashboard/dashboard-overview`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | `gen_random_uuid()` |
| 2 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `library_id` | `uuid` | yes | — |
| 6 | `branch_id` | `uuid` | yes | — |
| 7 | `member_id` | `uuid` | no | — |
| 8 | `anonymous` | `boolean` | yes | `false` |
| 9 | `subject` | `character varying(160)` | yes | — |
| 10 | `description` | `text` | yes | — |
| 11 | `status` | `admin_complaints_status_enum` | yes | `'OPEN'::admin_complaints_status_enum` |
| 12 | `priority` | `admin_complaints_priority_enum` | yes | `'MEDIUM'::admin_complaints_priority_enum` |
| 13 | `category` | `character varying(64)` | no | — |
| 14 | `is_escalated_to_hq` | `boolean` | yes | `false` |
| 15 | `seat_number` | `character varying(40)` | no | — |
| 16 | `student_phone` | `character varying(32)` | no | — |
| 17 | `resolved_by` | `character varying(120)` | no | — |
| 18 | `resolved_date` | `date` | no | — |
| 19 | `resolved_note` | `text` | no | — |
| 20 | `revision` | `integer` | yes | `0` |
| 21 | `student_name` | `character varying(120)` | no | — |

**Constraints**

- `PK_22684a21390433afa13a5f76d49` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_adm_comp_gym_status" ON public.admin_complaints USING btree (library_id, branch_id, status) WHERE (deleted_at IS NULL);
CREATE UNIQUE INDEX "PK_22684a21390433afa13a5f76d49" ON public.admin_complaints USING btree (id);
```

<a id="master-admin-coupons"></a>

### Master · public.admin_coupons

**15 columns** · 3 named constraints excluding NOT NULL · 3 indexes · 0 application triggers.

Entity: `AdminMembersCouponsCouponEntity` in `backend/src/backend-admin/admin-modules/admin-members/members-coupons/coupons-repositories/admin-members-coupons-coupon.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-admin/admin-modules/admin-members/members-coupons/coupons-migrations/1796500000016-AdminMembersCoupons-CreateTable.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-members/members-coupons`, `backend-manager/manager-modules/manager-finance/finance-collect-fee`, `backend-manager/manager-modules/manager-members/members-new-admission`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | `gen_random_uuid()` |
| 2 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `library_id` | `uuid` | yes | — |
| 6 | `code` | `character varying(40)` | yes | — |
| 7 | `discount_type` | `admin_coupons_discount_type_enum` | yes | — |
| 8 | `discount_value` | `integer` | yes | — |
| 9 | `currency` | `character varying(3)` | yes | `'INR'::character varying` |
| 10 | `used_count` | `integer` | yes | `0` |
| 11 | `max_uses` | `integer` | yes | `100` |
| 12 | `valid_until` | `date` | yes | — |
| 13 | `branch_applicability` | `character varying(120)` | no | — |
| 14 | `status` | `admin_coupons_status_enum` | yes | `'ACTIVE'::admin_coupons_status_enum` |
| 15 | `revision` | `integer` | yes | `0` |

**Constraints**

- `CHK_adm_coupons_uses_nonneg` — `CHECK (used_count >= 0 AND max_uses > 0)`
- `CHK_adm_coupons_val_pos` — `CHECK (discount_value > 0)`
- `PK_b4428ff647fe446812597ef33d7` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_adm_coupons_gym_status" ON public.admin_coupons USING btree (library_id, status);
CREATE UNIQUE INDEX "PK_b4428ff647fe446812597ef33d7" ON public.admin_coupons USING btree (id);
CREATE UNIQUE INDEX "UQ_adm_coupons_gym_code_active" ON public.admin_coupons USING btree (library_id, lower((code)::text)) WHERE (deleted_at IS NULL);
```

<a id="master-admin-daily-settlements"></a>

### Master · public.admin_daily_settlements

**28 columns** · 3 named constraints excluding NOT NULL · 3 indexes · 0 application triggers.

Entity: `AdminAccountingDailySettlementRecordEntity` in `backend/src/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-repositories/admin-accounting-daily-settlement-record.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-migrations/1796500000001-AdminAccountingDailySettlement-CreateTable.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-accounting/accounting-daily-settlement`, `backend-manager/manager-modules/manager-accounting/accounting-daily-settlement`, `backend-manager/manager-modules/manager-dashboard/dashboard-overview`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | `gen_random_uuid()` |
| 2 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `library_id` | `uuid` | yes | — |
| 6 | `branch_id` | `uuid` | yes | — |
| 7 | `settlement_date` | `date` | yes | — |
| 8 | `shift_name` | `character varying(80)` | yes | — |
| 9 | `manager_id` | `uuid` | yes | — |
| 10 | `manager_name` | `character varying(120)` | no | — |
| 11 | `opening_cash_minor` | `bigint` | yes | `'0'::bigint` |
| 12 | `cash_collected_minor` | `bigint` | yes | `'0'::bigint` |
| 13 | `upi_collected_minor` | `bigint` | yes | `'0'::bigint` |
| 14 | `expenses_paid_minor` | `bigint` | yes | `'0'::bigint` |
| 15 | `expected_closing_cash_minor` | `bigint` | yes | `'0'::bigint` |
| 16 | `actual_handover_cash_minor` | `bigint` | yes | `'0'::bigint` |
| 17 | `difference_minor` | `bigint` | yes | `'0'::bigint` |
| 18 | `currency` | `character varying(3)` | yes | `'INR'::character varying` |
| 19 | `bank_deposit_slip_url` | `text` | no | — |
| 20 | `bank_reference_number` | `character varying(120)` | no | — |
| 21 | `manager_notes` | `text` | no | — |
| 22 | `admin_notes` | `text` | no | — |
| 23 | `status` | `admin_daily_settlements_status_enum` | yes | `'PENDING_APPROVAL'::admin_daily_settlements_status_enum` |
| 24 | `resolution_action` | `admin_daily_settlements_resolution_action_enum` | no | — |
| 25 | `approved_by` | `character varying(120)` | no | — |
| 26 | `approved_at` | `timestamp with time zone` | no | — |
| 27 | `revision` | `integer` | yes | `0` |
| 28 | `discrepancy_reason` | `character varying(120)` | no | — |

**Constraints**

- `CHK_adm_settle_cash_nonneg` — `CHECK (opening_cash_minor >= 0 AND cash_collected_minor >= 0 AND upi_collected_minor >= 0)`
- `PK_8c3d678b9bb275060a9df22ec40` — `PRIMARY KEY (id)`
- `UQ_adm_settle_gym_br_dt_sh` — `UNIQUE (library_id, branch_id, settlement_date, shift_name)`

**Indexes**

```sql
CREATE INDEX "IDX_adm_settle_gym_status" ON public.admin_daily_settlements USING btree (library_id, status);
CREATE UNIQUE INDEX "PK_8c3d678b9bb275060a9df22ec40" ON public.admin_daily_settlements USING btree (id);
CREATE UNIQUE INDEX "UQ_adm_settle_gym_br_dt_sh" ON public.admin_daily_settlements USING btree (library_id, branch_id, settlement_date, shift_name);
```

<a id="master-admin-enquiries"></a>

### Master · public.admin_enquiries

**17 columns** · 1 named constraints excluding NOT NULL · 2 indexes · 0 application triggers.

Entity: `AdminMembersEnquiriesEnquiryEntity` in `backend/src/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-repositories/admin-members-enquiries-enquiry.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-migrations/1796500000018-AdminMembersEnquiries-CreateTables.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-dashboard/dashboard-overview`, `backend-admin/admin-modules/admin-members/members-directory`, `backend-admin/admin-modules/admin-members/members-enquiries`, `backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report`, `backend-manager/manager-modules/manager-dashboard/dashboard-overview`, `backend-manager/manager-modules/manager-members/members-enquiries`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | `gen_random_uuid()` |
| 2 | `library_id` | `uuid` | yes | — |
| 3 | `branch_id` | `uuid` | yes | — |
| 4 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 5 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 6 | `deleted_at` | `timestamp with time zone` | no | — |
| 7 | `name` | `character varying(120)` | yes | — |
| 8 | `phone` | `character varying(32)` | yes | — |
| 9 | `preferred_shift` | `character varying(64)` | no | — |
| 10 | `source` | `character varying(64)` | no | — |
| 11 | `handled_by` | `character varying(120)` | no | — |
| 12 | `status` | `character varying(32)` | yes | `'NEW'::character varying` |
| 13 | `lost_reason` | `character varying(255)` | no | — |
| 14 | `notes` | `text` | no | — |
| 15 | `enquiry_date` | `date` | yes | `CURRENT_DATE` |
| 16 | `converted_member_id` | `uuid` | no | — |
| 17 | `revision` | `integer` | yes | `0` |

**Constraints**

- `admin_enquiries_pkey` — `PRIMARY KEY (id)`

**Referenced by** [admin_enquiry_follow_ups](#master-admin-enquiry-follow-ups) (`admin_enquiry_follow_ups_enquiry_id_fkey`), [admin_members](#master-admin-members) (`FK_adm_members_enquiry_id`).

**Indexes**

```sql
CREATE INDEX "IDX_adm_enq_gym_branch_status" ON public.admin_enquiries USING btree (library_id, branch_id, status);
CREATE UNIQUE INDEX admin_enquiries_pkey ON public.admin_enquiries USING btree (id);
```

<a id="master-admin-enquiry-follow-ups"></a>

### Master · public.admin_enquiry_follow_ups

**11 columns** · 2 named constraints excluding NOT NULL · 2 indexes · 0 application triggers.

Entity: `AdminMembersEnquiriesFollowUpEntity` in `backend/src/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-repositories/admin-members-enquiries-follow-up.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-migrations/1796500000018-AdminMembersEnquiries-CreateTables.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-members/members-enquiries`, `backend-manager/manager-modules/manager-members/members-enquiries`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | `gen_random_uuid()` |
| 2 | `library_id` | `uuid` | yes | — |
| 3 | `branch_id` | `uuid` | yes | — |
| 4 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 5 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 6 | `deleted_at` | `timestamp with time zone` | no | — |
| 7 | `enquiry_id` | `uuid` | yes | — |
| 8 | `follow_up_date` | `date` | yes | — |
| 9 | `by_staff_name` | `character varying(120)` | yes | — |
| 10 | `remark` | `text` | yes | — |
| 11 | `revision` | `integer` | yes | `0` |

**Constraints**

- `admin_enquiry_follow_ups_enquiry_id_fkey` — `FOREIGN KEY (enquiry_id) REFERENCES admin_enquiries(id) ON DELETE CASCADE`
- `admin_enquiry_follow_ups_pkey` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_adm_enq_fu_enquiry_id" ON public.admin_enquiry_follow_ups USING btree (enquiry_id);
CREATE UNIQUE INDEX admin_enquiry_follow_ups_pkey ON public.admin_enquiry_follow_ups USING btree (id);
```

<a id="master-admin-expense-categories"></a>

### Master · public.admin_expense_categories

**11 columns** · 2 named constraints excluding NOT NULL · 2 indexes · 0 application triggers.

Entity: `AdminAccountingExpensesCategoryEntity` in `backend/src/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-repositories/admin-accounting-expenses-category.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-migrations/1796500000002-AdminAccountingExpenses-CreateTables.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-accounting/accounting-expenses`, `backend-manager/manager-modules/manager-accounting/accounting-expenses`, `backend-manager/manager-modules/manager-assets/assets-maintenance`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | `gen_random_uuid()` |
| 2 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `library_id` | `uuid` | yes | — |
| 6 | `name` | `character varying(80)` | yes | — |
| 7 | `budget_minor` | `bigint` | yes | `'0'::bigint` |
| 8 | `currency` | `character varying(3)` | yes | `'INR'::character varying` |
| 9 | `revision` | `integer` | yes | `0` |
| 10 | `color` | `character varying(32)` | yes | `'#64748b'::character varying` |
| 11 | `is_active` | `boolean` | yes | `true` |

**Constraints**

- `CHK_adm_exp_cat_budget` — `CHECK (budget_minor >= 0)`
- `PK_8bcd30599e78e64fc96be44cb0a` — `PRIMARY KEY (id)`

**Referenced by** [admin_expenses](#master-admin-expenses) (`FK_adm_exp_category_id`).

**Indexes**

```sql
CREATE UNIQUE INDEX "PK_8bcd30599e78e64fc96be44cb0a" ON public.admin_expense_categories USING btree (id);
CREATE UNIQUE INDEX "UQ_adm_exp_cat_library_name_ci" ON public.admin_expense_categories USING btree (library_id, lower(btrim((name)::text))) WHERE (deleted_at IS NULL);
```

<a id="master-admin-expenses"></a>

### Master · public.admin_expenses

**25 columns** · 3 named constraints excluding NOT NULL · 3 indexes · 0 application triggers.

Entity: `AdminAccountingExpensesExpenseEntity` in `backend/src/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-repositories/admin-accounting-expenses-expense.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-migrations/1796500000002-AdminAccountingExpenses-CreateTables.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-accounting/accounting-expenses`, `backend-admin/admin-modules/admin-accounting/accounting-financial-reports`, `backend-admin/admin-modules/admin-dashboard/dashboard-overview`, `backend-admin/admin-modules/admin-dashboard/dashboard-reports`, `backend-manager/manager-modules/manager-accounting/accounting-daily-settlement`, `backend-manager/manager-modules/manager-accounting/accounting-expenses`, `backend-manager/manager-modules/manager-assets/assets-maintenance`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | `gen_random_uuid()` |
| 2 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `library_id` | `uuid` | yes | — |
| 6 | `branch_id` | `uuid` | yes | — |
| 7 | `expense_date` | `date` | yes | — |
| 8 | `category_id` | `uuid` | no | — |
| 9 | `category_name` | `character varying(80)` | yes | — |
| 10 | `description` | `character varying(255)` | yes | — |
| 11 | `amount_minor` | `bigint` | yes | — |
| 12 | `currency` | `character varying(3)` | yes | `'INR'::character varying` |
| 13 | `paid_by` | `character varying(120)` | yes | — |
| 14 | `mode` | `admin_expenses_mode_enum` | yes | — |
| 15 | `vendor_name` | `character varying(120)` | no | — |
| 16 | `voucher_no` | `character varying(64)` | no | — |
| 17 | `receipt_url` | `text` | no | — |
| 18 | `is_petty_cash_request` | `boolean` | yes | `false` |
| 19 | `requested_by` | `character varying(120)` | no | — |
| 20 | `status` | `admin_expenses_status_enum` | yes | `'APPROVED'::admin_expenses_status_enum` |
| 21 | `rejection_reason` | `character varying(255)` | no | — |
| 22 | `approved_by` | `character varying(120)` | no | — |
| 23 | `approved_at` | `timestamp with time zone` | no | — |
| 24 | `notes` | `text` | no | — |
| 25 | `revision` | `integer` | yes | `0` |

**Constraints**

- `CHK_adm_exp_amt_pos` — `CHECK (amount_minor > 0)`
- `FK_adm_exp_category_id` — `FOREIGN KEY (category_id) REFERENCES admin_expense_categories(id) ON DELETE SET NULL`
- `PK_6476049a3987708c677e9d1f8fb` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_adm_exp_gym_branch_date" ON public.admin_expenses USING btree (library_id, branch_id, expense_date);
CREATE UNIQUE INDEX "PK_6476049a3987708c677e9d1f8fb" ON public.admin_expenses USING btree (id);
CREATE UNIQUE INDEX "UQ_adm_exp_library_voucher_no_ci" ON public.admin_expenses USING btree (library_id, lower(btrim((voucher_no)::text))) WHERE ((voucher_no IS NOT NULL) AND (btrim((voucher_no)::text) <> ''::text) AND (deleted_at IS NULL));
```

<a id="master-admin-library-pricing-rules"></a>

### Master · public.admin_library_pricing_rules

**7 columns** · 1 named constraints excluding NOT NULL · 2 indexes · 0 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

Registered migration source mentioning table creation: `backend/src/backend-admin/admin-modules/admin-members/members-plans/plans-migrations/1796500000031-AdminMembersPlans-CreatePricingRulesTable.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-members/members-plans`, `backend-manager/manager-modules/manager-members/members-new-admission`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | `gen_random_uuid()` |
| 2 | `library_id` | `uuid` | yes | — |
| 3 | `config` | `jsonb` | yes | — |
| 4 | `revision` | `integer` | yes | `0` |
| 5 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 6 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 7 | `deleted_at` | `timestamp with time zone` | no | — |

**Constraints**

- `pk_adm_lib_pricing_rules` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE UNIQUE INDEX pk_adm_lib_pricing_rules ON public.admin_library_pricing_rules USING btree (id);
CREATE UNIQUE INDEX uq_adm_lib_pricing_rules_library_id ON public.admin_library_pricing_rules USING btree (library_id) WHERE (deleted_at IS NULL);
```

<a id="master-admin-locker-policies"></a>

### Master · public.admin_locker_policies

**12 columns** · 2 named constraints excluding NOT NULL · 3 indexes · 0 application triggers.

Entity: `AdminLockersMatrixPolicyEntity` in `backend/src/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-repositories/admin-lockers-matrix-policy.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-migrations/1796500000032-AdminLockersMatrix-CreatePolicyTable.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-lockers/lockers-matrix`, `backend-manager/manager-modules/manager-lockers/lockers-management`, `backend-manager/manager-modules/manager-members/members-new-admission`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | `gen_random_uuid()` |
| 2 | `library_id` | `uuid` | yes | — |
| 3 | `branch_id` | `uuid` | no | — |
| 4 | `monthly_rent_minor` | `bigint` | yes | `20000` |
| 5 | `security_deposit_minor` | `bigint` | yes | `50000` |
| 6 | `lost_key_fee_minor` | `bigint` | yes | `15000` |
| 7 | `late_fee_per_day_minor` | `bigint` | yes | `2000` |
| 8 | `currency` | `character varying(3)` | yes | `'INR'::character varying` |
| 9 | `revision` | `integer` | yes | `0` |
| 10 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 11 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 12 | `deleted_at` | `timestamp with time zone` | no | — |

**Constraints**

- `chk_adm_locker_policies_nonneg` — `CHECK (monthly_rent_minor >= 0 AND security_deposit_minor >= 0 AND lost_key_fee_minor >= 0 AND late_fee_per_day_minor >= 0)`
- `pk_adm_locker_policies` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE UNIQUE INDEX pk_adm_locker_policies ON public.admin_locker_policies USING btree (id);
CREATE UNIQUE INDEX uq_adm_locker_policies_lib_branch ON public.admin_locker_policies USING btree (library_id, branch_id) WHERE ((branch_id IS NOT NULL) AND (deleted_at IS NULL));
CREATE UNIQUE INDEX uq_adm_locker_policies_lib_default ON public.admin_locker_policies USING btree (library_id) WHERE ((branch_id IS NULL) AND (deleted_at IS NULL));
```

<a id="master-admin-lockers"></a>

### Master · public.admin_lockers

**18 columns** · 1 named constraints excluding NOT NULL · 3 indexes · 0 application triggers.

Entity: `AdminLockersMatrixLockerEntity` in `backend/src/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-repositories/admin-lockers-matrix-locker.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-migrations/1796500000014-AdminLockersMatrix-CreateTable.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-dashboard/dashboard-overview`, `backend-admin/admin-modules/admin-finance/finance-auto-suspend`, `backend-admin/admin-modules/admin-lockers/lockers-matrix`, `backend-admin/admin-modules/admin-members/members-blacklist`, `backend-admin/admin-modules/admin-members/members-directory`, `backend-admin/admin-modules/admin-seats/seats-matrix`, `backend-admin/admin-modules/admin-settings/settings-profile`, `backend-manager/manager-modules/manager-lockers/lockers-management`, `backend-manager/manager-modules/manager-members/members-alumni`, `backend-manager/manager-modules/manager-members/members-directory`, `backend-manager/manager-modules/manager-members/members-group-admission`, `backend-manager/manager-modules/manager-members/members-new-admission`, `backend-superadmin/superadmin-modules/superadmin-branches/branches-overview`, `backend-superadmin/superadmin-modules/superadmin-data/data-export-management`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | `gen_random_uuid()` |
| 2 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `library_id` | `uuid` | yes | — |
| 6 | `branch_id` | `uuid` | yes | — |
| 7 | `locker_code` | `character varying(32)` | yes | — |
| 8 | `status` | `admin_lockers_status_enum` | yes | `'FREE'::admin_lockers_status_enum` |
| 9 | `allotted_by_staff_id` | `uuid` | no | — |
| 10 | `allotted_by_manager` | `character varying(120)` | no | — |
| 11 | `allotted_member_id` | `uuid` | no | — |
| 12 | `allotted_date` | `date` | no | — |
| 13 | `expiry_date` | `date` | no | — |
| 14 | `key_number` | `character varying(32)` | no | — |
| 15 | `seat_number` | `character varying(32)` | no | — |
| 16 | `lost_key_reported` | `boolean` | yes | `false` |
| 17 | `lost_key_fine_minor` | `bigint` | yes | `'0'::bigint` |
| 18 | `revision` | `integer` | yes | `0` |

**Constraints**

- `PK_d01b334c67a4c46cddd3db6a3fb` — `PRIMARY KEY (id)`

**Referenced by** [admin_members](#master-admin-members) (`FK_adm_members_locker_id`).

**Indexes**

```sql
CREATE INDEX "IDX_adm_lockers_gym_branch_status" ON public.admin_lockers USING btree (library_id, branch_id, status);
CREATE UNIQUE INDEX "PK_d01b334c67a4c46cddd3db6a3fb" ON public.admin_lockers USING btree (id);
CREATE UNIQUE INDEX "UQ_adm_lockers_gym_branch_code_active" ON public.admin_lockers USING btree (library_id, branch_id, locker_code) WHERE (deleted_at IS NULL);
```

<a id="master-admin-member-metadata-options"></a>

### Master · public.admin_member_metadata_options

**6 columns** · 2 named constraints excluding NOT NULL · 2 indexes · 0 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

Registered migration source mentioning table creation: `backend/src/backend-admin/admin-modules/admin-members/members-directory/directory-migrations/1796600000140-AdminMembers-CreateMetadataAndRemindersTables.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-members/members-directory`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | `gen_random_uuid()` |
| 2 | `library_id` | `uuid` | yes | — |
| 3 | `kind` | `character varying(24)` | yes | — |
| 4 | `value` | `character varying(80)` | yes | — |
| 5 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 6 | `deleted_at` | `timestamp with time zone` | no | — |

**Constraints**

- `CHK_adm_mem_meta_opts_kind` — `CHECK (kind::text = ANY (ARRAY['CATEGORY'::character varying, 'DEPARTMENT'::character varying]::text[]))`
- `PK_adm_mem_meta_opts` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE UNIQUE INDEX "PK_adm_mem_meta_opts" ON public.admin_member_metadata_options USING btree (id);
CREATE UNIQUE INDEX "UQ_adm_mem_meta_opts_lib_kind_val" ON public.admin_member_metadata_options USING btree (library_id, kind, lower((value)::text)) WHERE (deleted_at IS NULL);
```

<a id="master-admin-member-renewal-reminders"></a>

### Master · public.admin_member_renewal_reminders

**7 columns** · 2 named constraints excluding NOT NULL · 1 indexes · 0 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

Registered migration source mentioning table creation: `backend/src/backend-admin/admin-modules/admin-members/members-directory/directory-migrations/1796600000140-AdminMembers-CreateMetadataAndRemindersTables.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-members/members-directory`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | `gen_random_uuid()` |
| 2 | `library_id` | `uuid` | yes | — |
| 3 | `branch_id` | `uuid` | no | — |
| 4 | `member_id` | `uuid` | yes | — |
| 5 | `reminded_at` | `timestamp with time zone` | yes | `now()` |
| 6 | `reminded_by` | `uuid` | no | — |
| 7 | `channel` | `character varying(24)` | yes | `'WHATSAPP'::character varying` |

**Constraints**

- `FK_adm_mem_ren_rem_member_id` — `FOREIGN KEY (member_id) REFERENCES admin_members(id) ON DELETE CASCADE`
- `PK_adm_mem_ren_rem` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE UNIQUE INDEX "PK_adm_mem_ren_rem" ON public.admin_member_renewal_reminders USING btree (id);
```

<a id="master-admin-member-waivers"></a>

### Master · public.admin_member_waivers

**13 columns** · 3 named constraints excluding NOT NULL · 2 indexes · 0 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

Registered migration source mentioning table creation: `backend/src/backend-admin/admin-modules/admin-members/members-directory/directory-migrations/1796500000035-AdminMembersDirectory-PartialUniqueAndWaivers.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-members/members-directory`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | `gen_random_uuid()` |
| 2 | `library_id` | `uuid` | yes | — |
| 3 | `branch_id` | `uuid` | yes | — |
| 4 | `member_id` | `uuid` | yes | — |
| 5 | `receipt_number` | `character varying(48)` | yes | — |
| 6 | `category` | `character varying(64)` | yes | — |
| 7 | `amount_minor` | `bigint` | yes | — |
| 8 | `currency` | `character varying(3)` | yes | `'INR'::character varying` |
| 9 | `reason` | `text` | yes | — |
| 10 | `status` | `character varying(40)` | yes | `'APPROVED'::character varying` |
| 11 | `granted_at` | `timestamp with time zone` | yes | `now()` |
| 12 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 13 | `deleted_at` | `timestamp with time zone` | no | — |

**Constraints**

- `chk_adm_member_waivers_amount_pos` — `CHECK (amount_minor > 0)`
- `fk_adm_member_waivers_member` — `FOREIGN KEY (member_id) REFERENCES admin_members(id) ON DELETE CASCADE`
- `pk_adm_member_waivers` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX idx_adm_member_waivers_gym_member ON public.admin_member_waivers USING btree (library_id, member_id);
CREATE UNIQUE INDEX pk_adm_member_waivers ON public.admin_member_waivers USING btree (id);
```

<a id="master-admin-members"></a>

### Master · public.admin_members

**41 columns** · 8 named constraints excluding NOT NULL · 5 indexes · 0 application triggers.

Entity: `AdminMembersDirectoryMemberEntity` in `backend/src/backend-admin/admin-modules/admin-members/members-directory/directory-repositories/admin-members-directory-member.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-admin/admin-modules/admin-members/members-directory/directory-migrations/1796500000017-AdminMembersDirectory-CreateTable.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report`, `backend-admin/admin-modules/admin-communication/communication-complaints`, `backend-admin/admin-modules/admin-communication/communication-notices`, `backend-admin/admin-modules/admin-communication/communication-whatsapp-logs`, `backend-admin/admin-modules/admin-dashboard/dashboard-overview`, `backend-admin/admin-modules/admin-dashboard/dashboard-reports`, `backend-admin/admin-modules/admin-finance/finance-auto-suspend`, `backend-admin/admin-modules/admin-finance/finance-payments`, `backend-admin/admin-modules/admin-finance/finance-referrals`, `backend-admin/admin-modules/admin-finance/finance-refunds`, `backend-admin/admin-modules/admin-finance/finance-security-deposits`, `backend-admin/admin-modules/admin-lockers/lockers-matrix`, `backend-admin/admin-modules/admin-members/members-blacklist`, `backend-admin/admin-modules/admin-members/members-directory`, `backend-admin/admin-modules/admin-members/members-enquiries`, `backend-admin/admin-modules/admin-members/members-plans`, `backend-admin/admin-modules/admin-seats/seats-management`, `backend-admin/admin-modules/admin-seats/seats-matrix`, `backend-admin/admin-modules/admin-settings/settings-profile`, `backend-admin/admin-modules/admin-shifts/shifts-gap`, `backend-admin/admin-modules/admin-shifts/shifts-management`, `backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report`, `backend-manager/manager-modules/manager-attendance/attendance-absentee-report`, `backend-manager/manager-modules/manager-attendance/attendance-daily`, `backend-manager/manager-modules/manager-attendance/attendance-monthly-history`, `backend-manager/manager-modules/manager-attendance/attendance-qr-scanner`, `backend-manager/manager-modules/manager-communication/communication-complaints`, `backend-manager/manager-modules/manager-communication/communication-notification-center`, `backend-manager/manager-modules/manager-communication/communication-whatsapp-logs`, `backend-manager/manager-modules/manager-dashboard/dashboard-overview`, `backend-manager/manager-modules/manager-finance/finance-auto-suspend`, `backend-manager/manager-modules/manager-finance/finance-collect-fee`, `backend-manager/manager-modules/manager-finance/finance-fines-payments`, `backend-manager/manager-modules/manager-finance/finance-payment-promises`, `backend-manager/manager-modules/manager-finance/finance-renewals`, `backend-manager/manager-modules/manager-finance/finance-subscriptions`, `backend-manager/manager-modules/manager-finance/finance-trust-scores`, `backend-manager/manager-modules/manager-lockers/lockers-management`, `backend-manager/manager-modules/manager-members/members-alumni`, `backend-manager/manager-modules/manager-members/members-directory`, `backend-manager/manager-modules/manager-members/members-id-card-generator`, `backend-manager/manager-modules/manager-members/members-new-admission`, `backend-manager/manager-modules/manager-members/members-referral-bonus`, `backend-manager/manager-modules/manager-seats/seats-history`, `backend-manager/manager-modules/manager-seats/seats-matrix`, `backend-superadmin/superadmin-modules/superadmin-branches/branches-overview`, `backend-superadmin/superadmin-modules/superadmin-data/data-export-management`, `backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | `gen_random_uuid()` |
| 2 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `library_id` | `uuid` | yes | — |
| 6 | `branch_id` | `uuid` | yes | — |
| 7 | `master_user_id` | `uuid` | no | — |
| 8 | `member_code` | `character varying(32)` | no | — |
| 9 | `name` | `character varying(120)` | yes | — |
| 10 | `email` | `character varying(254)` | yes | — |
| 11 | `phone` | `character varying(32)` | yes | — |
| 12 | `plan_id` | `uuid` | no | — |
| 13 | `shift_id` | `uuid` | no | — |
| 14 | `seat_id` | `uuid` | no | — |
| 15 | `locker_id` | `uuid` | no | — |
| 16 | `status` | `admin_members_status_enum` | yes | `'ACTIVE'::admin_members_status_enum` |
| 17 | `fee_status` | `admin_members_fee_status_enum` | yes | `'PAID'::admin_members_fee_status_enum` |
| 18 | `join_date` | `date` | yes | — |
| 19 | `expiry_date` | `date` | yes | — |
| 20 | `total_paid_minor` | `bigint` | yes | `'0'::bigint` |
| 21 | `due_fee_minor` | `bigint` | yes | `'0'::bigint` |
| 22 | `currency` | `character varying(3)` | yes | `'INR'::character varying` |
| 23 | `consecutive_absent_days` | `integer` | yes | `0` |
| 24 | `category` | `character varying(64)` | no | — |
| 25 | `department` | `character varying(80)` | no | — |
| 26 | `address` | `text` | no | — |
| 27 | `dob` | `date` | no | — |
| 28 | `gender` | `character varying(24)` | no | — |
| 29 | `parent_phone` | `character varying(32)` | no | — |
| 30 | `parent_email` | `character varying(254)` | no | — |
| 31 | `referral_points` | `integer` | yes | `0` |
| 32 | `referred_by_member_id` | `uuid` | no | — |
| 33 | `admission_group_id` | `uuid` | no | — |
| 34 | `documents` | `jsonb` | yes | `'[]'::jsonb` |
| 35 | `enquiry_id` | `uuid` | no | — |
| 36 | `revision` | `integer` | yes | `0` |
| 37 | `photo_storage_key` | `character varying(128)` | no | — |
| 38 | `photo_mime` | `character varying(64)` | no | — |
| 39 | `photo_size_bytes` | `integer` | no | — |
| 40 | `suspended_since` | `timestamp with time zone` | no | — |
| 41 | `status_changed_at` | `timestamp with time zone` | no | — |

**Constraints**

- `CHK_adm_members_paid_nonneg` — `CHECK (total_paid_minor >= 0 AND due_fee_minor >= 0)`
- `FK_adm_members_enquiry_id` — `FOREIGN KEY (enquiry_id) REFERENCES admin_enquiries(id) ON DELETE SET NULL NOT VALID`
- `FK_adm_members_locker_id` — `FOREIGN KEY (locker_id) REFERENCES admin_lockers(id) ON DELETE SET NULL NOT VALID`
- `FK_adm_members_plan_id` — `FOREIGN KEY (plan_id) REFERENCES admin_membership_plans(id) ON DELETE RESTRICT NOT VALID`
- `FK_adm_members_referred_by` — `FOREIGN KEY (referred_by_member_id) REFERENCES admin_members(id) ON DELETE SET NULL`
- `FK_adm_members_seat_id` — `FOREIGN KEY (seat_id) REFERENCES admin_seats(id) ON DELETE SET NULL NOT VALID`
- `FK_adm_members_shift_id` — `FOREIGN KEY (shift_id) REFERENCES admin_shifts(id) ON DELETE RESTRICT NOT VALID`
- `PK_7a3f5c322d15e1f5d742b752969` — `PRIMARY KEY (id)`

**Referenced by** [admin_member_renewal_reminders](#master-admin-member-renewal-reminders) (`FK_adm_mem_ren_rem_member_id`), [admin_member_waivers](#master-admin-member-waivers) (`fk_adm_member_waivers_member`), [admin_members](#master-admin-members) (`FK_adm_members_referred_by`), [admin_referrals](#master-admin-referrals) (`FK_adm_ref_referrer_member_id`), [admin_security_deposits](#master-admin-security-deposits) (`FK_adm_sec_dep_member_id`).

**Indexes**

```sql
CREATE INDEX "IDX_adm_members_gym_branch_status" ON public.admin_members USING btree (library_id, branch_id, status);
CREATE INDEX "IDX_adm_members_master_user" ON public.admin_members USING btree (master_user_id);
CREATE INDEX "IDX_adm_members_seat_id" ON public.admin_members USING btree (seat_id);
CREATE UNIQUE INDEX "PK_7a3f5c322d15e1f5d742b752969" ON public.admin_members USING btree (id);
CREATE UNIQUE INDEX "UQ_adm_members_gym_email_active" ON public.admin_members USING btree (library_id, email) WHERE (deleted_at IS NULL);
```

<a id="master-admin-membership-plans"></a>

### Master · public.admin_membership_plans

**16 columns** · 3 named constraints excluding NOT NULL · 3 indexes · 0 application triggers.

Entity: `AdminMembersPlansPlanEntity` in `backend/src/backend-admin/admin-modules/admin-members/members-plans/plans-repositories/admin-members-plans-plan.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-admin/admin-modules/admin-members/members-plans/plans-migrations/1796500000019-AdminMembersPlans-CreateTable.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-finance/finance-auto-suspend`, `backend-admin/admin-modules/admin-finance/finance-payments`, `backend-admin/admin-modules/admin-members/members-directory`, `backend-admin/admin-modules/admin-members/members-plans`, `backend-admin/admin-modules/admin-seats/seats-matrix`, `backend-manager/manager-modules/manager-finance/finance-collect-fee`, `backend-manager/manager-modules/manager-finance/finance-subscriptions`, `backend-manager/manager-modules/manager-members/members-directory`, `backend-manager/manager-modules/manager-members/members-group-admission`, `backend-manager/manager-modules/manager-members/members-new-admission`, `backend-manager/manager-modules/manager-members/members-referral-bonus`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | `gen_random_uuid()` |
| 2 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `library_id` | `uuid` | yes | — |
| 6 | `name` | `character varying(120)` | yes | — |
| 7 | `price_minor` | `bigint` | yes | — |
| 8 | `currency` | `character varying(3)` | yes | `'INR'::character varying` |
| 9 | `duration_label` | `character varying(40)` | yes | — |
| 10 | `duration_days` | `integer` | yes | — |
| 11 | `features` | `jsonb` | yes | `'[]'::jsonb` |
| 12 | `shift_rates_minor` | `jsonb` | no | — |
| 13 | `multi_shift_discount` | `character varying(32)` | no | — |
| 14 | `branch_applicability` | `character varying(120)` | no | — |
| 15 | `status` | `admin_membership_plans_status_enum` | yes | `'ACTIVE'::admin_membership_plans_status_enum` |
| 16 | `revision` | `integer` | yes | `0` |

**Constraints**

- `CHK_adm_mem_plans_days_pos` — `CHECK (duration_days > 0)`
- `CHK_adm_mem_plans_price_nonneg` — `CHECK (price_minor >= 0)`
- `PK_743d3d727718676c9d29df8c0c2` — `PRIMARY KEY (id)`

**Referenced by** [admin_members](#master-admin-members) (`FK_adm_members_plan_id`).

**Indexes**

```sql
CREATE INDEX "IDX_adm_mem_plans_gym_status" ON public.admin_membership_plans USING btree (library_id, status);
CREATE UNIQUE INDEX "PK_743d3d727718676c9d29df8c0c2" ON public.admin_membership_plans USING btree (id);
CREATE UNIQUE INDEX "UQ_adm_mem_plans_gym_name_active" ON public.admin_membership_plans USING btree (library_id, lower((name)::text)) WHERE (deleted_at IS NULL);
```

<a id="master-admin-notice-reads"></a>

### Master · public.admin_notice_reads

**5 columns** · 2 named constraints excluding NOT NULL · 2 indexes · 0 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

Registered migration source mentioning table creation: `backend/src/backend-admin/admin-modules/admin-communication/communication-notices/notices-migrations/1796600000139-AdminCommunicationNotices-AddPinningLifecycleAndReads.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-communication/communication-notices`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | `gen_random_uuid()` |
| 2 | `library_id` | `uuid` | yes | — |
| 3 | `notice_id` | `uuid` | yes | — |
| 4 | `user_id` | `uuid` | yes | — |
| 5 | `read_at` | `timestamp with time zone` | yes | `now()` |

**Constraints**

- `FK_adm_notice_reads_notice_id` — `FOREIGN KEY (notice_id) REFERENCES admin_notices(id) ON DELETE CASCADE`
- `PK_adm_notice_reads` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE UNIQUE INDEX "PK_adm_notice_reads" ON public.admin_notice_reads USING btree (id);
CREATE UNIQUE INDEX "UQ_adm_notice_reads_notice_user" ON public.admin_notice_reads USING btree (notice_id, user_id);
```

<a id="master-admin-notices"></a>

### Master · public.admin_notices

**22 columns** · 4 named constraints excluding NOT NULL · 5 indexes · 0 application triggers.

Entity: `AdminCommunicationNoticesNoticeEntity` in `backend/src/backend-admin/admin-modules/admin-communication/communication-notices/notices-repositories/admin-communication-notices-notice.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-admin/admin-modules/admin-communication/communication-notices/notices-migrations/1796500000005-AdminCommunicationNotices-CreateTable.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-communication/communication-notices`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | `gen_random_uuid()` |
| 2 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `library_id` | `uuid` | yes | — |
| 6 | `branch_id` | `uuid` | no | — |
| 7 | `superadmin_notice_id` | `uuid` | no | — |
| 8 | `title` | `character varying(160)` | yes | — |
| 9 | `message` | `text` | yes | — |
| 10 | `valid_till` | `date` | yes | — |
| 11 | `priority` | `admin_notices_priority_enum` | yes | `'STANDARD'::admin_notices_priority_enum` |
| 12 | `channels` | `jsonb` | yes | `'[]'::jsonb` |
| 13 | `revision` | `integer` | yes | `0` |
| 14 | `target_roles` | `jsonb` | yes | `'["ADMIN", "MANAGER"]'::jsonb` |
| 15 | `created_by_id` | `uuid` | no | — |
| 16 | `updated_by_id` | `uuid` | no | — |
| 17 | `created_by_name` | `character varying(120)` | no | — |
| 18 | `is_pinned` | `boolean` | yes | `false` |
| 19 | `status` | `character varying(24)` | yes | `'PUBLISHED'::character varying` |
| 20 | `publish_at` | `timestamp with time zone` | no | — |
| 21 | `published_at` | `timestamp with time zone` | no | — |
| 22 | `last_broadcast_at` | `timestamp with time zone` | no | — |

**Constraints**

- `CHK_admin_notices_target_roles_array` — `CHECK (jsonb_typeof(target_roles) = 'array'::text)`
- `chk_admin_notices_message_non_blank` — `CHECK (btrim(message) <> ''::text) NOT VALID`
- `chk_admin_notices_title_non_blank` — `CHECK (btrim(title::text) <> ''::text) NOT VALID`
- `PK_6f574c276fcb3c524f6373e0801` — `PRIMARY KEY (id)`

**Referenced by** [admin_notice_reads](#master-admin-notice-reads) (`FK_adm_notice_reads_notice_id`).

**Indexes**

```sql
CREATE INDEX "IDX_adm_notices_gym_valid" ON public.admin_notices USING btree (library_id, valid_till);
CREATE INDEX "IDX_adm_notices_library_branch_null" ON public.admin_notices USING btree (library_id, created_at DESC) WHERE ((branch_id IS NULL) AND (deleted_at IS NULL));
CREATE INDEX "IDX_adm_notices_sa_id" ON public.admin_notices USING btree (superadmin_notice_id);
CREATE UNIQUE INDEX "PK_6f574c276fcb3c524f6373e0801" ON public.admin_notices USING btree (id);
CREATE INDEX idx_admin_notices_library_created_sort ON public.admin_notices USING btree (library_id, created_at DESC, id DESC) WHERE (deleted_at IS NULL);
```

<a id="master-admin-notification-reads"></a>

### Master · public.admin_notification_reads

**9 columns** · 2 named constraints excluding NOT NULL · 3 indexes · 0 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

Registered migration source mentioning table creation: `backend/src/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-migrations/1796600000138-AdminCommunicationNotifications-CreateReadsTable.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-communication/communication-notification-center`, `backend-admin/admin-modules/admin-dashboard/dashboard-overview`, `backend-manager/manager-modules/manager-communication/communication-notification-center`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | `gen_random_uuid()` |
| 2 | `library_id` | `uuid` | yes | — |
| 3 | `notification_id` | `uuid` | yes | — |
| 4 | `user_id` | `uuid` | yes | — |
| 5 | `is_read` | `boolean` | yes | `false` |
| 6 | `read_at` | `timestamp with time zone` | no | — |
| 7 | `dismissed_at` | `timestamp with time zone` | no | — |
| 8 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 9 | `updated_at` | `timestamp with time zone` | yes | `now()` |

**Constraints**

- `FK_adm_notif_reads_notif_id` — `FOREIGN KEY (notification_id) REFERENCES admin_notifications(id) ON DELETE CASCADE`
- `PK_adm_notif_reads` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_adm_notif_reads_lib_user" ON public.admin_notification_reads USING btree (library_id, user_id);
CREATE UNIQUE INDEX "PK_adm_notif_reads" ON public.admin_notification_reads USING btree (id);
CREATE UNIQUE INDEX "UQ_adm_notif_reads_notif_user" ON public.admin_notification_reads USING btree (notification_id, user_id);
```

<a id="master-admin-notifications"></a>

### Master · public.admin_notifications

**16 columns** · 2 named constraints excluding NOT NULL · 4 indexes · 0 application triggers.

Entity: `AdminCommunicationNotificationCenterNotificationEntity` in `backend/src/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-repositories/admin-communication-notification-center-notification.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-migrations/1796500000006-AdminCommunicationNotificationCenter-CreateTable.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-communication/communication-notification-center`, `backend-admin/admin-modules/admin-dashboard/dashboard-overview`, `backend-manager/manager-modules/manager-communication/communication-notification-center`, `backend-manager/manager-modules/manager-finance/finance-renewals`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | `gen_random_uuid()` |
| 2 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `library_id` | `uuid` | yes | — |
| 6 | `branch_id` | `uuid` | no | — |
| 7 | `title` | `character varying(160)` | yes | — |
| 8 | `message` | `text` | yes | — |
| 9 | `category` | `character varying(64)` | yes | `'GENERAL'::character varying` |
| 10 | `priority` | `admin_notifications_priority_enum` | yes | `'MEDIUM'::admin_notifications_priority_enum` |
| 11 | `icon` | `character varying(16)` | no | — |
| 12 | `action_link` | `character varying(255)` | no | — |
| 13 | `is_read` | `boolean` | yes | `false` |
| 14 | `revision` | `integer` | yes | `0` |
| 15 | `source_notice_id` | `uuid` | no | — |
| 16 | `target_roles` | `jsonb` | yes | `'["ADMIN", "MANAGER"]'::jsonb` |

**Constraints**

- `CHK_admin_notifications_target_roles_array` — `CHECK (jsonb_typeof(target_roles) = 'array'::text)`
- `PK_1fecd1cab747b7ab6e850091901` — `PRIMARY KEY (id)`

**Referenced by** [admin_notification_reads](#master-admin-notification-reads) (`FK_adm_notif_reads_notif_id`).

**Indexes**

```sql
CREATE INDEX "IDX_adm_notif_gym_read" ON public.admin_notifications USING btree (library_id, is_read);
CREATE UNIQUE INDEX "PK_1fecd1cab747b7ab6e850091901" ON public.admin_notifications USING btree (id);
CREATE UNIQUE INDEX "UQ_admin_notifications_source_notice_branch" ON public.admin_notifications USING btree (source_notice_id, library_id, branch_id) WHERE ((source_notice_id IS NOT NULL) AND (deleted_at IS NULL));
CREATE INDEX idx_adm_notif_branch ON public.admin_notifications USING btree (library_id, branch_id);
```

<a id="master-admin-payments"></a>

### Master · public.admin_payments

**23 columns** · 3 named constraints excluding NOT NULL · 3 indexes · 0 application triggers.

Entity: `AdminFinancePaymentsPaymentEntity` in `backend/src/backend-admin/admin-modules/admin-finance/finance-payments/payments-repositories/admin-finance-payments-payment.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-admin/admin-modules/admin-finance/finance-payments/payments-migrations/1796500000010-AdminFinancePayments-CreateTable.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-accounting/accounting-financial-reports`, `backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report`, `backend-admin/admin-modules/admin-dashboard/dashboard-overview`, `backend-admin/admin-modules/admin-dashboard/dashboard-reports`, `backend-admin/admin-modules/admin-finance/finance-payments`, `backend-admin/admin-modules/admin-finance/finance-refunds`, `backend-admin/admin-modules/admin-members/members-directory`, `backend-manager/manager-modules/manager-accounting/accounting-daily-settlement`, `backend-manager/manager-modules/manager-dashboard/dashboard-overview`, `backend-manager/manager-modules/manager-finance/finance-collect-fee`, `backend-manager/manager-modules/manager-finance/finance-fines-payments`, `backend-manager/manager-modules/manager-finance/finance-renewals`, `backend-superadmin/superadmin-modules/superadmin-data/data-export-management`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | `gen_random_uuid()` |
| 2 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `library_id` | `uuid` | yes | — |
| 6 | `branch_id` | `uuid` | yes | — |
| 7 | `receipt_number` | `character varying(64)` | yes | — |
| 8 | `member_id` | `uuid` | yes | — |
| 9 | `coupon_id` | `uuid` | no | — |
| 10 | `payment_date` | `date` | yes | — |
| 11 | `amount_minor` | `bigint` | yes | — |
| 12 | `late_fee_minor` | `bigint` | yes | `'0'::bigint` |
| 13 | `currency` | `character varying(3)` | yes | `'INR'::character varying` |
| 14 | `mode` | `admin_payments_mode_enum` | yes | — |
| 15 | `txn_id` | `character varying(120)` | no | — |
| 16 | `received_by` | `character varying(120)` | no | — |
| 17 | `status` | `admin_payments_status_enum` | yes | `'PAID'::admin_payments_status_enum` |
| 18 | `remark` | `character varying(255)` | no | — |
| 19 | `revision` | `integer` | yes | `0` |
| 20 | `plan_name` | `character varying(120)` | no | — |
| 21 | `shift_name` | `character varying(120)` | no | — |
| 22 | `period_start` | `date` | no | — |
| 23 | `period_end` | `date` | no | — |

**Constraints**

- `CHK_adm_pay_amt_nonneg` — `CHECK (amount_minor >= 0 AND late_fee_minor >= 0)`
- `PK_40e545e5ee473df69587c906083` — `PRIMARY KEY (id)`
- `UQ_adm_pay_gym_receipt` — `UNIQUE (library_id, receipt_number)`

**Indexes**

```sql
CREATE INDEX "IDX_adm_pay_gym_branch_date" ON public.admin_payments USING btree (library_id, branch_id, payment_date);
CREATE UNIQUE INDEX "PK_40e545e5ee473df69587c906083" ON public.admin_payments USING btree (id);
CREATE UNIQUE INDEX "UQ_adm_pay_gym_receipt" ON public.admin_payments USING btree (library_id, receipt_number);
```

<a id="master-admin-profile-settings"></a>

### Master · public.admin_profile_settings

**19 columns** · 2 named constraints excluding NOT NULL · 3 indexes · 0 application triggers.

Entity: `AdminSettingsProfileSettingEntity` in `backend/src/backend-admin/admin-modules/admin-settings/settings-profile/profile-repositories/admin-settings-profile-setting.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-admin/admin-modules/admin-settings/settings-profile/profile-migrations/1796500000022-AdminSettingsProfile-CreateTable.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-settings/settings-profile`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | `gen_random_uuid()` |
| 2 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `library_id` | `uuid` | yes | — |
| 6 | `saas_plan_id` | `uuid` | no | — |
| 7 | `saas_subscription_id` | `uuid` | no | — |
| 8 | `platform_config_default_id` | `uuid` | no | — |
| 9 | `library_name` | `character varying(160)` | yes | — |
| 10 | `contact_email` | `character varying(255)` | yes | — |
| 11 | `contact_phone` | `character varying(32)` | yes | — |
| 12 | `business_timezone` | `character varying(64)` | yes | `'Asia/Kolkata'::character varying` |
| 13 | `currency_code` | `character varying(3)` | yes | `'INR'::character varying` |
| 14 | `logo_url` | `character varying(512)` | no | — |
| 15 | `initials` | `character varying(8)` | no | — |
| 16 | `bio` | `text` | no | — |
| 17 | `license_key` | `character varying(64)` | no | — |
| 18 | `saas_subscription_status` | `character varying(32)` | yes | `'Active'::character varying` |
| 19 | `revision` | `integer` | yes | `0` |

**Constraints**

- `CHK_adm_prof_set_tz` — `CHECK (length(btrim(business_timezone::text)) >= 3)`
- `PK_7cbf13bfc945fc9c32c20403948` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_adm_prof_set_saas_plan" ON public.admin_profile_settings USING btree (saas_plan_id);
CREATE UNIQUE INDEX "PK_7cbf13bfc945fc9c32c20403948" ON public.admin_profile_settings USING btree (id);
CREATE UNIQUE INDEX "UQ_adm_prof_set_library_id_active" ON public.admin_profile_settings USING btree (library_id) WHERE (deleted_at IS NULL);
```

<a id="master-admin-referral-payout-vouchers"></a>

### Master · public.admin_referral_payout_vouchers

**17 columns** · 3 named constraints excluding NOT NULL · 2 indexes · 0 application triggers.

Entity: `AdminFinanceReferralsPayoutVoucherEntity` in `backend/src/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-repositories/admin-finance-referrals-payout-voucher.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-migrations/1796500000011-AdminFinanceReferrals-CreateTables.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-finance/finance-referrals`, `backend-manager/manager-modules/manager-members/members-referral-bonus`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | `gen_random_uuid()` |
| 2 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `library_id` | `uuid` | yes | — |
| 6 | `branch_id` | `uuid` | yes | — |
| 7 | `referral_id` | `uuid` | yes | — |
| 8 | `amount_minor` | `bigint` | yes | — |
| 9 | `currency` | `character varying(3)` | yes | `'INR'::character varying` |
| 10 | `mode` | `admin_referral_payout_vouchers_mode_enum` | yes | — |
| 11 | `utr_reference` | `character varying(120)` | no | — |
| 12 | `authorized_by` | `character varying(120)` | yes | — |
| 13 | `notes` | `text` | no | — |
| 14 | `revision` | `integer` | yes | `0` |
| 15 | `student_upi` | `character varying(120)` | no | — |
| 16 | `sub_channel` | `character varying(40)` | no | — |
| 17 | `invoice_credit_note` | `character varying(120)` | no | — |

**Constraints**

- `CHK_adm_ref_vch_amt_pos` — `CHECK (amount_minor > 0)`
- `FK_adm_ref_vch_referral_id` — `FOREIGN KEY (referral_id) REFERENCES admin_referrals(id) ON DELETE CASCADE`
- `PK_f3cbadcf3cceb940741349151a3` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_adm_ref_vch_ref_id" ON public.admin_referral_payout_vouchers USING btree (referral_id);
CREATE UNIQUE INDEX "PK_f3cbadcf3cceb940741349151a3" ON public.admin_referral_payout_vouchers USING btree (id);
```

<a id="master-admin-referrals"></a>

### Master · public.admin_referrals

**13 columns** · 3 named constraints excluding NOT NULL · 2 indexes · 0 application triggers.

Entity: `AdminFinanceReferralsReferralEntity` in `backend/src/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-repositories/admin-finance-referrals-referral.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-migrations/1796500000011-AdminFinanceReferrals-CreateTables.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-finance/finance-referrals`, `backend-manager/manager-modules/manager-members/members-referral-bonus`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | `gen_random_uuid()` |
| 2 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `library_id` | `uuid` | yes | — |
| 6 | `branch_id` | `uuid` | yes | — |
| 7 | `referrer_member_id` | `uuid` | yes | — |
| 8 | `referred_member_names` | `jsonb` | yes | `'[]'::jsonb` |
| 9 | `bonus_earned_minor` | `bigint` | yes | `'0'::bigint` |
| 10 | `redeemed_minor` | `bigint` | yes | `'0'::bigint` |
| 11 | `balance_minor` | `bigint` | yes | `'0'::bigint` |
| 12 | `currency` | `character varying(3)` | yes | `'INR'::character varying` |
| 13 | `revision` | `integer` | yes | `0` |

**Constraints**

- `CHK_adm_refr_bal_nonneg` — `CHECK (bonus_earned_minor >= 0 AND redeemed_minor >= 0 AND balance_minor >= 0)`
- `FK_adm_ref_referrer_member_id` — `FOREIGN KEY (referrer_member_id) REFERENCES admin_members(id) ON DELETE RESTRICT NOT VALID`
- `PK_a56581c1c4bc46207618f11e19e` — `PRIMARY KEY (id)`

**Referenced by** [admin_referral_payout_vouchers](#master-admin-referral-payout-vouchers) (`FK_adm_ref_vch_referral_id`).

**Indexes**

```sql
CREATE INDEX "IDX_adm_refr_gym_member" ON public.admin_referrals USING btree (library_id, referrer_member_id);
CREATE UNIQUE INDEX "PK_a56581c1c4bc46207618f11e19e" ON public.admin_referrals USING btree (id);
```

<a id="master-admin-refunds"></a>

### Master · public.admin_refunds

**25 columns** · 2 named constraints excluding NOT NULL · 2 indexes · 0 application triggers.

Entity: `AdminFinanceRefundsRefundEntity` in `backend/src/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-repositories/admin-finance-refunds-refund.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-migrations/1796500000012-AdminFinanceRefunds-CreateTable.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-accounting/accounting-financial-reports`, `backend-admin/admin-modules/admin-dashboard/dashboard-overview`, `backend-admin/admin-modules/admin-dashboard/dashboard-reports`, `backend-admin/admin-modules/admin-finance/finance-payments`, `backend-admin/admin-modules/admin-finance/finance-refunds`, `backend-manager/manager-modules/manager-accounting/accounting-daily-settlement`, `backend-manager/manager-modules/manager-dashboard/dashboard-overview`, `backend-manager/manager-modules/manager-finance/finance-security-deposits`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | `gen_random_uuid()` |
| 2 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `library_id` | `uuid` | yes | — |
| 6 | `branch_id` | `uuid` | yes | — |
| 7 | `member_id` | `uuid` | yes | — |
| 8 | `payment_id` | `uuid` | no | — |
| 9 | `security_deposit_id` | `uuid` | no | — |
| 10 | `exit_date` | `date` | no | — |
| 11 | `deposit_held_minor` | `bigint` | yes | `'0'::bigint` |
| 12 | `deduction_amount_minor` | `bigint` | yes | `'0'::bigint` |
| 13 | `refund_amount_minor` | `bigint` | yes | — |
| 14 | `currency` | `character varying(3)` | yes | `'INR'::character varying` |
| 15 | `reason` | `character varying(255)` | yes | — |
| 16 | `payment_method` | `character varying(80)` | no | — |
| 17 | `rejection_reason` | `character varying(255)` | no | — |
| 18 | `processed_date` | `date` | no | — |
| 19 | `status` | `admin_refunds_status_enum` | yes | `'REQUESTED'::admin_refunds_status_enum` |
| 20 | `processed_by` | `character varying(120)` | no | — |
| 21 | `revision` | `integer` | yes | `0` |
| 22 | `transaction_utr` | `character varying(120)` | no | — |
| 23 | `beneficiary_account` | `character varying(160)` | no | — |
| 24 | `receipt_number` | `character varying(120)` | no | — |
| 25 | `notes` | `text` | no | — |

**Constraints**

- `CHK_adm_ref_amt_pos` — `CHECK (refund_amount_minor > 0)`
- `PK_1971d16a1c8a85a468edc8bd42e` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_adm_ref_gym_status" ON public.admin_refunds USING btree (library_id, branch_id, status);
CREATE UNIQUE INDEX "PK_1971d16a1c8a85a468edc8bd42e" ON public.admin_refunds USING btree (id);
```

<a id="master-admin-seats"></a>

### Master · public.admin_seats

**13 columns** · 1 named constraints excluding NOT NULL · 3 indexes · 0 application triggers.

Entity: `AdminSeatsManagementSeatEntity` in `backend/src/backend-admin/admin-modules/admin-seats/seats-management/management-repositories/admin-seats-management-seat.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-admin/admin-modules/admin-seats/seats-management/management-migrations/1796500000020-AdminSeatsManagement-CreateTable.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report`, `backend-admin/admin-modules/admin-dashboard/dashboard-overview`, `backend-admin/admin-modules/admin-dashboard/dashboard-reports`, `backend-admin/admin-modules/admin-finance/finance-auto-suspend`, `backend-admin/admin-modules/admin-members/members-blacklist`, `backend-admin/admin-modules/admin-members/members-directory`, `backend-admin/admin-modules/admin-seats/seats-management`, `backend-admin/admin-modules/admin-seats/seats-matrix`, `backend-admin/admin-modules/admin-settings/settings-branches`, `backend-admin/admin-modules/admin-settings/settings-profile`, `backend-admin/admin-modules/admin-shifts/shifts-gap`, `backend-admin/admin-modules/admin-shifts/shifts-management`, `backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report`, `backend-manager/manager-modules/manager-attendance/attendance-daily`, `backend-manager/manager-modules/manager-attendance/attendance-monthly-history`, `backend-manager/manager-modules/manager-attendance/attendance-qr-scanner`, `backend-manager/manager-modules/manager-communication/communication-complaints`, `backend-manager/manager-modules/manager-communication/communication-notification-center`, `backend-manager/manager-modules/manager-dashboard/dashboard-overview`, `backend-manager/manager-modules/manager-finance/finance-auto-suspend`, `backend-manager/manager-modules/manager-finance/finance-collect-fee`, `backend-manager/manager-modules/manager-finance/finance-payment-promises`, `backend-manager/manager-modules/manager-members/members-alumni`, `backend-manager/manager-modules/manager-members/members-directory`, `backend-manager/manager-modules/manager-members/members-group-admission`, `backend-manager/manager-modules/manager-members/members-new-admission`, `backend-manager/manager-modules/manager-members/members-referral-bonus`, `backend-manager/manager-modules/manager-seats/seats-history`, `backend-manager/manager-modules/manager-seats/seats-matrix`, `backend-superadmin/superadmin-modules/superadmin-branches/branches-overview`, `backend-superadmin/superadmin-modules/superadmin-data/data-export-management`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | `gen_random_uuid()` |
| 2 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `library_id` | `uuid` | yes | — |
| 6 | `branch_id` | `uuid` | yes | — |
| 7 | `seat_code` | `character varying(32)` | yes | — |
| 8 | `zone_label` | `character varying(64)` | no | — |
| 9 | `shift_id` | `uuid` | no | — |
| 10 | `status` | `admin_seats_status_enum` | yes | `'FREE'::admin_seats_status_enum` |
| 11 | `maintenance_note` | `character varying(255)` | no | — |
| 12 | `last_maintenance_date` | `date` | no | — |
| 13 | `revision` | `integer` | yes | `0` |

**Constraints**

- `PK_f8cd7f05b9f9da71084b2231566` — `PRIMARY KEY (id)`

**Referenced by** [admin_members](#master-admin-members) (`FK_adm_members_seat_id`).

**Indexes**

```sql
CREATE INDEX "IDX_adm_seats_gym_branch_status" ON public.admin_seats USING btree (library_id, branch_id, status);
CREATE UNIQUE INDEX "PK_f8cd7f05b9f9da71084b2231566" ON public.admin_seats USING btree (id);
CREATE UNIQUE INDEX "UQ_adm_seats_gym_branch_code_active" ON public.admin_seats USING btree (library_id, branch_id, seat_code) WHERE (deleted_at IS NULL);
```

<a id="master-admin-security-deposits"></a>

### Master · public.admin_security_deposits

**17 columns** · 5 named constraints excluding NOT NULL · 2 indexes · 0 application triggers.

Entity: `AdminFinanceSecurityDepositsDepositEntity` in `backend/src/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-repositories/admin-finance-security-deposits-deposit.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-migrations/1796500000013-AdminFinanceSecurityDeposits-CreateTable.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-accounting/accounting-financial-reports`, `backend-admin/admin-modules/admin-dashboard/dashboard-reports`, `backend-admin/admin-modules/admin-finance/finance-refunds`, `backend-admin/admin-modules/admin-finance/finance-security-deposits`, `backend-admin/admin-modules/admin-members/members-directory`, `backend-manager/manager-modules/manager-accounting/accounting-daily-settlement`, `backend-manager/manager-modules/manager-finance/finance-security-deposits`, `backend-manager/manager-modules/manager-lockers/lockers-management`, `backend-manager/manager-modules/manager-members/members-alumni`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | `gen_random_uuid()` |
| 2 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `library_id` | `uuid` | yes | — |
| 6 | `branch_id` | `uuid` | yes | — |
| 7 | `member_id` | `uuid` | yes | — |
| 8 | `deposit_amount_minor` | `bigint` | yes | — |
| 9 | `deduction_amount_minor` | `bigint` | yes | `'0'::bigint` |
| 10 | `currency` | `character varying(3)` | yes | `'INR'::character varying` |
| 11 | `deduction_reason` | `character varying(255)` | no | — |
| 12 | `collected_by` | `character varying(120)` | yes | — |
| 13 | `collected_date` | `date` | yes | — |
| 14 | `refunded_date` | `date` | no | — |
| 15 | `seat_code` | `character varying(32)` | no | — |
| 16 | `status` | `admin_security_deposits_status_enum` | yes | `'HELD'::admin_security_deposits_status_enum` |
| 17 | `revision` | `integer` | yes | `0` |

**Constraints**

- `CHK_adm_sec_dep_amt_nonneg` — `CHECK (deposit_amount_minor >= 0 AND deduction_amount_minor >= 0)`
- `CHK_adm_sec_dep_ded_lte_dep` — `CHECK (deduction_amount_minor >= 0 AND deduction_amount_minor <= deposit_amount_minor) NOT VALID`
- `CHK_adm_sec_dep_pos` — `CHECK (deposit_amount_minor > 0) NOT VALID`
- `FK_adm_sec_dep_member_id` — `FOREIGN KEY (member_id) REFERENCES admin_members(id) ON DELETE RESTRICT NOT VALID`
- `PK_91bf6d74d7573960ae7ba2a8cfd` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_adm_sec_dep_gym_status" ON public.admin_security_deposits USING btree (library_id, branch_id, status);
CREATE UNIQUE INDEX "PK_91bf6d74d7573960ae7ba2a8cfd" ON public.admin_security_deposits USING btree (id);
```

<a id="master-admin-security-fraud-alerts"></a>

### Master · public.admin_security_fraud_alerts

**17 columns** · 1 named constraints excluding NOT NULL · 2 indexes · 0 application triggers.

Entity: `AdminSettingsSecurityFraudAlertEntity` in `backend/src/backend-admin/admin-modules/admin-settings/settings-security/security-repositories/admin-settings-security-fraud-alert.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-admin/admin-modules/admin-settings/settings-security/security-migrations/1796500000023-AdminSettingsSecurity-CreateTables.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-settings/settings-security`, `backend-manager/manager-modules/manager-settings/settings-security`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | `gen_random_uuid()` |
| 2 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `library_id` | `uuid` | yes | — |
| 6 | `branch_id` | `uuid` | yes | — |
| 7 | `severity` | `admin_security_fraud_alerts_severity_enum` | yes | `'HIGH_RISK'::admin_security_fraud_alerts_severity_enum` |
| 8 | `entity_type` | `character varying(64)` | yes | — |
| 9 | `action_title` | `character varying(160)` | yes | — |
| 10 | `target_entity` | `character varying(160)` | yes | — |
| 11 | `old_value` | `character varying(255)` | no | — |
| 12 | `new_value` | `character varying(255)` | no | — |
| 13 | `manager_name` | `character varying(120)` | yes | — |
| 14 | `manager_role` | `character varying(64)` | yes | — |
| 15 | `justification_notes` | `text` | no | — |
| 16 | `ip_address` | `character varying(64)` | no | — |
| 17 | `revision` | `integer` | yes | `0` |

**Constraints**

- `PK_e7b31592e729a0b5d2b398611a7` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_adm_sec_fraud_gym_sev" ON public.admin_security_fraud_alerts USING btree (library_id, branch_id, severity);
CREATE UNIQUE INDEX "PK_e7b31592e729a0b5d2b398611a7" ON public.admin_security_fraud_alerts USING btree (id);
```

<a id="master-admin-security-policies"></a>

### Master · public.admin_security_policies

**10 columns** · 2 named constraints excluding NOT NULL · 2 indexes · 0 application triggers.

Entity: `AdminSettingsSecurityPolicyEntity` in `backend/src/backend-admin/admin-modules/admin-settings/settings-security/security-repositories/admin-settings-security-policy.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-admin/admin-modules/admin-settings/settings-security/security-migrations/1796500000023-AdminSettingsSecurity-CreateTables.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-settings/settings-security`, `backend-manager/manager-modules/manager-settings/settings-security`, `backend-public-auth/public-auth-modules/auth-sign-in/sign-in`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | `gen_random_uuid()` |
| 2 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `library_id` | `uuid` | yes | — |
| 6 | `mfa_required` | `boolean` | yes | `false` |
| 7 | `session_timeout_minutes` | `integer` | yes | `60` |
| 8 | `max_failed_attempts` | `integer` | yes | `5` |
| 9 | `ip_allowlist` | `jsonb` | yes | `'[]'::jsonb` |
| 10 | `revision` | `integer` | yes | `0` |

**Constraints**

- `CHK_adm_sec_pol_timeout` — `CHECK (session_timeout_minutes >= 5 AND session_timeout_minutes <= 1440)`
- `PK_5a44e86d725d3eed58bb4f0136b` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE UNIQUE INDEX "PK_5a44e86d725d3eed58bb4f0136b" ON public.admin_security_policies USING btree (id);
CREATE UNIQUE INDEX "UQ_adm_sec_pol_library_id_active" ON public.admin_security_policies USING btree (library_id) WHERE (deleted_at IS NULL);
```

<a id="master-admin-shifts"></a>

### Master · public.admin_shifts

**14 columns** · 3 named constraints excluding NOT NULL · 3 indexes · 0 application triggers.

Entity: `AdminShiftsManagementShiftEntity` in `backend/src/backend-admin/admin-modules/admin-shifts/shifts-management/management-repositories/admin-shifts-management-shift.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-admin/admin-modules/admin-shifts/shifts-management/management-migrations/1796500000025-AdminShiftsManagement-CreateTable.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report`, `backend-admin/admin-modules/admin-dashboard/dashboard-reports`, `backend-admin/admin-modules/admin-finance/finance-auto-suspend`, `backend-admin/admin-modules/admin-finance/finance-payments`, `backend-admin/admin-modules/admin-lockers/lockers-matrix`, `backend-admin/admin-modules/admin-members/members-directory`, `backend-admin/admin-modules/admin-members/members-enquiries`, `backend-admin/admin-modules/admin-seats/seats-management`, `backend-admin/admin-modules/admin-seats/seats-matrix`, `backend-admin/admin-modules/admin-shifts/shifts-gap`, `backend-admin/admin-modules/admin-shifts/shifts-management`, `backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report`, `backend-manager/manager-modules/manager-attendance/attendance-absentee-report`, `backend-manager/manager-modules/manager-attendance/attendance-daily`, `backend-manager/manager-modules/manager-attendance/attendance-monthly-history`, `backend-manager/manager-modules/manager-attendance/attendance-qr-scanner`, `backend-manager/manager-modules/manager-communication/communication-complaints`, `backend-manager/manager-modules/manager-dashboard/dashboard-overview`, `backend-manager/manager-modules/manager-finance/finance-auto-suspend`, `backend-manager/manager-modules/manager-finance/finance-collect-fee`, `backend-manager/manager-modules/manager-finance/finance-subscriptions`, `backend-manager/manager-modules/manager-finance/finance-trust-scores`, `backend-manager/manager-modules/manager-lockers/lockers-management`, `backend-manager/manager-modules/manager-members/members-directory`, `backend-manager/manager-modules/manager-members/members-group-admission`, `backend-manager/manager-modules/manager-members/members-new-admission`, `backend-manager/manager-modules/manager-members/members-referral-bonus`, `backend-manager/manager-modules/manager-seats/seats-history`, `backend-manager/manager-modules/manager-seats/seats-matrix`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | `gen_random_uuid()` |
| 2 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `library_id` | `uuid` | yes | — |
| 6 | `branch_id` | `uuid` | yes | — |
| 7 | `name` | `character varying(80)` | yes | — |
| 8 | `start_time` | `character varying(16)` | yes | — |
| 9 | `end_time` | `character varying(16)` | yes | — |
| 10 | `capacity` | `integer` | yes | `0` |
| 11 | `monthly_price_minor` | `bigint` | yes | `'0'::bigint` |
| 12 | `currency` | `character varying(3)` | yes | `'INR'::character varying` |
| 13 | `active` | `boolean` | yes | `true` |
| 14 | `revision` | `integer` | yes | `0` |

**Constraints**

- `CHK_adm_shifts_cap_nonneg` — `CHECK (capacity >= 0)`
- `CHK_adm_shifts_price_nonneg` — `CHECK (monthly_price_minor >= 0)`
- `PK_2433879d998fc5ee67836a90eb5` — `PRIMARY KEY (id)`

**Referenced by** [admin_members](#master-admin-members) (`FK_adm_members_shift_id`).

**Indexes**

```sql
CREATE INDEX "IDX_adm_shifts_gym_branch_active" ON public.admin_shifts USING btree (library_id, branch_id, active);
CREATE UNIQUE INDEX "PK_2433879d998fc5ee67836a90eb5" ON public.admin_shifts USING btree (id);
CREATE UNIQUE INDEX "UQ_adm_shifts_gym_branch_name_active" ON public.admin_shifts USING btree (library_id, branch_id, name) WHERE (deleted_at IS NULL);
```

<a id="master-admin-staff"></a>

### Master · public.admin_staff

**20 columns** · 1 named constraints excluding NOT NULL · 6 indexes · 0 application triggers.

Entity: `AdminStaffDirectoryStaffEntity` in `backend/src/backend-admin/admin-modules/admin-staff/staff-directory/directory-repositories/admin-staff-directory-staff.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-admin/admin-modules/admin-staff/staff-directory/directory-migrations/1796500000027-AdminStaffDirectory-CreateTable.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-accounting/accounting-daily-settlement`, `backend-admin/admin-modules/admin-accounting/accounting-expenses`, `backend-admin/admin-modules/admin-communication/communication-complaints`, `backend-admin/admin-modules/admin-dashboard/dashboard-overview`, `backend-admin/admin-modules/admin-finance/finance-payments`, `backend-admin/admin-modules/admin-members/members-enquiries`, `backend-admin/admin-modules/admin-settings/settings-profile`, `backend-admin/admin-modules/admin-staff/staff-attendance`, `backend-admin/admin-modules/admin-staff/staff-directory`, `backend-admin/admin-modules/admin-staff/staff-payroll`, `backend-manager/manager-modules/manager-attendance/attendance-staff`, `backend-manager/manager-modules/manager-settings/settings-branch-info`, `backend-superadmin/superadmin-modules/superadmin-users/users-directory`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | `gen_random_uuid()` |
| 2 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `library_id` | `uuid` | yes | — |
| 6 | `branch_id` | `uuid` | yes | — |
| 7 | `master_user_id` | `uuid` | no | — |
| 8 | `branch_manager_assignment_id` | `uuid` | no | — |
| 9 | `staff_code` | `character varying(32)` | no | — |
| 10 | `name` | `character varying(120)` | yes | — |
| 11 | `username` | `character varying(60)` | yes | — |
| 12 | `email` | `character varying(254)` | yes | — |
| 13 | `phone` | `character varying(32)` | yes | — |
| 14 | `role_label` | `character varying(40)` | yes | `'Manager'::character varying` |
| 15 | `status` | `admin_staff_status_enum` | yes | `'ACTIVE'::admin_staff_status_enum` |
| 16 | `base_salary_minor` | `bigint` | yes | `'0'::bigint` |
| 17 | `currency` | `character varying(3)` | yes | `'INR'::character varying` |
| 18 | `last_active_at` | `timestamp with time zone` | no | — |
| 19 | `bank_details` | `jsonb` | no | — |
| 20 | `revision` | `integer` | yes | `0` |

**Constraints**

- `PK_e5fee197c13492a94223c7a6ce4` — `PRIMARY KEY (id)`

**Referenced by** [admin_staff_payrolls](#master-admin-staff-payrolls) (`FK_adm_payroll_staff_id`).

**Indexes**

```sql
CREATE INDEX "IDX_adm_staff_gym_branch_status" ON public.admin_staff USING btree (library_id, branch_id, status);
CREATE INDEX "IDX_adm_staff_master_user" ON public.admin_staff USING btree (master_user_id);
CREATE UNIQUE INDEX "PK_e5fee197c13492a94223c7a6ce4" ON public.admin_staff USING btree (id);
CREATE UNIQUE INDEX "UQ_adm_staff_gym_email_active" ON public.admin_staff USING btree (library_id, lower((email)::text)) WHERE (deleted_at IS NULL);
CREATE UNIQUE INDEX "UQ_adm_staff_gym_username_active" ON public.admin_staff USING btree (library_id, lower((username)::text)) WHERE (deleted_at IS NULL);
CREATE UNIQUE INDEX "UQ_adm_staff_master_user" ON public.admin_staff USING btree (library_id, master_user_id) WHERE ((master_user_id IS NOT NULL) AND (deleted_at IS NULL));
```

<a id="master-admin-staff-attendance"></a>

### Master · public.admin_staff_attendance

**17 columns** · 1 named constraints excluding NOT NULL · 3 indexes · 0 application triggers.

Entity: `AdminStaffAttendanceRecordEntity` in `backend/src/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-repositories/admin-staff-attendance-record.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-migrations/1796500000026-AdminStaffAttendance-CreateTables.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-staff/staff-attendance`, `backend-admin/admin-modules/admin-staff/staff-payroll`, `backend-manager/manager-modules/manager-attendance/attendance-staff`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | `gen_random_uuid()` |
| 2 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `library_id` | `uuid` | yes | — |
| 6 | `branch_id` | `uuid` | yes | — |
| 7 | `staff_id` | `uuid` | yes | — |
| 8 | `attendance_date` | `date` | yes | — |
| 9 | `shift_name` | `character varying(80)` | no | — |
| 10 | `shift_type` | `character varying(32)` | no | — |
| 11 | `shift_timing` | `character varying(64)` | no | — |
| 12 | `total_hours` | `numeric(5,2)` | yes | `'0'::numeric` |
| 13 | `status` | `admin_staff_attendance_status_enum` | yes | — |
| 14 | `check_in_at` | `timestamp with time zone` | no | — |
| 15 | `check_out_at` | `timestamp with time zone` | no | — |
| 16 | `regularization_note` | `character varying(255)` | no | — |
| 17 | `revision` | `integer` | yes | `0` |

**Constraints**

- `PK_08c3716d616bb24d05c667573a2` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_adm_stf_att_gym_branch_dt" ON public.admin_staff_attendance USING btree (library_id, branch_id, attendance_date);
CREATE UNIQUE INDEX "PK_08c3716d616bb24d05c667573a2" ON public.admin_staff_attendance USING btree (id);
CREATE UNIQUE INDEX "UQ_adm_stf_att_staff_dt_active" ON public.admin_staff_attendance USING btree (library_id, staff_id, attendance_date) WHERE (deleted_at IS NULL);
```

<a id="master-admin-staff-leave-requests"></a>

### Master · public.admin_staff_leave_requests

**14 columns** · 1 named constraints excluding NOT NULL · 2 indexes · 0 application triggers.

Entity: `AdminStaffAttendanceLeaveRequestEntity` in `backend/src/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-repositories/admin-staff-attendance-leave-request.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-migrations/1796500000026-AdminStaffAttendance-CreateTables.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-staff/staff-attendance`, `backend-admin/admin-modules/admin-staff/staff-payroll`, `backend-manager/manager-modules/manager-attendance/attendance-staff`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | `gen_random_uuid()` |
| 2 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `library_id` | `uuid` | yes | — |
| 6 | `branch_id` | `uuid` | yes | — |
| 7 | `staff_id` | `uuid` | yes | — |
| 8 | `from_date` | `date` | yes | — |
| 9 | `to_date` | `date` | yes | — |
| 10 | `leave_type` | `admin_staff_leave_requests_leave_type_enum` | yes | `'CASUAL'::admin_staff_leave_requests_leave_type_enum` |
| 11 | `days_count` | `integer` | yes | `1` |
| 12 | `reason` | `character varying(255)` | yes | — |
| 13 | `status` | `admin_staff_leave_requests_status_enum` | yes | `'PENDING'::admin_staff_leave_requests_status_enum` |
| 14 | `revision` | `integer` | yes | `0` |

**Constraints**

- `PK_60f045111ee99de4f5605c9b595` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_adm_stf_lv_gym_status" ON public.admin_staff_leave_requests USING btree (library_id, branch_id, status);
CREATE UNIQUE INDEX "PK_60f045111ee99de4f5605c9b595" ON public.admin_staff_leave_requests USING btree (id);
```

<a id="master-admin-staff-payrolls"></a>

### Master · public.admin_staff_payrolls

**21 columns** · 3 named constraints excluding NOT NULL · 3 indexes · 0 application triggers.

Entity: `AdminStaffPayrollSalaryEntity` in `backend/src/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-repositories/admin-staff-payroll-salary.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-migrations/1796500000028-AdminStaffPayroll-CreateTable.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-accounting/accounting-daily-settlement`, `backend-admin/admin-modules/admin-accounting/accounting-financial-reports`, `backend-admin/admin-modules/admin-dashboard/dashboard-overview`, `backend-admin/admin-modules/admin-dashboard/dashboard-reports`, `backend-admin/admin-modules/admin-staff/staff-payroll`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | `gen_random_uuid()` |
| 2 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `library_id` | `uuid` | yes | — |
| 6 | `branch_id` | `uuid` | yes | — |
| 7 | `staff_id` | `uuid` | yes | — |
| 8 | `payroll_month` | `character varying(7)` | yes | — |
| 9 | `gross_amount_minor` | `bigint` | yes | — |
| 10 | `allowances_minor` | `bigint` | yes | `'0'::bigint` |
| 11 | `deductions_minor` | `bigint` | yes | `'0'::bigint` |
| 12 | `advance_salary_deduction_minor` | `bigint` | yes | `'0'::bigint` |
| 13 | `net_amount_minor` | `bigint` | yes | — |
| 14 | `currency` | `character varying(3)` | yes | `'INR'::character varying` |
| 15 | `status` | `admin_staff_payrolls_status_enum` | yes | `'PENDING'::admin_staff_payrolls_status_enum` |
| 16 | `payment_method` | `character varying(40)` | no | — |
| 17 | `transaction_ref` | `character varying(120)` | no | — |
| 18 | `attendance_stats` | `jsonb` | no | — |
| 19 | `disbursed_at` | `timestamp with time zone` | no | — |
| 20 | `revision` | `integer` | yes | `0` |
| 21 | `created_by` | `uuid` | no | — |

**Constraints**

- `CHK_adm_stf_pay_amt_nonneg` — `CHECK (gross_amount_minor >= 0 AND allowances_minor >= 0 AND deductions_minor >= 0 AND advance_salary_deduction_minor >= 0 AND net_amount_minor >= 0) NOT VALID`
- `FK_adm_payroll_staff_id` — `FOREIGN KEY (staff_id) REFERENCES admin_staff(id) ON DELETE RESTRICT NOT VALID`
- `PK_38d26800536aef795b4ac7f1814` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_adm_stf_pay_gym_mo_st" ON public.admin_staff_payrolls USING btree (library_id, payroll_month, status);
CREATE UNIQUE INDEX "PK_38d26800536aef795b4ac7f1814" ON public.admin_staff_payrolls USING btree (id);
CREATE UNIQUE INDEX "UQ_adm_stf_pay_staff_mo_active" ON public.admin_staff_payrolls USING btree (library_id, staff_id, payroll_month) WHERE (deleted_at IS NULL);
```

<a id="master-admin-staff-roster-slots"></a>

### Master · public.admin_staff_roster_slots

**11 columns** · 1 named constraints excluding NOT NULL · 2 indexes · 0 application triggers.

Entity: `AdminStaffAttendanceRosterSlotEntity` in `backend/src/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-repositories/admin-staff-attendance-roster-slot.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-migrations/1796500000026-AdminStaffAttendance-CreateTables.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-staff/staff-attendance`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | `gen_random_uuid()` |
| 2 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `library_id` | `uuid` | yes | — |
| 6 | `branch_id` | `uuid` | yes | — |
| 7 | `staff_id` | `uuid` | yes | — |
| 8 | `shift_type` | `character varying(32)` | yes | — |
| 9 | `timing` | `character varying(64)` | yes | — |
| 10 | `days_active` | `jsonb` | yes | `'[]'::jsonb` |
| 11 | `revision` | `integer` | yes | `0` |

**Constraints**

- `PK_c24c40b4a1d41b226a60cc81648` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_adm_stf_ros_gym_branch" ON public.admin_staff_roster_slots USING btree (library_id, branch_id);
CREATE UNIQUE INDEX "PK_c24c40b4a1d41b226a60cc81648" ON public.admin_staff_roster_slots USING btree (id);
```

<a id="master-admin-support-tickets"></a>

### Master · public.admin_support_tickets

**24 columns** · 1 named constraints excluding NOT NULL · 3 indexes · 0 application triggers.

Entity: `AdminSettingsSupportTicketEntity` in `backend/src/backend-admin/admin-modules/admin-settings/settings-support/support-repositories/admin-settings-support-ticket.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-admin/admin-modules/admin-settings/settings-support/support-migrations/1796500000024-AdminSettingsSupport-CreateTable.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-settings/settings-support`, `backend-manager/manager-modules/manager-settings/settings-help-support`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | `gen_random_uuid()` |
| 2 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `library_id` | `uuid` | yes | — |
| 6 | `branch_id` | `uuid` | yes | — |
| 7 | `superadmin_ticket_id` | `uuid` | no | — |
| 8 | `ticket_code` | `character varying(32)` | no | — |
| 9 | `category` | `character varying(64)` | yes | `'GENERAL'::character varying` |
| 10 | `subject` | `character varying(180)` | yes | — |
| 11 | `description` | `text` | yes | — |
| 12 | `replies_count` | `integer` | yes | `0` |
| 13 | `priority` | `admin_support_tickets_priority_enum` | yes | `'MEDIUM'::admin_support_tickets_priority_enum` |
| 14 | `status` | `admin_support_tickets_status_enum` | yes | `'OPEN'::admin_support_tickets_status_enum` |
| 15 | `revision` | `integer` | yes | `0` |
| 16 | `attachment_storage_key` | `character varying(128)` | no | — |
| 17 | `attachment_name` | `character varying(255)` | no | — |
| 18 | `attachment_mime` | `character varying(64)` | no | — |
| 19 | `attachment_size_bytes` | `integer` | no | — |
| 20 | `messages` | `jsonb` | yes | `'[]'::jsonb` |
| 21 | `resolution_notes` | `text` | no | — |
| 22 | `created_by_user_id` | `uuid` | no | — |
| 23 | `created_by_name` | `character varying(120)` | no | — |
| 24 | `created_by_role` | `character varying(64)` | no | — |

**Constraints**

- `PK_d95455a46c21ba108f9142c3ef0` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_adm_sup_tkt_gym_status" ON public.admin_support_tickets USING btree (library_id, status);
CREATE INDEX "IDX_adm_sup_tkt_sa_id" ON public.admin_support_tickets USING btree (superadmin_ticket_id);
CREATE UNIQUE INDEX "PK_d95455a46c21ba108f9142c3ef0" ON public.admin_support_tickets USING btree (id);
```

<a id="master-admin-whatsapp-logs"></a>

### Master · public.admin_whatsapp_logs

**16 columns** · 2 named constraints excluding NOT NULL · 2 indexes · 0 application triggers.

Entity: `AdminCommunicationWhatsappLogsLogEntity` in `backend/src/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-repositories/admin-communication-whatsapp-logs-log.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-migrations/1796500000007-AdminCommunicationWhatsappLogs-CreateTable.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-communication/communication-whatsapp-logs`, `backend-admin/admin-modules/admin-settings/settings-profile`, `backend-manager/manager-modules/manager-communication/communication-whatsapp-logs`, `backend-manager/manager-modules/manager-communication/communication-whatsapp-templates`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | `gen_random_uuid()` |
| 2 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `library_id` | `uuid` | yes | — |
| 6 | `branch_id` | `uuid` | yes | — |
| 7 | `member_id` | `uuid` | no | — |
| 8 | `template_id` | `uuid` | no | — |
| 9 | `recipient_phone` | `character varying(32)` | yes | — |
| 10 | `status` | `admin_whatsapp_logs_status_enum` | yes | `'QUEUED'::admin_whatsapp_logs_status_enum` |
| 11 | `message_type` | `character varying(32)` | no | — |
| 12 | `dispatch_mode` | `character varying(32)` | no | — |
| 13 | `message_content` | `text` | no | — |
| 14 | `error_message` | `character varying(255)` | no | — |
| 15 | `provider_message_id` | `character varying(128)` | no | — |
| 16 | `revision` | `integer` | yes | `0` |

**Constraints**

- `CHK_adm_wa_log_status` — `CHECK (status::text = ANY (ARRAY['QUEUED'::text, 'SENT'::text, 'DELIVERED'::text, 'READ'::text, 'FAILED'::text])) NOT VALID`
- `PK_d04f8f9f1c030d80b5ed9838e56` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_adm_wa_log_gym_status" ON public.admin_whatsapp_logs USING btree (library_id, branch_id, status);
CREATE UNIQUE INDEX "PK_d04f8f9f1c030d80b5ed9838e56" ON public.admin_whatsapp_logs USING btree (id);
```

<a id="master-admin-whatsapp-templates"></a>

### Master · public.admin_whatsapp_templates

**13 columns** · 1 named constraints excluding NOT NULL · 2 indexes · 0 application triggers.

Entity: `AdminCommunicationWhatsappTemplatesTemplateEntity` in `backend/src/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-repositories/admin-communication-whatsapp-templates-template.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-migrations/1796500000008-AdminCommunicationWhatsappTemplates-CreateTable.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-communication/communication-whatsapp-logs`, `backend-admin/admin-modules/admin-communication/communication-whatsapp-templates`, `backend-manager/manager-modules/manager-communication/communication-notification-center`, `backend-manager/manager-modules/manager-communication/communication-whatsapp-templates`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | `gen_random_uuid()` |
| 2 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `library_id` | `uuid` | yes | — |
| 6 | `template_key` | `character varying(64)` | yes | — |
| 7 | `title` | `character varying(120)` | yes | — |
| 8 | `category` | `character varying(64)` | no | — |
| 9 | `icon` | `character varying(16)` | no | — |
| 10 | `body` | `text` | yes | — |
| 11 | `trigger_event` | `character varying(120)` | no | — |
| 12 | `dispatch_mode` | `admin_whatsapp_templates_dispatch_mode_enum` | yes | `'AUTO_API_SINGLE'::admin_whatsapp_templates_dispatch_mode_enum` |
| 13 | `revision` | `integer` | yes | `0` |

**Constraints**

- `PK_e884a448561d1a5eaa1c41ecbd8` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE UNIQUE INDEX "PK_e884a448561d1a5eaa1c41ecbd8" ON public.admin_whatsapp_templates USING btree (id);
CREATE UNIQUE INDEX "UQ_adm_wa_tpl_gym_key_active" ON public.admin_whatsapp_templates USING btree (library_id, lower((template_key)::text)) WHERE (deleted_at IS NULL);
```

<a id="master-audit-logs"></a>

### Master · public.audit_logs

**17 columns** · 3 named constraints excluding NOT NULL · 8 indexes · 1 application triggers.

Entity: `CoreAuditLogsEntity` in `backend/src/core/audit/repositories/core-audit-logs.entity.ts`.

Registered migration source mentioning table creation: `backend/src/core/audit/migrations/master/1796474027898-CoreAudit-CreateAuditRecords.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-accounting/accounting-daily-settlement`, `backend-admin/admin-modules/admin-accounting/accounting-expenses`, `backend-admin/admin-modules/admin-assets/assets-register`, `backend-admin/admin-modules/admin-communication/communication-complaints`, `backend-admin/admin-modules/admin-communication/communication-notices`, `backend-admin/admin-modules/admin-communication/communication-notification-center`, `backend-admin/admin-modules/admin-communication/communication-whatsapp-logs`, `backend-admin/admin-modules/admin-communication/communication-whatsapp-templates`, `backend-admin/admin-modules/admin-finance/finance-auto-suspend`, `backend-admin/admin-modules/admin-finance/finance-payments`, `backend-admin/admin-modules/admin-finance/finance-referrals`, `backend-admin/admin-modules/admin-finance/finance-refunds`, `backend-admin/admin-modules/admin-finance/finance-security-deposits`, `backend-admin/admin-modules/admin-lockers/lockers-matrix`, `backend-admin/admin-modules/admin-members/members-blacklist`, `backend-admin/admin-modules/admin-members/members-coupons`, `backend-admin/admin-modules/admin-members/members-directory`, `backend-admin/admin-modules/admin-members/members-enquiries`, `backend-admin/admin-modules/admin-members/members-plans`, `backend-admin/admin-modules/admin-seats/seats-management`, `backend-admin/admin-modules/admin-seats/seats-matrix`, `backend-admin/admin-modules/admin-settings/settings-branches`, `backend-admin/admin-modules/admin-settings/settings-profile`, `backend-admin/admin-modules/admin-settings/settings-security`, `backend-admin/admin-modules/admin-settings/settings-support`, `backend-admin/admin-modules/admin-shifts/shifts-management`, `backend-admin/admin-modules/admin-staff/staff-attendance`, `backend-admin/admin-modules/admin-staff/staff-directory`, `backend-admin/admin-modules/admin-staff/staff-payroll`, `backend-manager/manager-modules/manager-attendance/attendance-staff`, `backend-manager/manager-modules/manager-settings/settings-security`, `backend-public-auth/public-auth-modules/auth-account-registration/account-registration`, `backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery`, `backend-public-auth/public-auth-modules/auth-password-reset/password-reset`, `backend-public-auth/public-auth-modules/auth-sign-in/sign-in`, `backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports`, `backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports`, `backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports`, `backend-superadmin/superadmin-modules/superadmin-branches/branches-overview`, `backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention`, `backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations`, `backend-superadmin/superadmin-modules/superadmin-data/data-export-management`, `backend-superadmin/superadmin-modules/superadmin-data/data-import-migration`, `backend-superadmin/superadmin-modules/superadmin-data/data-overview`, `backend-superadmin/superadmin-modules/superadmin-data/data-restore-operations`, `backend-superadmin/superadmin-modules/superadmin-features/features-overview`, `backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview`, `backend-superadmin/superadmin-modules/superadmin-support/support-tickets`, `backend-superadmin/superadmin-modules/superadmin-system/system-audit-logs`, `backend-superadmin/superadmin-modules/superadmin-system/system-health-overview`, `core/audit`, `core/tenant-registry`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `actor_id` | `uuid` | no | — |
| 3 | `operation` | `text` | yes | — |
| 4 | `occurred_at` | `timestamp with time zone` | yes | — |
| 5 | `outcome` | `text` | yes | — |
| 6 | `resource_type` | `text` | no | — |
| 7 | `resource_id` | `text` | no | — |
| 8 | `request_id` | `uuid` | no | — |
| 9 | `reason` | `text` | no | — |
| 10 | `library_id` | `uuid` | no | — |
| 11 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 12 | `actor_role` | `text` | no | — |
| 13 | `old_value` | `jsonb` | no | — |
| 14 | `new_value` | `jsonb` | no | — |
| 15 | `ip_address` | `inet` | no | — |
| 16 | `device` | `text` | no | — |
| 17 | `detail` | `text` | no | — |

**Constraints**

- `FK_audit_logs_libraries_library_id` — `FOREIGN KEY (library_id) REFERENCES libraries(id) ON DELETE RESTRICT`
- `FK_audit_logs_users_actor_id` — `FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE RESTRICT`
- `PK_audit_logs` — `PRIMARY KEY (id)`

**Referenced by** [support_access_grants](#master-support-access-grants) (`FK_support_access_grant_audit_log_id`).

**Indexes**

```sql
CREATE INDEX "IDX_audit_logs_actor_id" ON public.audit_logs USING btree (actor_id);
CREATE INDEX "IDX_audit_logs_created_at" ON public.audit_logs USING btree (created_at);
CREATE INDEX "IDX_audit_logs_library_id" ON public.audit_logs USING btree (library_id);
CREATE INDEX "IDX_audit_logs_occurred_at" ON public.audit_logs USING btree (occurred_at);
CREATE INDEX "IDX_audit_logs_operation_occurred" ON public.audit_logs USING btree (operation, occurred_at);
CREATE INDEX "IDX_audit_logs_request_id" ON public.audit_logs USING btree (request_id);
CREATE INDEX "IDX_audit_logs_resource_type_id" ON public.audit_logs USING btree (resource_type, resource_id);
CREATE UNIQUE INDEX "PK_audit_logs" ON public.audit_logs USING btree (id);
```

**Triggers**

```sql
CREATE TRIGGER "TRG_audit_logs_append_only" BEFORE DELETE OR UPDATE OR TRUNCATE ON audit_logs FOR EACH STATEMENT EXECUTE FUNCTION deny_mutation_audit_logs();
```

<a id="master-branch-manager-assignments"></a>

### Master · public.branch_manager_assignments

**10 columns** · 4 named constraints excluding NOT NULL · 5 indexes · 0 application triggers.

Entity: `SuperadminBranchesOverviewManagerAssignmentEntity` in `backend/src/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-manager-assignment.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-migrations/1796475552645-SuperadminBranchesOverview-CreateBranches.ts`.

Repository locations with an explicit SQL reference: `backend-superadmin/superadmin-modules/superadmin-branches/branches-overview`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `library_id` | `uuid` | yes | — |
| 6 | `branch_id` | `uuid` | yes | — |
| 7 | `user_id` | `uuid` | yes | — |
| 8 | `starts_at` | `timestamp with time zone` | yes | — |
| 9 | `ends_at` | `timestamp with time zone` | no | — |
| 10 | `reason` | `text` | no | — |

**Constraints**

- `CHK_branch_manager_assignments_interval` — `CHECK (ends_at IS NULL OR ends_at > starts_at)`
- `CHK_branch_manager_assignments_reason` — `CHECK (reason IS NULL OR length(btrim(reason)) >= 5)`
- `FK_branch_manager_assignments_branches_library_id_branch_id` — `FOREIGN KEY (library_id, branch_id) REFERENCES branches(library_id, id) ON DELETE RESTRICT`
- `PK_branch_manager_assignments` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_branch_manager_assignments_library_id_branch_id_starts_at" ON public.branch_manager_assignments USING btree (library_id, branch_id, starts_at);
CREATE INDEX "IDX_branch_manager_assignments_library_id_user_id" ON public.branch_manager_assignments USING btree (library_id, user_id);
CREATE INDEX "IDX_branch_manager_assignments_user_id" ON public.branch_manager_assignments USING btree (user_id);
CREATE UNIQUE INDEX "PK_branch_manager_assignments" ON public.branch_manager_assignments USING btree (id);
CREATE UNIQUE INDEX "UQ_branch_manager_assignments_active" ON public.branch_manager_assignments USING btree (library_id, branch_id) WHERE ((ends_at IS NULL) AND (deleted_at IS NULL));
```

<a id="master-branches"></a>

### Master · public.branches

**24 columns** · 5 named constraints excluding NOT NULL · 8 indexes · 0 application triggers.

Entity: `SuperadminBranchesOverviewBranchEntity` in `backend/src/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-branch.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-migrations/1796475552645-SuperadminBranchesOverview-CreateBranches.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-accounting/accounting-daily-settlement`, `backend-admin/admin-modules/admin-accounting/accounting-expenses`, `backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report`, `backend-admin/admin-modules/admin-assets/assets-register`, `backend-admin/admin-modules/admin-communication/communication-complaints`, `backend-admin/admin-modules/admin-communication/communication-notices`, `backend-admin/admin-modules/admin-communication/communication-notification-center`, `backend-admin/admin-modules/admin-communication/communication-whatsapp-logs`, `backend-admin/admin-modules/admin-dashboard/dashboard-overview`, `backend-admin/admin-modules/admin-dashboard/dashboard-reports`, `backend-admin/admin-modules/admin-finance/finance-auto-suspend`, `backend-admin/admin-modules/admin-finance/finance-payments`, `backend-admin/admin-modules/admin-finance/finance-referrals`, `backend-admin/admin-modules/admin-finance/finance-refunds`, `backend-admin/admin-modules/admin-finance/finance-security-deposits`, `backend-admin/admin-modules/admin-lockers/lockers-matrix`, `backend-admin/admin-modules/admin-members/members-blacklist`, `backend-admin/admin-modules/admin-members/members-coupons`, `backend-admin/admin-modules/admin-members/members-directory`, `backend-admin/admin-modules/admin-members/members-enquiries`, `backend-admin/admin-modules/admin-seats/seats-management`, `backend-admin/admin-modules/admin-seats/seats-matrix`, `backend-admin/admin-modules/admin-settings/settings-branches`, `backend-admin/admin-modules/admin-settings/settings-profile`, `backend-admin/admin-modules/admin-settings/settings-security`, `backend-admin/admin-modules/admin-settings/settings-support`, `backend-admin/admin-modules/admin-shifts/shifts-gap`, `backend-admin/admin-modules/admin-shifts/shifts-management`, `backend-admin/admin-modules/admin-staff/staff-attendance`, `backend-admin/admin-modules/admin-staff/staff-directory`, `backend-admin/admin-modules/admin-staff/staff-payroll`, `backend-manager/manager-modules/manager-accounting/accounting-daily-settlement`, `backend-manager/manager-modules/manager-accounting/accounting-expenses`, `backend-manager/manager-modules/manager-assets/assets-register`, `backend-manager/manager-modules/manager-communication/communication-complaints`, `backend-manager/manager-modules/manager-communication/communication-notification-center`, `backend-manager/manager-modules/manager-communication/communication-whatsapp-logs`, `backend-manager/manager-modules/manager-communication/communication-whatsapp-templates`, `backend-manager/manager-modules/manager-dashboard/dashboard-overview`, `backend-manager/manager-modules/manager-dashboard/dashboard-reports`, `backend-manager/manager-modules/manager-finance/finance-auto-suspend`, `backend-manager/manager-modules/manager-finance/finance-collect-fee`, `backend-manager/manager-modules/manager-finance/finance-fines-payments`, `backend-manager/manager-modules/manager-finance/finance-payment-promises`, `backend-manager/manager-modules/manager-finance/finance-renewals`, `backend-manager/manager-modules/manager-finance/finance-security-deposits`, `backend-manager/manager-modules/manager-finance/finance-subscriptions`, `backend-manager/manager-modules/manager-finance/finance-trust-scores`, `backend-manager/manager-modules/manager-lockers/lockers-management`, `backend-manager/manager-modules/manager-members/members-alumni`, `backend-manager/manager-modules/manager-members/members-directory`, `backend-manager/manager-modules/manager-members/members-enquiries`, `backend-manager/manager-modules/manager-members/members-group-admission`, `backend-manager/manager-modules/manager-members/members-id-card-generator`, `backend-manager/manager-modules/manager-members/members-new-admission`, `backend-manager/manager-modules/manager-members/members-referral-bonus`, `backend-manager/manager-modules/manager-seats/seats-history`, `backend-manager/manager-modules/manager-seats/seats-matrix`, `backend-manager/manager-modules/manager-settings/settings-branch-info`, `backend-manager/manager-modules/manager-settings/settings-help-support`, `backend-manager/manager-modules/manager-settings/settings-security`, `backend-superadmin/superadmin-modules/superadmin-branches/branches-overview`, `backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview`, `backend-superadmin/superadmin-modules/superadmin-data/data-export-management`, `backend-superadmin/superadmin-modules/superadmin-data/data-import-migration`, `backend-superadmin/superadmin-modules/superadmin-features/features-overview`, `backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `library_id` | `uuid` | yes | — |
| 3 | `code` | `text` | yes | — |
| 4 | `name` | `text` | yes | — |
| 5 | `city` | `text` | yes | — |
| 6 | `address` | `text` | no | — |
| 7 | `phone` | `text` | no | — |
| 8 | `email` | `text` | no | — |
| 9 | `opening_date` | `date` | no | — |
| 10 | `working_hours` | `text` | no | — |
| 11 | `weekly_holidays` | `text` | no | — |
| 12 | `capacity` | `integer` | no | — |
| 13 | `shifts_count` | `integer` | no | — |
| 14 | `allowed_modules` | `jsonb` | no | — |
| 15 | `closure_notes` | `text` | no | — |
| 16 | `closed_at` | `timestamp with time zone` | no | — |
| 17 | `status` | `text` | yes | `'active'::text` |
| 18 | `revision` | `integer` | yes | `0` |
| 19 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 20 | `updated_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 21 | `deleted_at` | `timestamp with time zone` | no | — |
| 22 | `state` | `text` | no | — |
| 23 | `postal_code` | `text` | no | — |
| 24 | `logo_url` | `text` | no | — |

**Constraints**

- `CHK_branches_allowed_modules` — `CHECK (allowed_modules IS NULL OR jsonb_typeof(allowed_modules) = 'object'::text)`
- `CHK_branches_closure_notes` — `CHECK (closure_notes IS NULL OR length(btrim(closure_notes)) >= 5)`
- `CHK_branches_shifts_count` — `CHECK (shifts_count IS NULL OR shifts_count >= 1 AND shifts_count <= 24)`
- `branches_pkey` — `PRIMARY KEY (id)`
- `UQ_branches_library_id_id` — `UNIQUE (library_id, id)`

**Referenced by** [branch_manager_assignments](#master-branch-manager-assignments) (`FK_branch_manager_assignments_branches_library_id_branch_id`).

**Indexes**

```sql
CREATE INDEX "IDX_branches_gym_active_status" ON public.branches USING btree (library_id, status, created_at) WHERE (deleted_at IS NULL);
CREATE INDEX "IDX_branches_library_id_city" ON public.branches USING btree (library_id, city);
CREATE INDEX "IDX_branches_library_id_created_at" ON public.branches USING btree (library_id, created_at);
CREATE INDEX "IDX_branches_library_id_name" ON public.branches USING btree (library_id, name);
CREATE INDEX "IDX_branches_library_id_status" ON public.branches USING btree (library_id, status);
CREATE UNIQUE INDEX "UQ_branches_code_active" ON public.branches USING btree (upper(btrim(code))) WHERE (deleted_at IS NULL);
CREATE UNIQUE INDEX "UQ_branches_library_id_id" ON public.branches USING btree (library_id, id);
CREATE UNIQUE INDEX branches_pkey ON public.branches USING btree (id);
```

<a id="master-events-log"></a>

### Master · public.events_log

**10 columns** · 4 named constraints excluding NOT NULL · 5 indexes · 1 application triggers.

Entity: `CoreEventsLogEntity` in `backend/src/core/event-infrastructure/repositories/core-events-log.entity.ts`.

Registered migration source mentioning table creation: `backend/src/core/event-infrastructure/migrations/master/1796474027905-CoreEventInfrastructure-CreateEventsAndOutbox.ts`.

Repository locations with an explicit SQL reference: `core/event-infrastructure`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `event_id` | `uuid` | yes | — |
| 3 | `event_type` | `text` | yes | — |
| 4 | `aggregate_type` | `text` | yes | — |
| 5 | `aggregate_id` | `uuid` | yes | — |
| 6 | `occurred_at` | `timestamp with time zone` | yes | — |
| 7 | `library_id` | `uuid` | no | — |
| 8 | `schema_version` | `integer` | yes | — |
| 9 | `payload` | `jsonb` | yes | — |
| 10 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |

**Constraints**

- `CHK_events_log_rule_1` — `CHECK (schema_version > 0)`
- `FK_events_log_libraries_library_id` — `FOREIGN KEY (library_id) REFERENCES libraries(id) ON DELETE RESTRICT`
- `PK_events_log` — `PRIMARY KEY (id)`
- `UQ_events_log_event_id` — `UNIQUE (event_id)`

**Indexes**

```sql
CREATE INDEX "IDX_events_log_created_at" ON public.events_log USING btree (created_at);
CREATE INDEX "IDX_events_log_library_id" ON public.events_log USING btree (library_id);
CREATE INDEX "IDX_events_log_occurred_at" ON public.events_log USING btree (occurred_at);
CREATE UNIQUE INDEX "PK_events_log" ON public.events_log USING btree (id);
CREATE UNIQUE INDEX "UQ_events_log_event_id" ON public.events_log USING btree (event_id);
```

**Triggers**

```sql
CREATE TRIGGER "TRG_events_log_append_only" BEFORE DELETE OR UPDATE OR TRUNCATE ON events_log FOR EACH STATEMENT EXECUTE FUNCTION deny_mutation_events_log();
```

<a id="master-feature-definitions"></a>

### Master · public.feature_definitions

**12 columns** · 9 named constraints excluding NOT NULL · 4 indexes · 2 application triggers.

Entity: `CoreFeatureDefinitionsEntity` in `backend/src/core/feature-governance/repositories/core-feature-definitions.entity.ts`.

Registered migration source mentioning table creation: `backend/src/core/feature-governance/migrations/master/1796477200001-CoreFeatureGovernance-CreateConditionalDefinitions.ts`.

Repository locations with an explicit SQL reference: `backend-superadmin/superadmin-modules/superadmin-features/features-overview`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `feature_key` | `text` | yes | — |
| 6 | `name` | `text` | yes | — |
| 7 | `description` | `text` | yes | — |
| 8 | `category` | `text` | yes | — |
| 9 | `minimum_plan_tier` | `text` | no | — |
| 10 | `icon_name` | `text` | no | — |
| 11 | `endpoint_patterns` | `jsonb` | no | — |
| 12 | `revision` | `integer` | yes | — |

**Constraints**

- `CHK_feature_definitions_category` — `CHECK (category = ANY (ARRAY['core'::text, 'operations'::text, 'finance'::text, 'engagement'::text, 'developer'::text]))`
- `CHK_feature_definitions_description` — `CHECK (length(btrim(description)) >= 1 AND length(btrim(description)) <= 4000)`
- `CHK_feature_definitions_key` — `CHECK (feature_key ~ '^[A-Za-z][A-Za-z0-9_.-]{0,127}$'::text)`
- `CHK_feature_definitions_name` — `CHECK (length(btrim(name)) >= 1 AND length(btrim(name)) <= 200)`
- `CHK_feature_definitions_patterns` — `CHECK (endpoint_patterns IS NULL OR jsonb_typeof(endpoint_patterns) = 'array'::text)`
- `CHK_feature_definitions_revision` — `CHECK (revision >= 0)`
- `CHK_feature_definitions_tier` — `CHECK (minimum_plan_tier IS NULL OR (minimum_plan_tier = ANY (ARRAY['STARTER'::text, 'PROFESSIONAL'::text, 'ENTERPRISE'::text])))`
- `PK_feature_definitions` — `PRIMARY KEY (id)`
- `UQ_feature_definitions_key` — `UNIQUE (feature_key)`

**Referenced by** [superadmin_plan_feature_entitlements](#master-superadmin-plan-feature-entitlements) (`FK_superadmin_plan_feature_entitlements_feature`), [superadmin_platform_feature_defaults](#master-superadmin-platform-feature-defaults) (`FK_superadmin_platform_feature_defaults_feature`), [superadmin_tenant_feature_overrides](#master-superadmin-tenant-feature-overrides) (`FK_superadmin_tenant_feature_overrides_feature`).

**Indexes**

```sql
CREATE INDEX "IDX_feature_definitions_category" ON public.feature_definitions USING btree (category);
CREATE INDEX "IDX_feature_defs_active_cat" ON public.feature_definitions USING btree (category, minimum_plan_tier) WHERE (deleted_at IS NULL);
CREATE UNIQUE INDEX "PK_feature_definitions" ON public.feature_definitions USING btree (id);
CREATE UNIQUE INDEX "UQ_feature_definitions_key" ON public.feature_definitions USING btree (feature_key);
```

**Triggers**

```sql
CREATE TRIGGER candidate_no_truncate BEFORE TRUNCATE ON feature_definitions FOR EACH STATEMENT EXECUTE FUNCTION block_feature_definitions_candidate_write();
CREATE TRIGGER candidate_no_write BEFORE INSERT OR DELETE OR UPDATE ON feature_definitions FOR EACH STATEMENT EXECUTE FUNCTION block_feature_definitions_candidate_write();
```

<a id="master-idempotency-keys"></a>

### Master · public.idempotency_keys

**12 columns** · 7 named constraints excluding NOT NULL · 5 indexes · 0 application triggers.

Entity: `CoreIdempotencyKeysEntity` in `backend/src/core/idempotency/repositories/core-idempotency-keys.entity.ts`.

Registered migration source mentioning table creation: `backend/src/core/idempotency/migrations/master/1796474027911-CoreIdempotency-CreateDurableIdempotency.ts`.

Repository locations with an explicit SQL reference: `backend-public-auth/public-auth-modules/auth-account-registration/account-registration`, `backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery`, `backend-public-auth/public-auth-modules/auth-password-reset/password-reset`, `backend-public-auth/public-auth-modules/auth-sign-in/sign-in`, `core/idempotency`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `actor_id` | `uuid` | no | — |
| 3 | `tenant_scope_key` | `text` | yes | — |
| 4 | `endpoint_key` | `text` | yes | — |
| 5 | `idempotency_key` | `uuid` | yes | — |
| 6 | `request_fingerprint` | `character(64)` | yes | — |
| 7 | `status` | `text` | yes | — |
| 8 | `response_status` | `integer` | no | — |
| 9 | `response_payload` | `jsonb` | no | — |
| 10 | `expires_at` | `timestamp with time zone` | no | — |
| 11 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 12 | `updated_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |

**Constraints**

- `CHK_idempotency_keys_rule_1` — `CHECK (response_status IS NULL OR response_status >= 100 AND response_status <= 599)`
- `CHK_idempotency_keys_rule_2` — `CHECK (request_fingerprint ~ '^[0-9a-f]{64}$'::text)`
- `CHK_idempotency_keys_rule_3` — `CHECK (length(btrim(tenant_scope_key)) > 0)`
- `CHK_idempotency_keys_rule_4` — `CHECK (length(btrim(endpoint_key)) > 0)`
- `FK_idempotency_keys_users_actor_id` — `FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE RESTRICT`
- `PK_idempotency_keys` — `PRIMARY KEY (id)`
- `UQ_idempotency_keys_actor_id_tenant_scope_key_endpoint_20d0c7d3` — `UNIQUE (actor_id, tenant_scope_key, endpoint_key, idempotency_key)`

**Indexes**

```sql
CREATE INDEX "IDX_idempotency_keys_actor_id" ON public.idempotency_keys USING btree (actor_id);
CREATE INDEX "IDX_idempotency_keys_expires_at" ON public.idempotency_keys USING btree (expires_at);
CREATE UNIQUE INDEX "PK_idempotency_keys" ON public.idempotency_keys USING btree (id);
CREATE UNIQUE INDEX "UQ_idempotency_keys_actor_id_tenant_scope_key_endpoint_20d0c7d3" ON public.idempotency_keys USING btree (actor_id, tenant_scope_key, endpoint_key, idempotency_key);
CREATE UNIQUE INDEX "UQ_idempotency_keys_anon_scope_endpoint_key" ON public.idempotency_keys USING btree (tenant_scope_key, endpoint_key, idempotency_key) WHERE (actor_id IS NULL);
```

<a id="master-integration-diagnostic-events"></a>

### Master · public.integration_diagnostic_events

**10 columns** · 7 named constraints excluding NOT NULL · 4 indexes · 2 application triggers.

Entity: `CoreObservabilityIntegrationDiagnosticEventEntity` in `backend/src/core/observability/repositories/core-observability-integration-diagnostic-event.entity.ts`.

Registered migration source mentioning table creation: `backend/src/core/observability/migrations/1796479500003-CoreObservabilityIntegrationDiagnosticEvent-CreateConditional.ts`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 3 | `provider_id` | `uuid` | no | — |
| 4 | `occurred_at` | `timestamp with time zone` | yes | — |
| 5 | `direction` | `text` | yes | — |
| 6 | `method` | `text` | yes | — |
| 7 | `route_template` | `text` | yes | — |
| 8 | `status_code` | `integer` | no | — |
| 9 | `latency_ms` | `integer` | no | — |
| 10 | `request_id` | `uuid` | no | — |

**Constraints**

- `CHK_integration_diag_direction` — `CHECK (direction = ANY (ARRAY['INBOUND'::text, 'OUTBOUND'::text]))`
- `CHK_integration_diag_latency` — `CHECK (latency_ms IS NULL OR latency_ms >= 0)`
- `CHK_integration_diag_method` — `CHECK (method = ANY (ARRAY['GET'::text, 'POST'::text, 'PUT'::text, 'PATCH'::text, 'DELETE'::text, 'HEAD'::text, 'OPTIONS'::text]))`
- `CHK_integration_diag_route` — `CHECK (length(route_template) >= 1 AND length(route_template) <= 200 AND route_template ~ '^/[A-Za-z0-9_/:{}.-]*$'::text)`
- `CHK_integration_diag_status` — `CHECK (status_code IS NULL OR status_code >= 100 AND status_code <= 599)`
- `FK_integration_diag_provider_id` — `FOREIGN KEY (provider_id) REFERENCES superadmin_integrations_integration_providers(id) ON DELETE RESTRICT`
- `PK_integration_diag` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_integration_diag_provider" ON public.integration_diagnostic_events USING btree (provider_id);
CREATE INDEX "IDX_integration_diag_request" ON public.integration_diagnostic_events USING btree (request_id);
CREATE INDEX "IDX_integration_diag_time" ON public.integration_diagnostic_events USING btree (occurred_at);
CREATE UNIQUE INDEX "PK_integration_diag" ON public.integration_diagnostic_events USING btree (id);
```

**Triggers**

```sql
CREATE TRIGGER integration_diag_no_truncate BEFORE TRUNCATE ON integration_diagnostic_events FOR EACH STATEMENT EXECUTE FUNCTION block_integration_diag_write();
CREATE TRIGGER integration_diag_no_write BEFORE INSERT OR DELETE OR UPDATE ON integration_diagnostic_events FOR EACH STATEMENT EXECUTE FUNCTION block_integration_diag_write();
```

<a id="master-ledger-entries"></a>

### Master · public.ledger_entries

**13 columns** · 3 named constraints excluding NOT NULL · 4 indexes · 0 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

Registered migration source mentioning table creation: `backend/src/backend-admin/admin-modules/admin-finance/finance-payments/payments-migrations/1796600000004-AdminFinancePayments-CreateLedgerEntriesTable.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-accounting/accounting-daily-settlement`, `backend-admin/admin-modules/admin-accounting/accounting-expenses`, `backend-admin/admin-modules/admin-finance/finance-referrals`, `backend-admin/admin-modules/admin-finance/finance-refunds`, `backend-admin/admin-modules/admin-finance/finance-security-deposits`, `backend-admin/admin-modules/admin-members/members-directory`, `backend-admin/admin-modules/admin-staff/staff-payroll`, `backend-manager/manager-modules/manager-finance/finance-collect-fee`, `backend-manager/manager-modules/manager-finance/finance-fines-payments`, `backend-manager/manager-modules/manager-finance/finance-renewals`, `backend-manager/manager-modules/manager-finance/finance-security-deposits`, `backend-manager/manager-modules/manager-lockers/lockers-management`, `backend-manager/manager-modules/manager-members/members-referral-bonus`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | `gen_random_uuid()` |
| 2 | `library_id` | `uuid` | yes | — |
| 3 | `journal_id` | `uuid` | yes | — |
| 4 | `account_id` | `character varying(64)` | yes | — |
| 5 | `direction` | `character varying(16)` | yes | — |
| 6 | `amount_minor_units` | `bigint` | yes | — |
| 7 | `currency` | `character varying(8)` | yes | `'INR'::character varying` |
| 8 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 9 | `branch_id` | `uuid` | no | — |
| 10 | `source_type` | `character varying(64)` | no | — |
| 11 | `source_id` | `uuid` | no | — |
| 12 | `entry_date` | `date` | no | — |
| 13 | `receipt_number` | `character varying(80)` | no | — |

**Constraints**

- `chk_adm_ledger_amount_pos` — `CHECK (amount_minor_units > 0)`
- `chk_adm_ledger_direction` — `CHECK (direction::text = ANY (ARRAY['DEBIT'::character varying, 'CREDIT'::character varying]::text[]))`
- `pk_adm_ledger_entries` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX idx_adm_ledger_entries_branch_source ON public.ledger_entries USING btree (library_id, branch_id, source_type, source_id) WHERE (source_id IS NOT NULL);
CREATE INDEX idx_adm_ledger_entries_gym_account ON public.ledger_entries USING btree (library_id, account_id, created_at DESC);
CREATE INDEX idx_adm_ledger_entries_gym_journal ON public.ledger_entries USING btree (library_id, journal_id);
CREATE UNIQUE INDEX pk_adm_ledger_entries ON public.ledger_entries USING btree (id);
```

<a id="master-libraries"></a>

### Master · public.libraries

**21 columns** · 8 named constraints excluding NOT NULL · 6 indexes · 0 application triggers.

Entity: `CoreLibrariesEntity` in `backend/src/core/tenant-registry/repositories/core-libraries.entity.ts`.

Registered migration source mentioning table creation: `backend/src/core/tenant-registry/migrations/master/1796474027880-CoreTenantRegistry-CreateLibraryRegistry.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-accounting/accounting-financial-reports`, `backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report`, `backend-admin/admin-modules/admin-assets/assets-register`, `backend-admin/admin-modules/admin-communication/communication-complaints`, `backend-admin/admin-modules/admin-communication/communication-notices`, `backend-admin/admin-modules/admin-communication/communication-whatsapp-logs`, `backend-admin/admin-modules/admin-finance/finance-auto-suspend`, `backend-admin/admin-modules/admin-finance/finance-referrals`, `backend-admin/admin-modules/admin-finance/finance-refunds`, `backend-admin/admin-modules/admin-finance/finance-security-deposits`, `backend-admin/admin-modules/admin-members/members-blacklist`, `backend-admin/admin-modules/admin-members/members-coupons`, `backend-admin/admin-modules/admin-members/members-directory`, `backend-admin/admin-modules/admin-members/members-enquiries`, `backend-admin/admin-modules/admin-seats/seats-matrix`, `backend-admin/admin-modules/admin-settings/settings-profile`, `backend-admin/admin-modules/admin-settings/settings-support`, `backend-admin/admin-modules/admin-shifts/shifts-gap`, `backend-manager/manager-modules/manager-accounting/accounting-daily-settlement`, `backend-manager/manager-modules/manager-accounting/accounting-expenses`, `backend-manager/manager-modules/manager-assets/assets-maintenance`, `backend-manager/manager-modules/manager-assets/assets-register`, `backend-manager/manager-modules/manager-attendance/attendance-absentee-report`, `backend-manager/manager-modules/manager-attendance/attendance-daily`, `backend-manager/manager-modules/manager-attendance/attendance-monthly-history`, `backend-manager/manager-modules/manager-attendance/attendance-qr-scanner`, `backend-manager/manager-modules/manager-communication/communication-complaints`, `backend-manager/manager-modules/manager-communication/communication-whatsapp-logs`, `backend-manager/manager-modules/manager-dashboard/dashboard-overview`, `backend-manager/manager-modules/manager-dashboard/dashboard-reports`, `backend-manager/manager-modules/manager-finance/finance-auto-suspend`, `backend-manager/manager-modules/manager-finance/finance-collect-fee`, `backend-manager/manager-modules/manager-finance/finance-fines-payments`, `backend-manager/manager-modules/manager-finance/finance-payment-promises`, `backend-manager/manager-modules/manager-finance/finance-renewals`, `backend-manager/manager-modules/manager-finance/finance-security-deposits`, `backend-manager/manager-modules/manager-finance/finance-subscriptions`, `backend-manager/manager-modules/manager-finance/finance-trust-scores`, `backend-manager/manager-modules/manager-lockers/lockers-management`, `backend-manager/manager-modules/manager-members/members-directory`, `backend-manager/manager-modules/manager-members/members-enquiries`, `backend-manager/manager-modules/manager-members/members-group-admission`, `backend-manager/manager-modules/manager-members/members-id-card-generator`, `backend-manager/manager-modules/manager-members/members-new-admission`, `backend-manager/manager-modules/manager-members/members-referral-bonus`, `backend-manager/manager-modules/manager-settings/settings-branch-info`, `backend-manager/manager-modules/manager-settings/settings-help-support`, `backend-manager/manager-modules/manager-settings/settings-security`, `backend-public-auth/public-auth-modules/auth-sign-in/sign-in`, `backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports`, `backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports`, `backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices`, `backend-superadmin/superadmin-modules/superadmin-branches/branches-overview`, `backend-superadmin/superadmin-modules/superadmin-communication/communication-notices`, `backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center`, `backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview`, `backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention`, `backend-superadmin/superadmin-modules/superadmin-data/data-export-management`, `backend-superadmin/superadmin-modules/superadmin-data/data-import-migration`, `backend-superadmin/superadmin-modules/superadmin-data/data-overview`, `backend-superadmin/superadmin-modules/superadmin-data/data-restore-operations`, `backend-superadmin/superadmin-modules/superadmin-features/features-overview`, `backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview`, `backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview`, `backend-superadmin/superadmin-modules/superadmin-security/security-overview`, `backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview`, `backend-superadmin/superadmin-modules/superadmin-usage/usage-overview`, `backend-superadmin/superadmin-modules/superadmin-users/users-directory`, `core/authorization`, `core/identity`, `core/tenant-registry`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `code` | `text` | yes | — |
| 3 | `name` | `text` | yes | — |
| 4 | `city` | `text` | yes | — |
| 5 | `state` | `text` | no | — |
| 6 | `address` | `text` | no | — |
| 7 | `postal_code` | `text` | no | — |
| 8 | `country_code` | `text` | no | — |
| 9 | `legal_business_name` | `text` | no | — |
| 10 | `owner_name` | `text` | no | — |
| 11 | `contact_email` | `text` | no | — |
| 12 | `contact_phone` | `text` | no | — |
| 13 | `tax_registration_number` | `text` | no | — |
| 14 | `timezone` | `text` | no | — |
| 15 | `status` | `text` | yes | — |
| 16 | `revision` | `integer` | yes | — |
| 17 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 18 | `updated_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 19 | `deleted_at` | `timestamp with time zone` | no | — |
| 20 | `website_url` | `text` | no | — |
| 21 | `logo_url` | `text` | no | — |

**Constraints**

- `CHK_libraries_rule_1` — `CHECK (revision >= 0)`
- `CHK_libraries_rule_2` — `CHECK (status = ANY (ARRAY['DRAFT'::text, 'ACTIVE'::text, 'TRIAL'::text, 'MAINTENANCE'::text, 'SUSPENDED'::text]))`
- `CHK_libraries_rule_3` — `CHECK (status = 'DRAFT'::text OR timezone IS NOT NULL AND length(btrim(timezone)) > 0)`
- `CHK_libraries_rule_4` — `CHECK (length(btrim(code)) > 0)`
- `CHK_libraries_rule_5` — `CHECK (length(btrim(name)) > 0)`
- `CHK_libraries_rule_6` — `CHECK (length(btrim(city)) > 0)`
- `PK_libraries` — `PRIMARY KEY (id)`
- `UQ_libraries_code` — `UNIQUE (code)`

**Referenced by** [audit_logs](#master-audit-logs) (`FK_audit_logs_libraries_library_id`), [events_log](#master-events-log) (`FK_events_log_libraries_library_id`), [role_user_assignments](#master-role-user-assignments) (`FK_role_user_assignments_libraries_library_id`), [superadmin_accounting_ledger_accounts](#master-superadmin-accounting-ledger-accounts) (`FK_sa_ledger_accounts_library`), [superadmin_accounting_ledger_journals](#master-superadmin-accounting-ledger-journals) (`FK_sa_ledger_journals_library`), [superadmin_archive_records](#master-superadmin-archive-records) (`FK_superadmin_archive_records_library_id`), [superadmin_billing_invoices](#master-superadmin-billing-invoices) (`FK_superadmin_billing_invoices_libraries_library_id`), [superadmin_libraries_onboarding_setups](#master-superadmin-libraries-onboarding-setups) (`FK_superadmin_libraries_onboarding_setups_libraries_library_id`), [superadmin_messaging_tenant_wallets](#master-superadmin-messaging-tenant-wallets) (`FK_msg_wallets_library_id`), [superadmin_plans_promotion_redemptions](#master-superadmin-plans-promotion-redemptions) (`FK_sa_promo_redemption_1`), [superadmin_saas_subscriptions](#master-superadmin-saas-subscriptions) (`FK_superadmin_saas_subscriptions_libraries_library_id`), [superadmin_support_tickets](#master-superadmin-support-tickets) (`FK_sa_st_ticket_0`), [superadmin_tenant_feature_overrides](#master-superadmin-tenant-feature-overrides) (`FK_superadmin_tenant_feature_overrides_library`), [support_access_grants](#master-support-access-grants) (`FK_support_access_grant_library_id`), [tenant_database_registries](#master-tenant-database-registries) (`FK_tenant_database_registries_libraries_library_id`), [tenant_provisioning_attempts](#master-tenant-provisioning-attempts) (`FK_tenant_provisioning_attempts_libraries_library_id`), [user_invitations](#master-user-invitations) (`FK_user_invitations_libraries_library_id`).

**Indexes**

```sql
CREATE INDEX "IDX_libraries_active_status_created" ON public.libraries USING btree (status, created_at) WHERE (deleted_at IS NULL);
CREATE INDEX "IDX_libraries_city_active" ON public.libraries USING btree (city) WHERE (deleted_at IS NULL);
CREATE INDEX "IDX_libraries_created_at" ON public.libraries USING btree (created_at);
CREATE INDEX "IDX_libraries_status" ON public.libraries USING btree (status);
CREATE UNIQUE INDEX "PK_libraries" ON public.libraries USING btree (id);
CREATE UNIQUE INDEX "UQ_libraries_code" ON public.libraries USING btree (code);
```

<a id="master-manager-admission-groups"></a>

### Master · public.manager_admission_groups

**16 columns** · 3 named constraints excluding NOT NULL · 2 indexes · 0 application triggers.

Entity: `ManagerMembersGroupAdmissionGroupEntity` in `backend/src/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-repositories/manager-members-group-admission-group.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-migrations/1796600000026-ManagerMembersGroupAdmission-CreateTable.ts`.

Repository locations with an explicit SQL reference: `backend-manager/manager-modules/manager-members/members-group-admission`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | `gen_random_uuid()` |
| 2 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `library_id` | `uuid` | yes | — |
| 6 | `branch_id` | `uuid` | yes | — |
| 7 | `group_name` | `character varying(160)` | yes | — |
| 8 | `organization_name` | `character varying(160)` | no | — |
| 9 | `coordinator_name` | `character varying(120)` | yes | — |
| 10 | `coordinator_phone` | `character varying(32)` | yes | — |
| 11 | `plan_id` | `uuid` | no | — |
| 12 | `member_count` | `integer` | yes | `1` |
| 13 | `discount_minor` | `bigint` | yes | `'0'::bigint` |
| 14 | `total_fee_minor` | `bigint` | yes | `'0'::bigint` |
| 15 | `currency` | `character varying(3)` | yes | `'INR'::character varying` |
| 16 | `status` | `manager_admission_groups_status_enum` | yes | `'COMPLETED'::manager_admission_groups_status_enum` |

**Constraints**

- `CHK_mgr_grp_adm_cnt_pos` — `CHECK (member_count >= 1)`
- `CHK_mgr_grp_adm_fee_nonneg` — `CHECK (total_fee_minor >= 0 AND discount_minor >= 0)`
- `PK_13880a9cf57231442603f820ee4` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_mgr_grp_adm_gym_br_st" ON public.manager_admission_groups USING btree (library_id, branch_id, status);
CREATE UNIQUE INDEX "PK_13880a9cf57231442603f820ee4" ON public.manager_admission_groups USING btree (id);
```

<a id="master-manager-alumni-records"></a>

### Master · public.manager_alumni_records

**16 columns** · 3 named constraints excluding NOT NULL · 3 indexes · 0 application triggers.

Entity: `ManagerMembersAlumniRecordEntity` in `backend/src/backend-manager/manager-modules/manager-members/members-alumni/alumni-repositories/manager-members-alumni-record.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-manager/manager-modules/manager-members/members-alumni/alumni-migrations/1796600000025-ManagerMembersAlumni-CreateTable.ts`.

Repository locations with an explicit SQL reference: `backend-manager/manager-modules/manager-members/members-alumni`, `backend-manager/manager-modules/manager-members/members-directory`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | `gen_random_uuid()` |
| 2 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `library_id` | `uuid` | yes | — |
| 6 | `branch_id` | `uuid` | yes | — |
| 7 | `member_id` | `uuid` | yes | — |
| 8 | `left_date` | `date` | yes | — |
| 9 | `duration_label` | `character varying(64)` | no | — |
| 10 | `exam_name` | `character varying(120)` | no | — |
| 11 | `designation` | `character varying(160)` | no | — |
| 12 | `testimonial` | `text` | no | — |
| 13 | `current_status` | `manager_alumni_records_current_status_enum` | yes | `'OTHER'::manager_alumni_records_current_status_enum` |
| 14 | `deposit_settlement_status` | `manager_alumni_records_deposit_settlement_status_enum` | yes | `'NONE'::manager_alumni_records_deposit_settlement_status_enum` |
| 15 | `deposit_amount_minor` | `bigint` | yes | `'0'::bigint` |
| 16 | `currency` | `character varying(3)` | yes | `'INR'::character varying` |

**Constraints**

- `CHK_mgr_alumni_dep_nonneg` — `CHECK (deposit_amount_minor >= 0)`
- `PK_c1b14f637b8b633dfc1f5d869bc` — `PRIMARY KEY (id)`
- `UQ_mgr_alumni_gym_member` — `UNIQUE (library_id, member_id)`

**Indexes**

```sql
CREATE INDEX "IDX_mgr_alumni_gym_br_status" ON public.manager_alumni_records USING btree (library_id, branch_id, current_status);
CREATE UNIQUE INDEX "PK_c1b14f637b8b633dfc1f5d869bc" ON public.manager_alumni_records USING btree (id);
CREATE UNIQUE INDEX "UQ_mgr_alumni_gym_member" ON public.manager_alumni_records USING btree (library_id, member_id);
```

<a id="master-manager-asset-maintenance-logs"></a>

### Master · public.manager_asset_maintenance_logs

**16 columns** · 2 named constraints excluding NOT NULL · 3 indexes · 0 application triggers.

Entity: `ManagerAssetsMaintenanceLogEntity` in `backend/src/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-repositories/manager-assets-maintenance-log.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-migrations/1796600000001-ManagerAssetsMaintenance-CreateTable.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-assets/assets-register`, `backend-manager/manager-modules/manager-assets/assets-maintenance`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | `gen_random_uuid()` |
| 2 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `library_id` | `uuid` | yes | — |
| 6 | `branch_id` | `uuid` | yes | — |
| 7 | `asset_id` | `uuid` | yes | — |
| 8 | `expense_id` | `uuid` | no | — |
| 9 | `issue` | `character varying(255)` | yes | — |
| 10 | `reported_date` | `date` | yes | — |
| 11 | `scheduled_date` | `date` | no | — |
| 12 | `completed_date` | `date` | no | — |
| 13 | `vendor_name` | `character varying(160)` | no | — |
| 14 | `cost_minor` | `bigint` | yes | `'0'::bigint` |
| 15 | `currency` | `character varying(3)` | yes | `'INR'::character varying` |
| 16 | `status` | `manager_asset_maintenance_logs_status_enum` | yes | `'PENDING'::manager_asset_maintenance_logs_status_enum` |

**Constraints**

- `CHK_mgr_ast_mnt_cost_nn` — `CHECK (cost_minor >= 0)`
- `PK_c3bce851d3256d1e6a8c7143321` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_mgr_ast_mnt_asset" ON public.manager_asset_maintenance_logs USING btree (library_id, asset_id);
CREATE INDEX "IDX_mgr_ast_mnt_gym_br_st" ON public.manager_asset_maintenance_logs USING btree (library_id, branch_id, status);
CREATE UNIQUE INDEX "PK_c3bce851d3256d1e6a8c7143321" ON public.manager_asset_maintenance_logs USING btree (id);
```

<a id="master-manager-fines"></a>

### Master · public.manager_fines

**17 columns** · 2 named constraints excluding NOT NULL · 3 indexes · 0 application triggers.

Entity: `ManagerFinanceFinesPaymentsFineEntity` in `backend/src/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-repositories/manager-finance-fines-payments-fine.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-migrations/1796600000021-ManagerFinanceFinesPayments-CreateTable.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-finance/finance-payments`, `backend-manager/manager-modules/manager-attendance/attendance-daily`, `backend-manager/manager-modules/manager-finance/finance-fines-payments`, `backend-manager/manager-modules/manager-lockers/lockers-management`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | `gen_random_uuid()` |
| 2 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `library_id` | `uuid` | yes | — |
| 6 | `branch_id` | `uuid` | yes | — |
| 7 | `member_id` | `uuid` | yes | — |
| 8 | `payment_id` | `uuid` | no | — |
| 9 | `fine_type` | `manager_fines_fine_type_enum` | yes | `'LATE_FEE'::manager_fines_fine_type_enum` |
| 10 | `amount_minor` | `bigint` | yes | — |
| 11 | `waived_minor` | `bigint` | yes | `'0'::bigint` |
| 12 | `currency` | `character varying(3)` | yes | `'INR'::character varying` |
| 13 | `days_overdue` | `integer` | yes | `0` |
| 14 | `due_date` | `date` | yes | — |
| 15 | `waive_reason` | `character varying(255)` | no | — |
| 16 | `status` | `manager_fines_status_enum` | yes | `'PENDING'::manager_fines_status_enum` |
| 17 | `paid_at` | `timestamp with time zone` | no | — |

**Constraints**

- `CHK_mgr_fines_amt_nonneg` — `CHECK (amount_minor >= 0 AND waived_minor >= 0)`
- `PK_7180ed02e0c61f63447e910afe1` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_mgr_fines_gym_br_status" ON public.manager_fines USING btree (library_id, branch_id, status);
CREATE INDEX "IDX_mgr_fines_member" ON public.manager_fines USING btree (library_id, member_id);
CREATE UNIQUE INDEX "PK_7180ed02e0c61f63447e910afe1" ON public.manager_fines USING btree (id);
```

<a id="master-manager-idempotency-keys"></a>

### Master · public.manager_idempotency_keys

**10 columns** · 1 named constraints excluding NOT NULL · 2 indexes · 0 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

Registered migration source mentioning table creation: `backend/src/backend-manager/manager-core/manager-migrations/1796600000029-ManagerCoreIdempotency-CreateTable.ts`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `cache_key` | `text` | yes | — |
| 2 | `actor_id` | `text` | yes | — |
| 3 | `library_id` | `text` | yes | — |
| 4 | `branch_id` | `text` | no | — |
| 5 | `endpoint` | `text` | yes | — |
| 6 | `idempotency_key` | `text` | yes | — |
| 7 | `payload_hash` | `text` | yes | — |
| 8 | `response_body` | `jsonb` | yes | — |
| 9 | `expires_at` | `timestamp with time zone` | yes | — |
| 10 | `created_at` | `timestamp with time zone` | yes | `now()` |

**Constraints**

- `manager_idempotency_keys_pkey` — `PRIMARY KEY (cache_key)`

**Indexes**

```sql
CREATE INDEX "IDX_mgr_idem_expires_at" ON public.manager_idempotency_keys USING btree (expires_at);
CREATE UNIQUE INDEX manager_idempotency_keys_pkey ON public.manager_idempotency_keys USING btree (cache_key);
```

<a id="master-manager-member-attendances"></a>

### Master · public.manager_member_attendances

**21 columns** · 3 named constraints excluding NOT NULL · 4 indexes · 0 application triggers.

Entity: `ManagerAttendanceDailyRecordEntity` in `backend/src/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-repositories/manager-attendance-daily-record.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-migrations/1796600000020-ManagerAttendanceDaily-CreateTable.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-members/members-directory`, `backend-manager/manager-modules/manager-attendance/attendance-absentee-report`, `backend-manager/manager-modules/manager-attendance/attendance-daily`, `backend-manager/manager-modules/manager-attendance/attendance-monthly-history`, `backend-manager/manager-modules/manager-attendance/attendance-qr-scanner`, `backend-manager/manager-modules/manager-dashboard/dashboard-overview`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | `gen_random_uuid()` |
| 2 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `library_id` | `uuid` | yes | — |
| 6 | `branch_id` | `uuid` | yes | — |
| 7 | `member_id` | `uuid` | yes | — |
| 8 | `shift_id` | `uuid` | no | — |
| 9 | `seat_id` | `uuid` | no | — |
| 10 | `attendance_date` | `date` | yes | — |
| 11 | `status` | `manager_member_attendances_status_enum` | yes | `'PRESENT'::manager_member_attendances_status_enum` |
| 12 | `in_time` | `character varying(16)` | no | — |
| 13 | `out_time` | `character varying(16)` | no | — |
| 14 | `check_in_method` | `manager_member_attendances_check_in_method_enum` | yes | `'MANUAL'::manager_member_attendances_check_in_method_enum` |
| 15 | `is_overstay` | `boolean` | yes | `false` |
| 16 | `overstay_minutes` | `integer` | yes | `0` |
| 17 | `parent_notified` | `boolean` | yes | `false` |
| 18 | `excused` | `boolean` | yes | `false` |
| 19 | `leave_reason` | `character varying(255)` | no | — |
| 20 | `leave_duration` | `character varying(64)` | no | — |
| 21 | `expected_return_date` | `date` | no | — |

**Constraints**

- `CHK_mgr_mem_att_overstay_nn` — `CHECK (overstay_minutes >= 0)`
- `PK_4cc3b29e5ccd4b1ba822cf05d88` — `PRIMARY KEY (id)`
- `UQ_mgr_mem_att_member_date` — `UNIQUE (library_id, member_id, attendance_date)`

**Indexes**

```sql
CREATE INDEX "IDX_mgr_mem_att_gym_br_date" ON public.manager_member_attendances USING btree (library_id, branch_id, attendance_date);
CREATE INDEX "IDX_mgr_mem_att_status" ON public.manager_member_attendances USING btree (library_id, branch_id, status);
CREATE UNIQUE INDEX "PK_4cc3b29e5ccd4b1ba822cf05d88" ON public.manager_member_attendances USING btree (id);
CREATE UNIQUE INDEX "UQ_mgr_mem_att_member_date" ON public.manager_member_attendances USING btree (library_id, member_id, attendance_date);
```

<a id="master-manager-member-id-cards"></a>

### Master · public.manager_member_id_cards

**14 columns** · 3 named constraints excluding NOT NULL · 3 indexes · 0 application triggers.

Entity: `ManagerMembersIdCardGeneratorCardEntity` in `backend/src/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-repositories/manager-members-id-card-generator-card.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-migrations/1796600000027-ManagerMembersIdCardGenerator-CreateTable.ts`.

Repository locations with an explicit SQL reference: `backend-manager/manager-modules/manager-members/members-id-card-generator`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | `gen_random_uuid()` |
| 2 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `library_id` | `uuid` | yes | — |
| 6 | `branch_id` | `uuid` | yes | — |
| 7 | `member_id` | `uuid` | yes | — |
| 8 | `card_number` | `character varying(40)` | yes | — |
| 9 | `qr_payload` | `character varying(255)` | yes | — |
| 10 | `template_code` | `character varying(40)` | yes | `'STANDARD'::character varying` |
| 11 | `issued_date` | `date` | yes | — |
| 12 | `expiry_date` | `date` | no | — |
| 13 | `print_count` | `integer` | yes | `1` |
| 14 | `status` | `manager_member_id_cards_status_enum` | yes | `'ACTIVE'::manager_member_id_cards_status_enum` |

**Constraints**

- `CHK_mgr_id_card_print_nonneg` — `CHECK (print_count >= 0)`
- `PK_7b2f3168c088aa0e60f94a5e3fc` — `PRIMARY KEY (id)`
- `UQ_mgr_id_card_gym_num` — `UNIQUE (library_id, card_number)`

**Indexes**

```sql
CREATE INDEX "IDX_mgr_id_card_member" ON public.manager_member_id_cards USING btree (library_id, member_id);
CREATE UNIQUE INDEX "PK_7b2f3168c088aa0e60f94a5e3fc" ON public.manager_member_id_cards USING btree (id);
CREATE UNIQUE INDEX "UQ_mgr_id_card_gym_num" ON public.manager_member_id_cards USING btree (library_id, card_number);
```

<a id="master-manager-member-subscriptions"></a>

### Master · public.manager_member_subscriptions

**18 columns** · 2 named constraints excluding NOT NULL · 3 indexes · 0 application triggers.

Entity: `ManagerFinanceSubscriptionsSubscriptionEntity` in `backend/src/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-repositories/manager-finance-subscriptions-subscription.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-migrations/1796600000023-ManagerFinanceSubscriptions-CreateTable.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-finance/finance-auto-suspend`, `backend-admin/admin-modules/admin-finance/finance-payments`, `backend-admin/admin-modules/admin-members/members-directory`, `backend-manager/manager-modules/manager-finance/finance-auto-suspend`, `backend-manager/manager-modules/manager-finance/finance-collect-fee`, `backend-manager/manager-modules/manager-finance/finance-renewals`, `backend-manager/manager-modules/manager-finance/finance-subscriptions`, `backend-manager/manager-modules/manager-members/members-alumni`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | `gen_random_uuid()` |
| 2 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `library_id` | `uuid` | yes | — |
| 6 | `branch_id` | `uuid` | yes | — |
| 7 | `member_id` | `uuid` | yes | — |
| 8 | `plan_id` | `uuid` | no | — |
| 9 | `shift_id` | `uuid` | no | — |
| 10 | `start_date` | `date` | yes | — |
| 11 | `end_date` | `date` | yes | — |
| 12 | `base_amount_minor` | `bigint` | yes | — |
| 13 | `discount_minor` | `bigint` | yes | `'0'::bigint` |
| 14 | `total_amount_minor` | `bigint` | yes | — |
| 15 | `paid_amount_minor` | `bigint` | yes | `'0'::bigint` |
| 16 | `due_amount_minor` | `bigint` | yes | `'0'::bigint` |
| 17 | `currency` | `character varying(3)` | yes | `'INR'::character varying` |
| 18 | `status` | `manager_member_subscriptions_status_enum` | yes | `'ACTIVE'::manager_member_subscriptions_status_enum` |

**Constraints**

- `CHK_mgr_sub_amts_nonneg` — `CHECK (base_amount_minor >= 0 AND discount_minor >= 0 AND total_amount_minor >= 0 AND paid_amount_minor >= 0 AND due_amount_minor >= 0)`
- `PK_1e4df80a3177c7be86eae2f4bb8` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_mgr_sub_gym_br_status" ON public.manager_member_subscriptions USING btree (library_id, branch_id, status);
CREATE INDEX "IDX_mgr_sub_member" ON public.manager_member_subscriptions USING btree (library_id, member_id);
CREATE UNIQUE INDEX "PK_1e4df80a3177c7be86eae2f4bb8" ON public.manager_member_subscriptions USING btree (id);
```

<a id="master-manager-member-trust-scores"></a>

### Master · public.manager_member_trust_scores

**12 columns** · 3 named constraints excluding NOT NULL · 3 indexes · 0 application triggers.

Entity: `ManagerFinanceTrustScoresScoreEntity` in `backend/src/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-repositories/manager-finance-trust-scores-score.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-migrations/1796600000024-ManagerFinanceTrustScores-CreateTable.ts`.

Repository locations with an explicit SQL reference: `backend-manager/manager-modules/manager-finance/finance-trust-scores`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | `gen_random_uuid()` |
| 2 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `library_id` | `uuid` | yes | — |
| 6 | `branch_id` | `uuid` | yes | — |
| 7 | `member_id` | `uuid` | yes | — |
| 8 | `trust_score` | `integer` | yes | `100` |
| 9 | `total_promises` | `integer` | yes | `0` |
| 10 | `times_changed` | `integer` | yes | `0` |
| 11 | `fulfilled_count` | `integer` | yes | `0` |
| 12 | `badge` | `manager_member_trust_scores_badge_enum` | yes | `'RELIABLE'::manager_member_trust_scores_badge_enum` |

**Constraints**

- `CHK_mgr_trust_score_rng` — `CHECK (trust_score >= 0 AND trust_score <= 100)`
- `PK_7991f399be43fbfe1b18200c49d` — `PRIMARY KEY (id)`
- `UQ_mgr_trust_gym_member` — `UNIQUE (library_id, member_id)`

**Indexes**

```sql
CREATE INDEX "IDX_mgr_trust_gym_br_badge" ON public.manager_member_trust_scores USING btree (library_id, branch_id, badge);
CREATE UNIQUE INDEX "PK_7991f399be43fbfe1b18200c49d" ON public.manager_member_trust_scores USING btree (id);
CREATE UNIQUE INDEX "UQ_mgr_trust_gym_member" ON public.manager_member_trust_scores USING btree (library_id, member_id);
```

<a id="master-manager-payment-promises"></a>

### Master · public.manager_payment_promises

**14 columns** · 2 named constraints excluding NOT NULL · 3 indexes · 0 application triggers.

Entity: `ManagerFinancePaymentPromisesPromiseEntity` in `backend/src/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-repositories/manager-finance-payment-promises-promise.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-migrations/1796600000022-ManagerFinancePaymentPromises-CreateTable.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-finance/finance-auto-suspend`, `backend-manager/manager-modules/manager-finance/finance-payment-promises`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | `gen_random_uuid()` |
| 2 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `library_id` | `uuid` | yes | — |
| 6 | `branch_id` | `uuid` | yes | — |
| 7 | `member_id` | `uuid` | yes | — |
| 8 | `promised_amount_minor` | `bigint` | yes | — |
| 9 | `currency` | `character varying(3)` | yes | `'INR'::character varying` |
| 10 | `expected_date` | `date` | yes | — |
| 11 | `times_changed` | `integer` | yes | `0` |
| 12 | `status` | `manager_payment_promises_status_enum` | yes | `'PENDING'::manager_payment_promises_status_enum` |
| 13 | `fulfilled_date` | `date` | no | — |
| 14 | `notes` | `character varying(255)` | no | — |

**Constraints**

- `CHK_mgr_ptp_amt_pos` — `CHECK (promised_amount_minor > 0 AND times_changed >= 0)`
- `PK_9c1b5b2d92c2296a016acc88cec` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_mgr_ptp_gym_br_status" ON public.manager_payment_promises USING btree (library_id, branch_id, status);
CREATE INDEX "IDX_mgr_ptp_member" ON public.manager_payment_promises USING btree (library_id, member_id);
CREATE UNIQUE INDEX "PK_9c1b5b2d92c2296a016acc88cec" ON public.manager_payment_promises USING btree (id);
```

<a id="master-manager-seat-allocation-history"></a>

### Master · public.manager_seat_allocation_history

**16 columns** · 2 named constraints excluding NOT NULL · 3 indexes · 0 application triggers.

Entity: `ManagerSeatsHistoryRecordEntity` in `backend/src/backend-manager/manager-modules/manager-seats/seats-history/history-repositories/manager-seats-history-record.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-manager/manager-modules/manager-seats/seats-history/history-migrations/1796600000028-ManagerSeatsHistory-CreateTable.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report`, `backend-admin/admin-modules/admin-finance/finance-auto-suspend`, `backend-admin/admin-modules/admin-members/members-blacklist`, `backend-manager/manager-modules/manager-finance/finance-auto-suspend`, `backend-manager/manager-modules/manager-members/members-alumni`, `backend-manager/manager-modules/manager-seats/seats-history`, `backend-manager/manager-modules/manager-seats/seats-matrix`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | `gen_random_uuid()` |
| 2 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `library_id` | `uuid` | yes | — |
| 6 | `branch_id` | `uuid` | yes | — |
| 7 | `seat_id` | `uuid` | yes | — |
| 8 | `member_id` | `uuid` | yes | — |
| 9 | `shift_id` | `uuid` | no | — |
| 10 | `locker_id` | `uuid` | no | — |
| 11 | `custom_slots` | `character varying(80)` | no | — |
| 12 | `occupied_from` | `date` | yes | — |
| 13 | `occupied_till` | `date` | no | — |
| 14 | `duration_days` | `integer` | yes | `0` |
| 15 | `reason` | `character varying(120)` | yes | `'Admission'::character varying` |
| 16 | `status` | `manager_seat_allocation_history_status_enum` | yes | `'ACTIVE'::manager_seat_allocation_history_status_enum` |

**Constraints**

- `CHK_mgr_seat_hist_dur_nonneg` — `CHECK (duration_days >= 0)`
- `PK_91d9714ff2a4fc14270d8cb08d4` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_mgr_seat_hist_gym_br_seat" ON public.manager_seat_allocation_history USING btree (library_id, branch_id, seat_id);
CREATE INDEX "IDX_mgr_seat_hist_member" ON public.manager_seat_allocation_history USING btree (library_id, member_id);
CREATE UNIQUE INDEX "PK_91d9714ff2a4fc14270d8cb08d4" ON public.manager_seat_allocation_history USING btree (id);
```

<a id="master-migrations"></a>

### Master · public.migrations

**3 columns** · 1 named constraints excluding NOT NULL · 1 indexes · 0 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `integer` | yes | `nextval('migrations_id_seq'::regclass)` |
| 2 | `timestamp` | `bigint` | yes | — |
| 3 | `name` | `character varying` | yes | — |

**Constraints**

- `PK_migrations` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE UNIQUE INDEX "PK_migrations" ON public.migrations USING btree (id);
```

<a id="master-outbox-events"></a>

### Master · public.outbox_events

**12 columns** · 4 named constraints excluding NOT NULL · 5 indexes · 0 application triggers.

Entity: `CoreOutboxEventsEntity` in `backend/src/core/event-infrastructure/repositories/core-outbox-events.entity.ts`.

Registered migration source mentioning table creation: `backend/src/core/event-infrastructure/migrations/master/1796474027905-CoreEventInfrastructure-CreateEventsAndOutbox.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-accounting/accounting-daily-settlement`, `backend-admin/admin-modules/admin-accounting/accounting-expenses`, `backend-admin/admin-modules/admin-assets/assets-register`, `backend-admin/admin-modules/admin-communication/communication-complaints`, `backend-admin/admin-modules/admin-communication/communication-notices`, `backend-admin/admin-modules/admin-communication/communication-notification-center`, `backend-admin/admin-modules/admin-communication/communication-whatsapp-logs`, `backend-admin/admin-modules/admin-communication/communication-whatsapp-templates`, `backend-admin/admin-modules/admin-finance/finance-auto-suspend`, `backend-admin/admin-modules/admin-finance/finance-payments`, `backend-admin/admin-modules/admin-finance/finance-referrals`, `backend-admin/admin-modules/admin-finance/finance-refunds`, `backend-admin/admin-modules/admin-finance/finance-security-deposits`, `backend-admin/admin-modules/admin-lockers/lockers-matrix`, `backend-admin/admin-modules/admin-members/members-blacklist`, `backend-admin/admin-modules/admin-members/members-coupons`, `backend-admin/admin-modules/admin-members/members-directory`, `backend-admin/admin-modules/admin-members/members-enquiries`, `backend-admin/admin-modules/admin-members/members-plans`, `backend-admin/admin-modules/admin-seats/seats-management`, `backend-admin/admin-modules/admin-seats/seats-matrix`, `backend-admin/admin-modules/admin-settings/settings-branches`, `backend-admin/admin-modules/admin-settings/settings-profile`, `backend-admin/admin-modules/admin-settings/settings-security`, `backend-admin/admin-modules/admin-settings/settings-support`, `backend-admin/admin-modules/admin-shifts/shifts-management`, `backend-admin/admin-modules/admin-staff/staff-attendance`, `backend-admin/admin-modules/admin-staff/staff-directory`, `backend-admin/admin-modules/admin-staff/staff-payroll`, `backend-manager/manager-modules/manager-attendance/attendance-staff`, `backend-public-auth/public-auth-modules/auth-account-registration/account-registration`, `backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery`, `backend-public-auth/public-auth-modules/auth-password-reset/password-reset`, `backend-public-auth/public-auth-modules/auth-sign-in/sign-in`, `backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports`, `backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports`, `backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports`, `backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview`, `backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention`, `backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations`, `backend-superadmin/superadmin-modules/superadmin-data/data-export-management`, `backend-superadmin/superadmin-modules/superadmin-data/data-import-migration`, `backend-superadmin/superadmin-modules/superadmin-data/data-overview`, `backend-superadmin/superadmin-modules/superadmin-data/data-restore-operations`, `backend-superadmin/superadmin-modules/superadmin-features/features-overview`, `backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview`, `backend-superadmin/superadmin-modules/superadmin-support/support-tickets`, `backend-superadmin/superadmin-modules/superadmin-system/system-health-overview`, `core/event-infrastructure`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `event_id` | `uuid` | yes | — |
| 3 | `event_type` | `text` | yes | — |
| 4 | `aggregate_id` | `uuid` | yes | — |
| 5 | `payload` | `jsonb` | yes | — |
| 6 | `schema_version` | `integer` | yes | — |
| 7 | `available_at` | `timestamp with time zone` | yes | — |
| 8 | `published_at` | `timestamp with time zone` | no | — |
| 9 | `attempt_count` | `integer` | yes | — |
| 10 | `status` | `text` | yes | — |
| 11 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 12 | `updated_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |

**Constraints**

- `CHK_outbox_events_rule_1` — `CHECK (attempt_count >= 0)`
- `CHK_outbox_events_rule_2` — `CHECK (schema_version > 0)`
- `PK_outbox_events` — `PRIMARY KEY (id)`
- `UQ_outbox_events_event_id` — `UNIQUE (event_id)`

**Indexes**

```sql
CREATE INDEX "IDX_outbox_events_created_at" ON public.outbox_events USING btree (created_at);
CREATE INDEX "IDX_outbox_events_status" ON public.outbox_events USING btree (status);
CREATE INDEX "IDX_outbox_events_status_available" ON public.outbox_events USING btree (status, available_at);
CREATE UNIQUE INDEX "PK_outbox_events" ON public.outbox_events USING btree (id);
CREATE UNIQUE INDEX "UQ_outbox_events_event_id" ON public.outbox_events USING btree (event_id);
```

<a id="master-password-reset-otps"></a>

### Master · public.password_reset_otps

**13 columns** · 2 named constraints excluding NOT NULL · 3 indexes · 0 application triggers.

Entity: `PublicAuthPasswordResetOtpEntity` in `backend/src/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-repositories/public-auth-password-reset-otp.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-migrations/1796600000002-PublicAuthPasswordRecovery-CreateOtpsTable.ts`.

Repository locations with an explicit SQL reference: `backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery`, `backend-public-auth/public-auth-modules/auth-password-reset/password-reset`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `user_id` | `uuid` | yes | — |
| 3 | `identity_channel` | `character varying(32)` | yes | — |
| 4 | `otp_digest` | `character varying(255)` | yes | — |
| 5 | `attempt_count` | `integer` | yes | `0` |
| 6 | `max_attempts` | `integer` | yes | `5` |
| 7 | `expires_at` | `timestamp with time zone` | yes | — |
| 8 | `idempotency_key_digest` | `character varying(255)` | no | — |
| 9 | `consumed_at` | `timestamp with time zone` | no | — |
| 10 | `revoked_at` | `timestamp with time zone` | no | — |
| 11 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 12 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 13 | `deleted_at` | `timestamp with time zone` | no | — |

**Constraints**

- `password_reset_otps_user_id_fkey` — `FOREIGN KEY (user_id) REFERENCES users(id)`
- `password_reset_otps_pkey` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_password_reset_otps_active_digest" ON public.password_reset_otps USING btree (otp_digest) WHERE ((consumed_at IS NULL) AND (revoked_at IS NULL));
CREATE INDEX "IDX_password_reset_otps_user_id" ON public.password_reset_otps USING btree (user_id);
CREATE UNIQUE INDEX password_reset_otps_pkey ON public.password_reset_otps USING btree (id);
```

<a id="master-permission-role-assignments"></a>

### Master · public.permission_role_assignments

**6 columns** · 4 named constraints excluding NOT NULL · 5 indexes · 0 application triggers.

Entity: `CorePermissionRoleAssignmentsEntity` in `backend/src/core/authorization/repositories/core-permission-role-assignments.entity.ts`.

Registered migration source mentioning table creation: `backend/src/core/authorization/migrations/master/1796474027886-CoreAuthorization-CreateRolePermissionAssignments.ts`.

Repository locations with an explicit SQL reference: `backend-public-auth/public-auth-modules/auth-sign-in/sign-in`, `core/authorization`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `role_id` | `uuid` | yes | — |
| 3 | `permission_id` | `uuid` | yes | — |
| 4 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 5 | `updated_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 6 | `deleted_at` | `timestamp with time zone` | no | — |

**Constraints**

- `FK_permission_role_assignments_permissions_permission_id` — `FOREIGN KEY (permission_id) REFERENCES permissions(id) ON DELETE RESTRICT`
- `FK_permission_role_assignments_roles_role_id` — `FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE RESTRICT`
- `PK_permission_role_assignments` — `PRIMARY KEY (id)`
- `UQ_permission_role_assignments_role_id_permission_id` — `UNIQUE (role_id, permission_id)`

**Indexes**

```sql
CREATE INDEX "IDX_permission_role_assignments_created_at" ON public.permission_role_assignments USING btree (created_at);
CREATE INDEX "IDX_permission_role_assignments_permission_id" ON public.permission_role_assignments USING btree (permission_id);
CREATE INDEX "IDX_permission_role_assignments_role_id" ON public.permission_role_assignments USING btree (role_id);
CREATE UNIQUE INDEX "PK_permission_role_assignments" ON public.permission_role_assignments USING btree (id);
CREATE UNIQUE INDEX "UQ_permission_role_assignments_role_id_permission_id" ON public.permission_role_assignments USING btree (role_id, permission_id);
```

<a id="master-permissions"></a>

### Master · public.permissions

**8 columns** · 2 named constraints excluding NOT NULL · 3 indexes · 0 application triggers.

Entity: `CorePermissionsEntity` in `backend/src/core/authorization/repositories/core-permissions.entity.ts`.

Registered migration source mentioning table creation: `backend/src/core/authorization/migrations/master/1796474027886-CoreAuthorization-CreateRolePermissionAssignments.ts`.

Repository locations with an explicit SQL reference: `backend-public-auth/public-auth-modules/auth-sign-in/sign-in`, `core/authorization`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `permission_key` | `text` | yes | — |
| 3 | `module_key` | `text` | yes | — |
| 4 | `action_key` | `text` | yes | — |
| 5 | `description` | `text` | no | — |
| 6 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 7 | `updated_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 8 | `deleted_at` | `timestamp with time zone` | no | — |

**Constraints**

- `PK_permissions` — `PRIMARY KEY (id)`
- `UQ_permissions_permission_key` — `UNIQUE (permission_key)`

**Referenced by** [permission_role_assignments](#master-permission-role-assignments) (`FK_permission_role_assignments_permissions_permission_id`).

**Indexes**

```sql
CREATE INDEX "IDX_permissions_created_at" ON public.permissions USING btree (created_at);
CREATE UNIQUE INDEX "PK_permissions" ON public.permissions USING btree (id);
CREATE UNIQUE INDEX "UQ_permissions_permission_key" ON public.permissions USING btree (permission_key);
```

<a id="master-public-auth-registrations"></a>

### Master · public.public_auth_registrations

**13 columns** · 3 named constraints excluding NOT NULL · 5 indexes · 0 application triggers.

Entity: `PublicAuthRegistrationEntity` in `backend/src/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-repositories/public-auth-registration.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-migrations/1796600000001-PublicAuthAccountRegistration-CreateTable.ts`.

Repository locations with an explicit SQL reference: `backend-public-auth/public-auth-modules/auth-account-registration/account-registration`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `owner_name` | `character varying(120)` | yes | — |
| 3 | `library_name` | `character varying(160)` | yes | — |
| 4 | `email` | `character varying(255)` | yes | — |
| 5 | `phone` | `character varying(32)` | yes | — |
| 6 | `status` | `character varying(40)` | yes | `'PENDING_WIZARD'::character varying` |
| 7 | `idempotency_key` | `character varying(128)` | yes | — |
| 8 | `user_id` | `uuid` | yes | — |
| 9 | `library_id` | `uuid` | no | — |
| 10 | `revision` | `integer` | yes | `0` |
| 11 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 12 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 13 | `deleted_at` | `timestamp with time zone` | no | — |

**Constraints**

- `public_auth_registrations_user_id_fkey` — `FOREIGN KEY (user_id) REFERENCES users(id)`
- `public_auth_registrations_pkey` — `PRIMARY KEY (id)`
- `public_auth_registrations_idempotency_key_key` — `UNIQUE (idempotency_key)`

**Indexes**

```sql
CREATE INDEX "IDX_public_auth_registrations_email" ON public.public_auth_registrations USING btree (email);
CREATE INDEX "IDX_public_auth_registrations_library_id" ON public.public_auth_registrations USING btree (library_id);
CREATE INDEX "IDX_public_auth_registrations_user_id" ON public.public_auth_registrations USING btree (user_id);
CREATE UNIQUE INDEX public_auth_registrations_idempotency_key_key ON public.public_auth_registrations USING btree (idempotency_key);
CREATE UNIQUE INDEX public_auth_registrations_pkey ON public.public_auth_registrations USING btree (id);
```

<a id="master-role-user-assignments"></a>

### Master · public.role_user_assignments

**9 columns** · 5 named constraints excluding NOT NULL · 10 indexes · 0 application triggers.

Entity: `CoreRoleUserAssignmentsEntity` in `backend/src/core/authorization/repositories/core-role-user-assignments.entity.ts`.

Registered migration source mentioning table creation: `backend/src/core/authorization/migrations/master/1796474027886-CoreAuthorization-CreateRolePermissionAssignments.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-settings/settings-security`, `backend-admin/admin-modules/admin-staff/staff-directory`, `backend-manager/manager-modules/manager-settings/settings-security`, `backend-public-auth/public-auth-modules/auth-account-registration/account-registration`, `backend-public-auth/public-auth-modules/auth-sign-in/sign-in`, `backend-superadmin/superadmin-modules/superadmin-branches/branches-overview`, `backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview`, `backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview`, `backend-superadmin/superadmin-modules/superadmin-users/users-directory`, `core/authorization`, `core/identity`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `role_id` | `uuid` | yes | — |
| 3 | `user_id` | `uuid` | yes | — |
| 4 | `library_id` | `uuid` | no | — |
| 5 | `branch_ref_id` | `uuid` | no | — |
| 6 | `expires_at` | `timestamp with time zone` | no | — |
| 7 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 8 | `updated_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 9 | `deleted_at` | `timestamp with time zone` | no | — |

**Constraints**

- `CHK_role_user_assignments_rule_1` — `CHECK (branch_ref_id IS NULL OR library_id IS NOT NULL)`
- `FK_role_user_assignments_libraries_library_id` — `FOREIGN KEY (library_id) REFERENCES libraries(id) ON DELETE RESTRICT`
- `FK_role_user_assignments_roles_role_id` — `FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE RESTRICT`
- `FK_role_user_assignments_users_user_id` — `FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT`
- `PK_role_user_assignments` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_role_user_assignments_branch_ref_id" ON public.role_user_assignments USING btree (branch_ref_id);
CREATE INDEX "IDX_role_user_assignments_created_at" ON public.role_user_assignments USING btree (created_at);
CREATE INDEX "IDX_role_user_assignments_expires_at" ON public.role_user_assignments USING btree (expires_at);
CREATE INDEX "IDX_role_user_assignments_library_id" ON public.role_user_assignments USING btree (library_id);
CREATE INDEX "IDX_role_user_assignments_role_id" ON public.role_user_assignments USING btree (role_id);
CREATE INDEX "IDX_role_user_assignments_user_id" ON public.role_user_assignments USING btree (user_id);
CREATE UNIQUE INDEX "PK_role_user_assignments" ON public.role_user_assignments USING btree (id);
CREATE UNIQUE INDEX "UQ_role_user_assignments_branch_live" ON public.role_user_assignments USING btree (role_id, user_id, library_id, branch_ref_id) WHERE ((deleted_at IS NULL) AND (library_id IS NOT NULL) AND (branch_ref_id IS NOT NULL));
CREATE UNIQUE INDEX "UQ_role_user_assignments_library_live" ON public.role_user_assignments USING btree (role_id, user_id, library_id) WHERE ((deleted_at IS NULL) AND (library_id IS NOT NULL) AND (branch_ref_id IS NULL));
CREATE UNIQUE INDEX "UQ_role_user_assignments_platform_live" ON public.role_user_assignments USING btree (role_id, user_id) WHERE ((deleted_at IS NULL) AND (library_id IS NULL) AND (branch_ref_id IS NULL));
```

<a id="master-roles"></a>

### Master · public.roles

**11 columns** · 3 named constraints excluding NOT NULL · 2 indexes · 0 application triggers.

Entity: `CoreRolesEntity` in `backend/src/core/authorization/repositories/core-roles.entity.ts`.

Registered migration source mentioning table creation: `backend/src/core/authorization/migrations/master/1796474027886-CoreAuthorization-CreateRolePermissionAssignments.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-settings/settings-security`, `backend-admin/admin-modules/admin-staff/staff-directory`, `backend-manager/manager-modules/manager-settings/settings-security`, `backend-public-auth/public-auth-modules/auth-account-registration/account-registration`, `backend-public-auth/public-auth-modules/auth-sign-in/sign-in`, `backend-superadmin/superadmin-modules/superadmin-branches/branches-overview`, `backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview`, `backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview`, `core/authorization`, `core/identity`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `name` | `text` | yes | — |
| 3 | `description` | `text` | yes | — |
| 4 | `role_category` | `text` | no | — |
| 5 | `scope` | `text` | no | — |
| 6 | `is_system_role` | `boolean` | no | — |
| 7 | `temporary_expiry_allowed` | `boolean` | no | — |
| 8 | `revision` | `integer` | yes | — |
| 9 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 10 | `updated_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 11 | `deleted_at` | `timestamp with time zone` | no | — |

**Constraints**

- `CHK_roles_rule_1` — `CHECK (revision >= 0)`
- `CHK_roles_rule_2` — `CHECK (length(btrim(name)) > 0)`
- `PK_roles` — `PRIMARY KEY (id)`

**Referenced by** [permission_role_assignments](#master-permission-role-assignments) (`FK_permission_role_assignments_roles_role_id`), [role_user_assignments](#master-role-user-assignments) (`FK_role_user_assignments_roles_role_id`).

**Indexes**

```sql
CREATE INDEX "IDX_roles_created_at" ON public.roles USING btree (created_at);
CREATE UNIQUE INDEX "PK_roles" ON public.roles USING btree (id);
```

<a id="master-superadmin-accounting-ledger-accounts"></a>

### Master · public.superadmin_accounting_ledger_accounts

**9 columns** · 9 named constraints excluding NOT NULL · 4 indexes · 2 application triggers.

Entity: `SuperadminAccountingFinancialLedgerAccountEntity` in `backend/src/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/financial-ledger-repositories/superadmin-accounting-financial-ledger-account.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/financial-ledger-migrations/1796476600001-SuperadminAccountingFinancialLedger-CreatePlatformLedger.ts`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `library_id` | `uuid` | yes | — |
| 6 | `account_code` | `text` | yes | — |
| 7 | `account_type` | `text` | yes | — |
| 8 | `currency` | `character(3)` | yes | — |
| 9 | `status` | `text` | yes | — |

**Constraints**

- `CHK_superadmin_accounting_ledger_accounts_code` — `CHECK (account_code ~ '^[A-Z0-9_.-]{1,64}$'::text)`
- `CHK_superadmin_accounting_ledger_accounts_currency` — `CHECK (currency ~ '^[A-Z]{3}$'::text)`
- `CHK_superadmin_accounting_ledger_accounts_not_deleted` — `CHECK (deleted_at IS NULL)`
- `CHK_superadmin_accounting_ledger_accounts_status` — `CHECK (status = ANY (ARRAY['ACTIVE'::text, 'INACTIVE'::text]))`
- `CHK_superadmin_accounting_ledger_accounts_type` — `CHECK (account_type = ANY (ARRAY['ASSET'::text, 'LIABILITY'::text, 'EQUITY'::text, 'REVENUE'::text, 'EXPENSE'::text]))`
- `FK_sa_ledger_accounts_library` — `FOREIGN KEY (library_id) REFERENCES libraries(id) ON DELETE RESTRICT`
- `PK_superadmin_accounting_ledger_accounts` — `PRIMARY KEY (id)`
- `UQ_superadmin_accounting_ledger_accounts_id_scope` — `UNIQUE (id, library_id, currency)`
- `UQ_superadmin_accounting_ledger_accounts_scope_code` — `UNIQUE (library_id, currency, account_code)`

**Referenced by** [superadmin_accounting_ledger_entries](#master-superadmin-accounting-ledger-entries) (`FK_sa_ledger_entries_account_scope`).

**Indexes**

```sql
CREATE INDEX "IDX_superadmin_accounting_ledger_accounts_gym_status" ON public.superadmin_accounting_ledger_accounts USING btree (library_id, status);
CREATE UNIQUE INDEX "PK_superadmin_accounting_ledger_accounts" ON public.superadmin_accounting_ledger_accounts USING btree (id);
CREATE UNIQUE INDEX "UQ_superadmin_accounting_ledger_accounts_id_scope" ON public.superadmin_accounting_ledger_accounts USING btree (id, library_id, currency);
CREATE UNIQUE INDEX "UQ_superadmin_accounting_ledger_accounts_scope_code" ON public.superadmin_accounting_ledger_accounts USING btree (library_id, currency, account_code);
```

**Triggers**

```sql
CREATE TRIGGER tr_sa_ledger_account_identity BEFORE DELETE OR UPDATE ON superadmin_accounting_ledger_accounts FOR EACH ROW EXECUTE FUNCTION sa_platform_ledger_guard_account();
CREATE TRIGGER tr_sa_ledger_account_truncate BEFORE TRUNCATE ON superadmin_accounting_ledger_accounts FOR EACH STATEMENT EXECUTE FUNCTION sa_platform_ledger_reject_change();
```

<a id="master-superadmin-accounting-ledger-entries"></a>

### Master · public.superadmin_accounting_ledger_entries

**8 columns** · 7 named constraints excluding NOT NULL · 4 indexes · 4 application triggers.

Entity: `SuperadminAccountingFinancialLedgerEntryEntity` in `backend/src/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/financial-ledger-repositories/superadmin-accounting-financial-ledger-entry.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/financial-ledger-migrations/1796476600001-SuperadminAccountingFinancialLedger-CreatePlatformLedger.ts`.

Repository locations with an explicit SQL reference: `backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 3 | `library_id` | `uuid` | yes | — |
| 4 | `journal_id` | `uuid` | yes | — |
| 5 | `account_id` | `uuid` | yes | — |
| 6 | `direction` | `text` | yes | — |
| 7 | `amount_minor_units` | `bigint` | yes | — |
| 8 | `currency` | `character(3)` | yes | — |

**Constraints**

- `CHK_superadmin_accounting_ledger_entries_amount` — `CHECK (amount_minor_units > 0)`
- `CHK_superadmin_accounting_ledger_entries_currency` — `CHECK (currency ~ '^[A-Z]{3}$'::text)`
- `CHK_superadmin_accounting_ledger_entries_direction` — `CHECK (direction = ANY (ARRAY['DEBIT'::text, 'CREDIT'::text]))`
- `FK_sa_ledger_entries_account_scope` — `FOREIGN KEY (account_id, library_id, currency) REFERENCES superadmin_accounting_ledger_accounts(id, library_id, currency) ON DELETE RESTRICT`
- `FK_sa_ledger_entries_journal_scope` — `FOREIGN KEY (journal_id, library_id, currency) REFERENCES superadmin_accounting_ledger_journals(id, library_id, currency) ON DELETE RESTRICT`
- `PK_superadmin_accounting_ledger_entries` — `PRIMARY KEY (id)`
- `ct_sa_ledger_entry_balanced` — `TRIGGER DEFERRABLE INITIALLY DEFERRED`

**Indexes**

```sql
CREATE INDEX "IDX_sa_ledger_entries_gym_created" ON public.superadmin_accounting_ledger_entries USING btree (library_id, created_at);
CREATE INDEX "IDX_superadmin_accounting_ledger_entries_account_scope" ON public.superadmin_accounting_ledger_entries USING btree (account_id, library_id, currency);
CREATE INDEX "IDX_superadmin_accounting_ledger_entries_journal_scope" ON public.superadmin_accounting_ledger_entries USING btree (journal_id, library_id, currency);
CREATE UNIQUE INDEX "PK_superadmin_accounting_ledger_entries" ON public.superadmin_accounting_ledger_entries USING btree (id);
```

**Triggers**

```sql
CREATE CONSTRAINT TRIGGER ct_sa_ledger_entry_balanced AFTER INSERT ON superadmin_accounting_ledger_entries DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION sa_platform_ledger_assert_balanced();
CREATE TRIGGER tr_sa_ledger_entry_guard BEFORE INSERT ON superadmin_accounting_ledger_entries FOR EACH ROW EXECUTE FUNCTION sa_platform_ledger_guard_entry();
CREATE TRIGGER tr_sa_ledger_entry_immutable BEFORE DELETE OR UPDATE ON superadmin_accounting_ledger_entries FOR EACH ROW EXECUTE FUNCTION sa_platform_ledger_reject_change();
CREATE TRIGGER tr_sa_ledger_entry_truncate BEFORE TRUNCATE ON superadmin_accounting_ledger_entries FOR EACH STATEMENT EXECUTE FUNCTION sa_platform_ledger_reject_change();
```

<a id="master-superadmin-accounting-ledger-journals"></a>

### Master · public.superadmin_accounting_ledger_journals

**10 columns** · 12 named constraints excluding NOT NULL · 6 indexes · 4 application triggers.

Entity: `SuperadminAccountingFinancialLedgerJournalEntity` in `backend/src/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/financial-ledger-repositories/superadmin-accounting-financial-ledger-journal.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/financial-ledger-migrations/1796476600001-SuperadminAccountingFinancialLedger-CreatePlatformLedger.ts`.

Repository locations with an explicit SQL reference: `backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 3 | `library_id` | `uuid` | yes | — |
| 4 | `journal_reference` | `text` | yes | — |
| 5 | `currency` | `character(3)` | yes | — |
| 6 | `occurred_at` | `timestamp with time zone` | yes | — |
| 7 | `source_type` | `text` | yes | — |
| 8 | `source_id` | `uuid` | yes | — |
| 9 | `reversal_of_id` | `uuid` | no | — |
| 10 | `posting_txid` | `bigint` | yes | `txid_current()` |

**Constraints**

- `CHK_superadmin_accounting_ledger_journals_currency` — `CHECK (currency ~ '^[A-Z]{3}$'::text)`
- `CHK_superadmin_accounting_ledger_journals_ref` — `CHECK (length(btrim(journal_reference)) >= 1 AND length(btrim(journal_reference)) <= 128)`
- `CHK_superadmin_accounting_ledger_journals_reversal` — `CHECK (reversal_of_id IS NULL OR reversal_of_id <> id)`
- `CHK_superadmin_accounting_ledger_journals_source` — `CHECK (source_type ~ '^[A-Z][A-Z0-9_]{0,63}$'::text)`
- `FK_sa_ledger_journals_library` — `FOREIGN KEY (library_id) REFERENCES libraries(id) ON DELETE RESTRICT`
- `FK_sa_ledger_journals_reversal_scope` — `FOREIGN KEY (reversal_of_id, library_id, currency) REFERENCES superadmin_accounting_ledger_journals(id, library_id, currency) ON DELETE RESTRICT`
- `PK_superadmin_accounting_ledger_journals` — `PRIMARY KEY (id)`
- `ct_sa_ledger_balanced` — `TRIGGER DEFERRABLE INITIALLY DEFERRED`
- `UQ_superadmin_accounting_ledger_journals_id_scope` — `UNIQUE (id, library_id, currency)`
- `UQ_superadmin_accounting_ledger_journals_reference` — `UNIQUE (library_id, journal_reference)`
- `UQ_superadmin_accounting_ledger_journals_reversal` — `UNIQUE (reversal_of_id)`
- `UQ_superadmin_accounting_ledger_journals_source` — `UNIQUE (library_id, source_type, source_id)`

**Referenced by** [superadmin_accounting_ledger_entries](#master-superadmin-accounting-ledger-entries) (`FK_sa_ledger_entries_journal_scope`), [superadmin_accounting_ledger_journals](#master-superadmin-accounting-ledger-journals) (`FK_sa_ledger_journals_reversal_scope`), [superadmin_billing_credit_notes](#master-superadmin-billing-credit-notes) (`FK_superadmin_billing_credit_notes_journal_scope`), [superadmin_billing_credit_notes](#master-superadmin-billing-credit-notes) (`FK_superadmin_billing_credit_notes_original_journal`), [superadmin_billing_payment_receipts](#master-superadmin-billing-payment-receipts) (`FK_superadmin_billing_payment_receipts_journal_scope`).

**Indexes**

```sql
CREATE INDEX "IDX_superadmin_accounting_ledger_journals_gym_occurred" ON public.superadmin_accounting_ledger_journals USING btree (library_id, occurred_at);
CREATE UNIQUE INDEX "PK_superadmin_accounting_ledger_journals" ON public.superadmin_accounting_ledger_journals USING btree (id);
CREATE UNIQUE INDEX "UQ_superadmin_accounting_ledger_journals_id_scope" ON public.superadmin_accounting_ledger_journals USING btree (id, library_id, currency);
CREATE UNIQUE INDEX "UQ_superadmin_accounting_ledger_journals_reference" ON public.superadmin_accounting_ledger_journals USING btree (library_id, journal_reference);
CREATE UNIQUE INDEX "UQ_superadmin_accounting_ledger_journals_reversal" ON public.superadmin_accounting_ledger_journals USING btree (reversal_of_id);
CREATE UNIQUE INDEX "UQ_superadmin_accounting_ledger_journals_source" ON public.superadmin_accounting_ledger_journals USING btree (library_id, source_type, source_id);
```

**Triggers**

```sql
CREATE CONSTRAINT TRIGGER ct_sa_ledger_balanced AFTER INSERT ON superadmin_accounting_ledger_journals DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION sa_platform_ledger_assert_balanced();
CREATE TRIGGER tr_sa_ledger_journal_immutable BEFORE DELETE OR UPDATE ON superadmin_accounting_ledger_journals FOR EACH ROW EXECUTE FUNCTION sa_platform_ledger_reject_change();
CREATE TRIGGER tr_sa_ledger_journal_stamp BEFORE INSERT ON superadmin_accounting_ledger_journals FOR EACH ROW EXECUTE FUNCTION sa_platform_ledger_stamp_journal();
CREATE TRIGGER tr_sa_ledger_journal_truncate BEFORE TRUNCATE ON superadmin_accounting_ledger_journals FOR EACH STATEMENT EXECUTE FUNCTION sa_platform_ledger_reject_change();
```

<a id="master-superadmin-api-access-api-keys"></a>

### Master · public.superadmin_api_access_api_keys

**16 columns** · 17 named constraints excluding NOT NULL · 5 indexes · 2 application triggers.

Entity: `SuperadminApiAccessKeysApiKeyEntity` in `backend/src/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/keys-repositories/superadmin-api-access-keys-api-key.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/keys-migrations/1796477700003-SuperadminApiAccessKeys-CreateConditionalMetadata.ts`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `name` | `text` | yes | — |
| 6 | `key_prefix` | `text` | yes | — |
| 7 | `key_hash` | `character(64)` | yes | — |
| 8 | `role_scope` | `text` | yes | — |
| 9 | `status` | `text` | yes | — |
| 10 | `last_used_at` | `timestamp with time zone` | no | — |
| 11 | `ip_allowlist` | `cidr[]` | yes | `'{}'::cidr[]` |
| 12 | `rate_limit_rpm` | `integer` | no | — |
| 13 | `rotated_from_id` | `uuid` | no | — |
| 14 | `revoked_at` | `timestamp with time zone` | no | — |
| 15 | `expires_at` | `timestamp with time zone` | no | — |
| 16 | `revision` | `integer` | yes | `0` |

**Constraints**

- `CHK_sa_api_key_expiry` — `CHECK ((status <> 'expiring_soon'::text OR expires_at IS NOT NULL) AND (expires_at IS NULL OR expires_at > created_at))`
- `CHK_sa_api_key_hash` — `CHECK (key_hash ~ '^[0-9a-f]{64}$'::text)`
- `CHK_sa_api_key_ips` — `CHECK (cardinality(ip_allowlist) <= 128 AND array_position(ip_allowlist, NULL::cidr) IS NULL)`
- `CHK_sa_api_key_name` — `CHECK (length(btrim(name)) >= 1 AND length(btrim(name)) <= 128)`
- `CHK_sa_api_key_prefix` — `CHECK (key_prefix ~ '^pk_v1_[A-Za-z0-9_-]{6}$'::text)`
- `CHK_sa_api_key_rate` — `CHECK (rate_limit_rpm IS NULL OR rate_limit_rpm > 0)`
- `CHK_sa_api_key_retention` — `CHECK (deleted_at IS NULL)`
- `CHK_sa_api_key_revision` — `CHECK (revision >= 0)`
- `CHK_sa_api_key_revoked` — `CHECK ((status = 'revoked'::text) = (revoked_at IS NOT NULL))`
- `CHK_sa_api_key_role` — `CHECK (length(btrim(role_scope)) >= 1 AND length(btrim(role_scope)) <= 128)`
- `CHK_sa_api_key_rotation` — `CHECK (rotated_from_id IS NULL OR rotated_from_id <> id)`
- `CHK_sa_api_key_status` — `CHECK (status = ANY (ARRAY['active'::text, 'revoked'::text, 'expiring_soon'::text]))`
- `CHK_sa_api_key_times` — `CHECK ((last_used_at IS NULL OR last_used_at >= created_at) AND (revoked_at IS NULL OR revoked_at >= created_at))`
- `FK_sa_api_key_rotation` — `FOREIGN KEY (rotated_from_id) REFERENCES superadmin_api_access_api_keys(id) ON DELETE RESTRICT`
- `PK_sa_api_key` — `PRIMARY KEY (id)`
- `UQ_sa_api_key_hash` — `UNIQUE (key_hash)`
- `UQ_sa_api_key_rotation` — `UNIQUE (rotated_from_id)`

**Referenced by** [superadmin_api_access_api_keys](#master-superadmin-api-access-api-keys) (`FK_sa_api_key_rotation`).

**Indexes**

```sql
CREATE INDEX "IDX_sa_api_key_prefix" ON public.superadmin_api_access_api_keys USING btree (key_prefix);
CREATE INDEX "IDX_sa_api_key_status" ON public.superadmin_api_access_api_keys USING btree (status);
CREATE UNIQUE INDEX "PK_sa_api_key" ON public.superadmin_api_access_api_keys USING btree (id);
CREATE UNIQUE INDEX "UQ_sa_api_key_hash" ON public.superadmin_api_access_api_keys USING btree (key_hash);
CREATE UNIQUE INDEX "UQ_sa_api_key_rotation" ON public.superadmin_api_access_api_keys USING btree (rotated_from_id);
```

**Triggers**

```sql
CREATE TRIGGER sa_api_key_no_truncate BEFORE TRUNCATE ON superadmin_api_access_api_keys FOR EACH STATEMENT EXECUTE FUNCTION block_sa_api_key_write();
CREATE TRIGGER sa_api_key_no_write BEFORE INSERT OR DELETE OR UPDATE ON superadmin_api_access_api_keys FOR EACH STATEMENT EXECUTE FUNCTION block_sa_api_key_write();
```

<a id="master-superadmin-api-access-keys-records"></a>

### Master · public.superadmin_api_access_keys_records

**13 columns** · 1 named constraints excluding NOT NULL · 3 indexes · 0 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/keys-migrations/1796479600024-SuperadminApiAccessKeys-CreateRecordsTable.ts`.

Repository locations with an explicit SQL reference: `backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `text` | yes | — |
| 2 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `deleted_at` | `timestamp with time zone` | no | — |
| 4 | `library_id` | `text` | yes | `''::text` |
| 5 | `label` | `text` | yes | `''::text` |
| 6 | `key_prefix` | `text` | yes | `''::text` |
| 7 | `key_hash` | `text` | no | — |
| 8 | `scopes` | `jsonb` | yes | `'[]'::jsonb` |
| 9 | `ip_allowlist` | `jsonb` | no | — |
| 10 | `rate_limit_rpm` | `integer` | no | — |
| 11 | `last_used_at` | `text` | no | — |
| 12 | `status` | `text` | yes | `'ACTIVE'::text` |
| 13 | `created_at` | `timestamp with time zone` | yes | `now()` |

**Constraints**

- `superadmin_api_access_keys_records_pkey` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_superadmin_api_access_keys_records_active_updated" ON public.superadmin_api_access_keys_records USING btree (updated_at DESC) WHERE (deleted_at IS NULL);
CREATE INDEX idx_sa_api_keys_library_status ON public.superadmin_api_access_keys_records USING btree (library_id, status) WHERE (deleted_at IS NULL);
CREATE UNIQUE INDEX superadmin_api_access_keys_records_pkey ON public.superadmin_api_access_keys_records USING btree (id);
```

<a id="master-superadmin-api-rate-limits-api-rate-limit-policies"></a>

### Master · public.superadmin_api_rate_limits_api_rate_limit_policies

**11 columns** · 9 named constraints excluding NOT NULL · 2 indexes · 2 application triggers.

Entity: `SuperadminApiRateLimitsPolicyApiRateLimitPolicyEntity` in `backend/src/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/policy-repositories/superadmin-api-rate-limits-policy-api-rate-limit-policy.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/policy-migrations/1796477700004-SuperadminApiRateLimitsPolicy-CreateConditionalPolicy.ts`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `scope_key` | `text` | yes | — |
| 6 | `requests_per_minute` | `integer` | yes | — |
| 7 | `daily_quota` | `bigint` | yes | — |
| 8 | `burst_limit` | `integer` | yes | — |
| 9 | `enforce_ip_allowlist` | `boolean` | yes | — |
| 10 | `global_ip_allowlist` | `cidr[]` | yes | — |
| 11 | `revision` | `integer` | yes | `0` |

**Constraints**

- `CHK_sa_rate_burst` — `CHECK (burst_limit > 0)`
- `CHK_sa_rate_daily` — `CHECK (daily_quota >= 0 AND daily_quota <= '9007199254740991'::bigint)`
- `CHK_sa_rate_ips` — `CHECK (cardinality(global_ip_allowlist) <= 128 AND array_position(global_ip_allowlist, NULL::cidr) IS NULL)`
- `CHK_sa_rate_retention` — `CHECK (deleted_at IS NULL)`
- `CHK_sa_rate_revision` — `CHECK (revision >= 0)`
- `CHK_sa_rate_rpm` — `CHECK (requests_per_minute > 0)`
- `CHK_sa_rate_scope` — `CHECK (scope_key = 'PLATFORM'::text)`
- `PK_sa_rate_policy` — `PRIMARY KEY (id)`
- `UQ_sa_rate_scope` — `UNIQUE (scope_key)`

**Indexes**

```sql
CREATE UNIQUE INDEX "PK_sa_rate_policy" ON public.superadmin_api_rate_limits_api_rate_limit_policies USING btree (id);
CREATE UNIQUE INDEX "UQ_sa_rate_scope" ON public.superadmin_api_rate_limits_api_rate_limit_policies USING btree (scope_key);
```

**Triggers**

```sql
CREATE TRIGGER sa_rate_policy_no_truncate BEFORE TRUNCATE ON superadmin_api_rate_limits_api_rate_limit_policies FOR EACH STATEMENT EXECUTE FUNCTION block_sa_rate_policy_write();
CREATE TRIGGER sa_rate_policy_no_write BEFORE INSERT OR DELETE OR UPDATE ON superadmin_api_rate_limits_api_rate_limit_policies FOR EACH STATEMENT EXECUTE FUNCTION block_sa_rate_policy_write();
```

<a id="master-superadmin-api-rate-limits-records"></a>

### Master · public.superadmin_api_rate_limits_records

**8 columns** · 1 named constraints excluding NOT NULL · 2 indexes · 0 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/policy-migrations/1796479600025-SuperadminApiRateLimitsPolicy-CreateRecordsTable.ts`.

Repository locations with an explicit SQL reference: `backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `plan_code` | `text` | yes | — |
| 2 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `deleted_at` | `timestamp with time zone` | no | — |
| 4 | `requests_per_minute` | `integer` | yes | `60` |
| 5 | `burst_limit` | `integer` | yes | `100` |
| 6 | `daily_quota` | `integer` | no | — |
| 7 | `enforce_ip_allowlist` | `boolean` | yes | `false` |
| 8 | `global_ip_allowlist` | `jsonb` | yes | `'[]'::jsonb` |

**Constraints**

- `superadmin_api_rate_limits_records_pkey` — `PRIMARY KEY (plan_code)`

**Indexes**

```sql
CREATE INDEX "IDX_superadmin_api_rate_limits_records_active" ON public.superadmin_api_rate_limits_records USING btree (plan_code) WHERE (deleted_at IS NULL);
CREATE UNIQUE INDEX superadmin_api_rate_limits_records_pkey ON public.superadmin_api_rate_limits_records USING btree (plan_code);
```

<a id="master-superadmin-archive-records"></a>

### Master · public.superadmin_archive_records

**15 columns** · 11 named constraints excluding NOT NULL · 5 indexes · 2 application triggers.

Entity: `SuperadminDataArchivalRetentionPolicyArchiveRecordEntity` in `backend/src/backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention/retention-policy-repositories/superadmin-data-archival-retention-policy-archive-record.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention/retention-policy-migrations/1796477500003-SuperadminDataArchivalRetentionPolicy-CreateConditionalResilience.ts`.

Repository locations with an explicit SQL reference: `backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `library_id` | `uuid` | yes | — |
| 6 | `retention_rule_id` | `uuid` | no | — |
| 7 | `entity_type` | `text` | yes | — |
| 8 | `record_identifier` | `text` | yes | — |
| 9 | `summary` | `text` | no | — |
| 10 | `archived_at` | `timestamp with time zone` | yes | — |
| 11 | `storage_tier` | `text` | yes | — |
| 12 | `storage_ref` | `text` | no | — |
| 13 | `size_bytes` | `bigint` | yes | — |
| 14 | `original_created_at` | `timestamp with time zone` | yes | — |
| 15 | `purge_scheduled_at` | `timestamp with time zone` | no | — |

**Constraints**

- `CHK_superadmin_archive_records_not_deleted` — `CHECK (deleted_at IS NULL)`
- `CHK_superadmin_archive_records_purge` — `CHECK (purge_scheduled_at IS NULL OR purge_scheduled_at >= archived_at)`
- `CHK_superadmin_archive_records_record` — `CHECK (length(btrim(record_identifier)) >= 1 AND length(btrim(record_identifier)) <= 256)`
- `CHK_superadmin_archive_records_size` — `CHECK (size_bytes >= 0)`
- `CHK_superadmin_archive_records_storage` — `CHECK (storage_ref IS NULL OR length(btrim(storage_ref)) >= 1 AND length(btrim(storage_ref)) <= 512)`
- `CHK_superadmin_archive_records_tier` — `CHECK (storage_tier = ANY (ARRAY['HOT_POSTGRES'::text, 'WARM_S3_STANDARD'::text, 'COLD_GLACIER_VAULT'::text]))`
- `CHK_superadmin_archive_records_time` — `CHECK (archived_at >= original_created_at)`
- `CHK_superadmin_archive_records_type` — `CHECK (entity_type = ANY (ARRAY['CLOSED_PATRONS'::text, 'EXPIRED_CIRCULATION_LOGS'::text, 'INACTIVE_FINANCIAL_INVOICES'::text, 'SECURITY_AUDIT_TRAILS'::text, 'ARCHIVED_SEAT_LOGS'::text]))`
- `FK_superadmin_archive_records_library_id` — `FOREIGN KEY (library_id) REFERENCES libraries(id) ON DELETE RESTRICT`
- `FK_superadmin_archive_records_retention_rule_id` — `FOREIGN KEY (retention_rule_id) REFERENCES superadmin_retention_rules(id) ON DELETE RESTRICT`
- `PK_superadmin_archive_records` — `PRIMARY KEY (id)`

**Referenced by** [superadmin_legal_holds](#master-superadmin-legal-holds) (`FK_superadmin_legal_holds_archive_record_id`).

**Indexes**

```sql
CREATE INDEX "IDX_superadmin_archive_records_library_time" ON public.superadmin_archive_records USING btree (library_id, archived_at);
CREATE INDEX "IDX_superadmin_archive_records_purge" ON public.superadmin_archive_records USING btree (purge_scheduled_at);
CREATE INDEX "IDX_superadmin_archive_records_rule" ON public.superadmin_archive_records USING btree (retention_rule_id);
CREATE INDEX "IDX_superadmin_archive_records_type_tier_time" ON public.superadmin_archive_records USING btree (entity_type, storage_tier, archived_at);
CREATE UNIQUE INDEX "PK_superadmin_archive_records" ON public.superadmin_archive_records USING btree (id);
```

**Triggers**

```sql
CREATE TRIGGER archive_candidate_no_truncate BEFORE TRUNCATE ON superadmin_archive_records FOR EACH STATEMENT EXECUTE FUNCTION block_superadmin_archive_candidate_write();
CREATE TRIGGER archive_candidate_no_write BEFORE INSERT OR DELETE OR UPDATE ON superadmin_archive_records FOR EACH STATEMENT EXECUTE FUNCTION block_superadmin_archive_candidate_write();
```

<a id="master-superadmin-backup-operations-records"></a>

### Master · public.superadmin_backup_operations_records

**42 columns** · 1 named constraints excluding NOT NULL · 3 indexes · 0 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-migrations/1796479600019-SuperadminBackupOperations-CreateRecordsTable.ts`.

Repository locations with an explicit SQL reference: `backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations`, `backend-superadmin/superadmin-modules/superadmin-data/data-overview`, `backend-superadmin/superadmin-modules/superadmin-data/data-restore-operations`, `backend-superadmin/superadmin-modules/superadmin-system/system-health-overview`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `text` | yes | — |
| 2 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `deleted_at` | `timestamp with time zone` | no | — |
| 4 | `kind` | `text` | no | — |
| 5 | `name` | `text` | no | — |
| 6 | `frequency` | `text` | no | — |
| 7 | `cron_expression` | `text` | no | — |
| 8 | `enabled` | `boolean` | no | — |
| 9 | `is_active` | `boolean` | no | — |
| 10 | `scope` | `text` | yes | `'FULL'::text` |
| 11 | `storage_target` | `text` | no | — |
| 12 | `retention_days` | `integer` | no | — |
| 13 | `encryption_standard` | `text` | no | — |
| 14 | `library_id` | `text` | no | — |
| 15 | `snapshot_label` | `text` | no | — |
| 16 | `dual_cloud_sync` | `boolean` | no | — |
| 17 | `include_audit_logs` | `boolean` | no | — |
| 18 | `reason` | `text` | no | — |
| 19 | `last_run_timestamp` | `text` | no | — |
| 20 | `last_run_status` | `text` | no | — |
| 21 | `next_run_timestamp` | `text` | no | — |
| 22 | `status` | `text` | yes | `'QUEUED'::text` |
| 23 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 24 | `snapshot_id` | `text` | no | — |
| 25 | `snapshot_name` | `text` | no | — |
| 26 | `snapshot_number` | `text` | no | — |
| 27 | `backup_type` | `text` | no | — |
| 28 | `encryption_mode` | `text` | no | — |
| 29 | `encryption_algorithm` | `text` | no | — |
| 30 | `dual_region_sync` | `boolean` | no | — |
| 31 | `actor_id` | `text` | no | — |
| 32 | `actor_role` | `text` | no | — |
| 33 | `verification_status` | `text` | no | — |
| 34 | `size_bytes` | `bigint` | no | — |
| 35 | `sha256_checksum` | `text` | no | — |
| 36 | `storage_location` | `text` | no | — |
| 37 | `retention_expires_at` | `text` | no | — |
| 38 | `total_records` | `integer` | no | — |
| 39 | `database_version` | `text` | no | — |
| 40 | `schema_migration_version` | `text` | no | — |
| 41 | `target_library_name` | `text` | no | — |
| 42 | `duration_seconds` | `integer` | no | — |

**Constraints**

- `superadmin_backup_operations_records_pkey` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_sa_backup_ops_records_updated" ON public.superadmin_backup_operations_records USING btree (updated_at DESC) WHERE (deleted_at IS NULL);
CREATE INDEX idx_sa_backup_ops_kind_status ON public.superadmin_backup_operations_records USING btree (kind, status) WHERE (deleted_at IS NULL);
CREATE UNIQUE INDEX superadmin_backup_operations_records_pkey ON public.superadmin_backup_operations_records USING btree (id);
```

<a id="master-superadmin-billing-credit-note-records"></a>

### Master · public.superadmin_billing_credit_note_records

**9 columns** · 5 named constraints excluding NOT NULL · 3 indexes · 1 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-migrations/1796600000076-SuperadminBillingInvoices-CreateCreditNoteRecordsAndSyncPermissions.ts`.

Repository locations with an explicit SQL reference: `backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports`, `backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | `gen_random_uuid()` |
| 2 | `credit_note_number` | `text` | yes | — |
| 3 | `invoice_id` | `text` | yes | — |
| 4 | `library_id` | `text` | yes | `''::text` |
| 5 | `amount_minor` | `bigint` | yes | — |
| 6 | `currency` | `character(3)` | yes | `'INR'::bpchar` |
| 7 | `reason` | `text` | yes | — |
| 8 | `issued_by` | `uuid` | no | — |
| 9 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |

**Constraints**

- `CHK_sa_billing_cn_records_amount` — `CHECK (amount_minor > 0)`
- `CHK_sa_billing_cn_records_currency` — `CHECK (currency ~ '^[A-Z]{3}$'::text)`
- `CHK_sa_billing_cn_records_reason` — `CHECK (length(btrim(reason)) >= 3 AND length(btrim(reason)) <= 500)`
- `PK_sa_billing_credit_note_records` — `PRIMARY KEY (id)`
- `UQ_sa_billing_cn_records_number` — `UNIQUE (credit_note_number)`

**Indexes**

```sql
CREATE INDEX "IDX_sa_billing_cn_records_invoice_id" ON public.superadmin_billing_credit_note_records USING btree (invoice_id, created_at DESC);
CREATE UNIQUE INDEX "PK_sa_billing_credit_note_records" ON public.superadmin_billing_credit_note_records USING btree (id);
CREATE UNIQUE INDEX "UQ_sa_billing_cn_records_number" ON public.superadmin_billing_credit_note_records USING btree (credit_note_number);
```

**Triggers**

```sql
CREATE TRIGGER sa_billing_cn_records_append_only BEFORE DELETE OR UPDATE ON superadmin_billing_credit_note_records FOR EACH STATEMENT EXECUTE FUNCTION block_sa_billing_cn_records_mutation();
```

<a id="master-superadmin-billing-credit-notes"></a>

### Master · public.superadmin_billing_credit_notes

**12 columns** · 14 named constraints excluding NOT NULL · 7 indexes · 3 application triggers.

Entity: `SuperadminBillingInvoicesCreditNoteEntity` in `backend/src/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-repositories/superadmin-billing-invoices-credit-note.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-migrations/1796476800001-SuperadminBillingInvoices-CreateConditionalFinancialEvidence.ts`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 3 | `invoice_id` | `uuid` | yes | — |
| 4 | `library_id` | `uuid` | yes | — |
| 5 | `currency` | `character(3)` | yes | — |
| 6 | `journal_id` | `uuid` | yes | — |
| 7 | `amount_minor` | `bigint` | yes | — |
| 8 | `occurred_at` | `timestamp with time zone` | yes | — |
| 9 | `evidence_digest` | `character(64)` | yes | — |
| 10 | `credit_note_number` | `text` | yes | — |
| 11 | `reason` | `text` | yes | — |
| 12 | `original_journal_id` | `uuid` | yes | — |

**Constraints**

- `CHK_superadmin_billing_credit_notes_amount` — `CHECK (amount_minor > 0)`
- `CHK_superadmin_billing_credit_notes_currency` — `CHECK (currency ~ '^[A-Z]{3}$'::text)`
- `CHK_superadmin_billing_credit_notes_digest` — `CHECK (evidence_digest ~ '^[0-9a-f]{64}$'::text)`
- `CHK_superadmin_billing_credit_notes_number` — `CHECK (length(btrim(credit_note_number)) >= 1 AND length(btrim(credit_note_number)) <= 128)`
- `CHK_superadmin_billing_credit_notes_reason` — `CHECK (length(btrim(reason)) >= 1 AND length(btrim(reason)) <= 500)`
- `CHK_superadmin_billing_credit_notes_reversal` — `CHECK (journal_id <> original_journal_id)`
- `FK_superadmin_billing_credit_notes_invoice_scope` — `FOREIGN KEY (invoice_id, library_id, currency) REFERENCES superadmin_billing_invoices(id, library_id, currency) ON DELETE RESTRICT`
- `FK_superadmin_billing_credit_notes_journal_scope` — `FOREIGN KEY (journal_id, library_id, currency) REFERENCES superadmin_accounting_ledger_journals(id, library_id, currency) ON DELETE RESTRICT`
- `FK_superadmin_billing_credit_notes_original_journal` — `FOREIGN KEY (original_journal_id, library_id, currency) REFERENCES superadmin_accounting_ledger_journals(id, library_id, currency) ON DELETE RESTRICT`
- `PK_superadmin_billing_credit_notes` — `PRIMARY KEY (id)`
- `UQ_superadmin_billing_credit_notes_invoice` — `UNIQUE (invoice_id)`
- `UQ_superadmin_billing_credit_notes_journal` — `UNIQUE (journal_id)`
- `UQ_superadmin_billing_credit_notes_number` — `UNIQUE (credit_note_number)`
- `UQ_superadmin_billing_credit_notes_original_journal` — `UNIQUE (original_journal_id)`

**Indexes**

```sql
CREATE INDEX "IDX_superadmin_billing_credit_notes_invoice_scope" ON public.superadmin_billing_credit_notes USING btree (invoice_id, library_id, currency);
CREATE INDEX "IDX_superadmin_billing_credit_notes_library_time" ON public.superadmin_billing_credit_notes USING btree (library_id, occurred_at);
CREATE UNIQUE INDEX "PK_superadmin_billing_credit_notes" ON public.superadmin_billing_credit_notes USING btree (id);
CREATE UNIQUE INDEX "UQ_superadmin_billing_credit_notes_invoice" ON public.superadmin_billing_credit_notes USING btree (invoice_id);
CREATE UNIQUE INDEX "UQ_superadmin_billing_credit_notes_journal" ON public.superadmin_billing_credit_notes USING btree (journal_id);
CREATE UNIQUE INDEX "UQ_superadmin_billing_credit_notes_number" ON public.superadmin_billing_credit_notes USING btree (credit_note_number);
CREATE UNIQUE INDEX "UQ_superadmin_billing_credit_notes_original_journal" ON public.superadmin_billing_credit_notes USING btree (original_journal_id);
```

**Triggers**

```sql
CREATE TRIGGER tr_sa_billing_credit_activation BEFORE INSERT ON superadmin_billing_credit_notes FOR EACH ROW EXECUTE FUNCTION sa_billing_evidence_activation_guard();
CREATE TRIGGER tr_sa_billing_credit_immutable BEFORE DELETE OR UPDATE ON superadmin_billing_credit_notes FOR EACH ROW EXECUTE FUNCTION sa_billing_evidence_reject_change();
CREATE TRIGGER tr_sa_billing_credit_truncate BEFORE TRUNCATE ON superadmin_billing_credit_notes FOR EACH STATEMENT EXECUTE FUNCTION sa_billing_evidence_reject_change();
```

<a id="master-superadmin-billing-failure-policies"></a>

### Master · public.superadmin_billing_failure_policies

**9 columns** · 1 named constraints excluding NOT NULL · 1 indexes · 0 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-migrations/1796479600017-SuperadminBillingInvoices-CreateInvoiceRecordsAndFailurePolicies.ts`.

Repository locations with an explicit SQL reference: `backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `text` | yes | — |
| 2 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `deleted_at` | `timestamp with time zone` | no | — |
| 4 | `max_retries` | `integer` | yes | `3` |
| 5 | `retry_interval_hours` | `integer` | yes | `24` |
| 6 | `grace_days_before_suspension` | `integer` | yes | `7` |
| 7 | `auto_suspend_on_final_failure` | `boolean` | yes | `true` |
| 8 | `notify_whatsapp_on_failure` | `boolean` | yes | `true` |
| 9 | `notify_email_on_failure` | `boolean` | yes | `true` |

**Constraints**

- `superadmin_billing_failure_policies_pkey` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE UNIQUE INDEX superadmin_billing_failure_policies_pkey ON public.superadmin_billing_failure_policies USING btree (id);
```

<a id="master-superadmin-billing-invoice-items"></a>

### Master · public.superadmin_billing_invoice_items

**12 columns** · 5 named constraints excluding NOT NULL · 3 indexes · 0 application triggers.

Entity: `SuperadminBillingInvoicesInvoiceLineItemEntity` in `backend/src/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-repositories/superadmin-billing-invoices-invoice-line-item.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-migrations/1796476400002-SuperadminBillingInvoices-CreateDraftInvoices.ts`.

Repository locations with an explicit SQL reference: `backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `invoice_id` | `uuid` | yes | — |
| 6 | `library_id` | `uuid` | yes | — |
| 7 | `description` | `text` | yes | — |
| 8 | `quantity` | `numeric(18,4)` | yes | — |
| 9 | `unit_rate_minor` | `bigint` | yes | — |
| 10 | `line_amount_minor` | `bigint` | yes | — |
| 11 | `sac_code` | `text` | no | — |
| 12 | `currency` | `character(3)` | yes | — |

**Constraints**

- `CHK_superadmin_billing_invoice_items_amount` — `CHECK (quantity > 0::numeric AND unit_rate_minor >= 0 AND line_amount_minor >= 0 AND (quantity * unit_rate_minor::numeric) = line_amount_minor::numeric)`
- `CHK_superadmin_billing_invoice_items_currency` — `CHECK (currency ~ '^[A-Z]{3}$'::text)`
- `CHK_superadmin_billing_invoice_items_description` — `CHECK (length(btrim(description)) >= 1 AND length(btrim(description)) <= 500)`
- `FK_superadmin_invoice_items_invoice_library_currency` — `FOREIGN KEY (invoice_id, library_id, currency) REFERENCES superadmin_billing_invoices(id, library_id, currency) ON DELETE RESTRICT`
- `PK_superadmin_billing_invoice_items` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_superadmin_billing_invoice_items_invoice_scope" ON public.superadmin_billing_invoice_items USING btree (invoice_id, library_id, currency);
CREATE INDEX "IDX_superadmin_billing_invoice_items_library_id" ON public.superadmin_billing_invoice_items USING btree (library_id);
CREATE UNIQUE INDEX "PK_superadmin_billing_invoice_items" ON public.superadmin_billing_invoice_items USING btree (id);
```

<a id="master-superadmin-billing-invoices"></a>

### Master · public.superadmin_billing_invoices

**25 columns** · 10 named constraints excluding NOT NULL · 7 indexes · 0 application triggers.

Entity: `SuperadminBillingInvoicesInvoiceEntity` in `backend/src/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-repositories/superadmin-billing-invoices-invoice.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-migrations/1796476400002-SuperadminBillingInvoices-CreateDraftInvoices.ts`.

Repository locations with an explicit SQL reference: `backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `library_id` | `uuid` | yes | — |
| 6 | `subscription_id` | `uuid` | no | — |
| 7 | `invoice_number` | `text` | no | — |
| 8 | `currency` | `character(3)` | yes | — |
| 9 | `amount_minor` | `bigint` | yes | — |
| 10 | `payment_status` | `text` | no | — |
| 11 | `issued_at` | `timestamp with time zone` | no | — |
| 12 | `due_date` | `date` | no | — |
| 13 | `subtotal_minor` | `bigint` | yes | — |
| 14 | `discount_minor` | `bigint` | yes | — |
| 15 | `tax_minor` | `bigint` | yes | — |
| 16 | `cgst_minor` | `bigint` | no | — |
| 17 | `sgst_minor` | `bigint` | no | — |
| 18 | `igst_minor` | `bigint` | no | — |
| 19 | `billing_name` | `text` | no | — |
| 20 | `billing_address` | `text` | no | — |
| 21 | `tax_registration_number` | `text` | no | — |
| 22 | `contact_email` | `text` | no | — |
| 23 | `contact_phone` | `text` | no | — |
| 24 | `revision` | `integer` | yes | — |
| 25 | `billing_cycle` | `text` | no | — |

**Constraints**

- `CHK_sa_invoices_billing_cycle` — `CHECK (billing_cycle IS NULL OR (billing_cycle = ANY (ARRAY['MONTHLY'::text, 'HALF_YEARLY'::text, 'YEARLY'::text])))`
- `CHK_superadmin_billing_invoices_amounts` — `CHECK (subtotal_minor >= 0 AND discount_minor >= 0 AND discount_minor <= subtotal_minor AND tax_minor >= 0 AND amount_minor >= 0 AND amount_minor::numeric = (subtotal_minor::numeric - discount_minor::numeric + tax_minor::numeric))`
- `CHK_superadmin_billing_invoices_currency` — `CHECK (currency ~ '^[A-Z]{3}$'::text)`
- `CHK_superadmin_billing_invoices_draft` — `CHECK (invoice_number IS NULL AND issued_at IS NULL AND payment_status IS NULL)`
- `CHK_superadmin_billing_invoices_revision` — `CHECK (revision >= 0)`
- `CHK_superadmin_billing_invoices_tax` — `CHECK (cgst_minor IS NULL AND sgst_minor IS NULL AND igst_minor IS NULL OR cgst_minor IS NOT NULL AND sgst_minor IS NOT NULL AND igst_minor IS NULL AND cgst_minor >= 0 AND sgst_minor >= 0 AND (cgst_minor::numeric + sgst_minor::numeric) = tax_minor::numeric OR cgst_minor IS NULL AND sgst_minor IS NULL AND igst_minor IS NOT NULL AND igst_minor >= 0 AND igst_minor = tax_minor)`
- `FK_superadmin_billing_invoices_libraries_library_id` — `FOREIGN KEY (library_id) REFERENCES libraries(id) ON DELETE RESTRICT`
- `FK_superadmin_billing_invoices_subscription_library` — `FOREIGN KEY (subscription_id, library_id) REFERENCES superadmin_saas_subscriptions(id, library_id) ON DELETE RESTRICT`
- `PK_superadmin_billing_invoices` — `PRIMARY KEY (id)`
- `UQ_superadmin_billing_invoices_id_library_id_currency` — `UNIQUE (id, library_id, currency)`

**Referenced by** [superadmin_billing_credit_notes](#master-superadmin-billing-credit-notes) (`FK_superadmin_billing_credit_notes_invoice_scope`), [superadmin_billing_invoice_items](#master-superadmin-billing-invoice-items) (`FK_superadmin_invoice_items_invoice_library_currency`), [superadmin_billing_payment_receipts](#master-superadmin-billing-payment-receipts) (`FK_superadmin_billing_payment_receipts_invoice_scope`).

**Indexes**

```sql
CREATE INDEX "IDX_sa_invoices_due_date_active" ON public.superadmin_billing_invoices USING btree (due_date) WHERE (deleted_at IS NULL);
CREATE INDEX "IDX_sa_invoices_library_created_active" ON public.superadmin_billing_invoices USING btree (library_id, created_at) WHERE (deleted_at IS NULL);
CREATE INDEX "IDX_superadmin_billing_invoices_library_created" ON public.superadmin_billing_invoices USING btree (library_id, created_at);
CREATE INDEX "IDX_superadmin_billing_invoices_subscription_library" ON public.superadmin_billing_invoices USING btree (subscription_id, library_id);
CREATE UNIQUE INDEX "PK_superadmin_billing_invoices" ON public.superadmin_billing_invoices USING btree (id);
CREATE UNIQUE INDEX "UQ_sa_invoices_number_active" ON public.superadmin_billing_invoices USING btree (invoice_number) WHERE (deleted_at IS NULL);
CREATE UNIQUE INDEX "UQ_superadmin_billing_invoices_id_library_id_currency" ON public.superadmin_billing_invoices USING btree (id, library_id, currency);
```

<a id="master-superadmin-billing-invoices-records"></a>

### Master · public.superadmin_billing_invoices_records

**40 columns** · 1 named constraints excluding NOT NULL · 4 indexes · 0 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-migrations/1796479600017-SuperadminBillingInvoices-CreateInvoiceRecordsAndFailurePolicies.ts`.

Repository locations with an explicit SQL reference: `backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports`, `backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices`, `backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports`, `backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions`, `backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `text` | yes | — |
| 2 | `invoice_number` | `text` | yes | — |
| 3 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `library_id` | `text` | yes | `''::text` |
| 6 | `tenant` | `text` | yes | `''::text` |
| 7 | `legal_name` | `text` | no | — |
| 8 | `billing_address` | `text` | no | — |
| 9 | `city_state_pin` | `text` | no | — |
| 10 | `invoice_date` | `text` | yes | `''::text` |
| 11 | `due_date` | `text` | no | — |
| 12 | `amount` | `numeric(14,2)` | yes | `0` |
| 13 | `subtotal` | `numeric(14,2)` | yes | `0` |
| 14 | `discount` | `numeric(14,2)` | yes | `0` |
| 15 | `cgst` | `numeric(14,2)` | yes | `0` |
| 16 | `sgst` | `numeric(14,2)` | yes | `0` |
| 17 | `igst` | `numeric(14,2)` | yes | `0` |
| 18 | `tax_type` | `text` | yes | `'intra'::text` |
| 19 | `status` | `text` | yes | `'Pending'::text` |
| 20 | `method` | `text` | yes | `'UPI'::text` |
| 21 | `gateway` | `text` | no | — |
| 22 | `gst` | `text` | yes | `''::text` |
| 23 | `phone` | `text` | no | — |
| 24 | `email` | `text` | no | — |
| 25 | `contact` | `text` | no | — |
| 26 | `plan_name` | `text` | no | — |
| 27 | `billing_cycle` | `text` | yes | `'Monthly'::text` |
| 28 | `paid_amount` | `numeric(14,2)` | yes | `0` |
| 29 | `balance_due` | `numeric(14,2)` | yes | `0` |
| 30 | `retry_count` | `integer` | yes | `0` |
| 31 | `failure_reason` | `text` | no | — |
| 32 | `webhook_verified` | `boolean` | yes | `false` |
| 33 | `credit_note_id` | `text` | no | — |
| 34 | `items` | `jsonb` | yes | `'[]'::jsonb` |
| 35 | `revision` | `integer` | yes | `0` |
| 36 | `late_fee_applied` | `numeric(14,2)` | yes | `0` |
| 37 | `utr` | `text` | no | — |
| 38 | `payment_reference` | `text` | no | — |
| 39 | `verified_at` | `timestamp with time zone` | no | — |
| 40 | `verified_by` | `uuid` | no | — |

**Constraints**

- `superadmin_billing_invoices_records_pkey` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE UNIQUE INDEX "UQ_sa_billing_invoices_records_number_active" ON public.superadmin_billing_invoices_records USING btree (invoice_number) WHERE (deleted_at IS NULL);
CREATE INDEX idx_sa_billing_invoices_library_id ON public.superadmin_billing_invoices_records USING btree (library_id) WHERE (deleted_at IS NULL);
CREATE INDEX idx_sa_billing_invoices_status_cycle ON public.superadmin_billing_invoices_records USING btree (status, billing_cycle) WHERE (deleted_at IS NULL);
CREATE UNIQUE INDEX superadmin_billing_invoices_records_pkey ON public.superadmin_billing_invoices_records USING btree (id);
```

<a id="master-superadmin-billing-payment-receipts"></a>

### Master · public.superadmin_billing_payment_receipts

**15 columns** · 12 named constraints excluding NOT NULL · 6 indexes · 3 application triggers.

Entity: `SuperadminBillingInvoicesPaymentReceiptEntity` in `backend/src/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-repositories/superadmin-billing-invoices-payment-receipt.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-migrations/1796476800001-SuperadminBillingInvoices-CreateConditionalFinancialEvidence.ts`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 3 | `invoice_id` | `uuid` | yes | — |
| 4 | `library_id` | `uuid` | yes | — |
| 5 | `currency` | `character(3)` | yes | — |
| 6 | `journal_id` | `uuid` | yes | — |
| 7 | `amount_minor` | `bigint` | yes | — |
| 8 | `occurred_at` | `timestamp with time zone` | yes | — |
| 9 | `evidence_digest` | `character(64)` | yes | — |
| 10 | `provider_key` | `text` | yes | — |
| 11 | `provider_account_ref` | `text` | yes | — |
| 12 | `provider_reference` | `text` | yes | — |
| 13 | `payment_method` | `text` | yes | — |
| 14 | `fee_minor` | `bigint` | yes | — |
| 15 | `net_amount_minor` | `bigint` | yes | — |

**Constraints**

- `CHK_superadmin_billing_payment_receipts_amount` — `CHECK (amount_minor > 0)`
- `CHK_superadmin_billing_payment_receipts_currency` — `CHECK (currency ~ '^[A-Z]{3}$'::text)`
- `CHK_superadmin_billing_payment_receipts_digest` — `CHECK (evidence_digest ~ '^[0-9a-f]{64}$'::text)`
- `CHK_superadmin_billing_payment_receipts_fee` — `CHECK (fee_minor >= 0 AND fee_minor <= amount_minor AND net_amount_minor::numeric = (amount_minor::numeric - fee_minor::numeric))`
- `CHK_superadmin_billing_payment_receipts_method` — `CHECK (length(btrim(payment_method)) >= 1 AND length(btrim(payment_method)) <= 64)`
- `CHK_superadmin_billing_payment_receipts_provider` — `CHECK (provider_key ~ '^[A-Z][A-Z0-9_]{0,63}$'::text)`
- `CHK_superadmin_billing_payment_receipts_reference` — `CHECK (length(btrim(provider_reference)) >= 1 AND length(btrim(provider_reference)) <= 256 AND length(btrim(provider_account_ref)) >= 1 AND length(btrim(provider_account_ref)) <= 256)`
- `FK_superadmin_billing_payment_receipts_invoice_scope` — `FOREIGN KEY (invoice_id, library_id, currency) REFERENCES superadmin_billing_invoices(id, library_id, currency) ON DELETE RESTRICT`
- `FK_superadmin_billing_payment_receipts_journal_scope` — `FOREIGN KEY (journal_id, library_id, currency) REFERENCES superadmin_accounting_ledger_journals(id, library_id, currency) ON DELETE RESTRICT`
- `PK_superadmin_billing_payment_receipts` — `PRIMARY KEY (id)`
- `UQ_superadmin_billing_payment_receipts_journal` — `UNIQUE (journal_id)`
- `UQ_superadmin_billing_payment_receipts_provider_ref` — `UNIQUE (provider_key, provider_account_ref, provider_reference)`

**Indexes**

```sql
CREATE INDEX "IDX_sa_billing_receipts_provider_time" ON public.superadmin_billing_payment_receipts USING btree (provider_key, occurred_at);
CREATE INDEX "IDX_superadmin_billing_payment_receipts_invoice_scope" ON public.superadmin_billing_payment_receipts USING btree (invoice_id, library_id, currency);
CREATE INDEX "IDX_superadmin_billing_payment_receipts_library_time" ON public.superadmin_billing_payment_receipts USING btree (library_id, occurred_at);
CREATE UNIQUE INDEX "PK_superadmin_billing_payment_receipts" ON public.superadmin_billing_payment_receipts USING btree (id);
CREATE UNIQUE INDEX "UQ_superadmin_billing_payment_receipts_journal" ON public.superadmin_billing_payment_receipts USING btree (journal_id);
CREATE UNIQUE INDEX "UQ_superadmin_billing_payment_receipts_provider_ref" ON public.superadmin_billing_payment_receipts USING btree (provider_key, provider_account_ref, provider_reference);
```

**Triggers**

```sql
CREATE TRIGGER tr_sa_billing_receipt_activation BEFORE INSERT ON superadmin_billing_payment_receipts FOR EACH ROW EXECUTE FUNCTION sa_billing_evidence_activation_guard();
CREATE TRIGGER tr_sa_billing_receipt_immutable BEFORE DELETE OR UPDATE ON superadmin_billing_payment_receipts FOR EACH ROW EXECUTE FUNCTION sa_billing_evidence_reject_change();
CREATE TRIGGER tr_sa_billing_receipt_truncate BEFORE TRUNCATE ON superadmin_billing_payment_receipts FOR EACH STATEMENT EXECUTE FUNCTION sa_billing_evidence_reject_change();
```

<a id="master-superadmin-communication-notices-records"></a>

### Master · public.superadmin_communication_notices_records

**17 columns** · 2 named constraints excluding NOT NULL · 2 indexes · 0 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-migrations/1796479600018-SuperadminCommunicationNotices-CreateNoticesRecords.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-settings/settings-support`, `backend-superadmin/superadmin-modules/superadmin-communication/communication-notices`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `text` | yes | — |
| 2 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `deleted_at` | `timestamp with time zone` | no | — |
| 4 | `title` | `text` | yes | `''::text` |
| 5 | `message` | `text` | yes | `''::text` |
| 6 | `valid_till` | `text` | yes | `''::text` |
| 7 | `target_libraries_count` | `integer` | yes | `0` |
| 8 | `status` | `text` | yes | `'ACTIVE'::text` |
| 9 | `posted_by` | `text` | no | — |
| 10 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 11 | `last_broadcast_at` | `timestamp with time zone` | no | — |
| 12 | `priority` | `text` | yes | `'STANDARD'::text` |
| 13 | `category` | `text` | yes | `'Operational Bulletin'::text` |
| 14 | `audience_scope` | `text` | yes | `'ALL_LIBRARIES'::text` |
| 15 | `target_library_ids` | `jsonb` | yes | `'[]'::jsonb` |
| 16 | `target_roles` | `jsonb` | yes | `'["ADMIN", "MANAGER"]'::jsonb` |
| 17 | `delivery_channels` | `jsonb` | yes | `'["IN_APP"]'::jsonb` |

**Constraints**

- `CHK_sa_comm_notices_audience_scope` — `CHECK (audience_scope = ANY (ARRAY['ALL_LIBRARIES'::text, 'SPECIFIC_LIBRARIES'::text]))`
- `superadmin_communication_notices_records_pkey` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX idx_sa_comm_notices_status_updated ON public.superadmin_communication_notices_records USING btree (status, updated_at DESC) WHERE (deleted_at IS NULL);
CREATE UNIQUE INDEX superadmin_communication_notices_records_pkey ON public.superadmin_communication_notices_records USING btree (id);
```

<a id="master-superadmin-data-archival-policies-records"></a>

### Master · public.superadmin_data_archival_policies_records

**25 columns** · 1 named constraints excluding NOT NULL · 1 indexes · 0 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention/retention-policy-migrations/1796479600020-SuperadminDataArchivalRetentionPolicy-CreatePoliciesRecordsTable.ts`.

Repository locations with an explicit SQL reference: `backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention`, `backend-superadmin/superadmin-modules/superadmin-data/data-overview`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `text` | yes | — |
| 2 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `deleted_at` | `timestamp with time zone` | no | — |
| 4 | `archive_after_days` | `integer` | yes | `365` |
| 5 | `purge_after_days` | `integer` | yes | `1095` |
| 6 | `legal_hold_enabled` | `boolean` | yes | `false` |
| 7 | `rule_id` | `text` | no | — |
| 8 | `entity_type` | `text` | no | — |
| 9 | `description` | `text` | no | — |
| 10 | `retention_period_days` | `integer` | no | — |
| 11 | `post_retention_action` | `text` | no | — |
| 12 | `target_storage_tier` | `text` | no | — |
| 13 | `is_enabled` | `boolean` | no | — |
| 14 | `legal_hold_count` | `integer` | no | — |
| 15 | `auto_purge_schedule` | `text` | no | — |
| 16 | `last_run_at` | `text` | no | — |
| 17 | `next_run_at` | `text` | no | — |
| 18 | `record_id` | `text` | no | — |
| 19 | `status` | `text` | no | — |
| 20 | `legal_hold` | `boolean` | yes | `false` |
| 21 | `reason` | `text` | no | — |
| 22 | `actor_id` | `text` | no | — |
| 23 | `title` | `text` | no | — |
| 24 | `summary` | `text` | no | — |
| 25 | `tenant_name` | `text` | no | — |

**Constraints**

- `superadmin_data_archival_policies_records_pkey` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE UNIQUE INDEX superadmin_data_archival_policies_records_pkey ON public.superadmin_data_archival_policies_records USING btree (id);
```

<a id="master-superadmin-export-management-jobs"></a>

### Master · public.superadmin_export_management_jobs

**15 columns** · 1 named constraints excluding NOT NULL · 2 indexes · 0 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-migrations/1796479600021-SuperadminExportManagement-CreateJobsTable.ts`.

Repository locations with an explicit SQL reference: `backend-superadmin/superadmin-modules/superadmin-data/data-export-management`, `backend-superadmin/superadmin-modules/superadmin-data/data-overview`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `dataset` | `text` | yes | — |
| 3 | `format` | `text` | yes | — |
| 4 | `status` | `text` | yes | — |
| 5 | `library_id` | `uuid` | no | — |
| 6 | `requested_by` | `text` | no | — |
| 7 | `reason` | `text` | no | — |
| 8 | `artifact_ref` | `text` | no | — |
| 9 | `sha256_checksum` | `text` | no | — |
| 10 | `size_bytes` | `bigint` | no | — |
| 11 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 12 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 13 | `scope` | `text` | yes | `'TENANT'::text` |
| 14 | `branch_id` | `uuid` | no | — |
| 15 | `metadata` | `jsonb` | yes | `'{}'::jsonb` |

**Constraints**

- `superadmin_export_management_jobs_pkey` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_sa_export_jobs_status_created" ON public.superadmin_export_management_jobs USING btree (status, created_at DESC);
CREATE UNIQUE INDEX superadmin_export_management_jobs_pkey ON public.superadmin_export_management_jobs USING btree (id);
```

<a id="master-superadmin-features-overview-records"></a>

### Master · public.superadmin_features_overview_records

**16 columns** · 2 named constraints excluding NOT NULL · 3 indexes · 0 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-migrations/1796477300002-SuperadminFeaturesOverview-CreateRecordsTable.ts`.

Repository locations with an explicit SQL reference: `backend-superadmin/superadmin-modules/superadmin-branches/branches-overview`, `backend-superadmin/superadmin-modules/superadmin-features/features-overview`, `backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `module_id` | `text` | yes | — |
| 2 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `deleted_at` | `timestamp with time zone` | no | — |
| 4 | `module_key` | `text` | yes | `''::text` |
| 5 | `name` | `text` | yes | `''::text` |
| 6 | `description` | `text` | yes | `''::text` |
| 7 | `category` | `text` | yes | `'core'::text` |
| 8 | `min_plan_tier` | `text` | yes | `'Starter'::text` |
| 9 | `api_endpoints` | `jsonb` | yes | `'[]'::jsonb` |
| 10 | `platform_default` | `boolean` | yes | `false` |
| 11 | `starter_plan_allowed` | `boolean` | yes | `false` |
| 12 | `professional_plan_allowed` | `boolean` | yes | `false` |
| 13 | `enterprise_plan_allowed` | `boolean` | yes | `false` |
| 14 | `portal_scope` | `text` | yes | `'BOTH'::text` |
| 15 | `parent_module_id` | `text` | no | — |
| 16 | `is_core` | `boolean` | yes | `false` |

**Constraints**

- `CHK_sa_feat_ov_portal_scope` — `CHECK (portal_scope = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'BOTH'::text]))`
- `superadmin_features_overview_records_pkey` — `PRIMARY KEY (module_id)`

**Indexes**

```sql
CREATE INDEX "IDX_sa_feat_ov_portal_parent" ON public.superadmin_features_overview_records USING btree (portal_scope, parent_module_id) WHERE (deleted_at IS NULL);
CREATE INDEX "IDX_superadmin_features_overview_records_deleted_at" ON public.superadmin_features_overview_records USING btree (deleted_at);
CREATE UNIQUE INDEX superadmin_features_overview_records_pkey ON public.superadmin_features_overview_records USING btree (module_id);
```

<a id="master-superadmin-features-tenant-overrides-records"></a>

### Master · public.superadmin_features_tenant_overrides_records

**14 columns** · 2 named constraints excluding NOT NULL · 4 indexes · 0 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-features/features-overview/tenant-overrides-migrations/1796477200004-SuperadminFeaturesTenantOverrides-CreateRecordsTable.ts`.

Repository locations with an explicit SQL reference: `backend-superadmin/superadmin-modules/superadmin-features/features-overview`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `text` | yes | — |
| 2 | `tenant_id` | `text` | yes | — |
| 3 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `tenant_name` | `text` | yes | `''::text` |
| 6 | `branch_id` | `text` | no | — |
| 7 | `branch_name` | `text` | no | — |
| 8 | `module_id` | `text` | yes | `''::text` |
| 9 | `module_name` | `text` | yes | `''::text` |
| 10 | `override_status` | `text` | yes | `'Force_Enabled'::text` |
| 11 | `reason` | `text` | yes | `''::text` |
| 12 | `updated_by` | `text` | yes | `''::text` |
| 13 | `expires_at` | `text` | no | — |
| 14 | `portal_scope` | `text` | yes | `'BOTH'::text` |

**Constraints**

- `CHK_sa_feat_ovr_portal_scope` — `CHECK (portal_scope = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'BOTH'::text]))`
- `superadmin_features_tenant_overrides_records_pkey` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_sa_feat_ovr_tenant_portal_mod" ON public.superadmin_features_tenant_overrides_records USING btree (tenant_id, portal_scope, module_id) WHERE (deleted_at IS NULL);
CREATE INDEX "IDX_superadmin_features_tenant_overrides_records_tenant" ON public.superadmin_features_tenant_overrides_records USING btree (tenant_id, deleted_at);
CREATE INDEX idx_sa_features_overrides_tenant_module ON public.superadmin_features_tenant_overrides_records USING btree (tenant_id, module_id) WHERE (deleted_at IS NULL);
CREATE UNIQUE INDEX superadmin_features_tenant_overrides_records_pkey ON public.superadmin_features_tenant_overrides_records USING btree (id);
```

<a id="master-superadmin-import-migration-batches"></a>

### Master · public.superadmin_import_migration_batches

**20 columns** · 1 named constraints excluding NOT NULL · 3 indexes · 0 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-migrations/1796477600003-SuperadminImportMigration-CreateOperationalTables.ts`.

Repository locations with an explicit SQL reference: `backend-superadmin/superadmin-modules/superadmin-data/data-import-migration`, `backend-superadmin/superadmin-modules/superadmin-data/data-overview`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `library_id` | `text` | yes | — |
| 3 | `entity_type` | `text` | yes | — |
| 4 | `row_count` | `integer` | yes | — |
| 5 | `status` | `text` | yes | — |
| 6 | `requested_by` | `text` | no | — |
| 7 | `rolled_back_by` | `text` | no | — |
| 8 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 9 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 10 | `batch_number` | `text` | no | — |
| 11 | `original_file_name` | `text` | no | — |
| 12 | `file_size_bytes` | `bigint` | no | — |
| 13 | `duplicate_strategy` | `text` | no | — |
| 14 | `total_records` | `integer` | no | — |
| 15 | `imported_records` | `integer` | no | — |
| 16 | `failed_records` | `integer` | no | — |
| 17 | `duplicate_records` | `integer` | no | — |
| 18 | `rollback_snapshot_id` | `uuid` | no | — |
| 19 | `completed_at` | `timestamp with time zone` | no | — |
| 20 | `metadata` | `jsonb` | yes | `'{}'::jsonb` |

**Constraints**

- `superadmin_import_migration_batches_pkey` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_superadmin_import_migration_batches_library" ON public.superadmin_import_migration_batches USING btree (library_id, created_at DESC);
CREATE INDEX "IDX_superadmin_import_migration_batches_status_created" ON public.superadmin_import_migration_batches USING btree (status, created_at DESC);
CREATE UNIQUE INDEX superadmin_import_migration_batches_pkey ON public.superadmin_import_migration_batches USING btree (id);
```

<a id="master-superadmin-import-migration-errors"></a>

### Master · public.superadmin_import_migration_errors

**9 columns** · 1 named constraints excluding NOT NULL · 2 indexes · 0 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-migrations/1796477600003-SuperadminImportMigration-CreateOperationalTables.ts`.

Repository locations with an explicit SQL reference: `backend-superadmin/superadmin-modules/superadmin-data/data-import-migration`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `batch_id` | `uuid` | yes | — |
| 3 | `row_number` | `integer` | yes | — |
| 4 | `field_name` | `text` | yes | — |
| 5 | `error_code` | `text` | yes | — |
| 6 | `error_message` | `text` | yes | — |
| 7 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 8 | `severity` | `text` | yes | `'ERROR'::text` |
| 9 | `duplicate_identifier` | `text` | no | — |

**Constraints**

- `superadmin_import_migration_errors_pkey` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_superadmin_import_migration_errors_batch" ON public.superadmin_import_migration_errors USING btree (batch_id, row_number);
CREATE UNIQUE INDEX superadmin_import_migration_errors_pkey ON public.superadmin_import_migration_errors USING btree (id);
```

<a id="master-superadmin-integration-entitlements-plan-provider-entitlements"></a>

### Master · public.superadmin_integration_entitlements_plan_provider_entitlements

**8 columns** · 6 named constraints excluding NOT NULL · 3 indexes · 2 application triggers.

Entity: `SuperadminIntegrationEntitlementsPlanAccessEntitlementEntity` in `backend/src/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/plan-access-repositories/superadmin-integration-entitlements-plan-access-entitlement.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/plan-access-migrations/1796477700002-SuperadminIntegrationEntitlementsPlanAccess-CreateConditionalEntitlements.ts`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `plan_id` | `uuid` | yes | — |
| 6 | `provider_id` | `uuid` | yes | — |
| 7 | `allowed` | `boolean` | yes | `false` |
| 8 | `revision` | `integer` | yes | `0` |

**Constraints**

- `CHK_sa_plan_provider_retired` — `CHECK (deleted_at IS NULL OR allowed = false)`
- `CHK_sa_plan_provider_revision` — `CHECK (revision >= 0)`
- `FK_sa_plan_provider_plan` — `FOREIGN KEY (plan_id) REFERENCES superadmin_saas_plans(id) ON DELETE RESTRICT`
- `FK_sa_plan_provider_provider` — `FOREIGN KEY (provider_id) REFERENCES superadmin_integrations_integration_providers(id) ON DELETE RESTRICT`
- `PK_sa_plan_provider` — `PRIMARY KEY (id)`
- `UQ_sa_plan_provider_pair` — `UNIQUE (plan_id, provider_id)`

**Indexes**

```sql
CREATE INDEX "IDX_sa_plan_provider_provider" ON public.superadmin_integration_entitlements_plan_provider_entitlements USING btree (provider_id);
CREATE UNIQUE INDEX "PK_sa_plan_provider" ON public.superadmin_integration_entitlements_plan_provider_entitlements USING btree (id);
CREATE UNIQUE INDEX "UQ_sa_plan_provider_pair" ON public.superadmin_integration_entitlements_plan_provider_entitlements USING btree (plan_id, provider_id);
```

**Triggers**

```sql
CREATE TRIGGER sa_plan_provider_no_truncate BEFORE TRUNCATE ON superadmin_integration_entitlements_plan_provider_entitlements FOR EACH STATEMENT EXECUTE FUNCTION block_sa_plan_provider_write();
CREATE TRIGGER sa_plan_provider_no_write BEFORE INSERT OR DELETE OR UPDATE ON superadmin_integration_entitlements_plan_provider_entitlements FOR EACH STATEMENT EXECUTE FUNCTION block_sa_plan_provider_write();
```

<a id="master-superadmin-integration-entitlements-records"></a>

### Master · public.superadmin_integration_entitlements_records

**6 columns** · 1 named constraints excluding NOT NULL · 3 indexes · 0 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/plan-access-migrations/1796477700003-SuperadminIntegrationEntitlementsPlanAccess-CreateRecordsTable.ts`.

Repository locations with an explicit SQL reference: `backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `text` | yes | — |
| 2 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `deleted_at` | `timestamp with time zone` | no | — |
| 4 | `plan_code` | `text` | yes | `''::text` |
| 5 | `provider_key` | `text` | yes | `''::text` |
| 6 | `allowed` | `boolean` | yes | `false` |

**Constraints**

- `superadmin_integration_entitlements_records_pkey` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_superadmin_integration_entitlements_records_deleted" ON public.superadmin_integration_entitlements_records USING btree (deleted_at);
CREATE INDEX idx_sa_integration_entitlements_plan_provider ON public.superadmin_integration_entitlements_records USING btree (plan_code, provider_key) WHERE (deleted_at IS NULL);
CREATE UNIQUE INDEX superadmin_integration_entitlements_records_pkey ON public.superadmin_integration_entitlements_records USING btree (id);
```

<a id="master-superadmin-integrations-integration-providers"></a>

### Master · public.superadmin_integrations_integration_providers

**13 columns** · 9 named constraints excluding NOT NULL · 4 indexes · 2 application triggers.

Entity: `SuperadminIntegrationsProvidersProviderEntity` in `backend/src/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/providers-repositories/superadmin-integrations-providers-provider.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/providers-migrations/1796477700001-SuperadminIntegrationsProviders-CreateConditionalProviderMetadata.ts`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `name` | `text` | yes | — |
| 6 | `category` | `text` | yes | — |
| 7 | `provider_key` | `text` | yes | — |
| 8 | `environment` | `text` | yes | — |
| 9 | `status` | `text` | yes | — |
| 10 | `is_enabled` | `boolean` | yes | `false` |
| 11 | `credential_ref` | `text` | no | — |
| 12 | `notes` | `text` | no | — |
| 13 | `last_ping_at` | `timestamp with time zone` | no | — |

**Constraints**

- `CHK_sa_integration_provider_category` — `CHECK (category = ANY (ARRAY['payment'::text, 'messaging'::text, 'email'::text, 'storage'::text, 'hardware'::text, 'biometric'::text]))`
- `CHK_sa_integration_provider_env` — `CHECK (environment = ANY (ARRAY['Production'::text, 'Sandbox'::text]))`
- `CHK_sa_integration_provider_key` — `CHECK (provider_key ~ '^[a-z][a-z0-9_]{0,63}$'::text)`
- `CHK_sa_integration_provider_name` — `CHECK (length(btrim(name)) >= 1 AND length(btrim(name)) <= 128)`
- `CHK_sa_integration_provider_notes` — `CHECK (notes IS NULL OR length(notes) <= 4000)`
- `CHK_sa_integration_provider_secret` — `CHECK (credential_ref IS NULL)`
- `CHK_sa_integration_provider_status` — `CHECK (status = ANY (ARRAY['connected'::text, 'disconnected'::text, 'test_mode'::text, 'degraded'::text]))`
- `PK_sa_integration_provider` — `PRIMARY KEY (id)`
- `UQ_sa_integration_provider_key_env` — `UNIQUE (provider_key, environment)`

**Referenced by** [integration_diagnostic_events](#master-integration-diagnostic-events) (`FK_integration_diag_provider_id`), [superadmin_integration_entitlements_plan_provider_entitlements](#master-superadmin-integration-entitlements-plan-provider-entitlements) (`FK_sa_plan_provider_provider`).

**Indexes**

```sql
CREATE INDEX "IDX_sa_integration_provider_cat_env" ON public.superadmin_integrations_integration_providers USING btree (category, environment, is_enabled);
CREATE INDEX "IDX_sa_integration_provider_status" ON public.superadmin_integrations_integration_providers USING btree (status);
CREATE UNIQUE INDEX "PK_sa_integration_provider" ON public.superadmin_integrations_integration_providers USING btree (id);
CREATE UNIQUE INDEX "UQ_sa_integration_provider_key_env" ON public.superadmin_integrations_integration_providers USING btree (provider_key, environment);
```

**Triggers**

```sql
CREATE TRIGGER sa_provider_no_truncate BEFORE TRUNCATE ON superadmin_integrations_integration_providers FOR EACH STATEMENT EXECUTE FUNCTION block_sa_integration_provider_write();
CREATE TRIGGER sa_provider_no_write BEFORE INSERT OR DELETE OR UPDATE ON superadmin_integrations_integration_providers FOR EACH STATEMENT EXECUTE FUNCTION block_sa_integration_provider_write();
```

<a id="master-superadmin-integrations-logs-records"></a>

### Master · public.superadmin_integrations_logs_records

**13 columns** · 1 named constraints excluding NOT NULL · 3 indexes · 0 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/logs-migrations/1796477700005-SuperadminIntegrationsLogs-CreateRecordsTable.ts`.

Repository locations with an explicit SQL reference: `backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `text` | yes | — |
| 2 | `provider_key` | `text` | yes | — |
| 3 | `status_code` | `integer` | yes | — |
| 4 | `latency_ms` | `integer` | yes | — |
| 5 | `occurred_at` | `timestamp with time zone` | yes | `now()` |
| 6 | `deleted_at` | `timestamp with time zone` | no | — |
| 7 | `category` | `text` | no | — |
| 8 | `direction` | `text` | no | — |
| 9 | `method` | `text` | no | — |
| 10 | `endpoint` | `text` | no | — |
| 11 | `request_id` | `text` | no | — |
| 12 | `request_payload` | `jsonb` | no | — |
| 13 | `response_payload` | `jsonb` | no | — |

**Constraints**

- `superadmin_integrations_logs_records_pkey` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_superadmin_integrations_logs_records_occurred" ON public.superadmin_integrations_logs_records USING btree (occurred_at DESC);
CREATE INDEX "IDX_superadmin_integrations_logs_records_provider" ON public.superadmin_integrations_logs_records USING btree (provider_key, occurred_at DESC);
CREATE UNIQUE INDEX superadmin_integrations_logs_records_pkey ON public.superadmin_integrations_logs_records USING btree (id);
```

<a id="master-superadmin-integrations-providers-records"></a>

### Master · public.superadmin_integrations_providers_records

**9 columns** · 1 named constraints excluding NOT NULL · 2 indexes · 0 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/providers-migrations/1796477700004-SuperadminIntegrationsProviders-CreateRecordsTable.ts`.

Repository locations with an explicit SQL reference: `backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `provider_key` | `text` | yes | — |
| 2 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `deleted_at` | `timestamp with time zone` | no | — |
| 4 | `enabled` | `boolean` | yes | `false` |
| 5 | `environment` | `text` | yes | `'SANDBOX'::text` |
| 6 | `name` | `text` | no | — |
| 7 | `category` | `text` | no | — |
| 8 | `credentials_masked` | `jsonb` | no | — |
| 9 | `notes` | `text` | no | — |

**Constraints**

- `superadmin_integrations_providers_records_pkey` — `PRIMARY KEY (provider_key)`

**Indexes**

```sql
CREATE INDEX "IDX_superadmin_integrations_providers_records_deleted" ON public.superadmin_integrations_providers_records USING btree (deleted_at);
CREATE UNIQUE INDEX superadmin_integrations_providers_records_pkey ON public.superadmin_integrations_providers_records USING btree (provider_key);
```

<a id="master-superadmin-legal-holds"></a>

### Master · public.superadmin_legal_holds

**7 columns** · 5 named constraints excluding NOT NULL · 3 indexes · 2 application triggers.

Entity: `SuperadminDataArchivalRetentionPolicyLegalHoldEntity` in `backend/src/backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention/retention-policy-repositories/superadmin-data-archival-retention-policy-legal-hold.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention/retention-policy-migrations/1796477500003-SuperadminDataArchivalRetentionPolicy-CreateConditionalResilience.ts`.

Repository locations with an explicit SQL reference: `backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 3 | `archive_record_id` | `uuid` | yes | — |
| 4 | `action` | `text` | yes | — |
| 5 | `actor_id` | `uuid` | yes | — |
| 6 | `reason` | `text` | no | — |
| 7 | `occurred_at` | `timestamp with time zone` | yes | — |

**Constraints**

- `CHK_superadmin_legal_holds_action` — `CHECK (action = ANY (ARRAY['HOLD'::text, 'RELEASE'::text]))`
- `CHK_superadmin_legal_holds_reason` — `CHECK (reason IS NOT NULL AND length(btrim(reason)) >= 1 AND length(btrim(reason)) <= 4000)`
- `FK_superadmin_legal_holds_actor_id` — `FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE RESTRICT`
- `FK_superadmin_legal_holds_archive_record_id` — `FOREIGN KEY (archive_record_id) REFERENCES superadmin_archive_records(id) ON DELETE RESTRICT`
- `PK_superadmin_legal_holds` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_superadmin_legal_holds_actor" ON public.superadmin_legal_holds USING btree (actor_id);
CREATE INDEX "IDX_superadmin_legal_holds_record_time" ON public.superadmin_legal_holds USING btree (archive_record_id, occurred_at);
CREATE UNIQUE INDEX "PK_superadmin_legal_holds" ON public.superadmin_legal_holds USING btree (id);
```

**Triggers**

```sql
CREATE TRIGGER archive_candidate_no_truncate BEFORE TRUNCATE ON superadmin_legal_holds FOR EACH STATEMENT EXECUTE FUNCTION block_superadmin_archive_candidate_write();
CREATE TRIGGER archive_candidate_no_write BEFORE INSERT OR DELETE OR UPDATE ON superadmin_legal_holds FOR EACH STATEMENT EXECUTE FUNCTION block_superadmin_archive_candidate_write();
```

<a id="master-superadmin-libraries-onboarding-setups"></a>

### Master · public.superadmin_libraries_onboarding_setups

**16 columns** · 12 named constraints excluding NOT NULL · 4 indexes · 0 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

Registered migration source mentioning table creation: `backend/src/core/database/legacy-migrations/1796475552644-SuperadminLibrariesOnboardingSetup-CreateDrafts.ts`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `library_id` | `uuid` | no | — |
| 6 | `created_by_id` | `uuid` | yes | — |
| 7 | `library_name` | `text` | yes | — |
| 8 | `address` | `text` | yes | — |
| 9 | `city` | `text` | yes | — |
| 10 | `gst` | `text` | no | — |
| 11 | `seat_count` | `integer` | yes | — |
| 12 | `seat_prefix` | `character varying(3)` | yes | — |
| 13 | `shift_draft` | `jsonb` | yes | — |
| 14 | `plan_draft` | `jsonb` | yes | — |
| 15 | `workflow_view` | `text` | yes | — |
| 16 | `revision` | `integer` | yes | — |

**Constraints**

- `CHK_superadmin_libraries_onboarding_setups_address` — `CHECK (length(btrim(address)) >= 5 AND length(btrim(address)) <= 300)`
- `CHK_superadmin_libraries_onboarding_setups_city` — `CHECK (length(btrim(city)) >= 2 AND length(btrim(city)) <= 120)`
- `CHK_superadmin_libraries_onboarding_setups_name` — `CHECK (length(btrim(library_name)) >= 2 AND length(btrim(library_name)) <= 120)`
- `CHK_superadmin_libraries_onboarding_setups_plans` — `CHECK ( CASE     WHEN jsonb_typeof(plan_draft) = 'array'::text THEN jsonb_array_length(plan_draft) >= 1 AND jsonb_array_length(plan_draft) <= 100     ELSE false END)`
- `CHK_superadmin_libraries_onboarding_setups_prefix` — `CHECK (length(btrim(seat_prefix::text)) >= 1 AND length(btrim(seat_prefix::text)) <= 3)`
- `CHK_superadmin_libraries_onboarding_setups_revision` — `CHECK (revision >= 0)`
- `CHK_superadmin_libraries_onboarding_setups_seats` — `CHECK (seat_count >= 1 AND seat_count <= 9999)`
- `CHK_superadmin_libraries_onboarding_setups_shifts` — `CHECK ( CASE     WHEN jsonb_typeof(shift_draft) = 'array'::text THEN jsonb_array_length(shift_draft) >= 1 AND jsonb_array_length(shift_draft) <= 100     ELSE false END)`
- `CHK_superadmin_libraries_onboarding_setups_workflow` — `CHECK (workflow_view = 'overview'::text)`
- `FK_superadmin_libraries_onboarding_setups_libraries_library_id` — `FOREIGN KEY (library_id) REFERENCES libraries(id) ON DELETE RESTRICT`
- `FK_superadmin_libraries_onboarding_setups_users_created_by_id` — `FOREIGN KEY (created_by_id) REFERENCES users(id) ON DELETE RESTRICT`
- `PK_superadmin_libraries_onboarding_setups` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_sa_lib_onboarding_creator_active" ON public.superadmin_libraries_onboarding_setups USING btree (created_by_id, created_at) WHERE ((library_id IS NULL) AND (deleted_at IS NULL));
CREATE INDEX "IDX_superadmin_libraries_onboarding_setups_created_by_id" ON public.superadmin_libraries_onboarding_setups USING btree (created_by_id);
CREATE INDEX "IDX_superadmin_libraries_onboarding_setups_library_id" ON public.superadmin_libraries_onboarding_setups USING btree (library_id);
CREATE UNIQUE INDEX "PK_superadmin_libraries_onboarding_setups" ON public.superadmin_libraries_onboarding_setups USING btree (id);
```

<a id="master-superadmin-messaging-tenant-wallets"></a>

### Master · public.superadmin_messaging_tenant_wallets

**7 columns** · 3 named constraints excluding NOT NULL · 2 indexes · 0 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/credit-overview-migrations/1796479600019-SuperadminMessagingWalletsCreditOverview-CreateTenantWalletsTable.ts`.

Repository locations with an explicit SQL reference: `backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `library_id` | `uuid` | yes | — |
| 2 | `balance_inr` | `integer` | yes | `0` |
| 3 | `wa_credits` | `integer` | yes | `0` |
| 4 | `sms_credits` | `integer` | yes | `0` |
| 5 | `monthly_spend_inr` | `integer` | yes | `0` |
| 6 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 7 | `deleted_at` | `timestamp with time zone` | no | — |

**Constraints**

- `CHK_msg_wallets_nonneg` — `CHECK (balance_inr >= 0 AND wa_credits >= 0 AND sms_credits >= 0 AND monthly_spend_inr >= 0)`
- `FK_msg_wallets_library_id` — `FOREIGN KEY (library_id) REFERENCES libraries(id) ON DELETE RESTRICT`
- `superadmin_messaging_tenant_wallets_pkey` — `PRIMARY KEY (library_id)`

**Indexes**

```sql
CREATE INDEX "IDX_msg_wallets_updated" ON public.superadmin_messaging_tenant_wallets USING btree (updated_at DESC);
CREATE UNIQUE INDEX superadmin_messaging_tenant_wallets_pkey ON public.superadmin_messaging_tenant_wallets USING btree (library_id);
```

<a id="master-superadmin-navigation-shell-alert-reads"></a>

### Master · public.superadmin_navigation_shell_alert_reads

**3 columns** · 2 named constraints excluding NOT NULL · 2 indexes · 0 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-navigation/navigation-shell/navigation-shell-migrations/1796479600027-SuperadminNavigationShell-CreateTables.ts`.

Repository locations with an explicit SQL reference: `backend-superadmin/superadmin-modules/superadmin-navigation/navigation-shell`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `alert_id` | `uuid` | yes | — |
| 2 | `actor_id` | `uuid` | yes | — |
| 3 | `read_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |

**Constraints**

- `FK_sa_nav_shell_reads_alert_id` — `FOREIGN KEY (alert_id) REFERENCES superadmin_navigation_shell_alerts(id) ON DELETE CASCADE`
- `PK_sa_nav_shell_alert_reads` — `PRIMARY KEY (alert_id, actor_id)`

**Indexes**

```sql
CREATE INDEX "IDX_sa_nav_shell_alert_reads_actor" ON public.superadmin_navigation_shell_alert_reads USING btree (actor_id);
CREATE UNIQUE INDEX "PK_sa_nav_shell_alert_reads" ON public.superadmin_navigation_shell_alert_reads USING btree (alert_id, actor_id);
```

<a id="master-superadmin-navigation-shell-alerts"></a>

### Master · public.superadmin_navigation_shell_alerts

**7 columns** · 2 named constraints excluding NOT NULL · 2 indexes · 0 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-navigation/navigation-shell/navigation-shell-migrations/1796479600027-SuperadminNavigationShell-CreateTables.ts`.

Repository locations with an explicit SQL reference: `backend-superadmin/superadmin-modules/superadmin-navigation/navigation-shell`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `title` | `text` | yes | — |
| 3 | `description` | `text` | yes | — |
| 4 | `tone` | `text` | yes | `'primary'::text` |
| 5 | `link` | `text` | no | — |
| 6 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 7 | `deleted_at` | `timestamp with time zone` | no | — |

**Constraints**

- `CHK_sa_nav_shell_alert_tone` — `CHECK (tone = ANY (ARRAY['success'::text, 'danger'::text, 'primary'::text, 'warning'::text]))`
- `superadmin_navigation_shell_alerts_pkey` — `PRIMARY KEY (id)`

**Referenced by** [superadmin_navigation_shell_alert_reads](#master-superadmin-navigation-shell-alert-reads) (`FK_sa_nav_shell_reads_alert_id`).

**Indexes**

```sql
CREATE INDEX "IDX_sa_nav_shell_alerts_active" ON public.superadmin_navigation_shell_alerts USING btree (created_at DESC) WHERE (deleted_at IS NULL);
CREATE UNIQUE INDEX superadmin_navigation_shell_alerts_pkey ON public.superadmin_navigation_shell_alerts USING btree (id);
```

<a id="master-superadmin-navigation-shell-preferences"></a>

### Master · public.superadmin_navigation_shell_preferences

**4 columns** · 2 named constraints excluding NOT NULL · 1 indexes · 0 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-navigation/navigation-shell/navigation-shell-migrations/1796479600027-SuperadminNavigationShell-CreateTables.ts`.

Repository locations with an explicit SQL reference: `backend-superadmin/superadmin-modules/superadmin-navigation/navigation-shell`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `actor_id` | `uuid` | yes | — |
| 2 | `density` | `text` | yes | `'comfortable'::text` |
| 3 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 4 | `updated_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |

**Constraints**

- `CHK_sa_nav_shell_pref_density` — `CHECK (density = ANY (ARRAY['compact'::text, 'comfortable'::text]))`
- `superadmin_navigation_shell_preferences_pkey` — `PRIMARY KEY (actor_id)`

**Indexes**

```sql
CREATE UNIQUE INDEX superadmin_navigation_shell_preferences_pkey ON public.superadmin_navigation_shell_preferences USING btree (actor_id);
```

<a id="master-superadmin-notifications-delivery-logs-records"></a>

### Master · public.superadmin_notifications_delivery_logs_records

**6 columns** · 3 named constraints excluding NOT NULL · 2 indexes · 0 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/delivery-logs-migrations/1796477800005-SuperadminNotificationsDeliveryLogs-CreateRecordsTable.ts`.

Repository locations with an explicit SQL reference: `backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `text` | yes | — |
| 2 | `channel` | `text` | yes | — |
| 3 | `recipient` | `text` | yes | — |
| 4 | `status` | `text` | yes | — |
| 5 | `sent_at` | `timestamp with time zone` | yes | `now()` |
| 6 | `deleted_at` | `timestamp with time zone` | no | — |

**Constraints**

- `CHK_notifications_delivery_logs_channel` — `CHECK (channel = ANY (ARRAY['EMAIL'::text, 'SMS'::text, 'WHATSAPP'::text]))`
- `CHK_notifications_delivery_logs_status` — `CHECK (status = ANY (ARRAY['DELIVERED'::text, 'SENT'::text, 'PENDING'::text, 'FAILED'::text, 'BOUNCED'::text]))`
- `superadmin_notifications_delivery_logs_records_pkey` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_notifications_delivery_logs_channel_sent" ON public.superadmin_notifications_delivery_logs_records USING btree (channel, sent_at DESC);
CREATE UNIQUE INDEX superadmin_notifications_delivery_logs_records_pkey ON public.superadmin_notifications_delivery_logs_records USING btree (id);
```

<a id="master-superadmin-notifications-dispatch-records"></a>

### Master · public.superadmin_notifications_dispatch_records

**23 columns** · 1 named constraints excluding NOT NULL · 3 indexes · 0 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/overview-dispatch-migrations/1796479500003-SuperadminNotificationsOverviewDispatch-CreateRecordsTable.ts`.

Repository locations with an explicit SQL reference: `backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `text` | yes | — |
| 2 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `deleted_at` | `timestamp with time zone` | no | — |
| 4 | `category` | `text` | yes | `''::text` |
| 5 | `title` | `text` | yes | `''::text` |
| 6 | `message` | `text` | no | — |
| 7 | `target_scope` | `text` | yes | `'GLOBAL'::text` |
| 8 | `target_account_id` | `text` | no | — |
| 9 | `target_role` | `text` | no | — |
| 10 | `target_account` | `jsonb` | no | — |
| 11 | `target_recipient` | `jsonb` | no | — |
| 12 | `channels` | `jsonb` | yes | `'[]'::jsonb` |
| 13 | `priority` | `text` | yes | `'NORMAL'::text` |
| 14 | `status` | `text` | yes | `'QUEUED'::text` |
| 15 | `failure_reason` | `text` | no | — |
| 16 | `retry_count` | `integer` | yes | `0` |
| 17 | `max_retries` | `integer` | no | — |
| 18 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 19 | `sent_at` | `timestamp with time zone` | no | — |
| 20 | `delivered_at` | `timestamp with time zone` | no | — |
| 21 | `last_retry_at` | `timestamp with time zone` | no | — |
| 22 | `idempotency_key` | `text` | no | — |
| 23 | `is_read` | `boolean` | yes | `false` |

**Constraints**

- `superadmin_notifications_dispatch_records_pkey` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_notifications_dispatch_records_updated" ON public.superadmin_notifications_dispatch_records USING btree (updated_at DESC);
CREATE INDEX idx_sa_notif_dispatch_status_scope ON public.superadmin_notifications_dispatch_records USING btree (status, target_scope, category) WHERE (deleted_at IS NULL);
CREATE UNIQUE INDEX superadmin_notifications_dispatch_records_pkey ON public.superadmin_notifications_dispatch_records USING btree (id);
```

<a id="master-superadmin-notifications-templates-records"></a>

### Master · public.superadmin_notifications_templates_records

**13 columns** · 1 named constraints excluding NOT NULL · 2 indexes · 0 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/templates-migrations/1796477800003-SuperadminNotificationsTemplates-CreateRecordsTable.ts`.

Repository locations with an explicit SQL reference: `backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `text` | yes | — |
| 2 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `deleted_at` | `timestamp with time zone` | no | — |
| 4 | `category` | `text` | no | — |
| 5 | `name` | `text` | yes | `''::text` |
| 6 | `description` | `text` | yes | `''::text` |
| 7 | `default_priority` | `text` | yes | `'NORMAL'::text` |
| 8 | `supported_channels` | `jsonb` | no | — |
| 9 | `variables` | `jsonb` | no | — |
| 10 | `channel_templates` | `jsonb` | no | — |
| 11 | `last_modified` | `text` | no | — |
| 12 | `modified_by` | `text` | no | — |
| 13 | `active` | `boolean` | yes | `true` |

**Constraints**

- `superadmin_notifications_templates_records_pkey` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_notifications_templates_records_updated" ON public.superadmin_notifications_templates_records USING btree (updated_at DESC);
CREATE UNIQUE INDEX superadmin_notifications_templates_records_pkey ON public.superadmin_notifications_templates_records USING btree (id);
```

<a id="master-superadmin-plan-feature-entitlements"></a>

### Master · public.superadmin_plan_feature_entitlements

**11 columns** · 6 named constraints excluding NOT NULL · 5 indexes · 2 application triggers.

Entity: `SuperadminFeaturesOverviewPlanFeatureEntitlementEntity` in `backend/src/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-repositories/superadmin-features-overview-plan-feature-entitlement.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-migrations/1796477300001-SuperadminFeaturesOverview-CreateConditionalEntitlements.ts`.

Repository locations with an explicit SQL reference: `backend-superadmin/superadmin-modules/superadmin-features/features-overview`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `plan_id` | `uuid` | yes | — |
| 6 | `feature_id` | `uuid` | yes | — |
| 7 | `allowed` | `boolean` | yes | — |
| 8 | `plan_revision` | `integer` | yes | — |
| 9 | `feature_revision` | `integer` | yes | — |
| 10 | `revision` | `integer` | yes | — |
| 11 | `updated_by_id` | `uuid` | yes | — |

**Constraints**

- `CHK_superadmin_plan_feature_entitlements_revision` — `CHECK (revision >= 0 AND plan_revision >= 0 AND feature_revision >= 0)`
- `FK_superadmin_plan_feature_entitlements_actor` — `FOREIGN KEY (updated_by_id) REFERENCES users(id) ON DELETE RESTRICT`
- `FK_superadmin_plan_feature_entitlements_feature` — `FOREIGN KEY (feature_id) REFERENCES feature_definitions(id) ON DELETE RESTRICT`
- `FK_superadmin_plan_feature_entitlements_plan` — `FOREIGN KEY (plan_id) REFERENCES superadmin_saas_plans(id) ON DELETE RESTRICT`
- `PK_superadmin_plan_feature_entitlements` — `PRIMARY KEY (id)`
- `UQ_superadmin_plan_feature_entitlements_plan_feature` — `UNIQUE (plan_id, feature_id)`

**Indexes**

```sql
CREATE INDEX "IDX_sa_plan_entitlements_plan_active" ON public.superadmin_plan_feature_entitlements USING btree (plan_id, allowed) WHERE (deleted_at IS NULL);
CREATE INDEX "IDX_superadmin_plan_feature_entitlements_actor" ON public.superadmin_plan_feature_entitlements USING btree (updated_by_id);
CREATE INDEX "IDX_superadmin_plan_feature_entitlements_feature" ON public.superadmin_plan_feature_entitlements USING btree (feature_id);
CREATE UNIQUE INDEX "PK_superadmin_plan_feature_entitlements" ON public.superadmin_plan_feature_entitlements USING btree (id);
CREATE UNIQUE INDEX "UQ_superadmin_plan_feature_entitlements_plan_feature" ON public.superadmin_plan_feature_entitlements USING btree (plan_id, feature_id);
```

**Triggers**

```sql
CREATE TRIGGER candidate_no_truncate BEFORE TRUNCATE ON superadmin_plan_feature_entitlements FOR EACH STATEMENT EXECUTE FUNCTION block_plan_feature_entitlement_candidate_write();
CREATE TRIGGER candidate_no_write BEFORE INSERT OR DELETE OR UPDATE ON superadmin_plan_feature_entitlements FOR EACH STATEMENT EXECUTE FUNCTION block_plan_feature_entitlement_candidate_write();
```

<a id="master-superadmin-plans-promotion-redemptions"></a>

### Master · public.superadmin_plans_promotion_redemptions

**7 columns** · 6 named constraints excluding NOT NULL · 5 indexes · 2 application triggers.

Entity: `SuperadminPlansPromotionsPromotionRedemptionEntity` in `backend/src/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-repositories/superadmin-plans-promotions-promotion-redemption.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-migrations/1796477900004-SuperadminPlansPromotions-CreateConditionalRedemptions.ts`.

Repository locations with an explicit SQL reference: `backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview`, `backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions`, `backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 3 | `promotion_id` | `uuid` | yes | — |
| 4 | `library_id` | `uuid` | yes | — |
| 5 | `subscription_id` | `uuid` | no | — |
| 6 | `redeemed_at` | `timestamp with time zone` | yes | — |
| 7 | `idempotency_key` | `uuid` | yes | — |

**Constraints**

- `CHK_sa_promo_redemption_redeemed_at` — `CHECK (redeemed_at <= created_at)`
- `FK_sa_promo_redemption_0` — `FOREIGN KEY (promotion_id) REFERENCES superadmin_saas_promotions(id) ON DELETE RESTRICT`
- `FK_sa_promo_redemption_1` — `FOREIGN KEY (library_id) REFERENCES libraries(id) ON DELETE RESTRICT`
- `FK_sa_promo_redemption_2` — `FOREIGN KEY (subscription_id, library_id) REFERENCES superadmin_saas_subscriptions(id, library_id) ON DELETE RESTRICT`
- `PK_sa_promo_redemption` — `PRIMARY KEY (id)`
- `UQ_sa_promo_redemption_0` — `UNIQUE (library_id, idempotency_key)`

**Indexes**

```sql
CREATE INDEX "IDX_sa_promo_redemption_0" ON public.superadmin_plans_promotion_redemptions USING btree (promotion_id);
CREATE INDEX "IDX_sa_promo_redemption_1" ON public.superadmin_plans_promotion_redemptions USING btree (subscription_id, library_id);
CREATE INDEX "IDX_sa_promo_redemption_promo_lib" ON public.superadmin_plans_promotion_redemptions USING btree (promotion_id, library_id);
CREATE UNIQUE INDEX "PK_sa_promo_redemption" ON public.superadmin_plans_promotion_redemptions USING btree (id);
CREATE UNIQUE INDEX "UQ_sa_promo_redemption_0" ON public.superadmin_plans_promotion_redemptions USING btree (library_id, idempotency_key);
```

**Triggers**

```sql
CREATE TRIGGER sa_promo_redemption_append_only BEFORE DELETE OR UPDATE ON superadmin_plans_promotion_redemptions FOR EACH STATEMENT EXECUTE FUNCTION block_sa_promo_redemption_write();
CREATE TRIGGER sa_promo_redemption_no_truncate BEFORE TRUNCATE ON superadmin_plans_promotion_redemptions FOR EACH STATEMENT EXECUTE FUNCTION block_sa_promo_redemption_write();
```

<a id="master-superadmin-platform-feature-defaults"></a>

### Master · public.superadmin_platform_feature_defaults

**10 columns** · 4 named constraints excluding NOT NULL · 2 indexes · 2 application triggers.

Entity: `SuperadminFeaturesOverviewPlatformFeatureDefaultEntity` in `backend/src/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-repositories/superadmin-features-overview-platform-feature-default.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-migrations/1796477200002-SuperadminFeaturesOverview-CreateConditionalDefaults.ts`.

Repository locations with an explicit SQL reference: `backend-superadmin/superadmin-modules/superadmin-features/features-overview`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `feature_id` | `uuid` | yes | — |
| 6 | `platform_default` | `boolean` | yes | — |
| 7 | `starter_plan_allowed` | `boolean` | yes | — |
| 8 | `professional_plan_allowed` | `boolean` | yes | — |
| 9 | `enterprise_plan_allowed` | `boolean` | yes | — |
| 10 | `revision` | `integer` | yes | — |

**Constraints**

- `CHK_superadmin_platform_feature_defaults_revision` — `CHECK (revision >= 0)`
- `FK_superadmin_platform_feature_defaults_feature` — `FOREIGN KEY (feature_id) REFERENCES feature_definitions(id) ON DELETE RESTRICT`
- `PK_superadmin_platform_feature_defaults` — `PRIMARY KEY (id)`
- `UQ_superadmin_platform_feature_defaults_feature` — `UNIQUE (feature_id)`

**Indexes**

```sql
CREATE UNIQUE INDEX "PK_superadmin_platform_feature_defaults" ON public.superadmin_platform_feature_defaults USING btree (id);
CREATE UNIQUE INDEX "UQ_superadmin_platform_feature_defaults_feature" ON public.superadmin_platform_feature_defaults USING btree (feature_id);
```

**Triggers**

```sql
CREATE TRIGGER candidate_no_truncate BEFORE TRUNCATE ON superadmin_platform_feature_defaults FOR EACH STATEMENT EXECUTE FUNCTION block_superadmin_platform_feature_defaults_candidate_write();
CREATE TRIGGER candidate_no_write BEFORE INSERT OR DELETE OR UPDATE ON superadmin_platform_feature_defaults FOR EACH STATEMENT EXECUTE FUNCTION block_superadmin_platform_feature_defaults_candidate_write();
```

<a id="master-superadmin-restore-operations-records"></a>

### Master · public.superadmin_restore_operations_records

**10 columns** · 3 named constraints excluding NOT NULL · 3 indexes · 0 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-data/data-restore-operations/operations-migrations/1796477500003-SuperadminRestoreOperations-CreateRecordsTable.ts`.

Repository locations with an explicit SQL reference: `backend-superadmin/superadmin-modules/superadmin-data/data-overview`, `backend-superadmin/superadmin-modules/superadmin-data/data-restore-operations`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `text` | yes | — |
| 2 | `snapshot_id` | `uuid` | yes | — |
| 3 | `target_library_id` | `uuid` | no | — |
| 4 | `operation_type` | `text` | yes | — |
| 5 | `status` | `text` | yes | — |
| 6 | `reason` | `text` | yes | — |
| 7 | `actor_id` | `text` | yes | — |
| 8 | `checksum_verified` | `boolean` | yes | `false` |
| 9 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 10 | `deleted_at` | `timestamp with time zone` | no | — |

**Constraints**

- `CHK_restore_operations_status` — `CHECK (status = ANY (ARRAY['PENDING_VERIFICATION'::text, 'VERIFIED_READY'::text, 'QUEUED'::text, 'RUNNING'::text, 'COMPLETED'::text, 'FAILED'::text]))`
- `CHK_restore_operations_type` — `CHECK (operation_type = ANY (ARRAY['RESTORE'::text, 'SANDBOX_DRILL'::text]))`
- `superadmin_restore_operations_records_pkey` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_restore_operations_records_created" ON public.superadmin_restore_operations_records USING btree (created_at DESC);
CREATE INDEX "IDX_restore_operations_records_snapshot" ON public.superadmin_restore_operations_records USING btree (snapshot_id);
CREATE UNIQUE INDEX superadmin_restore_operations_records_pkey ON public.superadmin_restore_operations_records USING btree (id);
```

<a id="master-superadmin-retention-rules"></a>

### Master · public.superadmin_retention_rules

**13 columns** · 9 named constraints excluding NOT NULL · 3 indexes · 2 application triggers.

Entity: `SuperadminDataArchivalRetentionPolicyRetentionRuleEntity` in `backend/src/backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention/retention-policy-repositories/superadmin-data-archival-retention-policy-retention-rule.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention/retention-policy-migrations/1796477500003-SuperadminDataArchivalRetentionPolicy-CreateConditionalResilience.ts`.

Repository locations with an explicit SQL reference: `backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `entity_type` | `text` | yes | — |
| 6 | `description` | `text` | yes | — |
| 7 | `retention_period_days` | `integer` | yes | — |
| 8 | `post_retention_action` | `text` | yes | — |
| 9 | `target_storage_tier` | `text` | yes | — |
| 10 | `is_enabled` | `boolean` | yes | — |
| 11 | `auto_purge_schedule` | `text` | no | — |
| 12 | `next_run_at` | `timestamp with time zone` | no | — |
| 13 | `last_run_at` | `timestamp with time zone` | no | — |

**Constraints**

- `CHK_superadmin_retention_rules_action` — `CHECK (post_retention_action = ANY (ARRAY['ARCHIVE_TO_COLD_STORAGE'::text, 'HARD_PURGE'::text, 'LEGAL_HOLD'::text]))`
- `CHK_superadmin_retention_rules_description` — `CHECK (length(btrim(description)) >= 1 AND length(btrim(description)) <= 4000)`
- `CHK_superadmin_retention_rules_not_deleted` — `CHECK (deleted_at IS NULL)`
- `CHK_superadmin_retention_rules_period` — `CHECK (retention_period_days > 0)`
- `CHK_superadmin_retention_rules_schedule` — `CHECK (auto_purge_schedule IS NULL OR (auto_purge_schedule = ANY (ARRAY['DAILY'::text, 'WEEKLY'::text, 'MONTHLY'::text])))`
- `CHK_superadmin_retention_rules_tier` — `CHECK (target_storage_tier = ANY (ARRAY['HOT_POSTGRES'::text, 'WARM_S3_STANDARD'::text, 'COLD_GLACIER_VAULT'::text]))`
- `CHK_superadmin_retention_rules_type` — `CHECK (entity_type = ANY (ARRAY['CLOSED_PATRONS'::text, 'EXPIRED_CIRCULATION_LOGS'::text, 'INACTIVE_FINANCIAL_INVOICES'::text, 'SECURITY_AUDIT_TRAILS'::text, 'ARCHIVED_SEAT_LOGS'::text]))`
- `PK_superadmin_retention_rules` — `PRIMARY KEY (id)`
- `UQ_superadmin_retention_rules_type` — `UNIQUE (entity_type)`

**Referenced by** [superadmin_archive_records](#master-superadmin-archive-records) (`FK_superadmin_archive_records_retention_rule_id`).

**Indexes**

```sql
CREATE INDEX "IDX_superadmin_retention_rules_enabled_next" ON public.superadmin_retention_rules USING btree (is_enabled, next_run_at);
CREATE UNIQUE INDEX "PK_superadmin_retention_rules" ON public.superadmin_retention_rules USING btree (id);
CREATE UNIQUE INDEX "UQ_superadmin_retention_rules_type" ON public.superadmin_retention_rules USING btree (entity_type);
```

**Triggers**

```sql
CREATE TRIGGER archive_candidate_no_truncate BEFORE TRUNCATE ON superadmin_retention_rules FOR EACH STATEMENT EXECUTE FUNCTION block_superadmin_archive_candidate_write();
CREATE TRIGGER archive_candidate_no_write BEFORE INSERT OR DELETE OR UPDATE ON superadmin_retention_rules FOR EACH STATEMENT EXECUTE FUNCTION block_superadmin_archive_candidate_write();
```

<a id="master-superadmin-saas-plans"></a>

### Master · public.superadmin_saas_plans

**29 columns** · 11 named constraints excluding NOT NULL · 5 indexes · 0 application triggers.

Entity: `SuperadminPlansPricingCatalogPricingPlanEntity` in `backend/src/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-repositories/superadmin-plans-pricing-catalog-pricing-plan.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-migrations/1796476200001-SuperadminPlansPricingCatalog-CreatePlans.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-settings/settings-profile`, `backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports`, `backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports`, `backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices`, `backend-superadmin/superadmin-modules/superadmin-branches/branches-overview`, `backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center`, `backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview`, `backend-superadmin/superadmin-modules/superadmin-features/features-overview`, `backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview`, `backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview`, `backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog`, `backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions`, `backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview`, `backend-superadmin/superadmin-modules/superadmin-usage/usage-overview`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `name` | `text` | yes | — |
| 6 | `currency` | `character(3)` | yes | — |
| 7 | `monthly_minor` | `bigint` | yes | — |
| 8 | `yearly_minor` | `bigint` | no | — |
| 9 | `half_yearly_minor` | `bigint` | no | — |
| 10 | `branch_limit` | `integer` | no | — |
| 11 | `member_limit` | `integer` | no | — |
| 12 | `admin_limit` | `integer` | no | — |
| 13 | `staff_limit` | `integer` | no | — |
| 14 | `sms_credits` | `integer` | no | — |
| 15 | `whatsapp_credits` | `integer` | no | — |
| 16 | `trial_days` | `integer` | no | — |
| 17 | `storage_limit_bytes` | `bigint` | no | — |
| 18 | `api_access` | `boolean` | no | — |
| 19 | `export_access` | `boolean` | no | — |
| 20 | `advanced_reports` | `boolean` | no | — |
| 21 | `free_trial` | `boolean` | no | — |
| 22 | `backup_policy` | `text` | no | — |
| 23 | `support_level` | `text` | no | — |
| 24 | `tier_type` | `text` | no | — |
| 25 | `is_popular` | `boolean` | yes | — |
| 26 | `active` | `boolean` | yes | — |
| 27 | `revision` | `integer` | yes | — |
| 28 | `seat_limit` | `integer` | no | — |
| 29 | `locker_limit` | `integer` | no | — |

**Constraints**

- `CHK_superadmin_saas_plans_backup` — `CHECK (backup_policy IS NULL OR (backup_policy = ANY (ARRAY['DAILY'::text, 'WEEKLY'::text, 'REALTIME'::text])))`
- `CHK_superadmin_saas_plans_currency` — `CHECK (currency ~ '^[A-Z]{3}$'::text)`
- `CHK_superadmin_saas_plans_limits` — `CHECK ((branch_limit IS NULL OR branch_limit >= 0) AND (member_limit IS NULL OR member_limit >= 0) AND (admin_limit IS NULL OR admin_limit >= 0) AND (staff_limit IS NULL OR staff_limit >= 0) AND (seat_limit IS NULL OR seat_limit >= 0) AND (locker_limit IS NULL OR locker_limit >= 0) AND (sms_credits IS NULL OR sms_credits >= 0) AND (whatsapp_credits IS NULL OR whatsapp_credits >= 0) AND (storage_limit_bytes IS NULL OR storage_limit_bytes >= 0))`
- `CHK_superadmin_saas_plans_money` — `CHECK (monthly_minor >= 0 AND (yearly_minor IS NULL OR yearly_minor >= 0) AND (half_yearly_minor IS NULL OR half_yearly_minor >= 0))`
- `CHK_superadmin_saas_plans_name` — `CHECK (length(btrim(name)) >= 1 AND length(btrim(name)) <= 200)`
- `CHK_superadmin_saas_plans_retire` — `CHECK (deleted_at IS NULL OR active = false)`
- `CHK_superadmin_saas_plans_revision` — `CHECK (revision >= 0)`
- `CHK_superadmin_saas_plans_support` — `CHECK (support_level IS NULL OR (support_level = ANY (ARRAY['STANDARD'::text, 'PRIORITY'::text, 'DEDICATED'::text])))`
- `CHK_superadmin_saas_plans_tier` — `CHECK (tier_type IS NULL OR (tier_type = ANY (ARRAY['STARTER'::text, 'PROFESSIONAL'::text, 'ENTERPRISE'::text, 'CUSTOM'::text])))`
- `CHK_superadmin_saas_plans_trial` — `CHECK (free_trial IS TRUE AND trial_days IS NOT NULL AND trial_days > 0 OR free_trial IS NOT TRUE AND trial_days IS NULL)`
- `PK_superadmin_saas_plans` — `PRIMARY KEY (id)`

**Referenced by** [superadmin_integration_entitlements_plan_provider_entitlements](#master-superadmin-integration-entitlements-plan-provider-entitlements) (`FK_sa_plan_provider_plan`), [superadmin_plan_feature_entitlements](#master-superadmin-plan-feature-entitlements) (`FK_superadmin_plan_feature_entitlements_plan`), [superadmin_saas_subscriptions](#master-superadmin-saas-subscriptions) (`FK_superadmin_saas_subscriptions_plans_plan_id`).

**Indexes**

```sql
CREATE INDEX "IDX_sa_plans_popular_active" ON public.superadmin_saas_plans USING btree (is_popular, active) WHERE (deleted_at IS NULL);
CREATE INDEX "IDX_sa_plans_tier_active" ON public.superadmin_saas_plans USING btree (tier_type, active) WHERE (deleted_at IS NULL);
CREATE INDEX "IDX_superadmin_saas_plans_active" ON public.superadmin_saas_plans USING btree (active);
CREATE INDEX "IDX_superadmin_saas_plans_created_at" ON public.superadmin_saas_plans USING btree (created_at);
CREATE UNIQUE INDEX "PK_superadmin_saas_plans" ON public.superadmin_saas_plans USING btree (id);
```

<a id="master-superadmin-saas-promotions"></a>

### Master · public.superadmin_saas_promotions

**15 columns** · 8 named constraints excluding NOT NULL · 5 indexes · 0 application triggers.

Entity: `SuperadminPlansPromotionsPromotionEntity` in `backend/src/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-repositories/superadmin-plans-promotions-promotion.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-migrations/1796476200002-SuperadminPlansPromotions-CreatePromotions.ts`.

Repository locations with an explicit SQL reference: `backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview`, `backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions`, `backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `code` | `text` | yes | — |
| 6 | `description` | `text` | no | — |
| 7 | `active` | `boolean` | yes | — |
| 8 | `discount_kind` | `text` | yes | — |
| 9 | `discount_amount_minor` | `bigint` | no | — |
| 10 | `currency` | `character(3)` | no | — |
| 11 | `discount_percent` | `numeric(7,4)` | no | — |
| 12 | `expires_at` | `timestamp with time zone` | no | — |
| 13 | `max_uses` | `integer` | no | — |
| 14 | `revision` | `integer` | yes | — |
| 15 | `applicable_plan_ids` | `uuid[]` | no | — |

**Constraints**

- `CHK_sa_promotions_applicable_plan_ids` — `CHECK (applicable_plan_ids IS NULL OR array_position(applicable_plan_ids, NULL::uuid) IS NULL)`
- `CHK_superadmin_saas_promotions_code` — `CHECK (code ~ '^[A-Z0-9][A-Z0-9_-]{0,63}$'::text)`
- `CHK_superadmin_saas_promotions_discount` — `CHECK (discount_kind = 'FIXED'::text AND discount_amount_minor IS NOT NULL AND discount_amount_minor > 0 AND currency IS NOT NULL AND currency ~ '^[A-Z]{3}$'::text AND discount_percent IS NULL OR discount_kind = 'PERCENT'::text AND discount_percent IS NOT NULL AND discount_percent > 0::numeric AND discount_percent <= 100::numeric AND discount_amount_minor IS NULL AND currency IS NULL)`
- `CHK_superadmin_saas_promotions_max_uses` — `CHECK (max_uses IS NULL OR max_uses >= 0)`
- `CHK_superadmin_saas_promotions_retire` — `CHECK (deleted_at IS NULL OR active = false)`
- `CHK_superadmin_saas_promotions_revision` — `CHECK (revision >= 0)`
- `PK_superadmin_saas_promotions` — `PRIMARY KEY (id)`
- `UQ_superadmin_saas_promotions_code` — `UNIQUE (code)`

**Referenced by** [superadmin_plans_promotion_redemptions](#master-superadmin-plans-promotion-redemptions) (`FK_sa_promo_redemption_0`).

**Indexes**

```sql
CREATE INDEX "IDX_sa_promotions_active_expires" ON public.superadmin_saas_promotions USING btree (active, expires_at) WHERE (deleted_at IS NULL);
CREATE INDEX "IDX_superadmin_saas_promotions_active" ON public.superadmin_saas_promotions USING btree (active);
CREATE INDEX "IDX_superadmin_saas_promotions_expires_at" ON public.superadmin_saas_promotions USING btree (expires_at);
CREATE UNIQUE INDEX "PK_superadmin_saas_promotions" ON public.superadmin_saas_promotions USING btree (id);
CREATE UNIQUE INDEX "UQ_superadmin_saas_promotions_code" ON public.superadmin_saas_promotions USING btree (code);
```

<a id="master-superadmin-saas-subscriptions"></a>

### Master · public.superadmin_saas_subscriptions

**19 columns** · 13 named constraints excluding NOT NULL · 10 indexes · 0 application triggers.

Entity: `SuperadminSubscriptionsOverviewSubscriptionEntity` in `backend/src/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-repositories/superadmin-subscriptions-overview-subscription.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-migrations/1796476200003-SuperadminSubscriptionsOverview-CreateSubscriptions.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-settings/settings-profile`, `backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports`, `backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices`, `backend-superadmin/superadmin-modules/superadmin-branches/branches-overview`, `backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center`, `backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview`, `backend-superadmin/superadmin-modules/superadmin-features/features-overview`, `backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview`, `backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview`, `backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog`, `backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview`, `backend-superadmin/superadmin-modules/superadmin-usage/usage-overview`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `library_id` | `uuid` | yes | — |
| 6 | `plan_id` | `uuid` | yes | — |
| 7 | `billing_cycle` | `text` | yes | — |
| 8 | `status` | `text` | yes | — |
| 9 | `starts_at` | `timestamp with time zone` | yes | — |
| 10 | `expires_at` | `timestamp with time zone` | no | — |
| 11 | `renewal_date` | `date` | no | — |
| 12 | `recurring_amount_minor` | `bigint` | no | — |
| 13 | `currency` | `character(3)` | no | — |
| 14 | `grace_period_days` | `integer` | no | — |
| 15 | `auto_renewal` | `boolean` | no | — |
| 16 | `discount_percent` | `numeric(7,4)` | no | — |
| 17 | `revision` | `integer` | yes | — |
| 18 | `cancelled_at` | `timestamp with time zone` | no | — |
| 19 | `cancellation_reason` | `text` | no | — |

**Constraints**

- `CHK_sa_subs_cancelled` — `CHECK (cancelled_at IS NULL OR (status = ANY (ARRAY['CANCELLED'::text, 'EXPIRED'::text])))`
- `CHK_superadmin_saas_subscriptions_cycle` — `CHECK (billing_cycle = ANY (ARRAY['MONTHLY'::text, 'HALF_YEARLY'::text, 'YEARLY'::text]))`
- `CHK_superadmin_saas_subscriptions_dates` — `CHECK (expires_at IS NULL OR expires_at > starts_at)`
- `CHK_superadmin_saas_subscriptions_discount` — `CHECK (discount_percent IS NULL OR discount_percent >= 0::numeric AND discount_percent <= 100::numeric)`
- `CHK_superadmin_saas_subscriptions_grace` — `CHECK (grace_period_days IS NULL OR grace_period_days >= 0)`
- `CHK_superadmin_saas_subscriptions_money` — `CHECK (recurring_amount_minor IS NULL AND currency IS NULL AND (status = ANY (ARRAY['DRAFT'::text, 'TRIAL'::text])) OR recurring_amount_minor IS NOT NULL AND recurring_amount_minor >= 0 AND currency IS NOT NULL AND currency ~ '^[A-Z]{3}$'::text)`
- `CHK_superadmin_saas_subscriptions_retire` — `CHECK (deleted_at IS NULL OR (status = ANY (ARRAY['CANCELLED'::text, 'EXPIRED'::text])))`
- `CHK_superadmin_saas_subscriptions_revision` — `CHECK (revision >= 0)`
- `CHK_superadmin_saas_subscriptions_status` — `CHECK (status = ANY (ARRAY['DRAFT'::text, 'TRIAL'::text, 'ACTIVE'::text, 'PAST_DUE'::text, 'GRACE_PERIOD'::text, 'SUSPENDED'::text, 'CANCELLED'::text, 'EXPIRED'::text]))`
- `FK_superadmin_saas_subscriptions_libraries_library_id` — `FOREIGN KEY (library_id) REFERENCES libraries(id) ON DELETE RESTRICT`
- `FK_superadmin_saas_subscriptions_plans_plan_id` — `FOREIGN KEY (plan_id) REFERENCES superadmin_saas_plans(id) ON DELETE RESTRICT`
- `PK_superadmin_saas_subscriptions` — `PRIMARY KEY (id)`
- `UQ_superadmin_saas_subscriptions_id_library_id` — `UNIQUE (id, library_id)`

**Referenced by** [superadmin_billing_invoices](#master-superadmin-billing-invoices) (`FK_superadmin_billing_invoices_subscription_library`), [superadmin_plans_promotion_redemptions](#master-superadmin-plans-promotion-redemptions) (`FK_sa_promo_redemption_2`).

**Indexes**

```sql
CREATE INDEX "IDX_sa_subs_library_created" ON public.superadmin_saas_subscriptions USING btree (library_id, created_at) WHERE (deleted_at IS NULL);
CREATE INDEX "IDX_sa_subs_renewal_date" ON public.superadmin_saas_subscriptions USING btree (renewal_date) WHERE (deleted_at IS NULL);
CREATE INDEX "IDX_sa_subs_status_expires" ON public.superadmin_saas_subscriptions USING btree (status, expires_at) WHERE (deleted_at IS NULL);
CREATE INDEX "IDX_superadmin_saas_subscriptions_expires_at" ON public.superadmin_saas_subscriptions USING btree (expires_at);
CREATE INDEX "IDX_superadmin_saas_subscriptions_library_id" ON public.superadmin_saas_subscriptions USING btree (library_id);
CREATE INDEX "IDX_superadmin_saas_subscriptions_plan_id" ON public.superadmin_saas_subscriptions USING btree (plan_id);
CREATE INDEX "IDX_superadmin_saas_subscriptions_status" ON public.superadmin_saas_subscriptions USING btree (status);
CREATE UNIQUE INDEX "PK_superadmin_saas_subscriptions" ON public.superadmin_saas_subscriptions USING btree (id);
CREATE UNIQUE INDEX "UQ_superadmin_saas_subscriptions_current_library" ON public.superadmin_saas_subscriptions USING btree (library_id) WHERE ((deleted_at IS NULL) AND (status = ANY (ARRAY['TRIAL'::text, 'ACTIVE'::text, 'PAST_DUE'::text, 'GRACE_PERIOD'::text, 'SUSPENDED'::text])));
CREATE UNIQUE INDEX "UQ_superadmin_saas_subscriptions_id_library_id" ON public.superadmin_saas_subscriptions USING btree (id, library_id);
```

<a id="master-superadmin-security-account-elevations"></a>

### Master · public.superadmin_security_account_elevations

**5 columns** · 1 named constraints excluding NOT NULL · 1 indexes · 0 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

Registered migration source mentioning table creation: `backend/src/core/database/legacy-migrations/1796479600014-SuperadminUsersSecurityAccounts-CreateTables.ts`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `user_id` | `text` | yes | — |
| 2 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `elevated_role` | `text` | yes | `'Staff'::text` |
| 4 | `expires_at` | `timestamp with time zone` | yes | `now()` |
| 5 | `justification` | `text` | yes | `''::text` |

**Constraints**

- `superadmin_security_account_elevations_pkey` — `PRIMARY KEY (user_id)`

**Indexes**

```sql
CREATE UNIQUE INDEX superadmin_security_account_elevations_pkey ON public.superadmin_security_account_elevations USING btree (user_id);
```

<a id="master-superadmin-security-account-locks"></a>

### Master · public.superadmin_security_account_locks

**5 columns** · 1 named constraints excluding NOT NULL · 1 indexes · 0 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

Registered migration source mentioning table creation: `backend/src/core/database/legacy-migrations/1796479600014-SuperadminUsersSecurityAccounts-CreateTables.ts`.

Repository locations with an explicit SQL reference: `backend-superadmin/superadmin-modules/superadmin-users/users-directory`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `user_id` | `text` | yes | — |
| 2 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `locked` | `boolean` | yes | `false` |
| 4 | `reason` | `text` | yes | `''::text` |
| 5 | `locked_at` | `timestamp with time zone` | yes | `now()` |

**Constraints**

- `superadmin_security_account_locks_pkey` — `PRIMARY KEY (user_id)`

**Indexes**

```sql
CREATE UNIQUE INDEX superadmin_security_account_locks_pkey ON public.superadmin_security_account_locks USING btree (user_id);
```

<a id="master-superadmin-security-active-sessions-records"></a>

### Master · public.superadmin_security_active_sessions_records

**11 columns** · 1 named constraints excluding NOT NULL · 3 indexes · 0 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-migrations/1796478000001-SuperadminSecurityActiveSessions-CreateRecordsTable.ts`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `session_id` | `text` | yes | — |
| 2 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `deleted_at` | `timestamp with time zone` | no | — |
| 4 | `actor_id` | `text` | yes | `''::text` |
| 5 | `ip_address` | `text` | yes | `''::text` |
| 6 | `user_agent` | `text` | yes | `''::text` |
| 7 | `status` | `text` | yes | `'ACTIVE'::text` |
| 8 | `created_at` | `timestamp with time zone` | yes | `now()` |
| 9 | `location` | `text` | no | — |
| 10 | `role` | `text` | no | — |
| 11 | `user_label` | `text` | no | — |

**Constraints**

- `superadmin_security_active_sessions_records_pkey` — `PRIMARY KEY (session_id)`

**Indexes**

```sql
CREATE INDEX "IDX_security_active_sessions_updated" ON public.superadmin_security_active_sessions_records USING btree (updated_at DESC);
CREATE INDEX idx_sa_sec_sessions_status_role ON public.superadmin_security_active_sessions_records USING btree (status, role) WHERE (deleted_at IS NULL);
CREATE UNIQUE INDEX superadmin_security_active_sessions_records_pkey ON public.superadmin_security_active_sessions_records USING btree (session_id);
```

<a id="master-superadmin-security-audit-logs-records"></a>

### Master · public.superadmin_security_audit_logs_records

**7 columns** · 1 named constraints excluding NOT NULL · 3 indexes · 0 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-security/security-audit-logs/audit-logs-migrations/1796478000002-SuperadminSecurityAuditLogs-CreateRecordsTable.ts`.

Repository locations with an explicit SQL reference: `backend-superadmin/superadmin-modules/superadmin-security/security-audit-logs`, `backend-superadmin/superadmin-modules/superadmin-security/security-overview`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `text` | yes | — |
| 2 | `actor_id` | `text` | yes | — |
| 3 | `operation` | `text` | yes | — |
| 4 | `resource_type` | `text` | yes | — |
| 5 | `resource_id` | `text` | yes | — |
| 6 | `occurred_at` | `timestamp with time zone` | yes | `now()` |
| 7 | `deleted_at` | `timestamp with time zone` | no | — |

**Constraints**

- `superadmin_security_audit_logs_records_pkey` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_security_audit_logs_occurred" ON public.superadmin_security_audit_logs_records USING btree (occurred_at DESC);
CREATE INDEX "IDX_security_audit_logs_operation_occurred" ON public.superadmin_security_audit_logs_records USING btree (operation, occurred_at DESC);
CREATE UNIQUE INDEX superadmin_security_audit_logs_records_pkey ON public.superadmin_security_audit_logs_records USING btree (id);
```

<a id="master-superadmin-security-ip-firewall-records"></a>

### Master · public.superadmin_security_ip_firewall_records

**7 columns** · 1 named constraints excluding NOT NULL · 3 indexes · 0 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-migrations/1796477400002-SuperadminSecurityIpFirewall-CreateRecordsTable.ts`.

Repository locations with an explicit SQL reference: `backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall`, `backend-superadmin/superadmin-modules/superadmin-security/security-overview`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `text` | yes | — |
| 2 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `deleted_at` | `timestamp with time zone` | no | — |
| 4 | `cidr` | `text` | yes | `''::text` |
| 5 | `action` | `text` | yes | `'BLOCK'::text` |
| 6 | `reason` | `text` | yes | `''::text` |
| 7 | `created_at` | `timestamp with time zone` | yes | `now()` |

**Constraints**

- `superadmin_security_ip_firewall_records_pkey` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_security_ip_firewall_updated" ON public.superadmin_security_ip_firewall_records USING btree (updated_at DESC);
CREATE INDEX idx_sa_sec_ip_firewall_action ON public.superadmin_security_ip_firewall_records USING btree (action) WHERE (deleted_at IS NULL);
CREATE UNIQUE INDEX superadmin_security_ip_firewall_records_pkey ON public.superadmin_security_ip_firewall_records USING btree (id);
```

<a id="master-superadmin-security-ip-rules"></a>

### Master · public.superadmin_security_ip_rules

**9 columns** · 5 named constraints excluding NOT NULL · 5 indexes · 2 application triggers.

Entity: `SuperadminSecurityIpFirewallIpRuleEntity` in `backend/src/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-repositories/superadmin-security-ip-firewall-ip-rule.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-migrations/1796477400001-SuperadminSecurityIpFirewall-CreateConditionalSchema.ts`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `ip_range` | `cidr` | yes | — |
| 6 | `rule_type` | `text` | yes | — |
| 7 | `reason` | `text` | yes | — |
| 8 | `added_by_id` | `uuid` | yes | — |
| 9 | `revision` | `integer` | yes | — |

**Constraints**

- `CHK_superadmin_security_ip_rules_reason` — `CHECK (length(btrim(reason)) >= 1 AND length(btrim(reason)) <= 4000)`
- `CHK_superadmin_security_ip_rules_revision` — `CHECK (revision >= 0)`
- `CHK_superadmin_security_ip_rules_type` — `CHECK (rule_type = ANY (ARRAY['ALLOWED'::text, 'BLOCKED'::text]))`
- `FK_superadmin_security_ip_rules_actor` — `FOREIGN KEY (added_by_id) REFERENCES users(id) ON DELETE RESTRICT`
- `PK_superadmin_security_ip_rules` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_sa_sec_ip_rules_type_active" ON public.superadmin_security_ip_rules USING btree (rule_type, created_at) WHERE (deleted_at IS NULL);
CREATE INDEX "IDX_superadmin_security_ip_rules_actor" ON public.superadmin_security_ip_rules USING btree (added_by_id);
CREATE INDEX "IDX_superadmin_security_ip_rules_created" ON public.superadmin_security_ip_rules USING btree (created_at);
CREATE UNIQUE INDEX "PK_superadmin_security_ip_rules" ON public.superadmin_security_ip_rules USING btree (id);
CREATE UNIQUE INDEX "UQ_superadmin_security_ip_rules_active_range" ON public.superadmin_security_ip_rules USING btree (ip_range) WHERE (deleted_at IS NULL);
```

**Triggers**

```sql
CREATE TRIGGER candidate_no_truncate BEFORE TRUNCATE ON superadmin_security_ip_rules FOR EACH STATEMENT EXECUTE FUNCTION block_superadmin_security_ip_rules_candidate_write();
CREATE TRIGGER candidate_no_write BEFORE INSERT OR DELETE OR UPDATE ON superadmin_security_ip_rules FOR EACH STATEMENT EXECUTE FUNCTION block_superadmin_security_ip_rules_candidate_write();
```

<a id="master-superadmin-security-login-policies"></a>

### Master · public.superadmin_security_login_policies

**11 columns** · 9 named constraints excluding NOT NULL · 3 indexes · 2 application triggers.

Entity: `SuperadminSecurityLoginSecurityLoginPolicyEntity` in `backend/src/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-repositories/superadmin-security-login-security-login-policy.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-migrations/1796477400002-SuperadminSecurityLoginSecurity-CreateConditionalSchema.ts`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `scope_key` | `text` | yes | — |
| 6 | `max_failed` | `integer` | yes | — |
| 7 | `lock_duration_minutes` | `integer` | yes | — |
| 8 | `session_timeout_minutes` | `integer` | yes | — |
| 9 | `force_logout` | `boolean` | yes | — |
| 10 | `updated_by_id` | `uuid` | yes | — |
| 11 | `revision` | `integer` | yes | — |

**Constraints**

- `CHK_superadmin_security_login_policies_failed` — `CHECK (max_failed >= 1 AND max_failed <= 20)`
- `CHK_superadmin_security_login_policies_lock` — `CHECK (lock_duration_minutes >= 1 AND lock_duration_minutes <= 1440)`
- `CHK_superadmin_security_login_policies_not_deleted` — `CHECK (deleted_at IS NULL)`
- `CHK_superadmin_security_login_policies_revision` — `CHECK (revision >= 0)`
- `CHK_superadmin_security_login_policies_scope` — `CHECK (scope_key = 'PLATFORM'::text)`
- `CHK_superadmin_security_login_policies_timeout` — `CHECK (session_timeout_minutes >= 1 AND session_timeout_minutes <= 10080)`
- `FK_superadmin_security_login_policies_actor` — `FOREIGN KEY (updated_by_id) REFERENCES users(id) ON DELETE RESTRICT`
- `PK_superadmin_security_login_policies` — `PRIMARY KEY (id)`
- `UQ_superadmin_security_login_policies_scope` — `UNIQUE (scope_key)`

**Indexes**

```sql
CREATE INDEX "IDX_superadmin_security_login_policies_actor" ON public.superadmin_security_login_policies USING btree (updated_by_id);
CREATE UNIQUE INDEX "PK_superadmin_security_login_policies" ON public.superadmin_security_login_policies USING btree (id);
CREATE UNIQUE INDEX "UQ_superadmin_security_login_policies_scope" ON public.superadmin_security_login_policies USING btree (scope_key);
```

**Triggers**

```sql
CREATE TRIGGER candidate_no_truncate BEFORE TRUNCATE ON superadmin_security_login_policies FOR EACH STATEMENT EXECUTE FUNCTION block_superadmin_security_login_policies_candidate_write();
CREATE TRIGGER candidate_no_write BEFORE INSERT OR DELETE OR UPDATE ON superadmin_security_login_policies FOR EACH STATEMENT EXECUTE FUNCTION block_superadmin_security_login_policies_candidate_write();
```

<a id="master-superadmin-security-login-policy-records"></a>

### Master · public.superadmin_security_login_policy_records

**22 columns** · 1 named constraints excluding NOT NULL · 1 indexes · 0 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-migrations/1796477400003-SuperadminSecurityLoginSecurity-CreateRecordsTable.ts`.

Repository locations with an explicit SQL reference: `backend-superadmin/superadmin-modules/superadmin-security/security-login-security`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `policy_key` | `text` | yes | — |
| 2 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `deleted_at` | `timestamp with time zone` | no | — |
| 4 | `max_failed` | `integer` | yes | `5` |
| 5 | `lock_duration` | `integer` | yes | `15` |
| 6 | `session_timeout` | `integer` | yes | `30` |
| 7 | `force_logout` | `boolean` | yes | `false` |
| 8 | `progressive_delay` | `boolean` | yes | `true` |
| 9 | `ip_auto_quarantine` | `boolean` | yes | `true` |
| 10 | `captcha_trigger` | `boolean` | yes | `false` |
| 11 | `single_concurrent_session` | `boolean` | yes | `false` |
| 12 | `invite_expiry_hours` | `integer` | yes | `48` |
| 13 | `reset_token_expiry_mins` | `integer` | yes | `30` |
| 14 | `suspicious_travel_alert` | `boolean` | yes | `true` |
| 15 | `account_id` | `text` | no | — |
| 16 | `email` | `text` | no | — |
| 17 | `role` | `text` | no | — |
| 18 | `failed_count` | `integer` | yes | `0` |
| 19 | `locked_at` | `text` | no | — |
| 20 | `ip` | `text` | no | — |
| 21 | `reason` | `text` | no | — |
| 22 | `recovery_sent_at` | `text` | no | — |

**Constraints**

- `superadmin_security_login_policy_records_pkey` — `PRIMARY KEY (policy_key)`

**Indexes**

```sql
CREATE UNIQUE INDEX superadmin_security_login_policy_records_pkey ON public.superadmin_security_login_policy_records USING btree (policy_key);
```

<a id="master-superadmin-security-mfa-policies"></a>

### Master · public.superadmin_security_mfa_policies

**13 columns** · 8 named constraints excluding NOT NULL · 3 indexes · 2 application triggers.

Entity: `SuperadminSecurityMfaMfaPolicyEntity` in `backend/src/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-repositories/superadmin-security-mfa-mfa-policy.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-migrations/1796477400004-SuperadminSecurityMfa-CreateConditionalSchema.ts`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `scope_key` | `text` | yes | — |
| 6 | `enabled` | `boolean` | yes | — |
| 7 | `method` | `text` | yes | — |
| 8 | `enforce_superadmins_only` | `boolean` | yes | — |
| 9 | `grace_period_days` | `integer` | yes | — |
| 10 | `require_for_admins` | `boolean` | no | — |
| 11 | `step_up_auth` | `boolean` | no | — |
| 12 | `updated_by_id` | `uuid` | yes | — |
| 13 | `revision` | `integer` | yes | — |

**Constraints**

- `CHK_superadmin_security_mfa_policies_grace` — `CHECK (grace_period_days >= 0)`
- `CHK_superadmin_security_mfa_policies_method` — `CHECK (method = ANY (ARRAY['TOTP'::text, 'WEBAUTHN'::text, 'EMAIL_OTP'::text, 'SMS_OTP'::text]))`
- `CHK_superadmin_security_mfa_policies_not_deleted` — `CHECK (deleted_at IS NULL)`
- `CHK_superadmin_security_mfa_policies_revision` — `CHECK (revision >= 0)`
- `CHK_superadmin_security_mfa_policies_scope` — `CHECK (scope_key = 'PLATFORM'::text)`
- `FK_superadmin_security_mfa_policies_actor` — `FOREIGN KEY (updated_by_id) REFERENCES users(id) ON DELETE RESTRICT`
- `PK_superadmin_security_mfa_policies` — `PRIMARY KEY (id)`
- `UQ_superadmin_security_mfa_policies_scope` — `UNIQUE (scope_key)`

**Indexes**

```sql
CREATE INDEX "IDX_superadmin_security_mfa_policies_actor" ON public.superadmin_security_mfa_policies USING btree (updated_by_id);
CREATE UNIQUE INDEX "PK_superadmin_security_mfa_policies" ON public.superadmin_security_mfa_policies USING btree (id);
CREATE UNIQUE INDEX "UQ_superadmin_security_mfa_policies_scope" ON public.superadmin_security_mfa_policies USING btree (scope_key);
```

**Triggers**

```sql
CREATE TRIGGER candidate_no_truncate BEFORE TRUNCATE ON superadmin_security_mfa_policies FOR EACH STATEMENT EXECUTE FUNCTION block_superadmin_security_mfa_policies_candidate_write();
CREATE TRIGGER candidate_no_write BEFORE INSERT OR DELETE OR UPDATE ON superadmin_security_mfa_policies FOR EACH STATEMENT EXECUTE FUNCTION block_superadmin_security_mfa_policies_candidate_write();
```

<a id="master-superadmin-security-mfa-policy-records"></a>

### Master · public.superadmin_security_mfa_policy_records

**20 columns** · 1 named constraints excluding NOT NULL · 1 indexes · 0 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-migrations/1796477400005-SuperadminSecurityMfa-CreateRecordsTable.ts`.

Repository locations with an explicit SQL reference: `backend-superadmin/superadmin-modules/superadmin-security/security-mfa`, `backend-superadmin/superadmin-modules/superadmin-security/security-overview`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `policy_key` | `text` | yes | — |
| 2 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `deleted_at` | `timestamp with time zone` | no | — |
| 4 | `enabled` | `boolean` | yes | `false` |
| 5 | `enforced_for_superadmin` | `boolean` | yes | `false` |
| 6 | `enforced_for_library_admin` | `boolean` | yes | `false` |
| 7 | `step_up_auth` | `boolean` | yes | `false` |
| 8 | `allowed_methods` | `jsonb` | yes | `'["TOTP"]'::jsonb` |
| 9 | `grace_logins` | `integer` | yes | `3` |
| 10 | `recovery_codes` | `jsonb` | no | — |
| 11 | `generated_at` | `text` | no | — |
| 12 | `enrollment_id` | `text` | no | — |
| 13 | `name` | `text` | no | — |
| 14 | `email` | `text` | no | — |
| 15 | `role` | `text` | no | — |
| 16 | `mfa_enabled` | `boolean` | yes | `false` |
| 17 | `method` | `text` | no | — |
| 18 | `enrolled_at` | `text` | no | — |
| 19 | `last_verified` | `text` | no | — |
| 20 | `status` | `text` | no | — |

**Constraints**

- `superadmin_security_mfa_policy_records_pkey` — `PRIMARY KEY (policy_key)`

**Indexes**

```sql
CREATE UNIQUE INDEX superadmin_security_mfa_policy_records_pkey ON public.superadmin_security_mfa_policy_records USING btree (policy_key);
```

<a id="master-superadmin-security-password-policies"></a>

### Master · public.superadmin_security_password_policies

**12 columns** · 8 named constraints excluding NOT NULL · 3 indexes · 2 application triggers.

Entity: `SuperadminSecurityPasswordPolicyPasswordPolicyEntity` in `backend/src/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-repositories/superadmin-security-password-policy-password-policy.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-migrations/1796477400003-SuperadminSecurityPasswordPolicy-CreateConditionalSchema.ts`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `scope_key` | `text` | yes | — |
| 6 | `require_upper` | `boolean` | yes | — |
| 7 | `require_symbol` | `boolean` | yes | — |
| 8 | `require_numbers` | `boolean` | no | — |
| 9 | `min_length` | `integer` | yes | — |
| 10 | `expiry_days` | `integer` | yes | — |
| 11 | `updated_by_id` | `uuid` | yes | — |
| 12 | `revision` | `integer` | yes | — |

**Constraints**

- `CHK_superadmin_security_password_policies_expiry` — `CHECK (expiry_days >= 1 AND expiry_days <= 365)`
- `CHK_superadmin_security_password_policies_length` — `CHECK (min_length >= 8 AND min_length <= 128)`
- `CHK_superadmin_security_password_policies_not_deleted` — `CHECK (deleted_at IS NULL)`
- `CHK_superadmin_security_password_policies_revision` — `CHECK (revision >= 0)`
- `CHK_superadmin_security_password_policies_scope` — `CHECK (scope_key = 'PLATFORM'::text)`
- `FK_superadmin_security_password_policies_actor` — `FOREIGN KEY (updated_by_id) REFERENCES users(id) ON DELETE RESTRICT`
- `PK_superadmin_security_password_policies` — `PRIMARY KEY (id)`
- `UQ_superadmin_security_password_policies_scope` — `UNIQUE (scope_key)`

**Indexes**

```sql
CREATE INDEX "IDX_superadmin_security_password_policies_actor" ON public.superadmin_security_password_policies USING btree (updated_by_id);
CREATE UNIQUE INDEX "PK_superadmin_security_password_policies" ON public.superadmin_security_password_policies USING btree (id);
CREATE UNIQUE INDEX "UQ_superadmin_security_password_policies_scope" ON public.superadmin_security_password_policies USING btree (scope_key);
```

**Triggers**

```sql
CREATE TRIGGER candidate_no_truncate BEFORE TRUNCATE ON superadmin_security_password_policies FOR EACH STATEMENT EXECUTE FUNCTION block_superadmin_security_password_policies_candidate_write();
CREATE TRIGGER candidate_no_write BEFORE INSERT OR DELETE OR UPDATE ON superadmin_security_password_policies FOR EACH STATEMENT EXECUTE FUNCTION block_superadmin_security_password_policies_candidate_write();
```

<a id="master-superadmin-security-password-policy-records"></a>

### Master · public.superadmin_security_password_policy_records

**11 columns** · 1 named constraints excluding NOT NULL · 1 indexes · 0 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-migrations/1796477400004-SuperadminSecurityPasswordPolicy-CreateRecordsTable.ts`.

Repository locations with an explicit SQL reference: `backend-superadmin/superadmin-modules/superadmin-security/security-password-policy`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `policy_key` | `text` | yes | — |
| 2 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `deleted_at` | `timestamp with time zone` | no | — |
| 4 | `upper` | `boolean` | yes | `true` |
| 5 | `symbol` | `boolean` | yes | `true` |
| 6 | `length` | `integer` | yes | `10` |
| 7 | `expiry` | `integer` | yes | `90` |
| 8 | `require_numbers` | `boolean` | yes | `true` |
| 9 | `require_lowercase` | `boolean` | yes | `true` |
| 10 | `prevent_history_count` | `integer` | yes | `5` |
| 11 | `hashing_algorithm` | `text` | yes | `'Argon2id'::text` |

**Constraints**

- `superadmin_security_password_policy_records_pkey` — `PRIMARY KEY (policy_key)`

**Indexes**

```sql
CREATE UNIQUE INDEX superadmin_security_password_policy_records_pkey ON public.superadmin_security_password_policy_records USING btree (policy_key);
```

<a id="master-superadmin-security-threat-records"></a>

### Master · public.superadmin_security_threat_records

**13 columns** · 9 named constraints excluding NOT NULL · 6 indexes · 2 application triggers.

Entity: `SuperadminSecurityThreatsThreatRecordEntity` in `backend/src/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-repositories/superadmin-security-threats-threat-record.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-migrations/1796477400005-SuperadminSecurityThreats-CreateConditionalSchema.ts`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `category` | `text` | yes | — |
| 6 | `severity` | `text` | yes | — |
| 7 | `detected_at` | `timestamp with time zone` | yes | — |
| 8 | `status` | `text` | yes | — |
| 9 | `reported_by_id` | `uuid` | yes | — |
| 10 | `source_ip` | `inet` | no | — |
| 11 | `target_user_id` | `uuid` | no | — |
| 12 | `reason` | `text` | no | — |
| 13 | `revision` | `integer` | yes | — |

**Constraints**

- `CHK_sa_sec_threat_reason` — `CHECK (reason IS NULL OR length(btrim(reason)) >= 1 AND length(btrim(reason)) <= 1000)`
- `CHK_superadmin_security_threat_records_category` — `CHECK (length(btrim(category)) >= 1 AND length(btrim(category)) <= 128)`
- `CHK_superadmin_security_threat_records_not_deleted` — `CHECK (deleted_at IS NULL)`
- `CHK_superadmin_security_threat_records_revision` — `CHECK (revision >= 0)`
- `CHK_superadmin_security_threat_records_severity` — `CHECK (length(btrim(severity)) >= 1 AND length(btrim(severity)) <= 64)`
- `CHK_superadmin_security_threat_records_status` — `CHECK (length(btrim(status)) >= 1 AND length(btrim(status)) <= 64)`
- `FK_sa_sec_threat_target_user` — `FOREIGN KEY (target_user_id) REFERENCES users(id) ON DELETE RESTRICT`
- `FK_superadmin_security_threat_records_actor` — `FOREIGN KEY (reported_by_id) REFERENCES users(id) ON DELETE RESTRICT`
- `PK_superadmin_security_threat_records` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_sa_sec_threat_severity_status" ON public.superadmin_security_threat_records USING btree (severity, status, detected_at);
CREATE INDEX "IDX_sa_sec_threat_target_user" ON public.superadmin_security_threat_records USING btree (target_user_id);
CREATE INDEX "IDX_superadmin_security_threat_records_actor" ON public.superadmin_security_threat_records USING btree (reported_by_id);
CREATE INDEX "IDX_superadmin_security_threat_records_detected" ON public.superadmin_security_threat_records USING btree (detected_at);
CREATE INDEX "IDX_superadmin_security_threat_records_status_time" ON public.superadmin_security_threat_records USING btree (status, detected_at);
CREATE UNIQUE INDEX "PK_superadmin_security_threat_records" ON public.superadmin_security_threat_records USING btree (id);
```

**Triggers**

```sql
CREATE TRIGGER candidate_no_truncate BEFORE TRUNCATE ON superadmin_security_threat_records FOR EACH STATEMENT EXECUTE FUNCTION block_superadmin_security_threat_records_candidate_write();
CREATE TRIGGER candidate_no_write BEFORE INSERT OR DELETE OR UPDATE ON superadmin_security_threat_records FOR EACH STATEMENT EXECUTE FUNCTION block_superadmin_security_threat_records_candidate_write();
```

<a id="master-superadmin-security-threats-records"></a>

### Master · public.superadmin_security_threats_records

**16 columns** · 1 named constraints excluding NOT NULL · 3 indexes · 0 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-migrations/1796477400006-SuperadminSecurityThreats-CreateRecordsTable.ts`.

Repository locations with an explicit SQL reference: `backend-superadmin/superadmin-modules/superadmin-security/security-overview`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `text` | yes | — |
| 2 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `deleted_at` | `timestamp with time zone` | no | — |
| 4 | `severity` | `text` | yes | `'MEDIUM'::text` |
| 5 | `source_ip` | `text` | yes | `''::text` |
| 6 | `description` | `text` | yes | `''::text` |
| 7 | `status` | `text` | yes | `'OPEN'::text` |
| 8 | `detected_at` | `text` | yes | `''::text` |
| 9 | `target_email` | `text` | no | — |
| 10 | `reason` | `text` | no | — |
| 11 | `mitigated_at` | `text` | no | — |
| 12 | `mitigated_by` | `text` | no | — |
| 13 | `title` | `text` | no | — |
| 14 | `location` | `text` | no | — |
| 15 | `target_user` | `text` | no | — |
| 16 | `action_taken` | `text` | no | — |

**Constraints**

- `superadmin_security_threats_records_pkey` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_security_threats_updated" ON public.superadmin_security_threats_records USING btree (updated_at DESC);
CREATE INDEX idx_sa_sec_threats_severity_status ON public.superadmin_security_threats_records USING btree (severity, status) WHERE (deleted_at IS NULL);
CREATE UNIQUE INDEX superadmin_security_threats_records_pkey ON public.superadmin_security_threats_records USING btree (id);
```

<a id="master-superadmin-settings-branding-records"></a>

### Master · public.superadmin_settings_branding_records

**9 columns** · 1 named constraints excluding NOT NULL · 1 indexes · 0 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-migrations/1796477900003-SuperadminSettingsBranding-CreateRecordsTable.ts`.

Repository locations with an explicit SQL reference: `backend-superadmin/superadmin-modules/superadmin-settings/settings-branding`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `branding_key` | `text` | yes | — |
| 2 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `deleted_at` | `timestamp with time zone` | no | — |
| 4 | `library_name` | `text` | yes | `''::text` |
| 5 | `tagline` | `text` | yes | `''::text` |
| 6 | `primary_color` | `text` | yes | `'#1D4ED8'::text` |
| 7 | `accent_color` | `text` | yes | `'#F59E0B'::text` |
| 8 | `logo_url` | `text` | no | — |
| 9 | `logo_file_name` | `text` | no | — |

**Constraints**

- `superadmin_settings_branding_records_pkey` — `PRIMARY KEY (branding_key)`

**Indexes**

```sql
CREATE UNIQUE INDEX superadmin_settings_branding_records_pkey ON public.superadmin_settings_branding_records USING btree (branding_key);
```

<a id="master-superadmin-settings-branding-settings"></a>

### Master · public.superadmin_settings_branding_settings

**9 columns** · 7 named constraints excluding NOT NULL · 1 indexes · 2 application triggers.

Entity: `SuperadminSettingsBrandingBrandingSettingsEntity` in `backend/src/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-repositories/superadmin-settings-branding-branding-settings.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-migrations/1796477900002-SuperadminSettingsBranding-CreateConditionalBranding.ts`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `display_name` | `text` | yes | — |
| 6 | `tagline` | `text` | no | — |
| 7 | `primary_color` | `text` | yes | — |
| 8 | `accent_color` | `character varying(7)` | no | — |
| 9 | `revision` | `integer` | yes | — |

**Constraints**

- `CHK_sa_settings_branding_accent_color` — `CHECK (accent_color IS NULL OR accent_color::text ~ '^#[0-9A-Fa-f]{6}$'::text)`
- `CHK_sa_settings_branding_display_name` — `CHECK (length(btrim(display_name)) >= 2 AND length(btrim(display_name)) <= 80)`
- `CHK_sa_settings_branding_primary_color` — `CHECK (primary_color ~ '^#[0-9A-Fa-f]{6}$'::text)`
- `CHK_sa_settings_branding_retention` — `CHECK (deleted_at IS NULL)`
- `CHK_sa_settings_branding_revision` — `CHECK (revision >= 0 AND revision <= 2147483647)`
- `CHK_sa_settings_branding_tagline` — `CHECK (tagline IS NULL OR length(btrim(tagline)) <= 120)`
- `PK_sa_settings_branding` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE UNIQUE INDEX "PK_sa_settings_branding" ON public.superadmin_settings_branding_settings USING btree (id);
```

**Triggers**

```sql
CREATE TRIGGER sa_settings_branding_no_truncate BEFORE TRUNCATE ON superadmin_settings_branding_settings FOR EACH STATEMENT EXECUTE FUNCTION block_sa_settings_branding_write();
CREATE TRIGGER sa_settings_branding_no_write BEFORE INSERT OR DELETE OR UPDATE ON superadmin_settings_branding_settings FOR EACH STATEMENT EXECUTE FUNCTION block_sa_settings_branding_write();
```

<a id="master-superadmin-settings-general-records"></a>

### Master · public.superadmin_settings_general_records

**19 columns** · 1 named constraints excluding NOT NULL · 1 indexes · 0 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-migrations/1796477900004-SuperadminSettingsGeneral-CreateRecordsTable.ts`.

Repository locations with an explicit SQL reference: `backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices`, `backend-superadmin/superadmin-modules/superadmin-settings/settings-general`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `settings_key` | `text` | yes | — |
| 2 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `deleted_at` | `timestamp with time zone` | no | — |
| 4 | `platform_name` | `text` | yes | `'LibraryOS'::text` |
| 5 | `platform_logo_url` | `text` | yes | `''::text` |
| 6 | `favicon_url` | `text` | yes | `''::text` |
| 7 | `support_email` | `text` | yes | `''::text` |
| 8 | `support_phone` | `text` | yes | `''::text` |
| 9 | `currency` | `text` | yes | `'INR (₹)'::text` |
| 10 | `timezone` | `text` | yes | `'Asia/Kolkata'::text` |
| 11 | `default_language` | `text` | yes | `'en'::text` |
| 12 | `branch_defaults` | `jsonb` | yes | `'{}'::jsonb` |
| 13 | `security_policy` | `jsonb` | yes | `'{}'::jsonb` |
| 14 | `upload_restrictions` | `jsonb` | yes | `'{}'::jsonb` |
| 15 | `maintenance` | `jsonb` | yes | `'{}'::jsonb` |
| 16 | `data_retention` | `jsonb` | yes | `'{}'::jsonb` |
| 17 | `subscription_grace` | `jsonb` | yes | `'{}'::jsonb` |
| 18 | `api_config` | `jsonb` | yes | `'{}'::jsonb` |
| 19 | `gst_tax_config` | `jsonb` | no | — |

**Constraints**

- `superadmin_settings_general_records_pkey` — `PRIMARY KEY (settings_key)`

**Indexes**

```sql
CREATE UNIQUE INDEX superadmin_settings_general_records_pkey ON public.superadmin_settings_general_records USING btree (settings_key);
```

<a id="master-superadmin-settings-library-config-records"></a>

### Master · public.superadmin_settings_library_config_records

**27 columns** · 1 named constraints excluding NOT NULL · 1 indexes · 0 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-migrations/1796477900005-SuperadminSettingsLibraryConfiguration-CreateRecordsTable.ts`.

Repository locations with an explicit SQL reference: `backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `config_key` | `text` | yes | — |
| 2 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `deleted_at` | `timestamp with time zone` | no | — |
| 4 | `app_name` | `text` | yes | `''::text` |
| 5 | `primary_color` | `text` | yes | `'#2563EB'::text` |
| 6 | `secondary_color` | `text` | yes | `'#FACC15'::text` |
| 7 | `logo_url` | `text` | no | — |
| 8 | `logo_file_name` | `text` | no | — |
| 9 | `grace_period` | `integer` | yes | `3` |
| 10 | `penalty_per_day` | `numeric(10,2)` | yes | `0` |
| 11 | `enable_late_fees` | `boolean` | yes | `false` |
| 12 | `days_before` | `integer` | yes | `7` |
| 13 | `enable_auto_suspend` | `boolean` | yes | `false` |
| 14 | `enable_auto_restore` | `boolean` | yes | `false` |
| 15 | `upi_id` | `text` | yes | `''::text` |
| 16 | `upi_qr_url` | `text` | no | — |
| 17 | `upi_qr_file_name` | `text` | no | — |
| 18 | `accept_cash` | `boolean` | yes | `true` |
| 19 | `accept_upi` | `boolean` | yes | `true` |
| 20 | `accept_card` | `boolean` | yes | `true` |
| 21 | `accept_bank` | `boolean` | yes | `true` |
| 22 | `notifications_enabled` | `boolean` | yes | `true` |
| 23 | `notification_channel` | `text` | yes | `'EMAIL'::text` |
| 24 | `notification_sender_id` | `text` | no | — |
| 25 | `library_name` | `text` | yes | `''::text` |
| 26 | `library_timezone` | `text` | yes | `'Asia/Kolkata'::text` |
| 27 | `library_currency` | `text` | yes | `'INR'::text` |

**Constraints**

- `superadmin_settings_library_config_records_pkey` — `PRIMARY KEY (config_key)`

**Indexes**

```sql
CREATE UNIQUE INDEX superadmin_settings_library_config_records_pkey ON public.superadmin_settings_library_config_records USING btree (config_key);
```

<a id="master-superadmin-settings-library-configuration-defaults"></a>

### Master · public.superadmin_settings_library_configuration_defaults

**22 columns** · 13 named constraints excluding NOT NULL · 1 indexes · 2 application triggers.

Entity: `SuperadminSettingsLibraryConfigurationLibraryConfigurationDefaultEntity` in `backend/src/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-repositories/superadmin-settings-library-configuration-library-configuration-default.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-migrations/1796477900003-SuperadminSettingsLibraryConfiguration-CreateConditionalDefaults.ts`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `app_name` | `text` | yes | — |
| 6 | `primary_color` | `text` | yes | — |
| 7 | `secondary_color` | `text` | yes | — |
| 8 | `grace_period_days` | `integer` | yes | — |
| 9 | `penalty_minor_per_day` | `bigint` | no | — |
| 10 | `currency` | `character(3)` | yes | — |
| 11 | `enable_late_fees` | `boolean` | yes | — |
| 12 | `days_before` | `integer` | yes | — |
| 13 | `enable_auto_suspend` | `boolean` | yes | — |
| 14 | `enable_auto_restore` | `boolean` | yes | — |
| 15 | `upi_identifier_ref` | `text` | no | — |
| 16 | `accept_cash` | `boolean` | yes | — |
| 17 | `accept_upi` | `boolean` | yes | — |
| 18 | `accept_card` | `boolean` | yes | — |
| 19 | `accept_bank` | `boolean` | yes | — |
| 20 | `library_name` | `text` | yes | — |
| 21 | `library_timezone` | `text` | yes | — |
| 22 | `revision` | `integer` | yes | — |

**Constraints**

- `CHK_sa_settings_lib_app_name` — `CHECK (length(btrim(app_name)) >= 2 AND length(btrim(app_name)) <= 80)`
- `CHK_sa_settings_lib_currency` — `CHECK (currency = ANY (ARRAY['INR'::bpchar, 'USD'::bpchar, 'AED'::bpchar, 'EUR'::bpchar, 'GBP'::bpchar]))`
- `CHK_sa_settings_lib_days_before` — `CHECK (days_before >= 0 AND days_before <= 365)`
- `CHK_sa_settings_lib_grace_period_days` — `CHECK (grace_period_days >= 0 AND grace_period_days <= 365)`
- `CHK_sa_settings_lib_library_name` — `CHECK (length(btrim(library_name)) >= 2 AND length(btrim(library_name)) <= 120)`
- `CHK_sa_settings_lib_library_timezone` — `CHECK (library_timezone = ANY (ARRAY['Asia/Kolkata'::text, 'UTC'::text, 'America/New_York'::text, 'Europe/London'::text, 'Asia/Dubai'::text]))`
- `CHK_sa_settings_lib_penalty_minor_per_day` — `CHECK (penalty_minor_per_day IS NULL)`
- `CHK_sa_settings_lib_primary_color` — `CHECK (primary_color ~ '^#[0-9A-Fa-f]{6}$'::text)`
- `CHK_sa_settings_lib_retention` — `CHECK (deleted_at IS NULL)`
- `CHK_sa_settings_lib_revision` — `CHECK (revision >= 0 AND revision <= 2147483647)`
- `CHK_sa_settings_lib_secondary_color` — `CHECK (secondary_color ~ '^#[0-9A-Fa-f]{6}$'::text)`
- `CHK_sa_settings_lib_upi_identifier_ref` — `CHECK (upi_identifier_ref IS NULL)`
- `PK_sa_settings_lib` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE UNIQUE INDEX "PK_sa_settings_lib" ON public.superadmin_settings_library_configuration_defaults USING btree (id);
```

**Triggers**

```sql
CREATE TRIGGER sa_settings_lib_no_truncate BEFORE TRUNCATE ON superadmin_settings_library_configuration_defaults FOR EACH STATEMENT EXECUTE FUNCTION block_sa_settings_lib_write();
CREATE TRIGGER sa_settings_lib_no_write BEFORE INSERT OR DELETE OR UPDATE ON superadmin_settings_library_configuration_defaults FOR EACH STATEMENT EXECUTE FUNCTION block_sa_settings_lib_write();
```

<a id="master-superadmin-settings-platform-settings"></a>

### Master · public.superadmin_settings_platform_settings

**26 columns** · 17 named constraints excluding NOT NULL · 2 indexes · 2 application triggers.

Entity: `SuperadminSettingsGeneralPlatformSettingsEntity` in `backend/src/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-repositories/superadmin-settings-general-platform-settings.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-migrations/1796477900001-SuperadminSettingsGeneral-CreateConditionalSettings.ts`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `scope_key` | `text` | yes | — |
| 6 | `platform_name` | `text` | yes | — |
| 7 | `support_email` | `text` | yes | — |
| 8 | `support_phone` | `text` | no | — |
| 9 | `currency` | `character(3)` | yes | — |
| 10 | `timezone` | `text` | yes | — |
| 11 | `default_language` | `text` | yes | — |
| 12 | `default_member_capacity` | `integer` | yes | — |
| 13 | `opening_time` | `text` | yes | — |
| 14 | `closing_time` | `text` | yes | — |
| 15 | `slot_duration_minutes` | `integer` | yes | — |
| 16 | `check_in_grace_minutes` | `integer` | yes | — |
| 17 | `auto_approve_members` | `boolean` | yes | — |
| 18 | `weekend_schedule` | `text` | yes | — |
| 19 | `platform_logo_url` | `text` | no | — |
| 20 | `favicon_url` | `text` | no | — |
| 21 | `upload_restrictions` | `jsonb` | no | — |
| 22 | `maintenance_config` | `jsonb` | no | — |
| 23 | `data_retention_config` | `jsonb` | no | — |
| 24 | `subscription_grace_config` | `jsonb` | no | — |
| 25 | `api_config` | `jsonb` | no | — |
| 26 | `revision` | `integer` | yes | — |

**Constraints**

- `CHK_sa_settings_general_check_in_grace_minutes` — `CHECK (check_in_grace_minutes >= 0 AND check_in_grace_minutes <= 120)`
- `CHK_sa_settings_general_closing_time` — `CHECK (closing_time ~ '^([01][0-9]\|2[0-3]):[0-5][0-9]$'::text)`
- `CHK_sa_settings_general_currency` — `CHECK (currency = ANY (ARRAY['INR'::bpchar, 'USD'::bpchar, 'AED'::bpchar, 'EUR'::bpchar, 'GBP'::bpchar]))`
- `CHK_sa_settings_general_default_language` — `CHECK (default_language = ANY (ARRAY['en'::text, 'hi'::text, 'fr'::text, 'es'::text, 'de'::text, 'ar'::text, 'nl'::text]))`
- `CHK_sa_settings_general_default_member_capacity` — `CHECK (default_member_capacity >= 10 AND default_member_capacity <= 50000)`
- `CHK_sa_settings_general_opening_time` — `CHECK (opening_time ~ '^([01][0-9]\|2[0-3]):[0-5][0-9]$'::text)`
- `CHK_sa_settings_general_platform_name` — `CHECK (length(btrim(platform_name)) >= 1 AND length(btrim(platform_name)) <= 80)`
- `CHK_sa_settings_general_retention` — `CHECK (deleted_at IS NULL)`
- `CHK_sa_settings_general_revision` — `CHECK (revision >= 0 AND revision <= 2147483647)`
- `CHK_sa_settings_general_scope_key` — `CHECK (scope_key = 'PLATFORM'::text)`
- `CHK_sa_settings_general_slot_duration_minutes` — `CHECK (slot_duration_minutes >= 30 AND slot_duration_minutes <= 1440)`
- `CHK_sa_settings_general_support_email` — `CHECK (length(support_email) >= 3 AND length(support_email) <= 254 AND support_email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'::text)`
- `CHK_sa_settings_general_support_phone` — `CHECK (support_phone IS NULL OR length(btrim(support_phone)) >= 1 AND length(btrim(support_phone)) <= 30)`
- `CHK_sa_settings_general_timezone` — `CHECK (timezone = ANY (ARRAY['Asia/Kolkata'::text, 'UTC'::text, 'America/New_York'::text, 'Europe/London'::text, 'Asia/Dubai'::text]))`
- `CHK_sa_settings_general_weekend_schedule` — `CHECK (weekend_schedule = ANY (ARRAY['REGULAR'::text, 'HALF_DAY'::text, 'CLOSED'::text]))`
- `PK_sa_settings_general` — `PRIMARY KEY (id)`
- `UQ_sa_settings_general_0` — `UNIQUE (scope_key)`

**Indexes**

```sql
CREATE UNIQUE INDEX "PK_sa_settings_general" ON public.superadmin_settings_platform_settings USING btree (id);
CREATE UNIQUE INDEX "UQ_sa_settings_general_0" ON public.superadmin_settings_platform_settings USING btree (scope_key);
```

**Triggers**

```sql
CREATE TRIGGER sa_settings_general_no_truncate BEFORE TRUNCATE ON superadmin_settings_platform_settings FOR EACH STATEMENT EXECUTE FUNCTION block_sa_settings_general_write();
CREATE TRIGGER sa_settings_general_no_write BEFORE INSERT OR DELETE OR UPDATE ON superadmin_settings_platform_settings FOR EACH STATEMENT EXECUTE FUNCTION block_sa_settings_general_write();
```

<a id="master-superadmin-subscriptions-overview-history"></a>

### Master · public.superadmin_subscriptions_overview_history

**10 columns** · 1 named constraints excluding NOT NULL · 2 indexes · 0 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-migrations/1796479600009-SuperadminSubscriptionsOverview-CreateRecordsTables.ts`.

Repository locations with an explicit SQL reference: `backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `text` | yes | — |
| 2 | `subscription_id` | `text` | yes | — |
| 3 | `occurred_at` | `timestamp with time zone` | yes | — |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `actor_id` | `text` | yes | `''::text` |
| 6 | `operation` | `text` | yes | `''::text` |
| 7 | `previous_status` | `text` | no | — |
| 8 | `next_status` | `text` | yes | `''::text` |
| 9 | `reason` | `text` | no | — |
| 10 | `revision` | `integer` | yes | `0` |

**Constraints**

- `superadmin_subscriptions_overview_history_pkey` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_subscriptions_overview_history_sub_time" ON public.superadmin_subscriptions_overview_history USING btree (subscription_id, occurred_at DESC);
CREATE UNIQUE INDEX superadmin_subscriptions_overview_history_pkey ON public.superadmin_subscriptions_overview_history USING btree (id);
```

<a id="master-superadmin-subscriptions-overview-records"></a>

### Master · public.superadmin_subscriptions_overview_records

**25 columns** · 1 named constraints excluding NOT NULL · 3 indexes · 0 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-migrations/1796479600009-SuperadminSubscriptionsOverview-CreateRecordsTables.ts`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `text` | yes | — |
| 2 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `deleted_at` | `timestamp with time zone` | no | — |
| 4 | `library_id` | `text` | yes | `''::text` |
| 5 | `plan_id` | `text` | yes | `''::text` |
| 6 | `library_name` | `text` | yes | `''::text` |
| 7 | `plan_name` | `text` | yes | `''::text` |
| 8 | `status` | `text` | yes | `'TRIAL'::text` |
| 9 | `display_status` | `text` | yes | `'Trial'::text` |
| 10 | `billing_cycle` | `text` | yes | `'MONTHLY'::text` |
| 11 | `display_cycle` | `text` | yes | `'Monthly'::text` |
| 12 | `mrr` | `numeric(14,2)` | yes | `0` |
| 13 | `recurring_amount_minor` | `text` | no | — |
| 14 | `currency` | `character varying(8)` | no | — |
| 15 | `starts_at` | `timestamp with time zone` | no | — |
| 16 | `expires_at` | `timestamp with time zone` | no | — |
| 17 | `renewal_date` | `text` | no | — |
| 18 | `grace_period_days` | `integer` | no | — |
| 19 | `auto_renewal` | `boolean` | yes | `true` |
| 20 | `discount_percent` | `numeric(6,2)` | no | — |
| 21 | `branches_count` | `integer` | yes | `1` |
| 22 | `revision` | `integer` | yes | `0` |
| 23 | `email` | `text` | no | — |
| 24 | `phone` | `text` | no | — |
| 25 | `billing_contact` | `text` | no | — |

**Constraints**

- `superadmin_subscriptions_overview_records_pkey` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_subscriptions_overview_records_updated" ON public.superadmin_subscriptions_overview_records USING btree (updated_at DESC);
CREATE INDEX idx_sa_sub_overview_library_status ON public.superadmin_subscriptions_overview_records USING btree (library_id, status) WHERE (deleted_at IS NULL);
CREATE UNIQUE INDEX superadmin_subscriptions_overview_records_pkey ON public.superadmin_subscriptions_overview_records USING btree (id);
```

<a id="master-superadmin-support-ticket-attachments"></a>

### Master · public.superadmin_support_ticket_attachments

**11 columns** · 8 named constraints excluding NOT NULL · 3 indexes · 2 application triggers.

Entity: `SuperadminSupportTicketsSupportTicketAttachmentEntity` in `backend/src/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-repositories/superadmin-support-tickets-support-ticket-attachment.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-migrations/1796477800005-SuperadminSupportTickets-CreateConditionalSupport.ts`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `ticket_id` | `uuid` | yes | — |
| 6 | `message_id` | `uuid` | no | — |
| 7 | `storage_ref` | `text` | no | — |
| 8 | `display_name` | `text` | no | — |
| 9 | `mime_type` | `text` | yes | — |
| 10 | `size_bytes` | `bigint` | yes | — |
| 11 | `uploaded_at` | `timestamp with time zone` | no | — |

**Constraints**

- `CHK_sa_st_attachment_custody` — `CHECK (storage_ref IS NULL AND uploaded_at IS NULL)`
- `CHK_sa_st_attachment_mime` — `CHECK (length(mime_type) >= 3 AND length(mime_type) <= 127 AND mime_type ~ '^[a-z0-9.+-]+/[a-z0-9.+-]+$'::text)`
- `CHK_sa_st_attachment_name` — `CHECK (display_name IS NULL OR length(display_name) >= 1 AND length(display_name) <= 255)`
- `CHK_sa_st_attachment_retired` — `CHECK (deleted_at IS NULL)`
- `CHK_sa_st_attachment_size` — `CHECK (size_bytes >= 0)`
- `FK_sa_st_attachment_0` — `FOREIGN KEY (ticket_id) REFERENCES superadmin_support_tickets(id) ON DELETE RESTRICT`
- `FK_sa_st_attachment_1` — `FOREIGN KEY (message_id, ticket_id) REFERENCES superadmin_support_ticket_messages(id, ticket_id) ON DELETE RESTRICT`
- `PK_sa_st_attachment` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_sa_st_attachment_0" ON public.superadmin_support_ticket_attachments USING btree (ticket_id);
CREATE INDEX "IDX_sa_st_attachment_1" ON public.superadmin_support_ticket_attachments USING btree (message_id, ticket_id);
CREATE UNIQUE INDEX "PK_sa_st_attachment" ON public.superadmin_support_ticket_attachments USING btree (id);
```

**Triggers**

```sql
CREATE TRIGGER sa_st_attachment_no_truncate BEFORE TRUNCATE ON superadmin_support_ticket_attachments FOR EACH STATEMENT EXECUTE FUNCTION block_sa_st_attachment_write();
CREATE TRIGGER sa_st_attachment_no_write BEFORE INSERT OR DELETE OR UPDATE ON superadmin_support_ticket_attachments FOR EACH STATEMENT EXECUTE FUNCTION block_sa_st_attachment_write();
```

<a id="master-superadmin-support-ticket-escalations"></a>

### Master · public.superadmin_support_ticket_escalations

**7 columns** · 6 named constraints excluding NOT NULL · 3 indexes · 2 application triggers.

Entity: `SuperadminSupportTicketsSupportTicketEscalationEntity` in `backend/src/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-repositories/superadmin-support-tickets-support-ticket-escalation.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-migrations/1796477800005-SuperadminSupportTickets-CreateConditionalSupport.ts`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 3 | `ticket_id` | `uuid` | yes | — |
| 4 | `escalated_to` | `text` | yes | — |
| 5 | `actor_id` | `uuid` | yes | — |
| 6 | `escalated_at` | `timestamp with time zone` | yes | — |
| 7 | `reason` | `text` | no | — |

**Constraints**

- `CHK_sa_st_escalation_reason` — `CHECK (reason IS NULL OR length(btrim(reason)) >= 1 AND length(btrim(reason)) <= 4000)`
- `CHK_sa_st_escalation_target` — `CHECK (escalated_to = ANY (ARRAY['Tier-2 Technical Specialist'::text, 'Lead Cloud Architect'::text, 'Security Incident Response Team'::text, 'Billing Operations Lead'::text]))`
- `CHK_sa_st_escalation_time` — `CHECK (escalated_at <= created_at)`
- `FK_sa_st_escalation_0` — `FOREIGN KEY (ticket_id) REFERENCES superadmin_support_tickets(id) ON DELETE RESTRICT`
- `FK_sa_st_escalation_1` — `FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE RESTRICT`
- `PK_sa_st_escalation` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_sa_st_escalation_0" ON public.superadmin_support_ticket_escalations USING btree (ticket_id, escalated_at);
CREATE INDEX "IDX_sa_st_escalation_1" ON public.superadmin_support_ticket_escalations USING btree (actor_id);
CREATE UNIQUE INDEX "PK_sa_st_escalation" ON public.superadmin_support_ticket_escalations USING btree (id);
```

**Triggers**

```sql
CREATE TRIGGER sa_st_escalation_no_truncate BEFORE TRUNCATE ON superadmin_support_ticket_escalations FOR EACH STATEMENT EXECUTE FUNCTION block_sa_st_escalation_write();
CREATE TRIGGER sa_st_escalation_no_write BEFORE INSERT OR DELETE OR UPDATE ON superadmin_support_ticket_escalations FOR EACH STATEMENT EXECUTE FUNCTION block_sa_st_escalation_write();
```

<a id="master-superadmin-support-ticket-messages"></a>

### Master · public.superadmin_support_ticket_messages

**10 columns** · 9 named constraints excluding NOT NULL · 4 indexes · 2 application triggers.

Entity: `SuperadminSupportTicketsSupportTicketMessageEntity` in `backend/src/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-repositories/superadmin-support-tickets-support-ticket-message.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-migrations/1796477800005-SuperadminSupportTickets-CreateConditionalSupport.ts`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `ticket_id` | `uuid` | yes | — |
| 6 | `sender_id` | `uuid` | no | — |
| 7 | `sender_role` | `text` | yes | — |
| 8 | `body` | `text` | yes | — |
| 9 | `is_internal_note` | `boolean` | yes | — |
| 10 | `sent_at` | `timestamp with time zone` | yes | — |

**Constraints**

- `CHK_sa_st_msg_body` — `CHECK (length(btrim(body)) >= 1 AND length(btrim(body)) <= 20000)`
- `CHK_sa_st_msg_internal` — `CHECK (NOT is_internal_note OR (sender_role = ANY (ARRAY['support_agent'::text, 'system'::text])))`
- `CHK_sa_st_msg_retired` — `CHECK (deleted_at IS NULL)`
- `CHK_sa_st_msg_sender` — `CHECK (sender_role = 'system'::text AND sender_id IS NULL OR (sender_role = ANY (ARRAY['tenant_admin'::text, 'support_agent'::text])) AND sender_id IS NOT NULL)`
- `CHK_sa_st_msg_time` — `CHECK (sent_at <= created_at)`
- `FK_sa_st_msg_0` — `FOREIGN KEY (ticket_id) REFERENCES superadmin_support_tickets(id) ON DELETE RESTRICT`
- `FK_sa_st_msg_1` — `FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE RESTRICT`
- `PK_sa_st_msg` — `PRIMARY KEY (id)`
- `UQ_sa_st_msg_0` — `UNIQUE (id, ticket_id)`

**Referenced by** [superadmin_support_ticket_attachments](#master-superadmin-support-ticket-attachments) (`FK_sa_st_attachment_1`).

**Indexes**

```sql
CREATE INDEX "IDX_sa_st_msg_0" ON public.superadmin_support_ticket_messages USING btree (ticket_id, sent_at);
CREATE INDEX "IDX_sa_st_msg_1" ON public.superadmin_support_ticket_messages USING btree (sender_id);
CREATE UNIQUE INDEX "PK_sa_st_msg" ON public.superadmin_support_ticket_messages USING btree (id);
CREATE UNIQUE INDEX "UQ_sa_st_msg_0" ON public.superadmin_support_ticket_messages USING btree (id, ticket_id);
```

**Triggers**

```sql
CREATE TRIGGER sa_st_msg_no_truncate BEFORE TRUNCATE ON superadmin_support_ticket_messages FOR EACH STATEMENT EXECUTE FUNCTION block_sa_st_msg_write();
CREATE TRIGGER sa_st_msg_no_write BEFORE INSERT OR DELETE OR UPDATE ON superadmin_support_ticket_messages FOR EACH STATEMENT EXECUTE FUNCTION block_sa_st_msg_write();
```

<a id="master-superadmin-support-tickets"></a>

### Master · public.superadmin_support_tickets

**22 columns** · 15 named constraints excluding NOT NULL · 9 indexes · 2 application triggers.

Entity: `SuperadminSupportTicketsSupportTicketEntity` in `backend/src/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-repositories/superadmin-support-tickets-support-ticket.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-migrations/1796477800005-SuperadminSupportTickets-CreateConditionalSupport.ts`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `library_id` | `uuid` | no | — |
| 6 | `subject` | `text` | yes | — |
| 7 | `description` | `text` | yes | — |
| 8 | `priority` | `text` | yes | — |
| 9 | `status` | `text` | no | — |
| 10 | `category` | `text` | no | — |
| 11 | `assignee_id` | `uuid` | no | — |
| 12 | `sla_target_hours` | `integer` | no | — |
| 13 | `sla_due_at` | `timestamp with time zone` | no | — |
| 14 | `contact_user_id` | `uuid` | no | — |
| 15 | `resolved_at` | `timestamp with time zone` | no | — |
| 16 | `resolved_by_id` | `uuid` | no | — |
| 17 | `resolution_notes` | `text` | no | — |
| 18 | `root_cause` | `text` | no | — |
| 19 | `preventive_action` | `text` | no | — |
| 20 | `reopened_at` | `timestamp with time zone` | no | — |
| 21 | `reopen_reason` | `text` | no | — |
| 22 | `revision` | `integer` | yes | `0` |

**Constraints**

- `CHK_sa_st_ticket_category` — `CHECK (category IS NULL OR (category = ANY (ARRAY['Technical issue'::text, 'Billing issue'::text, 'Branch creation request'::text, 'Plan upgrade request'::text, 'Account access issue'::text, 'Data correction request'::text, 'Feature request'::text, 'Bug report'::text, 'Security complaint'::text, 'Billing'::text, 'Bug'::text, 'Account'::text, 'Support'::text])))`
- `CHK_sa_st_ticket_description` — `CHECK (length(btrim(description)) >= 1 AND length(btrim(description)) <= 20000)`
- `CHK_sa_st_ticket_priority` — `CHECK (priority = ANY (ARRAY['Urgent'::text, 'High'::text, 'Medium'::text, 'Low'::text]))`
- `CHK_sa_st_ticket_resolution` — `CHECK ((resolved_by_id IS NULL OR resolved_at IS NOT NULL) AND (resolution_notes IS NULL OR length(resolution_notes) <= 20000) AND (root_cause IS NULL OR length(root_cause) <= 20000) AND (preventive_action IS NULL OR length(preventive_action) <= 20000) AND (reopen_reason IS NULL OR reopened_at IS NOT NULL AND length(reopen_reason) <= 4000))`
- `CHK_sa_st_ticket_retired` — `CHECK (deleted_at IS NULL)`
- `CHK_sa_st_ticket_revision` — `CHECK (revision >= 0)`
- `CHK_sa_st_ticket_status` — `CHECK (status IS NULL OR (status = ANY (ARRAY['Open'::text, 'In-Progress'::text, 'Escalated'::text, 'Resolved'::text, 'Closed'::text, 'Reopened'::text])))`
- `CHK_sa_st_ticket_subject` — `CHECK (length(btrim(subject)) >= 1 AND length(btrim(subject)) <= 300)`
- `CHK_sa_st_ticket_times` — `CHECK ((sla_due_at IS NULL OR sla_due_at >= created_at) AND (resolved_at IS NULL OR resolved_at >= created_at) AND (reopened_at IS NULL OR reopened_at >= created_at))`
- `FK_sa_st_ticket_0` — `FOREIGN KEY (library_id) REFERENCES libraries(id) ON DELETE RESTRICT`
- `FK_sa_st_ticket_1` — `FOREIGN KEY (assignee_id) REFERENCES users(id) ON DELETE RESTRICT`
- `FK_sa_st_ticket_2` — `FOREIGN KEY (contact_user_id) REFERENCES users(id) ON DELETE RESTRICT`
- `FK_sa_st_ticket_3` — `FOREIGN KEY (resolved_by_id) REFERENCES users(id) ON DELETE RESTRICT`
- `PK_sa_st_ticket` — `PRIMARY KEY (id)`
- `UQ_sa_support_ticket_id_library_grant` — `UNIQUE (id, library_id)`

**Referenced by** [superadmin_support_ticket_attachments](#master-superadmin-support-ticket-attachments) (`FK_sa_st_attachment_0`), [superadmin_support_ticket_escalations](#master-superadmin-support-ticket-escalations) (`FK_sa_st_escalation_0`), [superadmin_support_ticket_messages](#master-superadmin-support-ticket-messages) (`FK_sa_st_msg_0`).

**Indexes**

```sql
CREATE INDEX "IDX_sa_st_ticket_0" ON public.superadmin_support_tickets USING btree (library_id, status);
CREATE INDEX "IDX_sa_st_ticket_1" ON public.superadmin_support_tickets USING btree (assignee_id);
CREATE INDEX "IDX_sa_st_ticket_2" ON public.superadmin_support_tickets USING btree (contact_user_id);
CREATE INDEX "IDX_sa_st_ticket_3" ON public.superadmin_support_tickets USING btree (resolved_by_id);
CREATE INDEX "IDX_sa_st_ticket_4" ON public.superadmin_support_tickets USING btree (status, created_at);
CREATE INDEX "IDX_sa_st_ticket_priority_status" ON public.superadmin_support_tickets USING btree (priority, status);
CREATE INDEX "IDX_sa_st_ticket_sla_due" ON public.superadmin_support_tickets USING btree (sla_due_at);
CREATE UNIQUE INDEX "PK_sa_st_ticket" ON public.superadmin_support_tickets USING btree (id);
CREATE UNIQUE INDEX "UQ_sa_support_ticket_id_library_grant" ON public.superadmin_support_tickets USING btree (id, library_id);
```

**Triggers**

```sql
CREATE TRIGGER sa_st_ticket_no_truncate BEFORE TRUNCATE ON superadmin_support_tickets FOR EACH STATEMENT EXECUTE FUNCTION block_sa_st_ticket_write();
CREATE TRIGGER sa_st_ticket_no_write BEFORE INSERT OR DELETE OR UPDATE ON superadmin_support_tickets FOR EACH STATEMENT EXECUTE FUNCTION block_sa_st_ticket_write();
```

<a id="master-superadmin-support-tickets-records"></a>

### Master · public.superadmin_support_tickets_records

**26 columns** · 1 named constraints excluding NOT NULL · 3 indexes · 0 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-migrations/1796477800006-SuperadminSupportTickets-CreateRecordsTable.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-settings/settings-support`, `backend-manager/manager-modules/manager-settings/settings-help-support`, `backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview`, `backend-superadmin/superadmin-modules/superadmin-support/support-tickets`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `text` | yes | — |
| 2 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `deleted_at` | `timestamp with time zone` | no | — |
| 4 | `library_id` | `text` | yes | `''::text` |
| 5 | `tenant_name` | `text` | yes | `''::text` |
| 6 | `category` | `text` | yes | `''::text` |
| 7 | `priority` | `text` | yes | `'Medium'::text` |
| 8 | `subject` | `text` | yes | `''::text` |
| 9 | `description` | `text` | no | — |
| 10 | `contact` | `text` | no | — |
| 11 | `phone` | `text` | no | — |
| 12 | `email` | `text` | no | — |
| 13 | `status` | `text` | yes | `'Open'::text` |
| 14 | `assigned_to` | `text` | yes | `''::text` |
| 15 | `escalated_to` | `text` | no | — |
| 16 | `escalation` | `jsonb` | no | — |
| 17 | `resolution_notes` | `text` | no | — |
| 18 | `resolution` | `jsonb` | no | — |
| 19 | `internal_notes` | `jsonb` | no | — |
| 20 | `attachments_list` | `jsonb` | no | — |
| 21 | `time_limited_access` | `jsonb` | no | — |
| 22 | `messages` | `jsonb` | no | — |
| 23 | `replies` | `integer` | yes | `0` |
| 24 | `has_attachment` | `boolean` | yes | `false` |
| 25 | `sla_breach` | `boolean` | yes | `false` |
| 26 | `created_at` | `timestamp with time zone` | yes | `now()` |

**Constraints**

- `superadmin_support_tickets_records_pkey` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_support_tickets_records_updated" ON public.superadmin_support_tickets_records USING btree (updated_at DESC);
CREATE INDEX idx_sa_support_tickets_status_priority ON public.superadmin_support_tickets_records USING btree (status, priority, sla_breach) WHERE (deleted_at IS NULL);
CREATE UNIQUE INDEX superadmin_support_tickets_records_pkey ON public.superadmin_support_tickets_records USING btree (id);
```

<a id="master-superadmin-system-health-overview-records"></a>

### Master · public.superadmin_system_health_overview_records

**10 columns** · 1 named constraints excluding NOT NULL · 2 indexes · 0 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview/health-overview-migrations/1796478000008-SuperadminSystemHealthOverview-CreateStateTable.ts`.

Repository locations with an explicit SQL reference: `backend-superadmin/superadmin-modules/superadmin-system/system-health-overview`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `text` | yes | — |
| 2 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `deleted_at` | `timestamp with time zone` | no | — |
| 4 | `api_rate_limiter` | `boolean` | yes | `true` |
| 5 | `queue_workers` | `boolean` | yes | `true` |
| 6 | `db_read_replica_router` | `boolean` | yes | `true` |
| 7 | `webhook_egress` | `boolean` | yes | `true` |
| 8 | `apm_distributed_tracing` | `boolean` | yes | `true` |
| 9 | `maintenance_gate` | `boolean` | yes | `false` |
| 10 | `deployments` | `jsonb` | yes | `'[]'::jsonb` |

**Constraints**

- `superadmin_system_health_overview_records_pkey` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_system_health_overview_records_updated" ON public.superadmin_system_health_overview_records USING btree (updated_at DESC);
CREATE UNIQUE INDEX superadmin_system_health_overview_records_pkey ON public.superadmin_system_health_overview_records USING btree (id);
```

<a id="master-superadmin-tenant-feature-overrides"></a>

### Master · public.superadmin_tenant_feature_overrides

**12 columns** · 8 named constraints excluding NOT NULL · 8 indexes · 2 application triggers.

Entity: `SuperadminFeaturesTenantOverridesTenantFeatureOverrideEntity` in `backend/src/backend-superadmin/superadmin-modules/superadmin-features/features-overview/tenant-overrides-repositories/superadmin-features-tenant-overrides-tenant-feature-override.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-features/features-overview/tenant-overrides-migrations/1796477200003-SuperadminFeaturesTenantOverrides-CreateConditionalOverrides.ts`.

Repository locations with an explicit SQL reference: `backend-superadmin/superadmin-modules/superadmin-features/features-overview`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `library_id` | `uuid` | yes | — |
| 6 | `branch_ref_id` | `uuid` | no | — |
| 7 | `feature_id` | `uuid` | yes | — |
| 8 | `override_status` | `text` | yes | — |
| 9 | `reason` | `text` | yes | — |
| 10 | `updated_by_id` | `uuid` | yes | — |
| 11 | `expires_at` | `timestamp with time zone` | no | — |
| 12 | `revision` | `integer` | yes | — |

**Constraints**

- `CHK_sa_tfo_expires_after_created` — `CHECK (expires_at IS NULL OR expires_at > created_at)`
- `CHK_superadmin_tenant_feature_overrides_reason` — `CHECK (length(btrim(reason)) >= 1 AND length(btrim(reason)) <= 4000)`
- `CHK_superadmin_tenant_feature_overrides_revision` — `CHECK (revision >= 0)`
- `CHK_superadmin_tenant_feature_overrides_status` — `CHECK (override_status = ANY (ARRAY['Force_Enabled'::text, 'Force_Disabled'::text]))`
- `FK_superadmin_tenant_feature_overrides_actor` — `FOREIGN KEY (updated_by_id) REFERENCES users(id) ON DELETE RESTRICT`
- `FK_superadmin_tenant_feature_overrides_feature` — `FOREIGN KEY (feature_id) REFERENCES feature_definitions(id) ON DELETE RESTRICT`
- `FK_superadmin_tenant_feature_overrides_library` — `FOREIGN KEY (library_id) REFERENCES libraries(id) ON DELETE RESTRICT`
- `PK_superadmin_tenant_feature_overrides` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_superadmin_tenant_feature_overrides_actor" ON public.superadmin_tenant_feature_overrides USING btree (updated_by_id);
CREATE INDEX "IDX_superadmin_tenant_feature_overrides_branch" ON public.superadmin_tenant_feature_overrides USING btree (branch_ref_id);
CREATE INDEX "IDX_superadmin_tenant_feature_overrides_expiry" ON public.superadmin_tenant_feature_overrides USING btree (expires_at);
CREATE INDEX "IDX_superadmin_tenant_feature_overrides_feature" ON public.superadmin_tenant_feature_overrides USING btree (feature_id);
CREATE INDEX "IDX_superadmin_tenant_feature_overrides_library_feature" ON public.superadmin_tenant_feature_overrides USING btree (library_id, feature_id);
CREATE UNIQUE INDEX "PK_superadmin_tenant_feature_overrides" ON public.superadmin_tenant_feature_overrides USING btree (id);
CREATE UNIQUE INDEX "UQ_superadmin_tenant_feature_overrides_branch_active" ON public.superadmin_tenant_feature_overrides USING btree (library_id, branch_ref_id, feature_id) WHERE ((branch_ref_id IS NOT NULL) AND (deleted_at IS NULL));
CREATE UNIQUE INDEX "UQ_superadmin_tenant_feature_overrides_tenant_active" ON public.superadmin_tenant_feature_overrides USING btree (library_id, feature_id) WHERE ((branch_ref_id IS NULL) AND (deleted_at IS NULL));
```

**Triggers**

```sql
CREATE TRIGGER candidate_no_truncate BEFORE TRUNCATE ON superadmin_tenant_feature_overrides FOR EACH STATEMENT EXECUTE FUNCTION block_superadmin_tenant_feature_overrides_candidate_write();
CREATE TRIGGER candidate_no_write BEFORE INSERT OR DELETE OR UPDATE ON superadmin_tenant_feature_overrides FOR EACH STATEMENT EXECUTE FUNCTION block_superadmin_tenant_feature_overrides_candidate_write();
```

<a id="master-superadmin-users-directory-records"></a>

### Master · public.superadmin_users_directory_records

**14 columns** · 1 named constraints excluding NOT NULL · 4 indexes · 0 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-migrations/1796479600012-SuperadminUsersDirectory-CreateRecordsTable.ts`.

Repository locations with an explicit SQL reference: `backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview`, `backend-superadmin/superadmin-modules/superadmin-security/security-overview`, `backend-superadmin/superadmin-modules/superadmin-users/users-directory`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `text` | yes | — |
| 2 | `username` | `text` | yes | — |
| 3 | `email` | `text` | yes | — |
| 4 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 5 | `deleted_at` | `timestamp with time zone` | no | — |
| 6 | `display_name` | `text` | yes | `''::text` |
| 7 | `phone` | `text` | no | — |
| 8 | `role` | `text` | yes | `'Admin'::text` |
| 9 | `library_id` | `uuid` | no | — |
| 10 | `branch` | `text` | yes | `'Platform'::text` |
| 11 | `two_factor` | `boolean` | yes | `false` |
| 12 | `status` | `text` | yes | `'Active'::text` |
| 13 | `is_temporary_password` | `boolean` | yes | `false` |
| 14 | `last_login_at` | `timestamp with time zone` | no | — |

**Constraints**

- `superadmin_users_directory_records_pkey` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_sa_users_dir_library" ON public.superadmin_users_directory_records USING btree (library_id) WHERE ((deleted_at IS NULL) AND (library_id IS NOT NULL));
CREATE INDEX "IDX_sa_users_dir_status_role" ON public.superadmin_users_directory_records USING btree (status, role) WHERE (deleted_at IS NULL);
CREATE INDEX "IDX_superadmin_users_directory_records_active_updated" ON public.superadmin_users_directory_records USING btree (updated_at DESC) WHERE (deleted_at IS NULL);
CREATE UNIQUE INDEX superadmin_users_directory_records_pkey ON public.superadmin_users_directory_records USING btree (id);
```

<a id="master-superadmin-users-roles-records"></a>

### Master · public.superadmin_users_roles_records

**11 columns** · 1 named constraints excluding NOT NULL · 3 indexes · 0 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

Registered migration source mentioning table creation: `backend/src/core/database/legacy-migrations/1796479600013-SuperadminUsersRolesPermissions-CreateRecordsTable.ts`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `role_key` | `text` | yes | — |
| 2 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `deleted_at` | `timestamp with time zone` | no | — |
| 4 | `name` | `text` | yes | `''::text` |
| 5 | `role_category` | `text` | yes | `'custom_staff'::text` |
| 6 | `scope` | `text` | yes | `'single_branch'::text` |
| 7 | `description` | `text` | yes | `''::text` |
| 8 | `user_count` | `integer` | yes | `0` |
| 9 | `is_system_role` | `boolean` | yes | `false` |
| 10 | `temporary_expiry_allowed` | `boolean` | yes | `true` |
| 11 | `permissions` | `jsonb` | yes | `'{}'::jsonb` |

**Constraints**

- `superadmin_users_roles_records_pkey` — `PRIMARY KEY (role_key)`

**Indexes**

```sql
CREATE INDEX "IDX_sa_users_roles_cat_sys" ON public.superadmin_users_roles_records USING btree (role_category, is_system_role) WHERE (deleted_at IS NULL);
CREATE INDEX "IDX_superadmin_users_roles_records_active_key" ON public.superadmin_users_roles_records USING btree (role_key) WHERE (deleted_at IS NULL);
CREATE UNIQUE INDEX superadmin_users_roles_records_pkey ON public.superadmin_users_roles_records USING btree (role_key);
```

<a id="master-superadmin-webhook-deliveries-records"></a>

### Master · public.superadmin_webhook_deliveries_records

**13 columns** · 1 named constraints excluding NOT NULL · 3 indexes · 0 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/retries-migrations/1796479600015-SuperadminWebhookDeliveriesRetries-CreateRecordsTable.ts`.

Repository locations with an explicit SQL reference: `backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `text` | yes | — |
| 2 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `deleted_at` | `timestamp with time zone` | no | — |
| 4 | `endpoint_id` | `text` | yes | `''::text` |
| 5 | `event_type` | `text` | yes | `''::text` |
| 6 | `status` | `text` | yes | `'FAILED'::text` |
| 7 | `attempt_count` | `integer` | yes | `0` |
| 8 | `last_attempt_at` | `text` | yes | `''::text` |
| 9 | `target_url` | `text` | no | — |
| 10 | `status_code` | `integer` | no | — |
| 11 | `error_message` | `text` | no | — |
| 12 | `max_attempts` | `integer` | no | — |
| 13 | `payload_snippet` | `text` | no | — |

**Constraints**

- `superadmin_webhook_deliveries_records_pkey` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_superadmin_webhook_deliveries_records_active_updated" ON public.superadmin_webhook_deliveries_records USING btree (updated_at DESC) WHERE (deleted_at IS NULL);
CREATE INDEX idx_sa_webhook_deliveries_status ON public.superadmin_webhook_deliveries_records USING btree (status) WHERE (deleted_at IS NULL);
CREATE UNIQUE INDEX superadmin_webhook_deliveries_records_pkey ON public.superadmin_webhook_deliveries_records USING btree (id);
```

<a id="master-superadmin-webhook-deliveries-webhook-deliveries"></a>

### Master · public.superadmin_webhook_deliveries_webhook_deliveries

**14 columns** · 11 named constraints excluding NOT NULL · 4 indexes · 2 application triggers.

Entity: `SuperadminWebhookDeliveriesRetriesWebhookDeliveryEntity` in `backend/src/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/retries-repositories/superadmin-webhook-deliveries-retries-webhook-delivery.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/retries-migrations/1796477700006-SuperadminWebhookDeliveriesRetries-CreateConditionalDeliveries.ts`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `webhook_id` | `uuid` | yes | — |
| 6 | `event_id` | `uuid` | no | — |
| 7 | `event_name` | `text` | yes | — |
| 8 | `status_code` | `integer` | no | — |
| 9 | `error_code` | `text` | no | — |
| 10 | `attempt_count` | `integer` | yes | `0` |
| 11 | `max_attempts` | `integer` | yes | — |
| 12 | `last_attempt_at` | `timestamp with time zone` | no | — |
| 13 | `next_retry_at` | `timestamp with time zone` | no | — |
| 14 | `revision` | `integer` | yes | `0` |

**Constraints**

- `CHK_sa_wh_delivery_attempt` — `CHECK (attempt_count = 0 AND last_attempt_at IS NULL AND status_code IS NULL AND error_code IS NULL OR attempt_count > 0 AND last_attempt_at IS NOT NULL)`
- `CHK_sa_wh_delivery_code` — `CHECK (status_code IS NULL OR status_code >= 100 AND status_code <= 599)`
- `CHK_sa_wh_delivery_counts` — `CHECK (max_attempts > 0 AND attempt_count >= 0 AND attempt_count <= max_attempts)`
- `CHK_sa_wh_delivery_error` — `CHECK (error_code IS NULL OR (error_code = ANY (ARRAY['TRANSPORT_FAILURE'::text, 'HTTP_FAILURE'::text, 'TIMEOUT'::text, 'POLICY_DENIED'::text])))`
- `CHK_sa_wh_delivery_event` — `CHECK (event_name = ANY (ARRAY['tenant.created'::text, 'tenant.suspended'::text, 'branch.created'::text, 'subscription.renewed'::text, 'subscription.expired'::text, 'payment.success'::text, 'payment.failed'::text, 'attendance.checkin'::text, 'attendance.biometric_sync'::text, 'invoice.generated'::text, 'invoice.overdue'::text, 'member.admitted'::text, 'member.expired'::text]))`
- `CHK_sa_wh_delivery_retention` — `CHECK (deleted_at IS NULL)`
- `CHK_sa_wh_delivery_revision` — `CHECK (revision >= 0)`
- `CHK_sa_wh_delivery_time` — `CHECK ((last_attempt_at IS NULL OR last_attempt_at >= created_at) AND (next_retry_at IS NULL OR last_attempt_at IS NOT NULL AND next_retry_at > last_attempt_at AND attempt_count < max_attempts))`
- `FK_sa_wh_delivery` — `FOREIGN KEY (webhook_id) REFERENCES superadmin_webhooks_webhook_endpoints(id) ON DELETE RESTRICT`
- `PK_sa_wh_delivery` — `PRIMARY KEY (id)`
- `UQ_sa_wh_delivery` — `UNIQUE (webhook_id, event_id)`

**Referenced by** [superadmin_webhook_deliveries_webhook_delivery_attempts](#master-superadmin-webhook-deliveries-webhook-delivery-attempts) (`FK_sa_wh_attempt`).

**Indexes**

```sql
CREATE INDEX "IDX_sa_wh_delivery_next_retry" ON public.superadmin_webhook_deliveries_webhook_deliveries USING btree (next_retry_at);
CREATE INDEX "IDX_sa_wh_delivery_webhook_time" ON public.superadmin_webhook_deliveries_webhook_deliveries USING btree (webhook_id, created_at);
CREATE UNIQUE INDEX "PK_sa_wh_delivery" ON public.superadmin_webhook_deliveries_webhook_deliveries USING btree (id);
CREATE UNIQUE INDEX "UQ_sa_wh_delivery" ON public.superadmin_webhook_deliveries_webhook_deliveries USING btree (webhook_id, event_id);
```

**Triggers**

```sql
CREATE TRIGGER sa_wh_delivery_no_truncate BEFORE TRUNCATE ON superadmin_webhook_deliveries_webhook_deliveries FOR EACH STATEMENT EXECUTE FUNCTION block_sa_wh_delivery_write();
CREATE TRIGGER sa_wh_delivery_no_write BEFORE INSERT OR DELETE OR UPDATE ON superadmin_webhook_deliveries_webhook_deliveries FOR EACH STATEMENT EXECUTE FUNCTION block_sa_wh_delivery_write();
```

<a id="master-superadmin-webhook-deliveries-webhook-delivery-attempts"></a>

### Master · public.superadmin_webhook_deliveries_webhook_delivery_attempts

**7 columns** · 7 named constraints excluding NOT NULL · 3 indexes · 2 application triggers.

Entity: `SuperadminWebhookDeliveriesRetriesWebhookDeliveryAttemptEntity` in `backend/src/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/retries-repositories/superadmin-webhook-deliveries-retries-webhook-delivery-attempt.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/retries-migrations/1796477700006-SuperadminWebhookDeliveriesRetries-CreateConditionalDeliveries.ts`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 3 | `delivery_id` | `uuid` | yes | — |
| 4 | `attempt_number` | `integer` | yes | — |
| 5 | `attempted_at` | `timestamp with time zone` | yes | — |
| 6 | `status_code` | `integer` | no | — |
| 7 | `error_code` | `text` | no | — |

**Constraints**

- `CHK_sa_wh_attempt_code` — `CHECK (status_code IS NULL OR status_code >= 100 AND status_code <= 599)`
- `CHK_sa_wh_attempt_error` — `CHECK (error_code IS NULL OR (error_code = ANY (ARRAY['TRANSPORT_FAILURE'::text, 'HTTP_FAILURE'::text, 'TIMEOUT'::text, 'POLICY_DENIED'::text])))`
- `CHK_sa_wh_attempt_number` — `CHECK (attempt_number > 0)`
- `CHK_sa_wh_attempt_time` — `CHECK (attempted_at <= created_at)`
- `FK_sa_wh_attempt` — `FOREIGN KEY (delivery_id) REFERENCES superadmin_webhook_deliveries_webhook_deliveries(id) ON DELETE RESTRICT`
- `PK_sa_wh_attempt` — `PRIMARY KEY (id)`
- `UQ_sa_wh_attempt` — `UNIQUE (delivery_id, attempt_number)`

**Indexes**

```sql
CREATE INDEX "IDX_sa_wh_attempt_delivery_time" ON public.superadmin_webhook_deliveries_webhook_delivery_attempts USING btree (delivery_id, attempted_at);
CREATE UNIQUE INDEX "PK_sa_wh_attempt" ON public.superadmin_webhook_deliveries_webhook_delivery_attempts USING btree (id);
CREATE UNIQUE INDEX "UQ_sa_wh_attempt" ON public.superadmin_webhook_deliveries_webhook_delivery_attempts USING btree (delivery_id, attempt_number);
```

**Triggers**

```sql
CREATE TRIGGER sa_wh_attempt_no_truncate BEFORE TRUNCATE ON superadmin_webhook_deliveries_webhook_delivery_attempts FOR EACH STATEMENT EXECUTE FUNCTION block_sa_wh_attempt_write();
CREATE TRIGGER sa_wh_attempt_no_write BEFORE INSERT OR DELETE OR UPDATE ON superadmin_webhook_deliveries_webhook_delivery_attempts FOR EACH STATEMENT EXECUTE FUNCTION block_sa_wh_attempt_write();
```

<a id="master-superadmin-webhooks-endpoints-records"></a>

### Master · public.superadmin_webhooks_endpoints_records

**12 columns** · 1 named constraints excluding NOT NULL · 2 indexes · 0 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/endpoints-migrations/1796479600016-SuperadminWebhooksEndpoints-CreateRecordsTable.ts`.

Repository locations with an explicit SQL reference: `backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `text` | yes | — |
| 2 | `updated_at` | `timestamp with time zone` | yes | `now()` |
| 3 | `deleted_at` | `timestamp with time zone` | no | — |
| 4 | `library_id` | `text` | yes | `''::text` |
| 5 | `url` | `text` | yes | `''::text` |
| 6 | `description` | `text` | no | — |
| 7 | `secret_masked` | `text` | no | — |
| 8 | `events` | `jsonb` | yes | `'[]'::jsonb` |
| 9 | `enabled` | `boolean` | yes | `true` |
| 10 | `last_delivered_at` | `text` | no | — |
| 11 | `success_rate` | `text` | no | — |
| 12 | `created_at` | `timestamp with time zone` | yes | `now()` |

**Constraints**

- `superadmin_webhooks_endpoints_records_pkey` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_superadmin_webhooks_endpoints_records_active_updated" ON public.superadmin_webhooks_endpoints_records USING btree (updated_at DESC) WHERE (deleted_at IS NULL);
CREATE UNIQUE INDEX superadmin_webhooks_endpoints_records_pkey ON public.superadmin_webhooks_endpoints_records USING btree (id);
```

<a id="master-superadmin-webhooks-webhook-endpoints"></a>

### Master · public.superadmin_webhooks_webhook_endpoints

**11 columns** · 7 named constraints excluding NOT NULL · 2 indexes · 2 application triggers.

Entity: `SuperadminWebhooksEndpointsWebhookEndpointEntity` in `backend/src/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/endpoints-repositories/superadmin-webhooks-endpoints-webhook-endpoint.entity.ts`.

Registered migration source mentioning table creation: `backend/src/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/endpoints-migrations/1796477700005-SuperadminWebhooksEndpoints-CreateConditionalEndpoints.ts`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `url` | `text` | yes | — |
| 6 | `description` | `text` | yes | — |
| 7 | `event_names` | `text[]` | yes | — |
| 8 | `secret_ref` | `text` | no | — |
| 9 | `is_active` | `boolean` | yes | `false` |
| 10 | `last_delivered_at` | `timestamp with time zone` | no | — |
| 11 | `revision` | `integer` | yes | `0` |

**Constraints**

- `CHK_sa_wh_endpoint_description` — `CHECK (length(btrim(description)) >= 1 AND length(btrim(description)) <= 512)`
- `CHK_sa_wh_endpoint_events` — `CHECK (cardinality(event_names) >= 1 AND cardinality(event_names) <= 13 AND array_position(event_names, NULL::text) IS NULL AND event_names <@ ARRAY['tenant.created'::text, 'tenant.suspended'::text, 'branch.created'::text, 'subscription.renewed'::text, 'subscription.expired'::text, 'payment.success'::text, 'payment.failed'::text, 'attendance.checkin'::text, 'attendance.biometric_sync'::text, 'invoice.generated'::text, 'invoice.overdue'::text, 'member.admitted'::text, 'member.expired'::text] AND cardinality(event_names) = ( CASE     WHEN 'tenant.created'::text = ANY (event_names) THEN 1     ELSE 0 END + CASE     WHEN 'tenant.suspended'::text = ANY (event_names) THEN 1     ELSE 0 END + CASE     WHEN 'branch.created'::text = ANY (event_names) THEN 1     ELSE 0 END + CASE     WHEN 'subscription.renewed'::text = ANY (event_names) THEN 1     ELSE 0 END + CASE     WHEN 'subscription.expired'::text = ANY (event_names) THEN 1     ELSE 0 END + CASE     WHEN 'payment.success'::text = ANY (event_names) THEN 1     ELSE 0 END + CASE     WHEN 'payment.failed'::text = ANY (event_names) THEN 1     ELSE 0 END + CASE     WHEN 'attendance.checkin'::text = ANY (event_names) THEN 1     ELSE 0 END + CASE     WHEN 'attendance.biometric_sync'::text = ANY (event_names) THEN 1     ELSE 0 END + CASE     WHEN 'invoice.generated'::text = ANY (event_names) THEN 1     ELSE 0 END + CASE     WHEN 'invoice.overdue'::text = ANY (event_names) THEN 1     ELSE 0 END + CASE     WHEN 'member.admitted'::text = ANY (event_names) THEN 1     ELSE 0 END + CASE     WHEN 'member.expired'::text = ANY (event_names) THEN 1     ELSE 0 END))`
- `CHK_sa_wh_endpoint_inactive` — `CHECK (is_active = false AND secret_ref IS NULL AND last_delivered_at IS NULL)`
- `CHK_sa_wh_endpoint_retention` — `CHECK (deleted_at IS NULL)`
- `CHK_sa_wh_endpoint_revision` — `CHECK (revision >= 0)`
- `CHK_sa_wh_endpoint_url` — `CHECK (length(url) >= 1 AND length(url) <= 2048 AND url ~~ 'https://%'::text AND url !~ '[?#@]'::text)`
- `PK_sa_wh_endpoint` — `PRIMARY KEY (id)`

**Referenced by** [superadmin_webhook_deliveries_webhook_deliveries](#master-superadmin-webhook-deliveries-webhook-deliveries) (`FK_sa_wh_delivery`).

**Indexes**

```sql
CREATE INDEX "IDX_sa_wh_endpoint_active" ON public.superadmin_webhooks_webhook_endpoints USING btree (is_active, created_at);
CREATE UNIQUE INDEX "PK_sa_wh_endpoint" ON public.superadmin_webhooks_webhook_endpoints USING btree (id);
```

**Triggers**

```sql
CREATE TRIGGER sa_wh_endpoint_no_truncate BEFORE TRUNCATE ON superadmin_webhooks_webhook_endpoints FOR EACH STATEMENT EXECUTE FUNCTION block_sa_wh_endpoint_write();
CREATE TRIGGER sa_wh_endpoint_no_write BEFORE INSERT OR DELETE OR UPDATE ON superadmin_webhooks_webhook_endpoints FOR EACH STATEMENT EXECUTE FUNCTION block_sa_wh_endpoint_write();
```

<a id="master-support-access-grants"></a>

### Master · public.support_access_grants

**13 columns** · 12 named constraints excluding NOT NULL · 6 indexes · 2 application triggers.

Entity: `CoreAuthorizationSupportAccessGrantEntity` in `backend/src/core/authorization/repositories/core-authorization-support-access-grant.entity.ts`.

Registered migration source mentioning table creation: `backend/src/core/authorization/migrations/1796479500004-CoreAuthorizationSupportAccessGrant-CreateConditional.ts`.

Repository locations with an explicit SQL reference: `core/authorization`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 4 | `ticket_id` | `uuid` | yes | — |
| 5 | `library_id` | `uuid` | yes | — |
| 6 | `grantee_user_id` | `uuid` | yes | — |
| 7 | `grantor_user_id` | `uuid` | yes | — |
| 8 | `scope_key` | `text` | yes | — |
| 9 | `justification` | `text` | yes | — |
| 10 | `granted_at` | `timestamp with time zone` | yes | — |
| 11 | `expires_at` | `timestamp with time zone` | yes | — |
| 12 | `revoked_at` | `timestamp with time zone` | no | — |
| 13 | `audit_log_id` | `uuid` | yes | — |

**Constraints**

- `CHK_support_access_grant_different_actor` — `CHECK (grantee_user_id <> grantor_user_id)`
- `CHK_support_access_grant_expiry` — `CHECK (expires_at > granted_at)`
- `CHK_support_access_grant_reason` — `CHECK (length(btrim(justification)) >= 1 AND length(btrim(justification)) <= 2000)`
- `CHK_support_access_grant_revocation` — `CHECK (revoked_at IS NULL OR revoked_at >= granted_at)`
- `CHK_support_access_grant_scope` — `CHECK (scope_key ~ '^[a-z][a-z0-9._:-]{0,127}$'::text)`
- `CHK_support_access_grant_time` — `CHECK (updated_at >= created_at)`
- `FK_support_access_grant_audit_log_id` — `FOREIGN KEY (audit_log_id) REFERENCES audit_logs(id) ON DELETE RESTRICT`
- `FK_support_access_grant_grantee_user_id` — `FOREIGN KEY (grantee_user_id) REFERENCES users(id) ON DELETE RESTRICT`
- `FK_support_access_grant_grantor_user_id` — `FOREIGN KEY (grantor_user_id) REFERENCES users(id) ON DELETE RESTRICT`
- `FK_support_access_grant_library_id` — `FOREIGN KEY (library_id) REFERENCES libraries(id) ON DELETE RESTRICT`
- `PK_support_access_grant` — `PRIMARY KEY (id)`
- `UQ_support_access_grant_audit` — `UNIQUE (audit_log_id)`

**Indexes**

```sql
CREATE INDEX "IDX_support_access_grant_grantee_expiry" ON public.support_access_grants USING btree (grantee_user_id, expires_at);
CREATE INDEX "IDX_support_access_grant_grantor" ON public.support_access_grants USING btree (grantor_user_id);
CREATE INDEX "IDX_support_access_grant_library" ON public.support_access_grants USING btree (library_id);
CREATE INDEX "IDX_support_access_grant_ticket_library" ON public.support_access_grants USING btree (ticket_id, library_id);
CREATE UNIQUE INDEX "PK_support_access_grant" ON public.support_access_grants USING btree (id);
CREATE UNIQUE INDEX "UQ_support_access_grant_audit" ON public.support_access_grants USING btree (audit_log_id);
```

**Triggers**

```sql
CREATE TRIGGER support_access_grant_append_only BEFORE DELETE OR UPDATE ON support_access_grants FOR EACH ROW EXECUTE FUNCTION enforce_support_access_grant_append_only();
CREATE TRIGGER support_access_grant_no_truncate BEFORE TRUNCATE ON support_access_grants FOR EACH STATEMENT EXECUTE FUNCTION block_support_access_grant_write();
```

<a id="master-tenant-database-registries"></a>

### Master · public.tenant_database_registries

**11 columns** · 8 named constraints excluding NOT NULL · 5 indexes · 2 application triggers.

Entity: `CoreTenantDatabaseRegistriesEntity` in `backend/src/core/tenant-registry/repositories/core-tenant-database-registries.entity.ts`.

Registered migration source mentioning table creation: `backend/src/core/tenant-registry/migrations/master/1796474027880-CoreTenantRegistry-CreateLibraryRegistry.ts`.

Repository locations with an explicit SQL reference: `core/tenant-registry`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `library_id` | `uuid` | yes | — |
| 3 | `database_identifier` | `text` | yes | — |
| 4 | `schema_version` | `text` | no | — |
| 5 | `status` | `text` | yes | — |
| 6 | `provisioning_attempt_id` | `uuid` | yes | — |
| 7 | `backup_policy_ref` | `text` | no | — |
| 8 | `verified_at` | `timestamp with time zone` | no | — |
| 9 | `revision` | `integer` | yes | — |
| 10 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 11 | `updated_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |

**Constraints**

- `CHK_tenant_database_registries_rule_1` — `CHECK (revision >= 0)`
- `CHK_tenant_database_registries_rule_2` — `CHECK (database_identifier ~ '^[a-z][a-z0-9_]{0,62}$'::text)`
- `CHK_tenant_database_registries_rule_3` — `CHECK (status = ANY (ARRAY['REQUESTED'::text, 'PROVISIONING'::text, 'MIGRATING'::text, 'VERIFYING'::text, 'ACTIVE'::text, 'PROVISIONING_FAILED'::text, 'MIGRATION_FAILED'::text, 'SUSPENDED'::text, 'DELETION_PENDING'::text]))`
- `CHK_tenant_database_registries_rule_4` — `CHECK (status <> 'ACTIVE'::text OR schema_version IS NOT NULL AND verified_at IS NOT NULL)`
- `FK_tenant_database_registries_libraries_library_id` — `FOREIGN KEY (library_id) REFERENCES libraries(id) ON DELETE RESTRICT`
- `PK_tenant_database_registries` — `PRIMARY KEY (id)`
- `UQ_tenant_database_registries_database_identifier` — `UNIQUE (database_identifier)`
- `UQ_tenant_database_registries_library_id` — `UNIQUE (library_id)`

**Indexes**

```sql
CREATE INDEX "IDX_tenant_database_registries_created_at" ON public.tenant_database_registries USING btree (created_at);
CREATE INDEX "IDX_tenant_database_registries_status" ON public.tenant_database_registries USING btree (status);
CREATE UNIQUE INDEX "PK_tenant_database_registries" ON public.tenant_database_registries USING btree (id);
CREATE UNIQUE INDEX "UQ_tenant_database_registries_database_identifier" ON public.tenant_database_registries USING btree (database_identifier);
CREATE UNIQUE INDEX "UQ_tenant_database_registries_library_id" ON public.tenant_database_registries USING btree (library_id);
```

**Triggers**

```sql
CREATE TRIGGER "TRG_tenant_database_registries_binding" BEFORE UPDATE ON tenant_database_registries FOR EACH ROW EXECUTE FUNCTION guard_registry_binding();
CREATE TRIGGER "TRG_tenant_database_registries_retain" BEFORE DELETE OR TRUNCATE ON tenant_database_registries FOR EACH STATEMENT EXECUTE FUNCTION deny_registry_delete();
```

<a id="master-tenant-provisioning-attempts"></a>

### Master · public.tenant_provisioning_attempts

**8 columns** · 3 named constraints excluding NOT NULL · 6 indexes · 1 application triggers.

Entity: `CoreTenantProvisioningAttemptsEntity` in `backend/src/core/tenant-registry/repositories/core-tenant-provisioning-attempts.entity.ts`.

Registered migration source mentioning table creation: `backend/src/core/tenant-registry/migrations/master/1796474027880-CoreTenantRegistry-CreateLibraryRegistry.ts`.

Repository locations with an explicit SQL reference: `core/tenant-registry`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `library_id` | `uuid` | yes | — |
| 3 | `attempt_id` | `uuid` | yes | — |
| 4 | `stage` | `text` | yes | — |
| 5 | `status` | `text` | yes | — |
| 6 | `occurred_at` | `timestamp with time zone` | yes | — |
| 7 | `error_code` | `text` | no | — |
| 8 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |

**Constraints**

- `FK_tenant_provisioning_attempts_libraries_library_id` — `FOREIGN KEY (library_id) REFERENCES libraries(id) ON DELETE RESTRICT`
- `PK_tenant_provisioning_attempts` — `PRIMARY KEY (id)`
- `UQ_tenant_provisioning_attempts_attempt_id_stage_occurred_at` — `UNIQUE (attempt_id, stage, occurred_at)`

**Indexes**

```sql
CREATE INDEX "IDX_tenant_provisioning_attempts_created_at" ON public.tenant_provisioning_attempts USING btree (created_at);
CREATE INDEX "IDX_tenant_provisioning_attempts_library_id" ON public.tenant_provisioning_attempts USING btree (library_id);
CREATE INDEX "IDX_tenant_provisioning_attempts_occurred_at" ON public.tenant_provisioning_attempts USING btree (occurred_at);
CREATE INDEX "IDX_tenant_provisioning_attempts_status" ON public.tenant_provisioning_attempts USING btree (status);
CREATE UNIQUE INDEX "PK_tenant_provisioning_attempts" ON public.tenant_provisioning_attempts USING btree (id);
CREATE UNIQUE INDEX "UQ_tenant_provisioning_attempts_attempt_id_stage_occurred_at" ON public.tenant_provisioning_attempts USING btree (attempt_id, stage, occurred_at);
```

**Triggers**

```sql
CREATE TRIGGER "TRG_tenant_provisioning_attempts_append_only" BEFORE DELETE OR UPDATE OR TRUNCATE ON tenant_provisioning_attempts FOR EACH STATEMENT EXECUTE FUNCTION deny_mutation_tenant_provisioning_attempts();
```

<a id="master-user-invitations"></a>

### Master · public.user_invitations

**10 columns** · 9 named constraints excluding NOT NULL · 4 indexes · 0 application triggers.

Entity: `CoreUserInvitationsEntity` in `backend/src/core/identity/repositories/core-user-invitations.entity.ts`.

Registered migration source mentioning table creation: `backend/src/core/identity/migrations/master/1796474027892-CoreIdentity-CreateIdentitySecurityRecords.ts`.

Repository locations with an explicit SQL reference: `core/identity`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `library_id` | `uuid` | yes | — |
| 3 | `user_id` | `uuid` | no | — |
| 4 | `recipient_email` | `text` | yes | — |
| 5 | `token_digest` | `text` | yes | — |
| 6 | `expires_at` | `timestamp with time zone` | yes | — |
| 7 | `consumed_at` | `timestamp with time zone` | no | — |
| 8 | `revoked_at` | `timestamp with time zone` | no | — |
| 9 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 10 | `updated_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |

**Constraints**

- `CHK_user_invitations_rule_1` — `CHECK (consumed_at IS NULL OR consumed_at <= expires_at)`
- `CHK_user_invitations_rule_2` — `CHECK (expires_at > created_at)`
- `CHK_user_invitations_rule_3` — `CHECK (consumed_at IS NULL OR consumed_at >= created_at)`
- `CHK_user_invitations_rule_4` — `CHECK (revoked_at IS NULL OR revoked_at >= created_at)`
- `CHK_user_invitations_rule_5` — `CHECK (NOT (consumed_at IS NOT NULL AND revoked_at IS NOT NULL))`
- `FK_user_invitations_libraries_library_id` — `FOREIGN KEY (library_id) REFERENCES libraries(id) ON DELETE RESTRICT`
- `FK_user_invitations_users_user_id` — `FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT`
- `PK_user_invitations` — `PRIMARY KEY (id)`
- `UQ_user_invitations_token_digest` — `UNIQUE (token_digest)`

**Indexes**

```sql
CREATE INDEX "IDX_user_invitations_library_id" ON public.user_invitations USING btree (library_id);
CREATE INDEX "IDX_user_invitations_user_id" ON public.user_invitations USING btree (user_id);
CREATE UNIQUE INDEX "PK_user_invitations" ON public.user_invitations USING btree (id);
CREATE UNIQUE INDEX "UQ_user_invitations_token_digest" ON public.user_invitations USING btree (token_digest);
```

<a id="master-user-login-attempts"></a>

### Master · public.user_login_attempts

**11 columns** · 2 named constraints excluding NOT NULL · 6 indexes · 1 application triggers.

Entity: `CoreUserLoginAttemptsEntity` in `backend/src/core/identity/repositories/core-user-login-attempts.entity.ts`.

Registered migration source mentioning table creation: `backend/src/core/identity/migrations/master/1796474027892-CoreIdentity-CreateIdentitySecurityRecords.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-settings/settings-profile`, `backend-admin/admin-modules/admin-settings/settings-security`, `backend-admin/admin-modules/admin-staff/staff-directory`, `backend-manager/manager-modules/manager-settings/settings-security`, `backend-public-auth/public-auth-modules/auth-sign-in/sign-in`, `backend-superadmin/superadmin-modules/superadmin-security/security-overview`, `backend-superadmin/superadmin-modules/superadmin-users/users-directory`, `core/identity`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `user_id` | `uuid` | no | — |
| 3 | `occurred_at` | `timestamp with time zone` | yes | — |
| 4 | `ip_address` | `inet` | no | — |
| 5 | `device` | `text` | no | — |
| 6 | `browser` | `text` | no | — |
| 7 | `status` | `text` | yes | — |
| 8 | `failure_reason` | `text` | no | — |
| 9 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 10 | `library_id` | `uuid` | no | — |
| 11 | `attempted_email_masked` | `text` | no | — |

**Constraints**

- `FK_user_login_attempts_users_user_id` — `FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT`
- `PK_user_login_attempts` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_user_login_attempts_created_at" ON public.user_login_attempts USING btree (created_at);
CREATE INDEX "IDX_user_login_attempts_library_id" ON public.user_login_attempts USING btree (library_id) WHERE (library_id IS NOT NULL);
CREATE INDEX "IDX_user_login_attempts_occurred_at" ON public.user_login_attempts USING btree (occurred_at);
CREATE INDEX "IDX_user_login_attempts_status" ON public.user_login_attempts USING btree (status);
CREATE INDEX "IDX_user_login_attempts_user_id" ON public.user_login_attempts USING btree (user_id);
CREATE UNIQUE INDEX "PK_user_login_attempts" ON public.user_login_attempts USING btree (id);
```

**Triggers**

```sql
CREATE TRIGGER "TRG_user_login_attempts_append_only" BEFORE DELETE OR UPDATE OR TRUNCATE ON user_login_attempts FOR EACH STATEMENT EXECUTE FUNCTION deny_mutation_user_login_attempts();
```

<a id="master-user-mfa-enrollments"></a>

### Master · public.user_mfa_enrollments

**10 columns** · 3 named constraints excluding NOT NULL · 5 indexes · 0 application triggers.

Entity: `CoreUserMfaEnrollmentsEntity` in `backend/src/core/identity/repositories/core-user-mfa-enrollments.entity.ts`.

Registered migration source mentioning table creation: `backend/src/core/identity/migrations/master/1796474027892-CoreIdentity-CreateIdentitySecurityRecords.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-settings/settings-security`, `backend-manager/manager-modules/manager-settings/settings-security`, `backend-superadmin/superadmin-modules/superadmin-users/users-directory`, `core/identity`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `user_id` | `uuid` | yes | — |
| 3 | `method` | `text` | yes | — |
| 4 | `status` | `text` | yes | — |
| 5 | `enrolled_at` | `timestamp with time zone` | no | — |
| 6 | `last_verified_at` | `timestamp with time zone` | no | — |
| 7 | `secret_ref` | `text` | no | — |
| 8 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 9 | `updated_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 10 | `deleted_at` | `timestamp with time zone` | no | — |

**Constraints**

- `FK_user_mfa_enrollments_users_user_id` — `FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT`
- `PK_user_mfa_enrollments` — `PRIMARY KEY (id)`
- `UQ_user_mfa_enrollments_user_id_method` — `UNIQUE (user_id, method)`

**Indexes**

```sql
CREATE INDEX "IDX_user_mfa_enrollments_created_at" ON public.user_mfa_enrollments USING btree (created_at);
CREATE INDEX "IDX_user_mfa_enrollments_status" ON public.user_mfa_enrollments USING btree (status);
CREATE INDEX "IDX_user_mfa_enrollments_user_id" ON public.user_mfa_enrollments USING btree (user_id);
CREATE UNIQUE INDEX "PK_user_mfa_enrollments" ON public.user_mfa_enrollments USING btree (id);
CREATE UNIQUE INDEX "UQ_user_mfa_enrollments_user_id_method" ON public.user_mfa_enrollments USING btree (user_id, method);
```

<a id="master-user-sessions"></a>

### Master · public.user_sessions

**16 columns** · 3 named constraints excluding NOT NULL · 6 indexes · 0 application triggers.

Entity: `CoreUserSessionsEntity` in `backend/src/core/identity/repositories/core-user-sessions.entity.ts`.

Registered migration source mentioning table creation: `backend/src/core/identity/migrations/master/1796474027892-CoreIdentity-CreateIdentitySecurityRecords.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-settings/settings-profile`, `backend-admin/admin-modules/admin-settings/settings-security`, `backend-admin/admin-modules/admin-staff/staff-directory`, `backend-manager/manager-modules/manager-settings/settings-security`, `backend-public-auth/public-auth-modules/auth-password-reset/password-reset`, `backend-public-auth/public-auth-modules/auth-sign-in/sign-in`, `backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview`, `backend-superadmin/superadmin-modules/superadmin-navigation/navigation-shell`, `backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions`, `backend-superadmin/superadmin-modules/superadmin-security/security-overview`, `backend-superadmin/superadmin-modules/superadmin-users/users-directory`, `core/authorization`, `core/identity`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `user_id` | `uuid` | yes | — |
| 3 | `device` | `text` | yes | — |
| 4 | `last_seen_at` | `timestamp with time zone` | yes | — |
| 5 | `status` | `text` | yes | — |
| 6 | `started_at` | `timestamp with time zone` | no | — |
| 7 | `expires_at` | `timestamp with time zone` | no | — |
| 8 | `revoked_at` | `timestamp with time zone` | no | — |
| 9 | `session_token_hash` | `text` | no | — |
| 10 | `revision` | `integer` | yes | — |
| 11 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 12 | `updated_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 13 | `deleted_at` | `timestamp with time zone` | no | — |
| 14 | `ip_address` | `character varying(64)` | no | — |
| 15 | `browser` | `text` | no | — |
| 16 | `location` | `text` | no | — |

**Constraints**

- `CHK_user_sessions_rule_1` — `CHECK (revision >= 0)`
- `FK_user_sessions_users_user_id` — `FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT`
- `PK_user_sessions` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_user_sessions_created_at" ON public.user_sessions USING btree (created_at);
CREATE INDEX "IDX_user_sessions_expires_at" ON public.user_sessions USING btree (expires_at);
CREATE INDEX "IDX_user_sessions_status" ON public.user_sessions USING btree (status);
CREATE INDEX "IDX_user_sessions_user_active" ON public.user_sessions USING btree (user_id, status, expires_at) WHERE (deleted_at IS NULL);
CREATE INDEX "IDX_user_sessions_user_id" ON public.user_sessions USING btree (user_id);
CREATE UNIQUE INDEX "PK_user_sessions" ON public.user_sessions USING btree (id);
```

<a id="master-users"></a>

### Master · public.users

**20 columns** · 6 named constraints excluding NOT NULL · 4 indexes · 0 application triggers.

Entity: `CoreUsersEntity` in `backend/src/core/identity/repositories/core-users.entity.ts`.

Registered migration source mentioning table creation: `backend/src/core/identity/migrations/master/1796474027874-CoreIdentity-CreateGlobalUsers.ts`.

Repository locations with an explicit SQL reference: `backend-admin/admin-modules/admin-accounting/accounting-daily-settlement`, `backend-admin/admin-modules/admin-accounting/accounting-expenses`, `backend-admin/admin-modules/admin-communication/communication-complaints`, `backend-admin/admin-modules/admin-communication/communication-notices`, `backend-admin/admin-modules/admin-finance/finance-payments`, `backend-admin/admin-modules/admin-finance/finance-security-deposits`, `backend-admin/admin-modules/admin-members/members-blacklist`, `backend-admin/admin-modules/admin-settings/settings-profile`, `backend-admin/admin-modules/admin-settings/settings-security`, `backend-admin/admin-modules/admin-settings/settings-support`, `backend-admin/admin-modules/admin-staff/staff-directory`, `backend-manager/manager-modules/manager-assets/assets-maintenance`, `backend-manager/manager-modules/manager-lockers/lockers-management`, `backend-manager/manager-modules/manager-settings/settings-help-support`, `backend-manager/manager-modules/manager-settings/settings-security`, `backend-public-auth/public-auth-modules/auth-account-registration/account-registration`, `backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery`, `backend-public-auth/public-auth-modules/auth-password-reset/password-reset`, `backend-public-auth/public-auth-modules/auth-sign-in/sign-in`, `backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports`, `backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports`, `backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports`, `backend-superadmin/superadmin-modules/superadmin-branches/branches-overview`, `backend-superadmin/superadmin-modules/superadmin-communication/communication-notices`, `backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview`, `backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration`, `backend-superadmin/superadmin-modules/superadmin-navigation/navigation-shell`, `backend-superadmin/superadmin-modules/superadmin-users/users-directory`, `core/authorization`, `core/identity`, `core/tenant-registry`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `display_name` | `text` | yes | — |
| 3 | `email` | `text` | yes | — |
| 4 | `username` | `text` | no | — |
| 5 | `phone` | `text` | no | — |
| 6 | `status` | `text` | yes | — |
| 7 | `revision` | `integer` | yes | — |
| 8 | `password_hash` | `text` | no | — |
| 9 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 10 | `updated_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 11 | `deleted_at` | `timestamp with time zone` | no | — |
| 12 | `locked_at` | `timestamp with time zone` | no | — |
| 13 | `lock_reason` | `text` | no | — |
| 14 | `is_temporary_password` | `boolean` | yes | `false` |
| 15 | `avatar_storage_key` | `text` | no | — |
| 16 | `avatar_mime` | `text` | no | — |
| 17 | `avatar_size_bytes` | `integer` | no | — |
| 18 | `mfa_enabled` | `boolean` | yes | `false` |
| 19 | `mfa_secret_encrypted` | `text` | no | — |
| 20 | `mfa_enrolled_at` | `timestamp with time zone` | no | — |

**Constraints**

- `CHK_users_avatar_mime_allowed` — `CHECK (avatar_mime IS NULL OR (avatar_mime = ANY (ARRAY['image/png'::text, 'image/jpeg'::text, 'image/webp'::text])))`
- `CHK_users_avatar_size_positive` — `CHECK (avatar_size_bytes IS NULL OR avatar_size_bytes > 0)`
- `CHK_users_rule_1` — `CHECK (revision >= 0)`
- `CHK_users_rule_2` — `CHECK (length(btrim(email)) > 0)`
- `PK_users` — `PRIMARY KEY (id)`
- `UQ_users_email` — `UNIQUE (email)`

**Referenced by** [audit_logs](#master-audit-logs) (`FK_audit_logs_users_actor_id`), [idempotency_keys](#master-idempotency-keys) (`FK_idempotency_keys_users_actor_id`), [password_reset_otps](#master-password-reset-otps) (`password_reset_otps_user_id_fkey`), [public_auth_registrations](#master-public-auth-registrations) (`public_auth_registrations_user_id_fkey`), [role_user_assignments](#master-role-user-assignments) (`FK_role_user_assignments_users_user_id`), [superadmin_legal_holds](#master-superadmin-legal-holds) (`FK_superadmin_legal_holds_actor_id`), [superadmin_libraries_onboarding_setups](#master-superadmin-libraries-onboarding-setups) (`FK_superadmin_libraries_onboarding_setups_users_created_by_id`), [superadmin_plan_feature_entitlements](#master-superadmin-plan-feature-entitlements) (`FK_superadmin_plan_feature_entitlements_actor`), [superadmin_security_ip_rules](#master-superadmin-security-ip-rules) (`FK_superadmin_security_ip_rules_actor`), [superadmin_security_login_policies](#master-superadmin-security-login-policies) (`FK_superadmin_security_login_policies_actor`), [superadmin_security_mfa_policies](#master-superadmin-security-mfa-policies) (`FK_superadmin_security_mfa_policies_actor`), [superadmin_security_password_policies](#master-superadmin-security-password-policies) (`FK_superadmin_security_password_policies_actor`), [superadmin_security_threat_records](#master-superadmin-security-threat-records) (`FK_sa_sec_threat_target_user`), [superadmin_security_threat_records](#master-superadmin-security-threat-records) (`FK_superadmin_security_threat_records_actor`), [superadmin_support_ticket_escalations](#master-superadmin-support-ticket-escalations) (`FK_sa_st_escalation_1`), [superadmin_support_ticket_messages](#master-superadmin-support-ticket-messages) (`FK_sa_st_msg_1`), [superadmin_support_tickets](#master-superadmin-support-tickets) (`FK_sa_st_ticket_1`), [superadmin_support_tickets](#master-superadmin-support-tickets) (`FK_sa_st_ticket_2`), [superadmin_support_tickets](#master-superadmin-support-tickets) (`FK_sa_st_ticket_3`), [superadmin_tenant_feature_overrides](#master-superadmin-tenant-feature-overrides) (`FK_superadmin_tenant_feature_overrides_actor`), [support_access_grants](#master-support-access-grants) (`FK_support_access_grant_grantee_user_id`), [support_access_grants](#master-support-access-grants) (`FK_support_access_grant_grantor_user_id`), [user_invitations](#master-user-invitations) (`FK_user_invitations_users_user_id`), [user_login_attempts](#master-user-login-attempts) (`FK_user_login_attempts_users_user_id`), [user_mfa_enrollments](#master-user-mfa-enrollments) (`FK_user_mfa_enrollments_users_user_id`), [user_sessions](#master-user-sessions) (`FK_user_sessions_users_user_id`).

**Indexes**

```sql
CREATE INDEX "IDX_users_created_at" ON public.users USING btree (created_at);
CREATE INDEX "IDX_users_status" ON public.users USING btree (status);
CREATE UNIQUE INDEX "PK_users" ON public.users USING btree (id);
CREATE UNIQUE INDEX "UQ_users_email" ON public.users USING btree (email);
```

## Master enum values

| Type | Values in PostgreSQL sort order |
| --- | --- |
| `admin_assets_amc_status_enum` | `ACTIVE`, `ACTIVE_AMC`, `UNDER_WARRANTY`, `EXPIRED`, `EXPIRED_NO_AMC`, `NONE`, `NOT_APPLICABLE` |
| `admin_assets_status_enum` | `ACTIVE`, `OPERATIONAL`, `UNDER_REPAIR`, `MAINTENANCE_REQUIRED`, `RETIRED`, `DISPOSED` |
| `admin_blacklist_entries_ban_duration_enum` | `PERMANENT`, `TEMPORARY_30_DAYS`, `TEMPORARY_90_DAYS`, `TEMPORARY_180_DAYS`, `TEMPORARY_1_YEAR` |
| `admin_blacklist_entries_ban_scope_enum` | `NETWORK_WIDE`, `BRANCH_SPECIFIC` |
| `admin_blacklist_entries_category_enum` | `THEFT_STOLEN_PROPERTY`, `INDISCIPLINE_MISCONDUCT`, `PHYSICAL_ALTERCATION`, `PROPERTY_VANDALISM`, `UNAUTHORIZED_OCCUPANCY`, `FEE_DEFAULT_FRAUD`, `OTHER` |
| `admin_blacklist_entries_status_enum` | `BLACKLISTED`, `REVOKED`, `EXPIRED` |
| `admin_branch_settings_status_enum` | `ACTIVE`, `INACTIVE` |
| `admin_complaints_priority_enum` | `LOW`, `MEDIUM`, `HIGH`, `URGENT` |
| `admin_complaints_status_enum` | `OPEN`, `IN_PROGRESS`, `RESOLVED` |
| `admin_coupons_discount_type_enum` | `FLAT`, `PERCENT` |
| `admin_coupons_status_enum` | `ACTIVE`, `EXPIRED`, `DISABLED` |
| `admin_daily_settlements_resolution_action_enum` | `DEDUCT_SALARY`, `CARRY_FORWARD`, `IMMEDIATE_DEPOSIT`, `WRITE_OFF` |
| `admin_daily_settlements_status_enum` | `PENDING_APPROVAL`, `APPROVED`, `DISCREPANCY_FLAGGED` |
| `admin_expenses_mode_enum` | `CASH`, `UPI`, `CARD`, `BANK` |
| `admin_expenses_status_enum` | `PENDING_APPROVAL`, `APPROVED`, `REJECTED` |
| `admin_lockers_status_enum` | `FREE`, `OCCUPIED`, `MAINTENANCE`, `EXPIRED`, `UNKNOWN` |
| `admin_members_fee_status_enum` | `PAID`, `DUE` |
| `admin_members_status_enum` | `ACTIVE`, `EXPIRED`, `SUSPENDED`, `BLOCKED`, `PENDING` |
| `admin_membership_plans_status_enum` | `ACTIVE`, `INACTIVE` |
| `admin_notices_priority_enum` | `STANDARD`, `URGENT`, `EMERGENCY` |
| `admin_notifications_priority_enum` | `LOW`, `MEDIUM`, `HIGH`, `URGENT` |
| `admin_payments_mode_enum` | `CASH`, `UPI`, `CARD`, `BANK` |
| `admin_payments_status_enum` | `PAID`, `COMPLETED`, `PENDING`, `REVERSED`, `REFUNDED`, `VOIDED` |
| `admin_referral_payout_vouchers_mode_enum` | `FEE_ADJUSTMENT`, `CASH_UPI` |
| `admin_refunds_status_enum` | `PENDING`, `REQUESTED`, `APPROVED`, `PROCESSED`, `DISBURSED`, `REJECTED` |
| `admin_seats_status_enum` | `FREE`, `OCCUPIED`, `EXPIRING`, `MAINTENANCE`, `BROKEN` |
| `admin_security_deposits_status_enum` | `HELD`, `REFUNDED`, `FORFEITED` |
| `admin_security_fraud_alerts_severity_enum` | `LOW_RISK`, `MEDIUM_RISK`, `HIGH_RISK` |
| `admin_staff_attendance_status_enum` | `PRESENT`, `LATE`, `ABSENT`, `ON_LEAVE` |
| `admin_staff_leave_requests_leave_type_enum` | `CASUAL`, `SICK`, `VACATION`, `EMERGENCY`, `UNPAID` |
| `admin_staff_leave_requests_status_enum` | `PENDING`, `APPROVED`, `REJECTED` |
| `admin_staff_payrolls_status_enum` | `PENDING`, `DISBURSED`, `ON_HOLD` |
| `admin_staff_status_enum` | `ACTIVE`, `SUSPENDED`, `DEACTIVATED` |
| `admin_support_tickets_priority_enum` | `LOW`, `MEDIUM`, `HIGH`, `URGENT` |
| `admin_support_tickets_status_enum` | `OPEN`, `IN_PROGRESS`, `RESOLVED`, `CLOSED` |
| `admin_whatsapp_logs_status_enum` | `QUEUED`, `SENT`, `DELIVERED`, `FAILED`, `READ` |
| `admin_whatsapp_templates_dispatch_mode_enum` | `AUTO_API_SINGLE`, `MANUAL_FREE_WEB` |
| `manager_admission_groups_status_enum` | `PENDING`, `COMPLETED`, `CANCELLED` |
| `manager_alumni_records_current_status_enum` | `CLEARED_EXAM`, `EMPLOYED`, `HIGHER_STUDIES`, `OTHER` |
| `manager_alumni_records_deposit_settlement_status_enum` | `HELD`, `SETTLED`, `REFUNDED`, `NONE` |
| `manager_asset_maintenance_logs_status_enum` | `PENDING`, `IN_PROGRESS`, `COMPLETED` |
| `manager_fines_fine_type_enum` | `LATE_FEE`, `LOST_KEY`, `DISCIPLINE`, `DAMAGE` |
| `manager_fines_status_enum` | `PENDING`, `PAID`, `WAIVED`, `OVERDUE`, `PARTIAL` |
| `manager_member_attendances_check_in_method_enum` | `MANUAL`, `QR_SCANNER`, `BIOMETRIC` |
| `manager_member_attendances_status_enum` | `PRESENT`, `ABSENT`, `LATE`, `EXCUSED` |
| `manager_member_id_cards_status_enum` | `ACTIVE`, `EXPIRED`, `REVOKED` |
| `manager_member_subscriptions_status_enum` | `ACTIVE`, `EXPIRED`, `SUSPENDED`, `CANCELLED` |
| `manager_member_trust_scores_badge_enum` | `RELIABLE`, `MODERATE`, `LOW` |
| `manager_payment_promises_status_enum` | `PENDING`, `OVERDUE`, `FULFILLED`, `BROKEN` |
| `manager_seat_allocation_history_status_enum` | `ACTIVE`, `COMPLETED`, `RELEASED` |

## Master sequences and extensions

- `public.migrations_id_seq` — integer; starts at 1, increment 1, bounds 1 to 2147483647, cache 1, cycle False.
- PostgreSQL associates this sequence with `public.migrations.id`.
- Installed extensions: `plpgsql 1.0`.

## Master trigger routines

These definitions explain what happens when a table trigger fires.

```sql
CREATE OR REPLACE FUNCTION public.block_feature_definitions_candidate_write()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ BEGIN RAISE EXCEPTION 'Feature authority not activated' USING ERRCODE = '55000'; END; $function$;
CREATE OR REPLACE FUNCTION public.block_integration_diag_write()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ BEGIN RAISE EXCEPTION 'Conditional authority not activated' USING ERRCODE = '55000'; END; $function$;
CREATE OR REPLACE FUNCTION public.block_plan_feature_entitlement_candidate_write()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ BEGIN RAISE EXCEPTION 'Plan entitlement authority not activated' USING ERRCODE = '55000'; END; $function$;
CREATE OR REPLACE FUNCTION public.block_sa_api_key_write()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ BEGIN RAISE EXCEPTION 'API key authority not activated' USING ERRCODE = '55000'; END; $function$;
CREATE OR REPLACE FUNCTION public.block_sa_billing_cn_records_mutation()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
      BEGIN
        RAISE EXCEPTION 'Billing credit note records ledger is append-only; UPDATE and DELETE are forbidden'
          USING ERRCODE = '55000';
      END;
      $function$;
CREATE OR REPLACE FUNCTION public.block_sa_integration_provider_write()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ BEGIN RAISE EXCEPTION 'Provider authority not activated' USING ERRCODE = '55000'; END; $function$;
CREATE OR REPLACE FUNCTION public.block_sa_plan_provider_write()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ BEGIN RAISE EXCEPTION 'Entitlement authority not activated' USING ERRCODE = '55000'; END; $function$;
CREATE OR REPLACE FUNCTION public.block_sa_promo_redemption_write()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
      BEGIN
        RAISE EXCEPTION 'Promotion redemptions ledger is append-only; UPDATE, DELETE, and TRUNCATE are forbidden'
          USING ERRCODE = '55000';
      END;
      $function$;
CREATE OR REPLACE FUNCTION public.block_sa_rate_policy_write()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ BEGIN RAISE EXCEPTION 'Rate policy authority not activated' USING ERRCODE = '55000'; END; $function$;
CREATE OR REPLACE FUNCTION public.block_sa_settings_branding_write()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ BEGIN RAISE EXCEPTION 'Conditional authority not activated' USING ERRCODE = '55000'; END; $function$;
CREATE OR REPLACE FUNCTION public.block_sa_settings_general_write()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ BEGIN RAISE EXCEPTION 'Conditional authority not activated' USING ERRCODE = '55000'; END; $function$;
CREATE OR REPLACE FUNCTION public.block_sa_settings_lib_write()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ BEGIN RAISE EXCEPTION 'Conditional authority not activated' USING ERRCODE = '55000'; END; $function$;
CREATE OR REPLACE FUNCTION public.block_sa_st_attachment_write()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ BEGIN RAISE EXCEPTION 'Conditional authority not activated' USING ERRCODE = '55000'; END; $function$;
CREATE OR REPLACE FUNCTION public.block_sa_st_escalation_write()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ BEGIN RAISE EXCEPTION 'Conditional authority not activated' USING ERRCODE = '55000'; END; $function$;
CREATE OR REPLACE FUNCTION public.block_sa_st_msg_write()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ BEGIN RAISE EXCEPTION 'Conditional authority not activated' USING ERRCODE = '55000'; END; $function$;
CREATE OR REPLACE FUNCTION public.block_sa_st_ticket_write()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ BEGIN RAISE EXCEPTION 'Conditional authority not activated' USING ERRCODE = '55000'; END; $function$;
CREATE OR REPLACE FUNCTION public.block_sa_wh_attempt_write()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ BEGIN RAISE EXCEPTION 'Webhook authority not activated' USING ERRCODE = '55000'; END; $function$;
CREATE OR REPLACE FUNCTION public.block_sa_wh_delivery_write()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ BEGIN RAISE EXCEPTION 'Webhook authority not activated' USING ERRCODE = '55000'; END; $function$;
CREATE OR REPLACE FUNCTION public.block_sa_wh_endpoint_write()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ BEGIN RAISE EXCEPTION 'Webhook authority not activated' USING ERRCODE = '55000'; END; $function$;
CREATE OR REPLACE FUNCTION public.block_superadmin_archive_candidate_write()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ BEGIN RAISE EXCEPTION 'Resilience authority not activated' USING ERRCODE = '55000'; END; $function$;
CREATE OR REPLACE FUNCTION public.block_superadmin_platform_feature_defaults_candidate_write()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ BEGIN RAISE EXCEPTION 'Feature authority not activated' USING ERRCODE = '55000'; END; $function$;
CREATE OR REPLACE FUNCTION public.block_superadmin_security_ip_rules_candidate_write()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ BEGIN RAISE EXCEPTION 'Security authority not activated' USING ERRCODE = '55000'; END; $function$;
CREATE OR REPLACE FUNCTION public.block_superadmin_security_login_policies_candidate_write()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ BEGIN RAISE EXCEPTION 'Security authority not activated' USING ERRCODE = '55000'; END; $function$;
CREATE OR REPLACE FUNCTION public.block_superadmin_security_mfa_policies_candidate_write()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ BEGIN RAISE EXCEPTION 'Security authority not activated' USING ERRCODE = '55000'; END; $function$;
CREATE OR REPLACE FUNCTION public.block_superadmin_security_password_policies_candidate_write()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ BEGIN RAISE EXCEPTION 'Security authority not activated' USING ERRCODE = '55000'; END; $function$;
CREATE OR REPLACE FUNCTION public.block_superadmin_security_threat_records_candidate_write()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ BEGIN RAISE EXCEPTION 'Security authority not activated' USING ERRCODE = '55000'; END; $function$;
CREATE OR REPLACE FUNCTION public.block_superadmin_tenant_feature_overrides_candidate_write()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ BEGIN RAISE EXCEPTION 'Feature authority not activated' USING ERRCODE = '55000'; END; $function$;
CREATE OR REPLACE FUNCTION public.block_support_access_grant_write()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ BEGIN RAISE EXCEPTION 'Conditional authority not activated' USING ERRCODE = '55000'; END; $function$;
CREATE OR REPLACE FUNCTION public.deny_mutation_audit_logs()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ BEGIN RAISE EXCEPTION 'Immutable record: audit_logs'; END; $function$;
CREATE OR REPLACE FUNCTION public.deny_mutation_events_log()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ BEGIN RAISE EXCEPTION 'Immutable record: events_log'; END; $function$;
CREATE OR REPLACE FUNCTION public.deny_mutation_tenant_provisioning_attempts()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ BEGIN RAISE EXCEPTION 'Immutable record: tenant_provisioning_attempts'; END; $function$;
CREATE OR REPLACE FUNCTION public.deny_mutation_user_login_attempts()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ BEGIN RAISE EXCEPTION 'Immutable record: user_login_attempts'; END; $function$;
CREATE OR REPLACE FUNCTION public.deny_registry_delete()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ BEGIN RAISE EXCEPTION 'Registry binding retained; authorized recovery required'; END; $function$;
CREATE OR REPLACE FUNCTION public.enforce_support_access_grant_append_only()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
      BEGIN
        IF TG_OP = 'DELETE' THEN
          RAISE EXCEPTION 'support_access_grants rows cannot be deleted; revoke via revoked_at' USING ERRCODE = '55000';
        END IF;
        IF TG_OP = 'UPDATE' THEN
          IF OLD.revoked_at IS NOT NULL THEN
            RAISE EXCEPTION 'Revoked support_access_grants row is immutable' USING ERRCODE = '55000';
          END IF;
          IF NEW.id <> OLD.id
             OR NEW.created_at <> OLD.created_at
             OR NEW.ticket_id <> OLD.ticket_id
             OR NEW.library_id <> OLD.library_id
             OR NEW.grantee_user_id <> OLD.grantee_user_id
             OR NEW.grantor_user_id <> OLD.grantor_user_id
             OR NEW.scope_key <> OLD.scope_key
             OR NEW.justification <> OLD.justification
             OR NEW.granted_at <> OLD.granted_at
             OR NEW.expires_at <> OLD.expires_at
             OR NEW.audit_log_id <> OLD.audit_log_id
             OR NEW.revoked_at IS NULL THEN
            RAISE EXCEPTION 'Only revoked_at and updated_at may be updated on support_access_grants' USING ERRCODE = '55000';
          END IF;
          RETURN NEW;
        END IF;
        RETURN NEW;
      END;
      $function$;
CREATE OR REPLACE FUNCTION public.guard_registry_binding()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ BEGIN IF NEW.library_id IS DISTINCT FROM OLD.library_id OR NEW.database_identifier IS DISTINCT FROM OLD.database_identifier THEN RAISE EXCEPTION 'Registry binding cannot be reassigned'; END IF; RETURN NEW; END; $function$;
CREATE OR REPLACE FUNCTION public.sa_billing_evidence_activation_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'public'
AS $function$ BEGIN RAISE EXCEPTION 'Financial evidence activation blocked: approved issuance and provider/credit authority required' USING ERRCODE='23514'; END $function$;
CREATE OR REPLACE FUNCTION public.sa_billing_evidence_reject_change()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'public'
AS $function$ BEGIN RAISE EXCEPTION 'Immutable financial evidence' USING ERRCODE='23514'; END $function$;
CREATE OR REPLACE FUNCTION public.sa_platform_ledger_assert_balanced()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'public'
AS $function$ DECLARE j public.superadmin_accounting_ledger_journals%ROWTYPE; n bigint; accounts bigint; net numeric; jid uuid; BEGIN IF TG_TABLE_NAME='superadmin_accounting_ledger_journals' THEN jid:=NEW.id; ELSE jid:=NEW.journal_id; END IF; SELECT * INTO STRICT j FROM public.superadmin_accounting_ledger_journals WHERE id=jid; SELECT count(*), count(DISTINCT account_id), COALESCE(sum(CASE direction WHEN 'DEBIT' THEN amount_minor_units::numeric ELSE -amount_minor_units::numeric END),0) INTO n,accounts,net FROM public.superadmin_accounting_ledger_entries WHERE journal_id=j.id AND gym_id=j.gym_id AND currency=j.currency; IF n<2 OR accounts<2 OR net<>0 THEN RAISE EXCEPTION 'Unbalanced or empty platform journal' USING ERRCODE='23514'; END IF; IF j.reversal_of_id IS NOT NULL THEN IF EXISTS (SELECT 1 FROM public.superadmin_accounting_ledger_journals WHERE id=j.reversal_of_id AND (posting_txid=j.posting_txid OR reversal_of_id IS NOT NULL)) THEN RAISE EXCEPTION 'Reversal must reference a previously committed original journal' USING ERRCODE='23514'; END IF; IF EXISTS (SELECT account_id,direction,sum(amount_minor_units::numeric) FROM public.superadmin_accounting_ledger_entries WHERE journal_id=j.id GROUP BY account_id,direction EXCEPT SELECT account_id,CASE direction WHEN 'DEBIT' THEN 'CREDIT' ELSE 'DEBIT' END,sum(amount_minor_units::numeric) FROM public.superadmin_accounting_ledger_entries WHERE journal_id=j.reversal_of_id GROUP BY account_id,direction) OR EXISTS (SELECT account_id,CASE direction WHEN 'DEBIT' THEN 'CREDIT' ELSE 'DEBIT' END,sum(amount_minor_units::numeric) FROM public.superadmin_accounting_ledger_entries WHERE journal_id=j.reversal_of_id GROUP BY account_id,direction EXCEPT SELECT account_id,direction,sum(amount_minor_units::numeric) FROM public.superadmin_accounting_ledger_entries WHERE journal_id=j.id GROUP BY account_id,direction) THEN RAISE EXCEPTION 'Reversal must exactly invert original account directions and amounts' USING ERRCODE='23514'; END IF; END IF; RETURN NULL; END $function$;
CREATE OR REPLACE FUNCTION public.sa_platform_ledger_guard_account()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'public'
AS $function$ BEGIN IF TG_OP='DELETE' THEN RAISE EXCEPTION 'Ledger accounts cannot be deleted' USING ERRCODE='23514'; END IF; IF NEW.id IS DISTINCT FROM OLD.id OR NEW.gym_id IS DISTINCT FROM OLD.gym_id OR NEW.currency IS DISTINCT FROM OLD.currency OR NEW.account_code IS DISTINCT FROM OLD.account_code OR NEW.account_type IS DISTINCT FROM OLD.account_type OR NEW.created_at IS DISTINCT FROM OLD.created_at OR NEW.deleted_at IS NOT NULL THEN RAISE EXCEPTION 'Ledger account identity immutable; deactivate instead' USING ERRCODE='23514'; END IF; RETURN NEW; END $function$;
CREATE OR REPLACE FUNCTION public.sa_platform_ledger_guard_entry()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'public'
AS $function$ DECLARE stamp bigint; reversing uuid; BEGIN SELECT posting_txid,reversal_of_id INTO stamp,reversing FROM public.superadmin_accounting_ledger_journals WHERE id=NEW.journal_id AND gym_id=NEW.gym_id AND currency=NEW.currency; IF stamp IS DISTINCT FROM txid_current() THEN RAISE EXCEPTION 'Journal sealed or absent' USING ERRCODE='23514'; END IF; PERFORM 1 FROM public.superadmin_accounting_ledger_accounts WHERE id=NEW.account_id AND gym_id=NEW.gym_id AND currency=NEW.currency AND (status='ACTIVE' OR reversing IS NOT NULL) AND deleted_at IS NULL FOR SHARE; IF NOT FOUND THEN RAISE EXCEPTION 'Ledger account unavailable' USING ERRCODE='23514'; END IF; RETURN NEW; END $function$;
CREATE OR REPLACE FUNCTION public.sa_platform_ledger_reject_change()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'public'
AS $function$ BEGIN RAISE EXCEPTION 'Immutable platform ledger; use reversal' USING ERRCODE='23514'; END $function$;
CREATE OR REPLACE FUNCTION public.sa_platform_ledger_stamp_journal()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'public'
AS $function$ BEGIN NEW.posting_txid := txid_current(); RETURN NEW; END $function$;
```

### Unattached master trigger functions

These 11 functions exist in `public` in the local master. No trigger references them at the time of the snapshot. Each takes zero arguments, returns `trigger`, uses PL/pgSQL, and raises the exception below with SQLSTATE `55000`. Their presence alone does not block writes to any table.

| Function | Exception message |
| --- | --- |
| `public.block_sa_notice_audience_write()` | Conditional authority not activated |
| `public.block_sa_notice_write()` | Notice authority not activated |
| `public.block_sa_notification_recipient_write()` | Conditional authority not activated |
| `public.block_sa_nt_attempt_write()` | Conditional authority not activated |
| `public.block_sa_nt_dispatch_write()` | Conditional authority not activated |
| `public.block_sa_nt_tpl_write()` | Conditional authority not activated |
| `public.block_sa_nt_variant_write()` | Conditional authority not activated |
| `public.block_superadmin_backup_candidate_write()` | Resilience authority not activated |
| `public.block_superadmin_export_candidate_write()` | Transfer authority not activated |
| `public.block_superadmin_import_candidate_write()` | Transfer authority not activated |
| `public.block_superadmin_restore_candidate_write()` | Resilience authority not activated |

## Tenant table directory

| Table | Columns | PK | Outgoing FKs | Usage group |
| --- | --- | --- | --- | --- |
| [branch_manager_assignments](#tenant-branch-manager-assignments) | 10 | `(id)` | 1 | Tenant branch operations |
| [branches](#tenant-branches) | 24 | `(id)` | 0 | Tenant branch operations |
| [migrations](#tenant-migrations) | 3 | `(id)` | 0 | Migration history |

## Tenant table definitions

Column order follows the catalog. “—” in Default means no database default. NOT NULL appears in the Required column. Constraint-backed indexes appear in both lists because their logical constraint and physical definition serve different purposes.

<a id="tenant-branch-manager-assignments"></a>

### Tenant · public.branch_manager_assignments

**10 columns** · 6 named constraints excluding NOT NULL · 5 indexes · 2 application triggers.

Entity: `SuperadminBranchesOverviewManagerAssignmentEntity` in `backend/src/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-manager-assignment.entity.ts`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `library_id` | `uuid` | yes | — |
| 6 | `branch_id` | `uuid` | yes | — |
| 7 | `user_id` | `uuid` | yes | — |
| 8 | `starts_at` | `timestamp with time zone` | yes | — |
| 9 | `ends_at` | `timestamp with time zone` | no | — |
| 10 | `reason` | `text` | no | — |

**Constraints**

- `CHK_branch_manager_assignments_bound_gym` — `CHECK (library_id = '00000000-0000-4000-8000-000000000001'::uuid)`
- `CHK_branch_manager_assignments_history_retained` — `CHECK (deleted_at IS NULL)`
- `CHK_branch_manager_assignments_interval` — `CHECK (ends_at IS NULL OR ends_at > starts_at)`
- `CHK_branch_manager_assignments_reason` — `CHECK (reason IS NULL OR length(btrim(reason)) >= 5)`
- `FK_branch_manager_assignments_branches_library_id_branch_id` — `FOREIGN KEY (library_id, branch_id) REFERENCES branches(library_id, id) ON DELETE RESTRICT`
- `PK_branch_manager_assignments` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE INDEX "IDX_branch_manager_assignments_library_id_branch_id_starts_at" ON public.branch_manager_assignments USING btree (library_id, branch_id, starts_at);
CREATE INDEX "IDX_branch_manager_assignments_library_id_user_id" ON public.branch_manager_assignments USING btree (library_id, user_id);
CREATE INDEX "IDX_branch_manager_assignments_user_id" ON public.branch_manager_assignments USING btree (user_id);
CREATE UNIQUE INDEX "PK_branch_manager_assignments" ON public.branch_manager_assignments USING btree (id);
CREATE UNIQUE INDEX "UQ_branch_manager_assignments_active" ON public.branch_manager_assignments USING btree (library_id, branch_id) WHERE ((ends_at IS NULL) AND (deleted_at IS NULL));
```

**Triggers**

```sql
CREATE TRIGGER "TRG_branch_manager_assignments_history" BEFORE DELETE OR UPDATE ON branch_manager_assignments FOR EACH ROW EXECUTE FUNCTION guard_branch_manager_assignment_history();
CREATE TRIGGER "TRG_branch_manager_assignments_truncate" BEFORE TRUNCATE ON branch_manager_assignments FOR EACH STATEMENT EXECUTE FUNCTION guard_branch_manager_assignment_history();
```

<a id="tenant-branches"></a>

### Tenant · public.branches

**24 columns** · 13 named constraints excluding NOT NULL · 8 indexes · 0 application triggers.

Entity: `SuperadminBranchesOverviewBranchEntity` in `backend/src/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-branch.entity.ts`.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | — |
| 2 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 3 | `updated_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |
| 4 | `deleted_at` | `timestamp with time zone` | no | — |
| 5 | `library_id` | `uuid` | yes | — |
| 6 | `code` | `text` | yes | — |
| 7 | `name` | `text` | yes | — |
| 8 | `city` | `text` | yes | — |
| 9 | `state` | `text` | no | — |
| 10 | `address` | `text` | no | — |
| 11 | `postal_code` | `text` | no | — |
| 12 | `phone` | `text` | no | — |
| 13 | `email` | `text` | no | — |
| 14 | `opening_date` | `date` | no | — |
| 15 | `working_hours` | `text` | no | — |
| 16 | `weekly_holidays` | `text` | no | — |
| 17 | `capacity` | `integer` | no | — |
| 18 | `status` | `text` | yes | — |
| 19 | `revision` | `integer` | yes | — |
| 20 | `shifts_count` | `integer` | no | — |
| 21 | `allowed_modules` | `jsonb` | no | — |
| 22 | `logo_url` | `text` | no | — |
| 23 | `closed_at` | `timestamp with time zone` | no | — |
| 24 | `closure_notes` | `text` | no | — |

**Constraints**

- `CHK_branches_allowed_modules` — `CHECK (allowed_modules IS NULL OR jsonb_typeof(allowed_modules) = 'object'::text)`
- `CHK_branches_bound_gym` — `CHECK (library_id = '00000000-0000-4000-8000-000000000001'::uuid)`
- `CHK_branches_capacity` — `CHECK (capacity IS NULL OR capacity >= 0)`
- `CHK_branches_city` — `CHECK (length(btrim(city)) >= 2)`
- `CHK_branches_closure_notes` — `CHECK (closure_notes IS NULL OR length(btrim(closure_notes)) >= 5)`
- `CHK_branches_code` — `CHECK (length(btrim(code)) >= 2 AND length(btrim(code)) <= 40 AND code ~ '^[A-Z0-9_-]+$'::text)`
- `CHK_branches_name` — `CHECK (length(btrim(name)) >= 2 AND length(btrim(name)) <= 120)`
- `CHK_branches_revision` — `CHECK (revision >= 0)`
- `CHK_branches_shifts_count` — `CHECK (shifts_count IS NULL OR shifts_count >= 1 AND shifts_count <= 24)`
- `CHK_branches_status` — `CHECK (status = ANY (ARRAY['active'::text, 'suspended'::text, 'deactivated'::text, 'closed'::text]))`
- `PK_branches` — `PRIMARY KEY (id)`
- `UQ_branches_library_id_code` — `UNIQUE (library_id, code)`
- `UQ_branches_library_id_id` — `UNIQUE (library_id, id)`

**Referenced by** [branch_manager_assignments](#tenant-branch-manager-assignments) (`FK_branch_manager_assignments_branches_library_id_branch_id`).

**Indexes**

```sql
CREATE INDEX "IDX_branches_gym_active_status" ON public.branches USING btree (library_id, status, created_at) WHERE (deleted_at IS NULL);
CREATE INDEX "IDX_branches_library_id_city" ON public.branches USING btree (library_id, city);
CREATE INDEX "IDX_branches_library_id_created_at" ON public.branches USING btree (library_id, created_at);
CREATE INDEX "IDX_branches_library_id_name" ON public.branches USING btree (library_id, name);
CREATE INDEX "IDX_branches_library_id_status" ON public.branches USING btree (library_id, status);
CREATE UNIQUE INDEX "PK_branches" ON public.branches USING btree (id);
CREATE UNIQUE INDEX "UQ_branches_library_id_code" ON public.branches USING btree (library_id, code);
CREATE UNIQUE INDEX "UQ_branches_library_id_id" ON public.branches USING btree (library_id, id);
```

<a id="tenant-migrations"></a>

### Tenant · public.migrations

**3 columns** · 1 named constraints excluding NOT NULL · 1 indexes · 0 application triggers.

Entity mapping: no named TypeORM entity class found for this table.

| # | Column | PostgreSQL type | Required | Default / generated expression |
| --- | --- | --- | --- | --- |
| 1 | `id` | `integer` | yes | `nextval('migrations_id_seq'::regclass)` |
| 2 | `timestamp` | `bigint` | yes | — |
| 3 | `name` | `character varying` | yes | — |

**Constraints**

- `PK_8c82d7f526340ab734260ea46be` — `PRIMARY KEY (id)`

**Indexes**

```sql
CREATE UNIQUE INDEX "PK_8c82d7f526340ab734260ea46be" ON public.migrations USING btree (id);
```

## Tenant enum values

No named PostgreSQL enum types. See per-table CHECK constraints for constrained text values.

## Tenant sequences and extensions

- `public.migrations_id_seq` — integer; starts at 1, increment 1, bounds 1 to 2147483647, cache 1, cycle False.
- Installed extensions: `plpgsql 1.0`.

## Tenant trigger routines

These definitions explain what happens when a table trigger fires.

```sql
CREATE OR REPLACE FUNCTION public.guard_branch_manager_assignment_history()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$ BEGIN IF TG_OP <> 'UPDATE' THEN RAISE EXCEPTION 'Manager assignment history cannot be deleted'; END IF; IF OLD.ends_at IS NOT NULL OR NEW.ends_at IS NULL OR NEW.id IS DISTINCT FROM OLD.id OR NEW.library_id IS DISTINCT FROM OLD.library_id OR NEW.branch_id IS DISTINCT FROM OLD.branch_id OR NEW.user_id IS DISTINCT FROM OLD.user_id OR NEW.starts_at IS DISTINCT FROM OLD.starts_at OR NEW.reason IS DISTINCT FROM OLD.reason OR NEW.created_at IS DISTINCT FROM OLD.created_at OR NEW.deleted_at IS DISTINCT FROM OLD.deleted_at THEN RAISE EXCEPTION 'Only closing an open manager assignment is allowed'; END IF; RETURN NEW; END; $function$;
```

## Pending master migrations

The working tree registers 261 master migration classes. The local migration history contains 255 names. The 6 entries below are registered but absent from that history. Their intended changes are included for planning. Check the actual catalog before relying on any item; a conditional migration can describe an object that already exists.


### ManagerCoreRestoreDroppedEnumLabels1796600000155

`backend/src/backend-manager/manager-core/manager-migrations/1796600000155-ManagerCore-RestoreDroppedEnumLabels.ts`

Restore missing PostgreSQL enum labels for maintenance, fines, attendance status and check-in methods.

```ts
const RESTORE_SPECS: readonly EnumLabelRestoreSpec[] = [
  { typeName: 'manager_asset_maintenance_logs_status_enum', labels: ['OPEN'] },
  { typeName: 'manager_fines_status_enum', labels: ['PARTIAL'] },
  { typeName: 'manager_member_attendances_check_in_method_enum', labels: ['QR_SCAN'] },
  {
    typeName: 'manager_member_attendances_status_enum',
    labels: ['CHECKED_IN', 'CHECKED_OUT', 'OVERSTAY', 'ON_LEAVE'],
  },
];
```

```ts
public async up(queryRunner: QueryRunner): Promise<void> {
    for (const spec of RESTORE_SPECS) {
      for (const label of spec.labels) {
        await queryRunner.query(`
          DO $$
          BEGIN
            IF EXISTS (
              SELECT 1 FROM pg_type t
              JOIN pg_namespace n ON n.oid = t.typnamespace
              WHERE n.nspname = 'public' AND t.typname = '${spec.typeName}'
            ) THEN
              ALTER TYPE public.${spec.typeName} ADD VALUE IF NOT EXISTS '${label}';
            END IF;
          END $$;
        `);
      }
    }
  }
```

### ManagerCoreEnsureSubscriptionRevisionColumn1796600000156

`backend/src/backend-manager/manager-core/manager-migrations/1796600000156-ManagerCore-EnsureSubscriptionRevisionColumn.ts`

Add the integer revision column to manager_member_subscriptions if missing.

```ts
public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.tables
          WHERE table_schema = 'public' AND table_name = 'manager_member_subscriptions'
        ) THEN
          ALTER TABLE public.manager_member_subscriptions
            ADD COLUMN IF NOT EXISTS revision integer NOT NULL DEFAULT 0;
        END IF;
      END $$;
    `);
  }
```

### ManagerMembersAlumniPartialUniqueActiveMember1796600000157

`backend/src/backend-manager/manager-modules/manager-members/members-alumni/alumni-migrations/1796600000157-ManagerMembersAlumni-PartialUniqueActiveMember.ts`

Change alumni uniqueness to a partial unique index for non-deleted rows.

```ts
public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.manager_alumni_records
      DROP CONSTRAINT IF EXISTS "UQ_mgr_alumni_gym_member";
    `);
    await queryRunner.query(`
      DROP INDEX IF EXISTS public."UQ_mgr_alumni_gym_member";
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "UQ_mgr_alumni_gym_member_active"
      ON public.manager_alumni_records (library_id, member_id)
      WHERE deleted_at IS NULL;
    `);
  }
```

### ManagerFinanceCollectFeeAddFinesPaidMinor1796600000158

`backend/src/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-migrations/1796600000158-ManagerFinanceCollectFee-AddFinesPaidMinor.ts`

Add paid_minor to manager_fines with default zero and a nonnegative check.

```ts
public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.manager_fines
        ADD COLUMN IF NOT EXISTS paid_minor bigint NOT NULL DEFAULT 0;
    `);
    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint
           WHERE conname = 'CHK_mgr_fines_paid_nonneg'
             AND conrelid = 'public.manager_fines'::regclass
        ) THEN
          ALTER TABLE public.manager_fines
            ADD CONSTRAINT "CHK_mgr_fines_paid_nonneg" CHECK (paid_minor >= 0);
        END IF;
      END $$;
    `);
  }
```

### ManagerFinanceFinesPaymentsAddPaidInvariantAndJoinTable1796600000159

`backend/src/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-migrations/1796600000159-ManagerFinanceFinesPayments-AddPaidInvariantAndJoinTable.ts`

Add the fine settlement bound and the manager_fine_payments join table.

Planned table **public.manager_fine_payments** has **8 columns**. Its two logical references are fine_id and payment_id. This migration declares a unique pair and a positive amount check. It declares no foreign keys.

| # | Planned column | PostgreSQL type | Required | Default |
| --- | --- | --- | --- | --- |
| 1 | `id` | `uuid` | yes | `gen_random_uuid()` |
| 2 | `library_id` | `uuid` | yes | — |
| 3 | `branch_id` | `uuid` | yes | — |
| 4 | `fine_id` | `uuid` | yes | — |
| 5 | `payment_id` | `uuid` | yes | — |
| 6 | `amount_minor` | `bigint` | yes | — |
| 7 | `currency` | `character varying(3)` | yes | `'INR'` |
| 8 | `created_at` | `timestamp with time zone` | yes | `CURRENT_TIMESTAMP` |

```ts
public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.manager_fines
        ADD COLUMN IF NOT EXISTS paid_minor bigint NOT NULL DEFAULT 0;
    `);
    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint
           WHERE conname = 'CHK_mgr_fines_settlement_bound'
             AND conrelid = 'public.manager_fines'::regclass
        ) THEN
          ALTER TABLE public.manager_fines
            ADD CONSTRAINT "CHK_mgr_fines_settlement_bound"
            CHECK (paid_minor >= 0 AND waived_minor >= 0 AND (paid_minor + waived_minor) <= amount_minor);
        END IF;
      END $$;
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.manager_fine_payments (
        id uuid NOT NULL DEFAULT gen_random_uuid(),
        library_id uuid NOT NULL,
        branch_id uuid NOT NULL,
        fine_id uuid NOT NULL,
        payment_id uuid NOT NULL,
        amount_minor bigint NOT NULL,
        currency varchar(3) NOT NULL DEFAULT 'INR',
        created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "PK_mgr_fine_payments" PRIMARY KEY (id),
        CONSTRAINT "UQ_mgr_fine_payments_pair" UNIQUE (fine_id, payment_id),
        CONSTRAINT "CHK_mgr_fine_payments_pos" CHECK (amount_minor > 0)
      );
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_mgr_fine_payments_fine"
      ON public.manager_fine_payments (library_id, branch_id, fine_id);
    `);
  }
```

### ManagerFinancePaymentPromisesActiveMemberUnique1796600000160

`backend/src/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-migrations/1796600000160-ManagerFinancePaymentPromises-ActiveMemberUnique.ts`

Add a partial unique index for active payment promises per library, branch and member.

```ts
public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "UQ_mgr_ptp_active_member"
        ON public.manager_payment_promises (library_id, branch_id, member_id)
       WHERE status::text IN ('PENDING', 'OVERDUE') AND deleted_at IS NULL;
    `);
  }
```

## Source entities absent from the physical inventories

These decorated classes exist in source. Their table names were absent from both the captured local master and the tenant replay. Use the live inventory to locate similarly named operational tables. The following TypeORM declarations document the source model, including conditional indexes, relation decorators and inherited fields.


### superadmin_communication_notice_audiences

Class `SuperadminCommunicationNoticesNoticeAudienceEntity` · `backend/src/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-repositories/superadmin-communication-notices-notice-audience.entity.ts`

Declared model: 8 mapped columns (4 directly declared and 4 inherited).

```ts
@Entity("superadmin_communication_notice_audiences")
@Check("CHK_sa_notice_audience_branch", "branch_ref_id IS NULL OR library_id IS NOT NULL")
@Check("CHK_sa_notice_audience_explicit", "library_id IS NOT NULL OR target_role_id IS NOT NULL")
@Check("CHK_sa_notice_audience_time", "updated_at >= created_at AND (deleted_at IS NULL OR deleted_at >= created_at)")
@Index("IDX_sa_notice_audience_notice", ["noticeId"])
@Index("IDX_sa_notice_audience_library", ["libraryId"])
@Index("IDX_sa_notice_audience_role", ["targetRoleId"])
export class SuperadminCommunicationNoticesNoticeAudienceEntity extends BaseMasterEntity {
  @Column({"name":"notice_id","type":"uuid","nullable":false,"comment":"Persisted notice id value for superadmin_communication_notice_audiences records."}) declare noticeId: string;
  @ManyToOne("SuperadminCommunicationNoticesNoticeEntity", {nullable:false,onDelete:"RESTRICT",cascade:false})
  @JoinColumn({name:"notice_id",referencedColumnName:"id",foreignKeyConstraintName:"FK_sa_notice_audience_notice_id"})
  declare noticeIdRelation: unknown;
  @Column({"name":"library_id","type":"uuid","nullable":true,"comment":"Persisted library id value for superadmin_communication_notice_audiences records."}) declare libraryId: string | null;
  @ManyToOne("CoreLibrariesEntity", {nullable:true,onDelete:"RESTRICT",cascade:false})
  @JoinColumn({name:"library_id",referencedColumnName:"id",foreignKeyConstraintName:"FK_sa_notice_audience_library_id"})
  declare libraryIdRelation: unknown;
  @Column({"name":"branch_ref_id","type":"uuid","nullable":true,"comment":"Persisted branch ref id value for superadmin_communication_notice_audiences records."}) declare branchRefId: string | null;
  @Column({"name":"target_role_id","type":"uuid","nullable":true,"comment":"Persisted target role id value for superadmin_communication_notice_audiences records."}) declare targetRoleId: string | null;
  @ManyToOne("CoreRolesEntity", {nullable:true,onDelete:"RESTRICT",cascade:false})
  @JoinColumn({name:"target_role_id",referencedColumnName:"id",foreignKeyConstraintName:"FK_sa_notice_audience_target_role_id"})
  declare targetRoleIdRelation: unknown;
}
```

### superadmin_communication_notices

Class `SuperadminCommunicationNoticesNoticeEntity` · `backend/src/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-repositories/superadmin-communication-notices-notice.entity.ts`

Declared model: 9 mapped columns (5 directly declared and 4 inherited).

```ts
@Entity('superadmin_communication_notices')
@Check('CHK_sa_notice_title', 'length(btrim(title)) BETWEEN 3 AND 120')
@Check('CHK_sa_notice_message', 'length(btrim(message)) BETWEEN 5 AND 4000')
@Check('CHK_sa_notice_valid_date', "valid_till IS NULL OR valid_till BETWEEN DATE '0001-01-01' AND DATE '9999-12-31'")
@Check('CHK_sa_notice_revision', 'revision >= 0')
@Check('CHK_sa_notice_times', 'updated_at >= created_at AND (deleted_at IS NULL OR deleted_at >= created_at)')
@Index('IDX_sa_notice_created', ['createdAt'])
@Index('IDX_sa_notice_actor', ['postedById'])
@Index('IDX_sa_notice_valid_till', ['validTill'])
export class SuperadminCommunicationNoticesNoticeEntity extends BaseMasterEntity {
  @Column({name:'title',type:'text',comment:"Persisted title value for superadmin_communication_notices records."}) declare title: string;
  @Column({name:'message',type:'text',comment:"Persisted message value for superadmin_communication_notices records."}) declare message: string;
  // Calendar date, not an invented UTC end-of-day instant.
  @Column({name:'valid_till',type:'date',nullable:true,comment:"Persisted valid till value for superadmin_communication_notices records."}) declare validTill: string|null;
  @Column({name:'posted_by_id',type:'uuid',nullable:true,comment:"Persisted posted by id value for superadmin_communication_notices records."}) declare postedById: string|null;
  @Column({name:'revision',type:'integer',default:0,comment:"Persisted revision value for superadmin_communication_notices records."}) declare revision: number;
  @ManyToOne('CoreUsersEntity',{nullable:true,onDelete:'RESTRICT',cascade:false})
  @JoinColumn({name:'posted_by_id',referencedColumnName:'id',foreignKeyConstraintName:'FK_sa_notice_actor'})
  declare postedBy: unknown;

  @OneToMany('SuperadminCommunicationNoticesNoticeAudienceEntity', 'noticeIdRelation')
  declare audiences: unknown[];
}
```

### superadmin_notifications_notification_delivery_attempts

Class `SuperadminNotificationsDeliveryLogsNotificationDeliveryAttemptEntity` · `backend/src/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/delivery-logs-repositories/superadmin-notifications-delivery-logs-notification-delivery-attempt.entity.ts`

Declared model: 11 mapped columns (9 directly declared and 2 inherited).

```ts
@Entity("superadmin_notifications_notification_delivery_attempts")
@Index("IDX_sa_nt_attempt_0",["attemptedAt"])
@Index("IDX_sa_nt_attempt_status_time",["status","attemptedAt"])
@Unique("UQ_sa_nt_attempt_0",["notificationId","channel","attemptNumber"])
@Check("CHK_sa_nt_attempt_channel","channel IN ('EMAIL','SMS','WHATSAPP')")
@Check("CHK_sa_nt_attempt_number","attempt_number > 0")
@Check("CHK_sa_nt_attempt_status","status IN ('DELIVERED','SENT','FAILED','BOUNCED')")
@Check("CHK_sa_nt_attempt_time","attempted_at <= created_at")
@Check("CHK_sa_nt_attempt_failure","(failure_code IS NULL OR failure_code IN ('TRANSPORT_FAILURE','PROVIDER_FAILURE','POLICY_DENIED','TIMEOUT')) AND (failure_code IS NULL OR status IN ('FAILED','BOUNCED'))")
@Check("CHK_sa_nt_attempt_custody","provider_reference IS NULL AND cost_minor IS NULL AND currency IS NULL")
export class SuperadminNotificationsDeliveryLogsNotificationDeliveryAttemptEntity extends ImmutableBaseEntity {
  @Column({"name":"notification_id","type":"uuid","comment":"Persisted notification id value for superadmin_notifications_notification_delivery_attempts records."}) declare notificationId: string;
  @Column({"name":"channel","type":"text","comment":"Persisted channel value for superadmin_notifications_notification_delivery_attempts records."}) declare channel: string;
  @Column({"name":"attempt_number","type":"integer","comment":"Persisted attempt number value for superadmin_notifications_notification_delivery_attempts records."}) declare attemptNumber: number;
  @Column({"name":"attempted_at","type":"timestamptz","comment":"Persisted attempted at value for superadmin_notifications_notification_delivery_attempts records."}) declare attemptedAt: Date;
  @Column({"name":"status","type":"text","comment":"Persisted status value for superadmin_notifications_notification_delivery_attempts records."}) declare status: string;
  @Column({"name":"failure_code","type":"text","nullable":true,"comment":"Persisted failure code value for superadmin_notifications_notification_delivery_attempts records."}) declare failureCode: string | null;
  @Column({"name":"provider_reference","type":"text","nullable":true,"select":false,"comment":"Persisted provider reference value for superadmin_notifications_notification_delivery_attempts records (excluded from default projections)."}) declare providerReference: string | null;
  @Column({"name":"cost_minor","type":"bigint","nullable":true,"comment":"Persisted cost minor value for superadmin_notifications_notification_delivery_attempts records."}) declare costMinor: string | null;
  @Column({"name":"currency","type":"char","length":3,"nullable":true,"comment":"Persisted currency value for superadmin_notifications_notification_delivery_attempts records."}) declare currency: string | null;
  @ManyToOne("SuperadminNotificationsOverviewDispatchNotificationEntity",{"nullable":false,"onDelete":"RESTRICT","cascade":false})
  @JoinColumn({"name":"notification_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_sa_nt_attempt_0"})
  declare relation0: unknown;
}
```

### superadmin_notifications_notification_recipients

Class `SuperadminNotificationsOverviewDispatchNotificationRecipientEntity` · `backend/src/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/overview-dispatch-repositories/superadmin-notifications-overview-dispatch-notification-recipient.entity.ts`

Declared model: 8 mapped columns (4 directly declared and 4 inherited).

```ts
@Entity("superadmin_notifications_notification_recipients")
@Check("CHK_sa_notification_recipient_time", "updated_at >= created_at AND (read_at IS NULL OR (read_at >= created_at AND read_at <= updated_at))")
@Index("IDX_sa_notification_recipient_library", ["libraryId"])
@Index("IDX_sa_notification_recipient_recipient", ["recipientUserId"])
@Unique("UQ_sa_notification_recipient_recipient", ["notificationId", "recipientUserId"])
export class SuperadminNotificationsOverviewDispatchNotificationRecipientEntity extends BaseMasterEntity {
  @Column({"name":"notification_id","type":"uuid","nullable":false,"comment":"Persisted notification id value for superadmin_notifications_notification_recipients records."}) declare notificationId: string;
  @ManyToOne("SuperadminNotificationsOverviewDispatchNotificationEntity", {nullable:false,onDelete:"RESTRICT",cascade:false})
  @JoinColumn({name:"notification_id",referencedColumnName:"id",foreignKeyConstraintName:"FK_sa_notification_recipient_notification_id"})
  declare notificationIdRelation: unknown;
  @Column({"name":"library_id","type":"uuid","nullable":true,"comment":"Persisted library id value for superadmin_notifications_notification_recipients records."}) declare libraryId: string | null;
  @ManyToOne("CoreLibrariesEntity", {nullable:true,onDelete:"RESTRICT",cascade:false})
  @JoinColumn({name:"library_id",referencedColumnName:"id",foreignKeyConstraintName:"FK_sa_notification_recipient_library_id"})
  declare libraryIdRelation: unknown;
  @Column({"name":"recipient_user_id","type":"uuid","nullable":false,"comment":"Persisted recipient user id value for superadmin_notifications_notification_recipients records."}) declare recipientUserId: string;
  @ManyToOne("CoreUsersEntity", {nullable:false,onDelete:"RESTRICT",cascade:false})
  @JoinColumn({name:"recipient_user_id",referencedColumnName:"id",foreignKeyConstraintName:"FK_sa_notification_recipient_recipient_user_id"})
  declare recipientUserIdRelation: unknown;
  @Column({"name":"read_at","type":"timestamptz","nullable":true,"comment":"Persisted read at value for superadmin_notifications_notification_recipients records."}) declare readAt: Date | null;
}
```

### superadmin_notifications_notification_template_channels

Class `SuperadminNotificationsTemplatesNotificationTemplateChannelEntity` · `backend/src/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/templates-repositories/superadmin-notifications-templates-notification-template-channel.entity.ts`

Declared model: 12 mapped columns (8 directly declared and 4 inherited).

```ts
@Entity("superadmin_notifications_notification_template_channels")
@Index("IDX_sa_nt_variant_0",["channel"])
@Unique("UQ_sa_nt_variant_0",["templateId","channel"])
@Check("CHK_sa_nt_variant_channel","channel IN ('EMAIL','SMS','WHATSAPP')")
@Check("CHK_sa_nt_variant_subject","(subject IS NULL OR (channel = 'EMAIL' AND length(btrim(subject)) BETWEEN 1 AND 300))")
@Check("CHK_sa_nt_variant_body","length(btrim(body)) BETWEEN 1 AND 20000")
@Check("CHK_sa_nt_variant_inactive","enabled = FALSE AND provider_template_id IS NULL AND provider_template_status IS NULL")
@Check("CHK_sa_nt_variant_revision","revision >= 0")
@Check("CHK_sa_nt_variant_retired","deleted_at IS NULL")
export class SuperadminNotificationsTemplatesNotificationTemplateChannelEntity extends BaseMasterEntity {
  @Column({"name":"template_id","type":"uuid","comment":"Persisted template id value for superadmin_notifications_notification_template_channels records."}) declare templateId: string;
  @Column({"name":"channel","type":"text","comment":"Persisted channel value for superadmin_notifications_notification_template_channels records."}) declare channel: string;
  @Column({"name":"enabled","type":"boolean","default":false,"comment":"Persisted enabled value for superadmin_notifications_notification_template_channels records."}) declare enabled: boolean;
  @Column({"name":"subject","type":"text","nullable":true,"select":false,"comment":"Persisted subject value for superadmin_notifications_notification_template_channels records (excluded from default projections)."}) declare subject: string | null;
  @Column({"name":"body","type":"text","select":false,"comment":"Persisted body value for superadmin_notifications_notification_template_channels records (excluded from default projections)."}) declare body: string;
  @Column({"name":"provider_template_id","type":"text","nullable":true,"select":false,"comment":"Persisted provider template id value for superadmin_notifications_notification_template_channels records (excluded from default projections)."}) declare providerTemplateId: string | null;
  @Column({"name":"provider_template_status","type":"text","nullable":true,"comment":"Persisted provider template status value for superadmin_notifications_notification_template_channels records."}) declare providerTemplateStatus: string | null;
  @Column({"name":"revision","type":"integer","default":0,"comment":"Persisted revision value for superadmin_notifications_notification_template_channels records."}) declare revision: number;
  @ManyToOne("SuperadminNotificationsTemplatesNotificationTemplateEntity",{"nullable":false,"onDelete":"RESTRICT","cascade":false})
  @JoinColumn({"name":"template_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_sa_nt_variant_0"})
  declare relation0: unknown;
}
```

### superadmin_notifications_notification_templates

Class `SuperadminNotificationsTemplatesNotificationTemplateEntity` · `backend/src/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/templates-repositories/superadmin-notifications-templates-notification-template.entity.ts`

Declared model: 13 mapped columns (9 directly declared and 4 inherited).

```ts
@Entity("superadmin_notifications_notification_templates")
@Index("IDX_sa_nt_tpl_0",["category"])
@Index("IDX_sa_nt_tpl_1",["modifiedById"])
@Check("CHK_sa_nt_tpl_category","category IN ('ADMIN_INVITATION','WELCOME_MESSAGE','SUBSCRIPTION_EXPIRY_REMINDER','PAYMENT_REMINDER','FAILED_PAYMENT_NOTIFICATION','BRANCH_CREATION_CONFIRMATION','MAINTENANCE_ALERT','SYSTEM_OUTAGE_NOTIFICATION','SECURITY_ALERT','PRODUCT_ANNOUNCEMENT')")
@Check("CHK_sa_nt_tpl_priority","default_priority IN ('LOW','NORMAL','HIGH','URGENT')")
@Check("CHK_sa_nt_tpl_name","length(btrim(name)) BETWEEN 1 AND 160")
@Check("CHK_sa_nt_tpl_description","length(description) <= 4000")
@Check("CHK_sa_nt_tpl_channels","cardinality(supported_channels) BETWEEN 1 AND 3 AND array_position(supported_channels,NULL) IS NULL AND supported_channels <@ ARRAY['EMAIL','SMS','WHATSAPP']::text[] AND cardinality(supported_channels) = (CASE WHEN 'EMAIL' = ANY(supported_channels) THEN 1 ELSE 0 END) + (CASE WHEN 'SMS' = ANY(supported_channels) THEN 1 ELSE 0 END) + (CASE WHEN 'WHATSAPP' = ANY(supported_channels) THEN 1 ELSE 0 END)")
@Check("CHK_sa_nt_tpl_variables","cardinality(variables) <= 100 AND array_position(variables,NULL) IS NULL")
@Check("CHK_sa_nt_tpl_inactive","active = FALSE")
@Check("CHK_sa_nt_tpl_revision","revision >= 0")
@Check("CHK_sa_nt_tpl_retired","deleted_at IS NULL")
export class SuperadminNotificationsTemplatesNotificationTemplateEntity extends BaseMasterEntity {
  @Column({"name":"category","type":"text","comment":"Persisted category value for superadmin_notifications_notification_templates records."}) declare category: string;
  @Column({"name":"name","type":"text","comment":"Persisted name value for superadmin_notifications_notification_templates records."}) declare name: string;
  @Column({"name":"description","type":"text","comment":"Persisted description value for superadmin_notifications_notification_templates records."}) declare description: string;
  @Column({"name":"default_priority","type":"text","comment":"Persisted default priority value for superadmin_notifications_notification_templates records."}) declare defaultPriority: string;
  @Column({"name":"supported_channels","type":"text","array":true,"comment":"Persisted supported channels value for superadmin_notifications_notification_templates records."}) declare supportedChannels: string[];
  @Column({"name":"variables","type":"text","array":true,"comment":"Persisted variables value for superadmin_notifications_notification_templates records."}) declare variables: string[];
  @Column({"name":"active","type":"boolean","default":false,"comment":"Persisted active value for superadmin_notifications_notification_templates records."}) declare active: boolean;
  @Column({"name":"modified_by_id","type":"uuid","nullable":true,"comment":"Persisted modified by id value for superadmin_notifications_notification_templates records."}) declare modifiedById: string | null;
  @Column({"name":"revision","type":"integer","default":0,"comment":"Persisted revision value for superadmin_notifications_notification_templates records."}) declare revision: number;
  @ManyToOne("CoreUsersEntity",{"nullable":true,"onDelete":"RESTRICT","cascade":false})
  @JoinColumn({"name":"modified_by_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_sa_nt_tpl_0"})
  declare relation0: unknown;

  @OneToMany("SuperadminNotificationsTemplatesNotificationTemplateChannelEntity", "relation0")
  declare channels: unknown[];
}
```

### superadmin_notifications_notifications

Class `SuperadminNotificationsOverviewDispatchNotificationEntity` · `backend/src/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/overview-dispatch-repositories/superadmin-notifications-overview-dispatch-notification.entity.ts`

Declared model: 26 mapped columns (22 directly declared and 4 inherited).

```ts
@Entity("superadmin_notifications_notifications")
@Index("IDX_sa_nt_dispatch_0",["targetLibraryId"])
@Index("IDX_sa_nt_dispatch_1",["targetUserId"])
@Index("IDX_sa_nt_dispatch_2",["status","createdAt"])
@Unique("UQ_sa_nt_dispatch_0",["requestedById","idempotencyKey"])
@Check("CHK_sa_nt_dispatch_category","category IN ('ADMIN_INVITATION','WELCOME_MESSAGE','SUBSCRIPTION_EXPIRY_REMINDER','PAYMENT_REMINDER','FAILED_PAYMENT_NOTIFICATION','BRANCH_CREATION_CONFIRMATION','MAINTENANCE_ALERT','SYSTEM_OUTAGE_NOTIFICATION','SECURITY_ALERT','PRODUCT_ANNOUNCEMENT')")
@Check("CHK_sa_nt_dispatch_priority","priority IN ('LOW','NORMAL','HIGH','URGENT')")
@Check("CHK_sa_nt_dispatch_status","status IN ('DELIVERED','SENT','PENDING','FAILED','BOUNCED')")
@Check("CHK_sa_nt_dispatch_channels","cardinality(channels) BETWEEN 1 AND 3 AND array_position(channels,NULL) IS NULL AND channels <@ ARRAY['EMAIL','SMS','WHATSAPP']::text[] AND cardinality(channels) = (CASE WHEN 'EMAIL' = ANY(channels) THEN 1 ELSE 0 END) + (CASE WHEN 'SMS' = ANY(channels) THEN 1 ELSE 0 END) + (CASE WHEN 'WHATSAPP' = ANY(channels) THEN 1 ELSE 0 END)")
@Check("CHK_sa_nt_dispatch_title","length(btrim(title)) BETWEEN 1 AND 300")
@Check("CHK_sa_nt_dispatch_message","length(btrim(message)) BETWEEN 1 AND 20000")
@Check("CHK_sa_nt_dispatch_target","target_user_id IS NULL AND (target_role IS NULL OR target_role IN ('SUPERADMIN','LIBRARY_ADMIN','BRANCH_MANAGER','STAFF','MEMBER','ALL_ROLES')) AND ((target_scope = 'GLOBAL' AND target_library_id IS NULL AND target_branch_ref_id IS NULL AND target_role IS NULL) OR (target_scope = 'ACCOUNT_SPECIFIC' AND target_library_id IS NOT NULL AND target_branch_ref_id IS NULL) OR (target_scope = 'BRANCH_SPECIFIC' AND target_library_id IS NOT NULL AND target_branch_ref_id IS NOT NULL) OR (target_scope = 'ROLE_SPECIFIC' AND target_library_id IS NULL AND target_branch_ref_id IS NULL AND target_role IS NOT NULL))")
@Check("CHK_sa_nt_dispatch_idempotency","length(btrim(idempotency_key)) BETWEEN 1 AND 200")
@Check("CHK_sa_nt_dispatch_retries","max_retries >= 0 AND retry_count BETWEEN 0 AND max_retries")
@Check("CHK_sa_nt_dispatch_unactivated","status = 'PENDING' AND sent_at IS NULL AND delivered_at IS NULL AND read_at IS NULL AND failure_code IS NULL AND retry_count = 0 AND last_retry_at IS NULL")
@Check("CHK_sa_nt_dispatch_revision","revision >= 0")
@Check("CHK_sa_nt_dispatch_retired","deleted_at IS NULL")
export class SuperadminNotificationsOverviewDispatchNotificationEntity extends BaseMasterEntity {
  @Column({"name":"category","type":"text","comment":"Persisted category value for superadmin_notifications_notifications records."}) declare category: string;
  @Column({"name":"title","type":"text","comment":"Persisted title value for superadmin_notifications_notifications records."}) declare title: string;
  @Column({"name":"message","type":"text","select":false,"comment":"Persisted message value for superadmin_notifications_notifications records (excluded from default projections)."}) declare message: string;
  @Column({"name":"target_scope","type":"text","comment":"Persisted target scope value for superadmin_notifications_notifications records."}) declare targetScope: string;
  @Column({"name":"target_library_id","type":"uuid","nullable":true,"comment":"Persisted target library id value for superadmin_notifications_notifications records."}) declare targetLibraryId: string | null;
  @Column({"name":"target_branch_ref_id","type":"uuid","nullable":true,"comment":"Persisted target branch ref id value for superadmin_notifications_notifications records."}) declare targetBranchRefId: string | null;
  @Column({"name":"target_user_id","type":"uuid","nullable":true,"comment":"Persisted target user id value for superadmin_notifications_notifications records."}) declare targetUserId: string | null;
  @Column({"name":"target_role","type":"text","nullable":true,"comment":"Persisted target role value for superadmin_notifications_notifications records."}) declare targetRole: string | null;
  @Column({"name":"channels","type":"text","array":true,"comment":"Persisted channels value for superadmin_notifications_notifications records."}) declare channels: string[];
  @Column({"name":"priority","type":"text","comment":"Persisted priority value for superadmin_notifications_notifications records."}) declare priority: string;
  @Column({"name":"status","type":"text","comment":"Persisted status value for superadmin_notifications_notifications records."}) declare status: string;
  @Column({"name":"requested_by_id","type":"uuid","comment":"Persisted requested by id value for superadmin_notifications_notifications records."}) declare requestedById: string;
  @Column({"name":"idempotency_key","type":"text","select":false,"comment":"Persisted idempotency key value for superadmin_notifications_notifications records (excluded from default projections)."}) declare idempotencyKey: string;
  @Column({"name":"sent_at","type":"timestamptz","nullable":true,"comment":"Persisted sent at value for superadmin_notifications_notifications records."}) declare sentAt: Date | null;
  @Column({"name":"delivered_at","type":"timestamptz","nullable":true,"comment":"Persisted delivered at value for superadmin_notifications_notifications records."}) declare deliveredAt: Date | null;
  @Column({"name":"read_at","type":"timestamptz","nullable":true,"comment":"Persisted read at value for superadmin_notifications_notifications records."}) declare readAt: Date | null;
  @Column({"name":"failure_code","type":"text","nullable":true,"comment":"Persisted failure code value for superadmin_notifications_notifications records."}) declare failureCode: string | null;
  @Column({"name":"retry_count","type":"integer","default":0,"comment":"Persisted retry count value for superadmin_notifications_notifications records."}) declare retryCount: number;
  @Column({"name":"max_retries","type":"integer","comment":"Persisted max retries value for superadmin_notifications_notifications records."}) declare maxRetries: number;
  @Column({"name":"last_retry_at","type":"timestamptz","nullable":true,"comment":"Persisted last retry at value for superadmin_notifications_notifications records."}) declare lastRetryAt: Date | null;
  @Column({"name":"metadata","type":"jsonb","nullable":true,"comment":"Persisted metadata value for superadmin_notifications_notifications records."}) declare metadata: Record<string, unknown> | null;
  @Column({"name":"revision","type":"integer","default":0,"comment":"Persisted revision value for superadmin_notifications_notifications records."}) declare revision: number;
  @ManyToOne("CoreLibrariesEntity",{"nullable":true,"onDelete":"RESTRICT","cascade":false})
  @JoinColumn({"name":"target_library_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_sa_nt_dispatch_0"})
  declare relation0: unknown;
  @ManyToOne("CoreUsersEntity",{"nullable":true,"onDelete":"RESTRICT","cascade":false})
  @JoinColumn({"name":"target_user_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_sa_nt_dispatch_1"})
  declare relation1: unknown;
  @ManyToOne("CoreUsersEntity",{"nullable":false,"onDelete":"RESTRICT","cascade":false})
  @JoinColumn({"name":"requested_by_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_sa_nt_dispatch_2"})
  declare relation2: unknown;

  @OneToMany("SuperadminNotificationsOverviewDispatchNotificationRecipientEntity", "notificationIdRelation")
  declare recipients: unknown[];
}
```

### Inherited entity fields


`backend/src/core/entities/base-branch-scoped.entity.ts`

```ts
export abstract class BaseBranchScopedEntity extends BaseTenantEntity {
  @Column({ name: 'branch_id', type: 'uuid' ,comment:"Persisted branch id value for records."})
  declare branchId: string;
}
```

`backend/src/core/entities/base-master.entity.ts`

```ts
export abstract class BaseMasterEntity extends BaseMutableEntity {
  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz', nullable: true })
  declare deletedAt: Date | null;
}
```

`backend/src/core/entities/base-mutable.entity.ts`

```ts
export abstract class BaseMutableEntity extends ImmutableBaseEntity {
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  declare updatedAt: Date;
}
```

`backend/src/core/entities/base-tenant.entity.ts`

```ts
export abstract class BaseTenantEntity extends BaseMasterEntity {
  @Column({ name: 'library_id', type: 'uuid' ,comment:"Persisted library id value for records."})
  declare libraryId: string;
}
```

`backend/src/core/entities/immutable-base.entity.ts`

```ts
export abstract class ImmutableBaseEntity {
  // Owner command service generates UUID using node:crypto.randomUUID().
  @PrimaryColumn({ name: 'id', type: 'uuid' })
  declare id: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  declare createdAt: Date;
}
```

## How to maintain this reference

1. Identify the target database and feature repository. Consult the table entry, its outgoing and incoming foreign keys, enum values, conditional indexes and triggers before changing data or adding columns.
2. Find the registered migration owner. Use `backend/src/core/database/master-runtime-migrations.registry.ts` for the master registry and `backend/src/core/database/tenant-schema.registry.ts` for tenant schema changes. Application startup disables automatic schema synchronization.
3. Check both mapped entities and SQL-only readers or writers. For shared operational tables, inspect admin and manager paths. Check tenant and branch predicates, soft deletion, monetary units, audit/outbox writes and any changes to API response contracts relevant to the feature.
4. Refresh this file after an approved migration. Read PostgreSQL catalogs in one read-only transaction per database. Reconcile table and column totals, applied migration names and the entity-to-table mapping. Label any future tenant capture with its actual verification scope.

Historical architecture proposals are in `backend/database-architecture/master-database-schema.md` and `tenant-database-schema.md`. This inventory records the local master and the registered tenant migration result as of the snapshot date. Deployed environments can have different migration histories.
