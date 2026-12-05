# Migration execution order (proposed, not executable)

Topological layers computed from proposed same-DB FK graph; no cycles after deferring self-references. Separate MASTER_DB and TENANT_DB migration registries. Conditional tables and their dependent FKs are not approved for generation.

## Dependency layer 1
- MASTER_DB: api_keys, api_rate_limit_policies, backup_schedules, branding_settings, feature_definitions, integration_providers, ledger_journals, libraries, library_configuration_defaults, outbox_events, permissions, platform_settings, retention_rules, roles, saas_plans, saas_promotions, security_login_policies, security_mfa_policies, security_password_policies, security_threat_records, users, webhook_endpoints
- TENANT_DB: branches

## Dependency layer 2
- MASTER_DB: archive_records, audit_logs, backup_executions, events_log, export_jobs, import_preflights, integration_diagnostic_events, ledger_accounts, library_profiles, notices, notification_templates, notifications, onboarding_setups, permission_role_assignments, plan_provider_entitlements, platform_feature_defaults, quota_requests, role_user_assignments, saas_subscriptions, security_ip_rules, support_tickets, tenant_database_registries, tenant_feature_overrides, tenant_provisioning_attempts, user_login_attempts, user_mfa_enrollments, user_sessions
- TENANT_DB: branch_manager_assignments

## Dependency layer 3
- MASTER_DB: backup_snapshots, ledger_entries, legal_holds, notice_audiences, notification_delivery_attempts, notification_template_channels, platform_invoices, support_ticket_escalations, support_ticket_messages, webhook_deliveries
- TENANT_DB: none

## Dependency layer 4
- MASTER_DB: import_batches, payment_transaction_receipts, platform_invoice_items, restore_drills, restore_executions, support_ticket_attachments, webhook_delivery_attempts
- TENANT_DB: none

## Dependency layer 5
- MASTER_DB: import_validation_issues
- TENANT_DB: none

## Gates
1. Approve owner/schema and Rule 67 module contracts; verify host packages (Rule 77).
2. Define shared core base entities, master and tenant DataSources, trusted tenant routing, explicit pool budget, transaction and outbox contracts.
3. Generate Date.now() filenames only for approved DDL; no literal timestamp placeholders. Same-DB constraints explicitly named; cross-DB UUID references indexed only.
4. Defer self-FKs and conditional dependencies; no unresolved owner or circular DDL.
5. Test migration up/down (or guarded irreversible forward-fix), constraints, composite tenant integrity, idempotence and rollback in isolated PostgreSQL/approved harness. No production migration execution.
6. Register separately in approved migration runners; tenant provisioning must migrate/verify before activation.
