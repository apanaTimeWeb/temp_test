# Global database architecture — Superadmin Phase 1

**Status: PROPOSED_NOT_APPROVED / NOT_VERIFIED for implementation.**

| Input | Evidence |
| --- | --- |
| sourceZip | library-frotnend.zip |
| sourceZipSha256 | 9ad8462c3761465147a17ca87a25fca6ee449ffc85c43e7b72bf7d1f98d5c01d |
| zipCRC | PASS |
| superadminSourceFiles | 2087 |
| frontendRoutes | 42 |
| adminRoutesObserved | 34 |
| managerRoutesObserved | 36 |
| architecture | BACKEND_ARCHITECTURE_AND_DEVELOPMENT_RULES_V1(2).md |
| architectureSha256 | 78c94e1533990058c6828633a152ab47607c5d9ea3caedef64b6599fa75fbd3c |
| architectureLogicalLines | 4372 |
| branchBase | 24d47b7010fdc2bb08b25911a251ab80d7f789ab |
| frontendTreeSha | f4de3194083ed19d618aa6fc5ff2dac2e9642a2b |
| sourceTreeSha | ddc4f1f3d78a71c677b8b26e1260865a012c82ee |
| evidenceLimit | ZIP CRC all files; direct focused API/type/schema inspection plus verified route inventory. No backend database/schema, live infrastructure, full field/action semantic freeze, or per-placeholder content sweep. Table/column/relationship design is proposed, not an existing schema. |

## Design rules
- Rules 39/39A/39B: database per tenant, single authoritative owner per physical table, same-DB FKs only; cross-DB indexed logical UUID with authorized application validation.
- Rule 0G: JWT-authenticated TenantContext, tenant DataSource resolution and gym_id / branch_id predicates. Master scopes must never use tenant connection; do not silently rename frontend libraryId.
- Rules 29/58/60/66/71/89/100: entity/domain/mapper separation, UUID base, UTC, snake_case, explicit constraints <=63 bytes; migrations only; no auto-sync. Four overlong proposed names use the Rule 100 canonical 54-character prefix plus underscore plus first eight SHA1 hex characters. All proposed names remain subject to schema and owner approval before DDL.
- Rules 109/118/119: minor-unit integer money + ISO currency; immutable events and balanced append-only ledger; no direct balances. All external monetary authority remains unverified.
- Rule 67 progressive API freeze before implementation; Rule 77 dependency approval; no actual code, DDL or DB execution authorized by this design.

## Ownership & placement
| Table candidate | DB | Scope | Candidate owner | Lifecycle | Applicability |
| --- | --- | --- | --- | --- | --- |
| users | MASTER_DB | MASTER_GLOBAL | core:identity | MUTABLE_SOFT_DELETE_CANDIDATE | PROPOSED |
| libraries | MASTER_DB | MASTER_GLOBAL | core:tenant-registry | MUTABLE_SOFT_DELETE_CANDIDATE | PROPOSED |
| tenant_database_registries | MASTER_DB | PLATFORM_SCOPED | core:tenant-registry | MUTABLE_SOFT_DELETE_CANDIDATE | PROPOSED |
| tenant_provisioning_attempts | MASTER_DB | IMMUTABLE_AUDIT | core:tenant-registry | IMMUTABLE_APPEND_ONLY | PROPOSED |
| library_profiles | MASTER_DB | PLATFORM_SCOPED | libraries-profile-configuration | MUTABLE_SOFT_DELETE_CANDIDATE | CONDITIONAL |
| onboarding_setups | MASTER_DB | PLATFORM_SCOPED | libraries-onboarding-setup | MUTABLE_SOFT_DELETE_CANDIDATE | PROPOSED |
| branches | TENANT_DB | GYM_SCOPED | external:tenant-branch-owner | MUTABLE_SOFT_DELETE_CANDIDATE | PROPOSED |
| branch_manager_assignments | TENANT_DB | BRANCH_SCOPED | external:tenant-identity-branch-owner | MUTABLE_SOFT_DELETE_CANDIDATE | CONDITIONAL |
| roles | MASTER_DB | MASTER_GLOBAL | core:authorization | MUTABLE_SOFT_DELETE_CANDIDATE | PROPOSED |
| permissions | MASTER_DB | MASTER_GLOBAL | core:authorization | MUTABLE_SOFT_DELETE_CANDIDATE | PROPOSED |
| permission_role_assignments | MASTER_DB | MASTER_GLOBAL | core:authorization | MUTABLE_SOFT_DELETE_CANDIDATE | PROPOSED |
| role_user_assignments | MASTER_DB | MASTER_GLOBAL | core:authorization | MUTABLE_SOFT_DELETE_CANDIDATE | PROPOSED |
| user_sessions | MASTER_DB | MASTER_GLOBAL | core:identity | MUTABLE_SOFT_DELETE_CANDIDATE | PROPOSED |
| user_login_attempts | MASTER_DB | IMMUTABLE_AUDIT | core:identity | IMMUTABLE_APPEND_ONLY | PROPOSED |
| user_mfa_enrollments | MASTER_DB | MASTER_GLOBAL | core:identity | MUTABLE_SOFT_DELETE_CANDIDATE | CONDITIONAL |
| saas_plans | MASTER_DB | PLATFORM_SCOPED | plans-pricing-catalog | MUTABLE_SOFT_DELETE_CANDIDATE | PROPOSED |
| saas_promotions | MASTER_DB | PLATFORM_SCOPED | plans-promotions | MUTABLE_SOFT_DELETE_CANDIDATE | PROPOSED |
| saas_subscriptions | MASTER_DB | PLATFORM_SCOPED | subscriptions-overview | MUTABLE_SOFT_DELETE_CANDIDATE | PROPOSED |
| platform_invoices | MASTER_DB | PLATFORM_SCOPED | billing-invoices | MUTABLE_SOFT_DELETE_CANDIDATE | PROPOSED |
| platform_invoice_items | MASTER_DB | PLATFORM_SCOPED | billing-invoices | MUTABLE_SOFT_DELETE_CANDIDATE | CONDITIONAL |
| ledger_accounts | MASTER_DB | PLATFORM_SCOPED | core:platform-financial-ledger | MUTABLE_SOFT_DELETE_CANDIDATE | CONDITIONAL |
| ledger_journals | MASTER_DB | IMMUTABLE_AUDIT | core:platform-financial-ledger | IMMUTABLE_APPEND_ONLY | PROPOSED |
| ledger_entries | MASTER_DB | IMMUTABLE_AUDIT | core:platform-financial-ledger | IMMUTABLE_APPEND_ONLY | PROPOSED |
| payment_transaction_receipts | MASTER_DB | PLATFORM_SCOPED | billing-invoices | MUTABLE_SOFT_DELETE_CANDIDATE | CONDITIONAL |
| feature_definitions | MASTER_DB | MASTER_GLOBAL | core:feature-governance | MUTABLE_SOFT_DELETE_CANDIDATE | CONDITIONAL |
| platform_feature_defaults | MASTER_DB | PLATFORM_SCOPED | features-overview | MUTABLE_SOFT_DELETE_CANDIDATE | PROPOSED |
| tenant_feature_overrides | MASTER_DB | PLATFORM_SCOPED | features-tenant-overrides | MUTABLE_SOFT_DELETE_CANDIDATE | PROPOSED |
| quota_requests | MASTER_DB | PLATFORM_SCOPED | usage-quota-requests | MUTABLE_SOFT_DELETE_CANDIDATE | PROPOSED |
| security_ip_rules | MASTER_DB | PLATFORM_SCOPED | security-ip-firewall | MUTABLE_SOFT_DELETE_CANDIDATE | PROPOSED |
| security_login_policies | MASTER_DB | PLATFORM_SCOPED | security-login-security | MUTABLE_SOFT_DELETE_CANDIDATE | PROPOSED |
| security_password_policies | MASTER_DB | PLATFORM_SCOPED | security-password-policy | MUTABLE_SOFT_DELETE_CANDIDATE | PROPOSED |
| security_mfa_policies | MASTER_DB | PLATFORM_SCOPED | security-mfa | MUTABLE_SOFT_DELETE_CANDIDATE | PROPOSED |
| security_threat_records | MASTER_DB | PLATFORM_SCOPED | security-threats | MUTABLE_SOFT_DELETE_CANDIDATE | PROPOSED |
| backup_schedules | MASTER_DB | PLATFORM_SCOPED | backup-operations | MUTABLE_SOFT_DELETE_CANDIDATE | PROPOSED |
| backup_executions | MASTER_DB | PLATFORM_SCOPED | backup-operations | MUTABLE_SOFT_DELETE_CANDIDATE | PROPOSED |
| backup_snapshots | MASTER_DB | PLATFORM_SCOPED | backup-operations | MUTABLE_SOFT_DELETE_CANDIDATE | PROPOSED |
| restore_executions | MASTER_DB | PLATFORM_SCOPED | restore-operations | MUTABLE_SOFT_DELETE_CANDIDATE | PROPOSED |
| restore_drills | MASTER_DB | IMMUTABLE_AUDIT | restore-operations | IMMUTABLE_APPEND_ONLY | PROPOSED |
| import_preflights | MASTER_DB | PLATFORM_SCOPED | import-migration | MUTABLE_SOFT_DELETE_CANDIDATE | CONDITIONAL |
| import_batches | MASTER_DB | PLATFORM_SCOPED | import-migration | MUTABLE_SOFT_DELETE_CANDIDATE | PROPOSED |
| import_validation_issues | MASTER_DB | PLATFORM_SCOPED | import-migration | MUTABLE_SOFT_DELETE_CANDIDATE | CONDITIONAL |
| export_jobs | MASTER_DB | PLATFORM_SCOPED | export-management | MUTABLE_SOFT_DELETE_CANDIDATE | PROPOSED |
| retention_rules | MASTER_DB | PLATFORM_SCOPED | data-archival-retention-policy | MUTABLE_SOFT_DELETE_CANDIDATE | PROPOSED |
| archive_records | MASTER_DB | PLATFORM_SCOPED | data-archival-retention-policy | MUTABLE_SOFT_DELETE_CANDIDATE | PROPOSED |
| legal_holds | MASTER_DB | IMMUTABLE_AUDIT | data-archival-retention-policy | IMMUTABLE_APPEND_ONLY | PROPOSED |
| integration_providers | MASTER_DB | PLATFORM_SCOPED | integrations-providers | MUTABLE_SOFT_DELETE_CANDIDATE | PROPOSED |
| plan_provider_entitlements | MASTER_DB | PLATFORM_SCOPED | integration-entitlements-plan-access | MUTABLE_SOFT_DELETE_CANDIDATE | PROPOSED |
| api_keys | MASTER_DB | PLATFORM_SCOPED | api-access-keys | MUTABLE_SOFT_DELETE_CANDIDATE | PROPOSED |
| api_rate_limit_policies | MASTER_DB | PLATFORM_SCOPED | api-rate-limits-policy | MUTABLE_SOFT_DELETE_CANDIDATE | PROPOSED |
| webhook_endpoints | MASTER_DB | PLATFORM_SCOPED | webhooks-endpoints | MUTABLE_SOFT_DELETE_CANDIDATE | PROPOSED |
| webhook_deliveries | MASTER_DB | PLATFORM_SCOPED | webhook-deliveries-retries | MUTABLE_SOFT_DELETE_CANDIDATE | PROPOSED |
| webhook_delivery_attempts | MASTER_DB | IMMUTABLE_AUDIT | webhook-deliveries-retries | IMMUTABLE_APPEND_ONLY | PROPOSED |
| integration_diagnostic_events | MASTER_DB | IMMUTABLE_AUDIT | core:observability | IMMUTABLE_APPEND_ONLY | CONDITIONAL |
| notices | MASTER_DB | PLATFORM_SCOPED | communication-notices | MUTABLE_SOFT_DELETE_CANDIDATE | PROPOSED |
| notice_audiences | MASTER_DB | PLATFORM_SCOPED | communication-notices | MUTABLE_SOFT_DELETE_CANDIDATE | CONDITIONAL |
| notifications | MASTER_DB | PLATFORM_SCOPED | notifications-overview-dispatch | MUTABLE_SOFT_DELETE_CANDIDATE | PROPOSED |
| notification_templates | MASTER_DB | PLATFORM_SCOPED | notifications-templates | MUTABLE_SOFT_DELETE_CANDIDATE | PROPOSED |
| notification_template_channels | MASTER_DB | PLATFORM_SCOPED | notifications-templates | MUTABLE_SOFT_DELETE_CANDIDATE | PROPOSED |
| notification_delivery_attempts | MASTER_DB | IMMUTABLE_AUDIT | notifications-delivery-logs | IMMUTABLE_APPEND_ONLY | PROPOSED |
| support_tickets | MASTER_DB | PLATFORM_SCOPED | support-tickets | MUTABLE_SOFT_DELETE_CANDIDATE | PROPOSED |
| support_ticket_messages | MASTER_DB | PLATFORM_SCOPED | support-tickets | MUTABLE_SOFT_DELETE_CANDIDATE | CONDITIONAL |
| support_ticket_attachments | MASTER_DB | PLATFORM_SCOPED | support-tickets | MUTABLE_SOFT_DELETE_CANDIDATE | CONDITIONAL |
| support_ticket_escalations | MASTER_DB | IMMUTABLE_AUDIT | support-tickets | IMMUTABLE_APPEND_ONLY | CONDITIONAL |
| audit_logs | MASTER_DB | IMMUTABLE_AUDIT | core:audit | IMMUTABLE_APPEND_ONLY | PROPOSED |
| events_log | MASTER_DB | IMMUTABLE_AUDIT | core:event-infrastructure | IMMUTABLE_APPEND_ONLY | PROPOSED |
| outbox_events | MASTER_DB | PLATFORM_SCOPED | core:event-infrastructure | MUTABLE_SOFT_DELETE_CANDIDATE | PROPOSED |
| platform_settings | MASTER_DB | PLATFORM_SCOPED | settings-general | MUTABLE_SOFT_DELETE_CANDIDATE | PROPOSED |
| branding_settings | MASTER_DB | PLATFORM_SCOPED | settings-branding | MUTABLE_SOFT_DELETE_CANDIDATE | PROPOSED |
| library_configuration_defaults | MASTER_DB | PLATFORM_SCOPED | settings-library-configuration | MUTABLE_SOFT_DELETE_CANDIDATE | CONDITIONAL |

## Cross-role dependencies
| Capability | Observed route evidence | Candidate owner | SA use |
| --- | --- | --- | --- |
| Tenant identity / branch records / assignment | app/frontend_admin/admin_settings/settings_branches/page.tsx; app/frontend_manager/manager_settings/settings_branch_info/page.tsx | core tenant registry + one tenant branch/assignment owner | Provisioning and authorized cross-database directory; no duplicate physical authority |
| Global identity, roles, staff and security | app/frontend_admin/admin_staff/staff_directory/page.tsx; app/frontend_admin/admin_settings/settings_security/page.tsx; app/frontend_manager/manager_settings/settings_security/page.tsx | core global identities, explicitly decided tenant role/staff owner | Global user directory / sessions / security projections |
| Tenant member and operational setup | app/frontend_admin/admin_members/members_directory/page.tsx; app/frontend_admin/admin_members/members_plans/page.tsx; app/frontend_admin/admin_seats_shifts_lockers/seats_management/page.tsx; app/frontend_admin/admin_seats_shifts_lockers/shifts_management/page.tsx; app/frontend_manager/manager_members/members_new_admission/page.tsx; app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/page.tsx | one approved tenant owner per operational table | Onboarding drafts and counts; no SA-owned seats/shifts/member plans |
| Tenant attendance and staffing | app/frontend_admin/admin_staff/staff_attendance/page.tsx; app/frontend_manager/manager_attendance/attendance_daily/page.tsx; app/frontend_manager/manager_attendance/attendance_monthly_history/page.tsx | tenant attendance/staff owners pending | Usage/analytics read projections |
| Tenant finance, payments, member subscriptions and accounting | app/frontend_admin/admin_finance/finance_payments/page.tsx; app/frontend_admin/admin_finance/finance_refunds/page.tsx; app/frontend_admin/admin_accounts_assets/accounts_daily_settlement/page.tsx; app/frontend_manager/manager_finance/finance_subscriptions/page.tsx; app/frontend_manager/manager_finance/finance_collect_fee/page.tsx; app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/page.tsx | tenant finance/ledger owners pending; distinct from SaaS platform ledger | Authorized aggregate only; no duplicate tenant invoices, wallets or entries |
| Shared notices, messaging, templates | app/frontend_admin/admin_communication/communication_notices/page.tsx; app/frontend_admin/admin_communication/communication_notification_center/page.tsx; app/frontend_admin/admin_communication/communication_whatsapp_templates/page.tsx; app/frontend_manager/manager_communication/communication_notification_center/page.tsx; app/frontend_manager/manager_communication/communication_whatsapp_templates/page.tsx | platform and tenant origins separately approved; shared notice API owner unresolved | Platform notices and messaging analytics only under approved scope |
| Support / tenant settings | app/frontend_admin/admin_settings/settings_support/page.tsx; app/frontend_manager/manager_settings/settings_help_support/page.tsx | single ticket lifecycle owner and separate tenant configuration owner pending | Platform support requests, no unapproved privileged mutations |

## Open decisions
| ID | Decision | Required resolution |
| --- | --- | --- |
| D01 | Canonical tenant identity | Approve libraries vs tenants/gyms naming and mapping of frontend libraryId/tenantId to normative gymId; no silent contract rename. |
| D02 | Global identity / RBAC | Approve core owner, global versus tenant role scopes, unique email/login/assignment rules, session and MFA custody. |
| D03 | Branch ownership | Approve one tenant branch authority across SA/Admin/Manager; decide master directory projection; branch/gym composite integrity. |
| D04 | SaaS billing | Approve SaaS plan prices, currency and unit conversions, subscription state/ID mapping, invoice numbering and taxes. Ledger accounting chart, provider authority and reversals require explicit decision; no UI-derived payment/top-up. |
| D05 | Feature & settings ownership | Resolve security/general settings, retention/backup settings, branding/profile/defaults overlap; no competing mutable source. |
| D06 | Shared notices / notifications | Resolve shared notice endpoints and tenant-origin messaging, audience/read status/idempotency scope; no duplicate entity owner. |
| D07 | Support and data resilience | Approve detail flows and access scope; provider storage, backup/restore/import/export authority, safe retention, legal hold and privileged operations. |
| D08 | Integration/API keys/webhooks | Approve credential custody, event identity, allowlist/SSRF, retry lifecycle and rate policy precedence. |
| D09 | Analytics / usage | Approve immutable metric provenance and historical source, read projection/replica, usage meter collection; no fabricated KPI formula. |
| D10 | Tenant operational dependencies | Identify Admin/Manager owner contracts for member, staff, shift, seat, locker, membership-plan, accounting, attendance, local notifications and ledger; no SA duplicate table declarations. |
| D11 | Schema detail freeze | Review exact enum values, field lengths, NULL/default rules, JSON sub-schemas, uniqueness incl. NULL and soft delete, lifecycle/retention, FK delete/update policy; every candidate is unapproved. |
| D12 | Foundation / dependency approval | Confirm NestJS TypeORM runtime package/versions/lock, pg, approved config, migration tools, test packages and host paths (Rule 77); no installs or code in this phase. |

**Scope limit:** this is the Superadmin-facing global architecture proposal; a complete all-role schema is outside verified evidence. The 2 tenant candidates represent branch dependencies only. No final physical-table count or ownership certification.
