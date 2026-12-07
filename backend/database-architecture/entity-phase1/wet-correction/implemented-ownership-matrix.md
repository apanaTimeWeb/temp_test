# Current implemented ownership (Phase 1–5)

| Physical table | Database | Sole owner | Entity class |
|---|---|---|---|
| users | MASTER_DB | src/core/identity | CoreUsersEntity |
| libraries | MASTER_DB | src/core/tenant-registry | CoreLibrariesEntity |
| tenant_database_registries | MASTER_DB | src/core/tenant-registry | CoreTenantDatabaseRegistriesEntity |
| tenant_provisioning_attempts | MASTER_DB | src/core/tenant-registry | CoreTenantProvisioningAttemptsEntity |
| roles | MASTER_DB | src/core/authorization | CoreRolesEntity |
| permissions | MASTER_DB | src/core/authorization | CorePermissionsEntity |
| permission_role_assignments | MASTER_DB | src/core/authorization | CorePermissionRoleAssignmentsEntity |
| role_user_assignments | MASTER_DB | src/core/authorization | CoreRoleUserAssignmentsEntity |
| user_sessions | MASTER_DB | src/core/identity | CoreUserSessionsEntity |
| user_login_attempts | MASTER_DB | src/core/identity | CoreUserLoginAttemptsEntity |
| user_mfa_enrollments | MASTER_DB | src/core/identity | CoreUserMfaEnrollmentsEntity |
| user_invitations | MASTER_DB | src/core/identity | CoreUserInvitationsEntity |
| audit_logs | MASTER_DB | src/core/audit | CoreAuditLogsEntity |
| events_log | MASTER_DB | src/core/event-infrastructure | CoreEventsLogEntity |
| outbox_events | MASTER_DB | src/core/event-infrastructure | CoreOutboxEventsEntity |
| idempotency_keys | MASTER_DB | src/core/idempotency | CoreIdempotencyKeysEntity |
| superadmin_libraries_onboarding_setups | MASTER_DB | superadmin/libraries-onboarding-setup | SuperadminLibrariesOnboardingSetupOnboardingStateEntity |
| branches | TENANT_DB | superadmin/branches-overview | SuperadminBranchesOverviewBranchEntity |
| branch_manager_assignments | TENANT_DB | superadmin/branches-overview | SuperadminBranchesOverviewManagerAssignmentEntity |
| superadmin_saas_plans | MASTER_DB | superadmin/plans-pricing-catalog | SuperadminPlansPricingCatalogPricingPlanEntity |
| superadmin_saas_promotions | MASTER_DB | superadmin/plans-promotions | SuperadminPlansPromotionsPromotionEntity |
| superadmin_saas_subscriptions | MASTER_DB | superadmin/subscriptions-overview | SuperadminSubscriptionsOverviewSubscriptionEntity |

The historical proposals remain evidence only. Shared platform tables are permitted by Rule 39A. No role-core ORM entities. Migration history preserved.
