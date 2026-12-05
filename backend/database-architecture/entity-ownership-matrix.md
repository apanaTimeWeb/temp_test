# Candidate ownership matrix

No owner approved.

| Table | DB | Candidate owner | Path | Status |
| --- | --- | --- | --- | --- |
| users | MASTER_DB | core:identity | Core/external path requires approval | NOT_VERIFIED |
| libraries | MASTER_DB | core:tenant-registry | Core/external path requires approval | NOT_VERIFIED |
| tenant_database_registries | MASTER_DB | core:tenant-registry | Core/external path requires approval | NOT_VERIFIED |
| tenant_provisioning_attempts | MASTER_DB | core:tenant-registry | Core/external path requires approval | NOT_VERIFIED |
| library_profiles | MASTER_DB | libraries-profile-configuration | backend/src/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration | NOT_VERIFIED |
| onboarding_setups | MASTER_DB | libraries-onboarding-setup | backend/src/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup | NOT_VERIFIED |
| branches | TENANT_DB | external:tenant-branch-owner | Core/external path requires approval | NOT_VERIFIED |
| branch_manager_assignments | TENANT_DB | external:tenant-identity-branch-owner | Core/external path requires approval | NOT_VERIFIED |
| roles | MASTER_DB | core:authorization | Core/external path requires approval | NOT_VERIFIED |
| permissions | MASTER_DB | core:authorization | Core/external path requires approval | NOT_VERIFIED |
| permission_role_assignments | MASTER_DB | core:authorization | Core/external path requires approval | NOT_VERIFIED |
| role_user_assignments | MASTER_DB | core:authorization | Core/external path requires approval | NOT_VERIFIED |
| user_sessions | MASTER_DB | core:identity | Core/external path requires approval | NOT_VERIFIED |
| user_login_attempts | MASTER_DB | core:identity | Core/external path requires approval | NOT_VERIFIED |
| user_mfa_enrollments | MASTER_DB | core:identity | Core/external path requires approval | NOT_VERIFIED |
| saas_plans | MASTER_DB | plans-pricing-catalog | backend/src/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog | NOT_VERIFIED |
| saas_promotions | MASTER_DB | plans-promotions | backend/src/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions | NOT_VERIFIED |
| saas_subscriptions | MASTER_DB | subscriptions-overview | backend/src/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview | NOT_VERIFIED |
| platform_invoices | MASTER_DB | billing-invoices | backend/src/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices | NOT_VERIFIED |
| platform_invoice_items | MASTER_DB | billing-invoices | backend/src/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices | NOT_VERIFIED |
| ledger_accounts | MASTER_DB | core:platform-financial-ledger | Core/external path requires approval | NOT_VERIFIED |
| ledger_journals | MASTER_DB | core:platform-financial-ledger | Core/external path requires approval | NOT_VERIFIED |
| ledger_entries | MASTER_DB | core:platform-financial-ledger | Core/external path requires approval | NOT_VERIFIED |
| payment_transaction_receipts | MASTER_DB | billing-invoices | backend/src/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices | NOT_VERIFIED |
| feature_definitions | MASTER_DB | core:feature-governance | Core/external path requires approval | NOT_VERIFIED |
| platform_feature_defaults | MASTER_DB | features-overview | backend/src/backend-superadmin/superadmin-modules/superadmin-features/features-overview | NOT_VERIFIED |
| tenant_feature_overrides | MASTER_DB | features-tenant-overrides | backend/src/backend-superadmin/superadmin-modules/superadmin-features/features-tenant-overrides | NOT_VERIFIED |
| quota_requests | MASTER_DB | usage-quota-requests | backend/src/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests | NOT_VERIFIED |
| security_ip_rules | MASTER_DB | security-ip-firewall | backend/src/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall | NOT_VERIFIED |
| security_login_policies | MASTER_DB | security-login-security | backend/src/backend-superadmin/superadmin-modules/superadmin-security/security-login-security | NOT_VERIFIED |
| security_password_policies | MASTER_DB | security-password-policy | backend/src/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy | NOT_VERIFIED |
| security_mfa_policies | MASTER_DB | security-mfa | backend/src/backend-superadmin/superadmin-modules/superadmin-security/security-mfa | NOT_VERIFIED |
| security_threat_records | MASTER_DB | security-threats | backend/src/backend-superadmin/superadmin-modules/superadmin-security/security-threats | NOT_VERIFIED |
| backup_schedules | MASTER_DB | backup-operations | backend/src/backend-superadmin/superadmin-modules/superadmin-backup/backup-operations | NOT_VERIFIED |
| backup_executions | MASTER_DB | backup-operations | backend/src/backend-superadmin/superadmin-modules/superadmin-backup/backup-operations | NOT_VERIFIED |
| backup_snapshots | MASTER_DB | backup-operations | backend/src/backend-superadmin/superadmin-modules/superadmin-backup/backup-operations | NOT_VERIFIED |
| restore_executions | MASTER_DB | restore-operations | backend/src/backend-superadmin/superadmin-modules/superadmin-restore/restore-operations | NOT_VERIFIED |
| restore_drills | MASTER_DB | restore-operations | backend/src/backend-superadmin/superadmin-modules/superadmin-restore/restore-operations | NOT_VERIFIED |
| import_preflights | MASTER_DB | import-migration | backend/src/backend-superadmin/superadmin-modules/superadmin-import/import-migration | NOT_VERIFIED |
| import_batches | MASTER_DB | import-migration | backend/src/backend-superadmin/superadmin-modules/superadmin-import/import-migration | NOT_VERIFIED |
| import_validation_issues | MASTER_DB | import-migration | backend/src/backend-superadmin/superadmin-modules/superadmin-import/import-migration | NOT_VERIFIED |
| export_jobs | MASTER_DB | export-management | backend/src/backend-superadmin/superadmin-modules/superadmin-export/export-management | NOT_VERIFIED |
| retention_rules | MASTER_DB | data-archival-retention-policy | backend/src/backend-superadmin/superadmin-modules/superadmin-data-archival/data-archival-retention-policy | NOT_VERIFIED |
| archive_records | MASTER_DB | data-archival-retention-policy | backend/src/backend-superadmin/superadmin-modules/superadmin-data-archival/data-archival-retention-policy | NOT_VERIFIED |
| legal_holds | MASTER_DB | data-archival-retention-policy | backend/src/backend-superadmin/superadmin-modules/superadmin-data-archival/data-archival-retention-policy | NOT_VERIFIED |
| integration_providers | MASTER_DB | integrations-providers | backend/src/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-providers | NOT_VERIFIED |
| plan_provider_entitlements | MASTER_DB | integration-entitlements-plan-access | backend/src/backend-superadmin/superadmin-modules/superadmin-integration-entitlements/integration-entitlements-plan-access | NOT_VERIFIED |
| api_keys | MASTER_DB | api-access-keys | backend/src/backend-superadmin/superadmin-modules/superadmin-api-access/api-access-keys | NOT_VERIFIED |
| api_rate_limit_policies | MASTER_DB | api-rate-limits-policy | backend/src/backend-superadmin/superadmin-modules/superadmin-api-rate-limits/api-rate-limits-policy | NOT_VERIFIED |
| webhook_endpoints | MASTER_DB | webhooks-endpoints | backend/src/backend-superadmin/superadmin-modules/superadmin-webhooks/webhooks-endpoints | NOT_VERIFIED |
| webhook_deliveries | MASTER_DB | webhook-deliveries-retries | backend/src/backend-superadmin/superadmin-modules/superadmin-webhook-deliveries/webhook-deliveries-retries | NOT_VERIFIED |
| webhook_delivery_attempts | MASTER_DB | webhook-deliveries-retries | backend/src/backend-superadmin/superadmin-modules/superadmin-webhook-deliveries/webhook-deliveries-retries | NOT_VERIFIED |
| integration_diagnostic_events | MASTER_DB | core:observability | Core/external path requires approval | NOT_VERIFIED |
| notices | MASTER_DB | communication-notices | backend/src/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices | NOT_VERIFIED |
| notice_audiences | MASTER_DB | communication-notices | backend/src/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices | NOT_VERIFIED |
| notifications | MASTER_DB | notifications-overview-dispatch | backend/src/backend-superadmin/superadmin-modules/superadmin-notifications/notifications-overview-dispatch | NOT_VERIFIED |
| notification_templates | MASTER_DB | notifications-templates | backend/src/backend-superadmin/superadmin-modules/superadmin-notifications/notifications-templates | NOT_VERIFIED |
| notification_template_channels | MASTER_DB | notifications-templates | backend/src/backend-superadmin/superadmin-modules/superadmin-notifications/notifications-templates | NOT_VERIFIED |
| notification_delivery_attempts | MASTER_DB | notifications-delivery-logs | backend/src/backend-superadmin/superadmin-modules/superadmin-notifications/notifications-delivery-logs | NOT_VERIFIED |
| support_tickets | MASTER_DB | support-tickets | backend/src/backend-superadmin/superadmin-modules/superadmin-support/support-tickets | NOT_VERIFIED |
| support_ticket_messages | MASTER_DB | support-tickets | backend/src/backend-superadmin/superadmin-modules/superadmin-support/support-tickets | NOT_VERIFIED |
| support_ticket_attachments | MASTER_DB | support-tickets | backend/src/backend-superadmin/superadmin-modules/superadmin-support/support-tickets | NOT_VERIFIED |
| support_ticket_escalations | MASTER_DB | support-tickets | backend/src/backend-superadmin/superadmin-modules/superadmin-support/support-tickets | NOT_VERIFIED |
| audit_logs | MASTER_DB | core:audit | Core/external path requires approval | NOT_VERIFIED |
| events_log | MASTER_DB | core:event-infrastructure | Core/external path requires approval | NOT_VERIFIED |
| outbox_events | MASTER_DB | core:event-infrastructure | Core/external path requires approval | NOT_VERIFIED |
| platform_settings | MASTER_DB | settings-general | backend/src/backend-superadmin/superadmin-modules/superadmin-settings/settings-general | NOT_VERIFIED |
| branding_settings | MASTER_DB | settings-branding | backend/src/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding | NOT_VERIFIED |
| library_configuration_defaults | MASTER_DB | settings-library-configuration | backend/src/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration | NOT_VERIFIED |
