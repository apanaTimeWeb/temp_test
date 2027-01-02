// RESPONSIBILITY: Explicit ordered runtime MASTER_DB migration registry across Core, PublicAuth, Superadmin, Branches, Admin, and Manager.
// FLOW: run-master-migrations CLI -> MASTER_RUNTIME_MIGRATIONS -> TypeORM MigrationExecutor -> PostgreSQL

import { CoreIdentityCreateGlobalUsers1796474027874 } from '@/core/identity/migrations/master/1796474027874-CoreIdentity-CreateGlobalUsers.js';
import { SuperadminFeaturesOverviewAddCustomPlanAllowed1796600000181 } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-migrations/1796600000181-SuperadminFeaturesOverview-AddCustomPlanAllowed.js';
import { AdminStaffDirectoryAddUpiIdColumn1796600000182 } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-migrations/1796600000182-AdminStaffDirectory-AddUpiIdColumn.js';
import { AdminLockersMatrixAddMonthlyRentMinor1796600000183 } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-migrations/1796600000183-AdminLockersMatrix-AddMonthlyRentMinor.js';
import { ManagerFinancePaymentPromisesAddRevisionColumn1796600000184 } from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-migrations/1796600000184-ManagerFinancePaymentPromises-AddRevisionColumn.js';
import { SuperadminSubscriptionsTightenMoneyConstraint1796600000185 } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-migrations/1796600000185-SuperadminSubscriptions-TightenMoneyConstraint.js';
import { AdminMembersCouponsAddValidFromColumn1796600000186 } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-migrations/1796600000186-AdminMembersCoupons-AddValidFromColumn.js';
import { AdminMembersEnquiriesWidenPreferredShift1796600000189 } from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-migrations/1796600000189-AdminMembersEnquiries-WidenPreferredShift.js';
import { CoreIdentityAddPasswordHistoryAndChangedAt1796600000187 } from '@/core/identity/migrations/master/1796600000187-CoreIdentity-AddPasswordHistoryAndChangedAt.js';
import { CoreTenantRegistryCreateLibraryRegistry1796474027880 } from '@/core/tenant-registry/migrations/master/1796474027880-CoreTenantRegistry-CreateLibraryRegistry.js';
import { CoreAuthorizationCreateRolePermissionAssignments1796474027886 } from '@/core/authorization/migrations/master/1796474027886-CoreAuthorization-CreateRolePermissionAssignments.js';
import { CoreIdentityCreateIdentitySecurityRecords1796474027892 } from '@/core/identity/migrations/master/1796474027892-CoreIdentity-CreateIdentitySecurityRecords.js';
import { CoreAuditCreateAuditRecords1796474027898 } from '@/core/audit/migrations/master/1796474027898-CoreAudit-CreateAuditRecords.js';
import { CoreEventInfrastructureCreateEventsAndOutbox1796474027905 } from '@/core/event-infrastructure/migrations/master/1796474027905-CoreEventInfrastructure-CreateEventsAndOutbox.js';
import { CoreIdempotencyCreateDurableIdempotency1796474027911 } from '@/core/idempotency/migrations/master/1796474027911-CoreIdempotency-CreateDurableIdempotency.js';
import { SuperadminLibrariesOnboardingSetupCreateDrafts1796475552644 } from '@/core/database/legacy-migrations/1796475552644-SuperadminLibrariesOnboardingSetup-CreateDrafts.js';
import { SuperadminBranchesOverviewCreateBranches1796475552645 } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-migrations/1796475552645-SuperadminBranchesOverview-CreateBranches.js';
import { SuperadminBranchesOverviewEnforceTenantAndHistory1796476031685 } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-migrations/1796476031685-SuperadminBranchesOverview-EnforceTenantAndHistory.js';
import { SuperadminPlansPricingCatalogCreatePlans1796476200001 } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-migrations/1796476200001-SuperadminPlansPricingCatalog-CreatePlans.js';
import { SuperadminPlansPromotionsCreatePromotions1796476200002 } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-migrations/1796476200002-SuperadminPlansPromotions-CreatePromotions.js';
import { SuperadminSubscriptionsOverviewCreateSubscriptions1796476200003 } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-migrations/1796476200003-SuperadminSubscriptionsOverview-CreateSubscriptions.js';
import { SuperadminSubscriptionsOverviewAddInvoiceReferenceKey1796476400001 } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-migrations/1796476400001-SuperadminSubscriptionsOverview-AddInvoiceReferenceKey.js';
import { SuperadminBillingInvoicesCreateDraftInvoices1796476400002 } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-migrations/1796476400002-SuperadminBillingInvoices-CreateDraftInvoices.js';
import { SuperadminAccountingFinancialLedgerCreatePlatformLedger1796476600001 } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/financial-ledger-migrations/1796476600001-SuperadminAccountingFinancialLedger-CreatePlatformLedger.js';
import { SuperadminBillingInvoicesCreateConditionalFinancialEvidence1796476800001 } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-migrations/1796476800001-SuperadminBillingInvoices-CreateConditionalFinancialEvidence.js';
import { SuperadminUsageQuotaRequestsCreateConditionalQuotaRequests1796477000001 } from '@/core/database/legacy-migrations/1796477000001-SuperadminUsageQuotaRequests-CreateConditionalQuotaRequests.js';
import { CoreFeatureGovernanceCreateConditionalDefinitions1796477200001 } from '@/core/feature-governance/migrations/master/1796477200001-CoreFeatureGovernance-CreateConditionalDefinitions.js';
import { SuperadminFeaturesOverviewCreateConditionalDefaults1796477200002 } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-migrations/1796477200002-SuperadminFeaturesOverview-CreateConditionalDefaults.js';
import { SuperadminFeaturesTenantOverridesCreateConditionalOverrides1796477200003 } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/tenant-overrides-migrations/1796477200003-SuperadminFeaturesTenantOverrides-CreateConditionalOverrides.js';
import { SuperadminFeaturesTenantOverridesCreateRecordsTable1796477200004 } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/tenant-overrides-migrations/1796477200004-SuperadminFeaturesTenantOverrides-CreateRecordsTable.js';
import { SuperadminFeaturesOverviewCreateConditionalEntitlements1796477300001 } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-migrations/1796477300001-SuperadminFeaturesOverview-CreateConditionalEntitlements.js';
import { SuperadminFeaturesOverviewCreateRecordsTable1796477300002 } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-migrations/1796477300002-SuperadminFeaturesOverview-CreateRecordsTable.js';
import { SuperadminSecurityIpFirewallCreateConditionalSchema1796477400001 } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-migrations/1796477400001-SuperadminSecurityIpFirewall-CreateConditionalSchema.js';
import { SuperadminSecurityIpFirewallCreateRecordsTable1796477400002 } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-migrations/1796477400002-SuperadminSecurityIpFirewall-CreateRecordsTable.js';
import { SuperadminSecurityLoginSecurityCreateConditionalSchema1796477400002 } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-migrations/1796477400002-SuperadminSecurityLoginSecurity-CreateConditionalSchema.js';
import { SuperadminSecurityLoginSecurityCreateRecordsTable1796477400003 } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-migrations/1796477400003-SuperadminSecurityLoginSecurity-CreateRecordsTable.js';
import { SuperadminSecurityPasswordPolicyCreateConditionalSchema1796477400003 } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-migrations/1796477400003-SuperadminSecurityPasswordPolicy-CreateConditionalSchema.js';
import { SuperadminSecurityMfaCreateConditionalSchema1796477400004 } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-migrations/1796477400004-SuperadminSecurityMfa-CreateConditionalSchema.js';
import { SuperadminSecurityPasswordPolicyCreateRecordsTable1796477400004 } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-migrations/1796477400004-SuperadminSecurityPasswordPolicy-CreateRecordsTable.js';
import { SuperadminSecurityMfaCreateRecordsTable1796477400005 } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-migrations/1796477400005-SuperadminSecurityMfa-CreateRecordsTable.js';
import { SuperadminSecurityThreatsCreateConditionalSchema1796477400005 } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-migrations/1796477400005-SuperadminSecurityThreats-CreateConditionalSchema.js';
import { SuperadminSecurityThreatsCreateRecordsTable1796477400006 } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-migrations/1796477400006-SuperadminSecurityThreats-CreateRecordsTable.js';
import { SuperadminBackupOperationsCreateConditionalResilience1796477500001 } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-migrations/1796477500001-SuperadminBackupOperations-CreateConditionalResilience.js';
import { SuperadminRestoreOperationsCreateConditionalResilience1796477500002 } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-restore-operations/operations-migrations/1796477500002-SuperadminRestoreOperations-CreateConditionalResilience.js';
import { SuperadminDataArchivalRetentionPolicyCreateConditionalResilience1796477500003 } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention/retention-policy-migrations/1796477500003-SuperadminDataArchivalRetentionPolicy-CreateConditionalResilience.js';
import { SuperadminRestoreOperationsCreateRecordsTable1796477500003 } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-restore-operations/operations-migrations/1796477500003-SuperadminRestoreOperations-CreateRecordsTable.js';
import { SuperadminImportMigrationCreateConditionalTransfer1796477600001 } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-migrations/1796477600001-SuperadminImportMigration-CreateConditionalTransfer.js';
import { SuperadminExportManagementCreateConditionalTransfer1796477600002 } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-migrations/1796477600002-SuperadminExportManagement-CreateConditionalTransfer.js';
import { SuperadminImportMigrationCreateOperationalTables1796477600003 } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-migrations/1796477600003-SuperadminImportMigration-CreateOperationalTables.js';
import { SuperadminIntegrationsProvidersCreateConditionalProviderMetadata1796477700001 } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/providers-migrations/1796477700001-SuperadminIntegrationsProviders-CreateConditionalProviderMetadata.js';
import { SuperadminIntegrationEntitlementsPlanAccessCreateConditionalEntitlements1796477700002 } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/plan-access-migrations/1796477700002-SuperadminIntegrationEntitlementsPlanAccess-CreateConditionalEntitlements.js';
import { SuperadminApiAccessKeysCreateConditionalMetadata1796477700003 } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/keys-migrations/1796477700003-SuperadminApiAccessKeys-CreateConditionalMetadata.js';
import { SuperadminIntegrationEntitlementsPlanAccessCreateRecordsTable1796477700003 } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/plan-access-migrations/1796477700003-SuperadminIntegrationEntitlementsPlanAccess-CreateRecordsTable.js';
import { SuperadminApiRateLimitsPolicyCreateConditionalPolicy1796477700004 } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/policy-migrations/1796477700004-SuperadminApiRateLimitsPolicy-CreateConditionalPolicy.js';
import { SuperadminIntegrationsProvidersCreateRecordsTable1796477700004 } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/providers-migrations/1796477700004-SuperadminIntegrationsProviders-CreateRecordsTable.js';
import { SuperadminIntegrationsLogsCreateRecordsTable1796477700005 } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/logs-migrations/1796477700005-SuperadminIntegrationsLogs-CreateRecordsTable.js';
import { SuperadminWebhooksEndpointsCreateConditionalEndpoints1796477700005 } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/endpoints-migrations/1796477700005-SuperadminWebhooksEndpoints-CreateConditionalEndpoints.js';
import { SuperadminWebhookDeliveriesRetriesCreateConditionalDeliveries1796477700006 } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/retries-migrations/1796477700006-SuperadminWebhookDeliveriesRetries-CreateConditionalDeliveries.js';
import { SuperadminCommunicationNoticesCreateConditionalNotices1796477800001 } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-migrations/1796477800001-SuperadminCommunicationNotices-CreateConditionalNotices.js';
import { SuperadminMessagingWalletsCreditOverviewCreateRecordsTable1796477800001 } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/credit-overview-migrations/1796477800001-SuperadminMessagingWalletsCreditOverview-CreateRecordsTable.js';
import { SuperadminNotificationsTemplatesCreateConditionalTemplates1796477800002 } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/templates-migrations/1796477800002-SuperadminNotificationsTemplates-CreateConditionalTemplates.js';
import { SuperadminNotificationsOverviewDispatchCreateConditionalDispatch1796477800003 } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/overview-dispatch-migrations/1796477800003-SuperadminNotificationsOverviewDispatch-CreateConditionalDispatch.js';
import { SuperadminNotificationsTemplatesCreateRecordsTable1796477800003 } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/templates-migrations/1796477800003-SuperadminNotificationsTemplates-CreateRecordsTable.js';
import { SuperadminNotificationsDeliveryLogsCreateConditionalAttempts1796477800004 } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/delivery-logs-migrations/1796477800004-SuperadminNotificationsDeliveryLogs-CreateConditionalAttempts.js';
import { SuperadminNotificationsDeliveryLogsCreateRecordsTable1796477800005 } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/delivery-logs-migrations/1796477800005-SuperadminNotificationsDeliveryLogs-CreateRecordsTable.js';
import { SuperadminSupportTicketsCreateConditionalSupport1796477800005 } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-migrations/1796477800005-SuperadminSupportTickets-CreateConditionalSupport.js';
import { SuperadminSupportTicketsCreateRecordsTable1796477800006 } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-migrations/1796477800006-SuperadminSupportTickets-CreateRecordsTable.js';
import { SuperadminSettingsGeneralCreateConditionalSettings1796477900001 } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-migrations/1796477900001-SuperadminSettingsGeneral-CreateConditionalSettings.js';
import { SuperadminSettingsBrandingCreateConditionalBranding1796477900002 } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-migrations/1796477900002-SuperadminSettingsBranding-CreateConditionalBranding.js';
import { SuperadminSettingsBrandingCreateRecordsTable1796477900003 } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-migrations/1796477900003-SuperadminSettingsBranding-CreateRecordsTable.js';
import { SuperadminSettingsLibraryConfigurationCreateConditionalDefaults1796477900003 } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-migrations/1796477900003-SuperadminSettingsLibraryConfiguration-CreateConditionalDefaults.js';
import { SuperadminPlansPromotionsCreateConditionalRedemptions1796477900004 } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-migrations/1796477900004-SuperadminPlansPromotions-CreateConditionalRedemptions.js';
import { SuperadminSettingsGeneralCreateRecordsTable1796477900004 } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-migrations/1796477900004-SuperadminSettingsGeneral-CreateRecordsTable.js';
import { SuperadminSettingsLibraryConfigurationCreateRecordsTable1796477900005 } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-migrations/1796477900005-SuperadminSettingsLibraryConfiguration-CreateRecordsTable.js';
import { CoreAuditAddChangeEvidence1796478000000 } from '@/core/audit/migrations/master/1796478000000-CoreAudit-AddChangeEvidence.js';
import { SuperadminSecurityActiveSessionsCreateRecordsTable1796478000001 } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-migrations/1796478000001-SuperadminSecurityActiveSessions-CreateRecordsTable.js';
import { SuperadminSecurityAuditLogsCreateRecordsTable1796478000002 } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-audit-logs/audit-logs-migrations/1796478000002-SuperadminSecurityAuditLogs-CreateRecordsTable.js';
import { SuperadminSystemHealthOverviewCreateStateTable1796478000008 } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview/health-overview-migrations/1796478000008-SuperadminSystemHealthOverview-CreateStateTable.js';
import { SuperadminCommunicationNoticesNoticeAudienceCreateConditional1796479500001 } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-migrations/1796479500001-SuperadminCommunicationNoticesNoticeAudience-CreateConditional.js';
import { SuperadminNotificationsOverviewDispatchNotificationRecipientCreateConditional1796479500002 } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/overview-dispatch-migrations/1796479500002-SuperadminNotificationsOverviewDispatchNotificationRecipient-CreateConditional.js';
import { CoreObservabilityIntegrationDiagnosticEventCreateConditional1796479500003 } from '@/core/observability/migrations/1796479500003-CoreObservabilityIntegrationDiagnosticEvent-CreateConditional.js';
import { SuperadminNotificationsOverviewDispatchCreateRecordsTable1796479500003 } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/overview-dispatch-migrations/1796479500003-SuperadminNotificationsOverviewDispatch-CreateRecordsTable.js';
import { CoreAuthorizationSupportAccessGrantCreateConditional1796479500004 } from '@/core/authorization/migrations/1796479500004-CoreAuthorizationSupportAccessGrant-CreateConditional.js';
import { CoreIdentityAddSessionClientMetadata1796479600001 } from '@/core/identity/migrations/master/1796479600001-CoreIdentity-AddSessionClientMetadata.js';
import { CoreAuditAddDeviceAndDetail1796479600002 } from '@/core/audit/migrations/master/1796479600002-CoreAudit-AddDeviceAndDetail.js';
import { CoreTenantRegistryAddLibraryUiAndIndexes1796479600003 } from '@/core/tenant-registry/migrations/master/1796479600003-CoreTenantRegistry-AddLibraryUiAndIndexes.js';
import { SuperadminLibrariesOnboardingSetupAddCreatorActiveIndex1796479600004 } from '@/core/database/legacy-migrations/1796479600004-SuperadminLibrariesOnboardingSetup-AddCreatorActiveIndex.js';
import { SuperadminBranchesOverviewAddFieldsAndIndexes1796479600005 } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-migrations/1796479600005-SuperadminBranchesOverview-AddFieldsAndIndexes.js';
import { SuperadminPlansPricingCatalogAddCatalogIndexes1796479600006 } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-migrations/1796479600006-SuperadminPlansPricingCatalog-AddCatalogIndexes.js';
import { SuperadminPlansPromotionsAddActiveExpiryIndex1796479600007 } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-migrations/1796479600007-SuperadminPlansPromotions-AddActiveExpiryIndex.js';
import { SuperadminSubscriptionsOverviewAddLifecycleAndIndexes1796479600008 } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-migrations/1796479600008-SuperadminSubscriptionsOverview-AddLifecycleAndIndexes.js';
import { SuperadminBillingInvoicesAddBillingCycleAndIndexes1796479600009 } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-migrations/1796479600009-SuperadminBillingInvoices-AddBillingCycleAndIndexes.js';
import { SuperadminSubscriptionsOverviewCreateRecordsTables1796479600009 } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-migrations/1796479600009-SuperadminSubscriptionsOverview-CreateRecordsTables.js';
import { SuperadminAccountingFinancialLedgerAddTenantEntryIndex1796479600010 } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/financial-ledger-migrations/1796479600010-SuperadminAccountingFinancialLedger-AddTenantEntryIndex.js';
import { SuperadminUsageOverviewCreateRecordsTable1796479600010 } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-migrations/1796479600010-SuperadminUsageOverview-CreateRecordsTable.js';
import { CoreIdentityAddUserLockAndSessionIndex1796479600011 } from '@/core/identity/migrations/master/1796479600011-CoreIdentity-AddUserLockAndSessionIndex.js';
import { SuperadminUsageQuotaRequestsCreateRecordsTable1796479600011 } from '@/core/database/legacy-migrations/1796479600011-SuperadminUsageQuotaRequests-CreateRecordsTable.js';
import { CoreAuditAddQueryIndexes1796479600012 } from '@/core/audit/migrations/master/1796479600012-CoreAudit-AddQueryIndexes.js';
import { SuperadminUsersDirectoryCreateRecordsTable1796479600012 } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-migrations/1796479600012-SuperadminUsersDirectory-CreateRecordsTable.js';
import { CoreEventInfrastructureAddOutboxPollIndex1796479600013 } from '@/core/event-infrastructure/migrations/master/1796479600013-CoreEventInfrastructure-AddOutboxPollIndex.js';
import { SuperadminUsersRolesPermissionsCreateRecordsTable1796479600013 } from '@/core/database/legacy-migrations/1796479600013-SuperadminUsersRolesPermissions-CreateRecordsTable.js';
import { CoreIdempotencyAddExpiryIndex1796479600014 } from '@/core/idempotency/migrations/master/1796479600014-CoreIdempotency-AddExpiryIndex.js';
import { SuperadminUsersSecurityAccountsCreateTables1796479600014 } from '@/core/database/legacy-migrations/1796479600014-SuperadminUsersSecurityAccounts-CreateTables.js';
import { SuperadminWebhookDeliveriesRetriesCreateRecordsTable1796479600015 } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/retries-migrations/1796479600015-SuperadminWebhookDeliveriesRetries-CreateRecordsTable.js';
import { SuperadminWebhooksEndpointsCreateRecordsTable1796479600016 } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/endpoints-migrations/1796479600016-SuperadminWebhooksEndpoints-CreateRecordsTable.js';
import { SuperadminBillingInvoicesCreateInvoiceRecordsAndFailurePolicies1796479600017 } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-migrations/1796479600017-SuperadminBillingInvoices-CreateInvoiceRecordsAndFailurePolicies.js';
import { SuperadminCommunicationNoticesCreateNoticesRecords1796479600018 } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-migrations/1796479600018-SuperadminCommunicationNotices-CreateNoticesRecords.js';
import { SuperadminBackupOperationsCreateRecordsTable1796479600019 } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-migrations/1796479600019-SuperadminBackupOperations-CreateRecordsTable.js';
import { SuperadminMessagingWalletsCreditOverviewCreateTenantWalletsTable1796479600019 } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/credit-overview-migrations/1796479600019-SuperadminMessagingWalletsCreditOverview-CreateTenantWalletsTable.js';
import { SuperadminDataArchivalRetentionPolicyCreatePoliciesRecordsTable1796479600020 } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention/retention-policy-migrations/1796479600020-SuperadminDataArchivalRetentionPolicy-CreatePoliciesRecordsTable.js';
import { SuperadminExportManagementCreateJobsTable1796479600021 } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-migrations/1796479600021-SuperadminExportManagement-CreateJobsTable.js';
import { SuperadminExportManagementAddJobMetadataColumns1796479600022 } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-migrations/1796479600022-SuperadminExportManagement-AddJobMetadataColumns.js';
import { SuperadminImportMigrationAddBatchWorkflowColumns1796479600023 } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-migrations/1796479600023-SuperadminImportMigration-AddBatchWorkflowColumns.js';
import { SuperadminApiAccessKeysCreateRecordsTable1796479600024 } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/keys-migrations/1796479600024-SuperadminApiAccessKeys-CreateRecordsTable.js';
import { SuperadminApiRateLimitsPolicyCreateRecordsTable1796479600025 } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/policy-migrations/1796479600025-SuperadminApiRateLimitsPolicy-CreateRecordsTable.js';
import { SuperadminIntegrationsLogsAddDetailColumns1796479600026 } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/logs-migrations/1796479600026-SuperadminIntegrationsLogs-AddDetailColumns.js';
import { SuperadminNavigationShellCreateTables1796479600027 } from '@/backend-superadmin/superadmin-modules/superadmin-navigation/navigation-shell/navigation-shell-migrations/1796479600027-SuperadminNavigationShell-CreateTables.js';
import { AdminAccountingDailySettlementCreateTable1796500000001 } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-migrations/1796500000001-AdminAccountingDailySettlement-CreateTable.js';
import { AdminAccountingExpensesCreateTables1796500000002 } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-migrations/1796500000002-AdminAccountingExpenses-CreateTables.js';
import { AdminAssetsRegisterCreateTable1796500000003 } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-migrations/1796500000003-AdminAssetsRegister-CreateTable.js';
import { AdminCommunicationComplaintsCreateTable1796500000004 } from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-migrations/1796500000004-AdminCommunicationComplaints-CreateTable.js';
import { AdminCommunicationNoticesCreateTable1796500000005 } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-migrations/1796500000005-AdminCommunicationNotices-CreateTable.js';
import { AdminCommunicationNotificationCenterCreateTable1796500000006 } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-migrations/1796500000006-AdminCommunicationNotificationCenter-CreateTable.js';
import { AdminCommunicationWhatsappLogsCreateTable1796500000007 } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-migrations/1796500000007-AdminCommunicationWhatsappLogs-CreateTable.js';
import { AdminCommunicationWhatsappTemplatesCreateTable1796500000008 } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-migrations/1796500000008-AdminCommunicationWhatsappTemplates-CreateTable.js';
import { AdminFinanceAutoSuspendCreateTable1796500000009 } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-migrations/1796500000009-AdminFinanceAutoSuspend-CreateTable.js';
import { AdminFinancePaymentsCreateTable1796500000010 } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-migrations/1796500000010-AdminFinancePayments-CreateTable.js';
import { AdminFinanceReferralsCreateTables1796500000011 } from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-migrations/1796500000011-AdminFinanceReferrals-CreateTables.js';
import { AdminFinanceRefundsCreateTable1796500000012 } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-migrations/1796500000012-AdminFinanceRefunds-CreateTable.js';
import { AdminFinanceSecurityDepositsCreateTable1796500000013 } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-migrations/1796500000013-AdminFinanceSecurityDeposits-CreateTable.js';
import { AdminLockersMatrixCreateTable1796500000014 } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-migrations/1796500000014-AdminLockersMatrix-CreateTable.js';
import { AdminMembersBlacklistCreateTable1796500000015 } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-migrations/1796500000015-AdminMembersBlacklist-CreateTable.js';
import { AdminMembersCouponsCreateTable1796500000016 } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-migrations/1796500000016-AdminMembersCoupons-CreateTable.js';
import { AdminMembersDirectoryCreateTable1796500000017 } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-migrations/1796500000017-AdminMembersDirectory-CreateTable.js';
import { AdminMembersEnquiriesCreateTables1796500000018 } from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-migrations/1796500000018-AdminMembersEnquiries-CreateTables.js';
import { AdminMembersPlansCreateTable1796500000019 } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-migrations/1796500000019-AdminMembersPlans-CreateTable.js';
import { AdminSeatsManagementCreateTable1796500000020 } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-migrations/1796500000020-AdminSeatsManagement-CreateTable.js';
import { AdminSettingsBranchesCreateTable1796500000021 } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-migrations/1796500000021-AdminSettingsBranches-CreateTable.js';
import { AdminSettingsProfileCreateTable1796500000022 } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-migrations/1796500000022-AdminSettingsProfile-CreateTable.js';
import { AdminSettingsSecurityCreateTables1796500000023 } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-migrations/1796500000023-AdminSettingsSecurity-CreateTables.js';
import { AdminSettingsSupportCreateTable1796500000024 } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-migrations/1796500000024-AdminSettingsSupport-CreateTable.js';
import { AdminShiftsManagementCreateTable1796500000025 } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-migrations/1796500000025-AdminShiftsManagement-CreateTable.js';
import { AdminStaffAttendanceCreateTables1796500000026 } from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-migrations/1796500000026-AdminStaffAttendance-CreateTables.js';
import { AdminStaffDirectoryCreateTable1796500000027 } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-migrations/1796500000027-AdminStaffDirectory-CreateTable.js';
import { AdminStaffPayrollCreateTable1796500000028 } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-migrations/1796500000028-AdminStaffPayroll-CreateTable.js';
import { AdminMembersPlansCreatePricingRulesTable1796500000031 } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-migrations/1796500000031-AdminMembersPlans-CreatePricingRulesTable.js';
import { AdminLockersMatrixCreatePolicyTable1796500000032 } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-migrations/1796500000032-AdminLockersMatrix-CreatePolicyTable.js';
import { AdminMembersBlacklistAddPardonColumns1796500000033 } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-migrations/1796500000033-AdminMembersBlacklist-AddPardonColumns.js';
import { AdminMembersCouponsPartialUniqueActiveCode1796500000034 } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-migrations/1796500000034-AdminMembersCoupons-PartialUniqueActiveCode.js';
import { AdminMembersDirectoryPartialUniqueAndWaivers1796500000035 } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-migrations/1796500000035-AdminMembersDirectory-PartialUniqueAndWaivers.js';
import { AdminMembersPlansPartialUniqueActiveName1796500000036 } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-migrations/1796500000036-AdminMembersPlans-PartialUniqueActiveName.js';
import { AdminSeatsManagementPartialUniqueActiveCode1796500000037 } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-migrations/1796500000037-AdminSeatsManagement-PartialUniqueActiveCode.js';
import { AdminSettingsBranchesAddressOverride1796500000038 } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-migrations/1796500000038-AdminSettingsBranches-AddressOverride.js';
import { ManagerAssetsMaintenanceCreateTable1796600000001 } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-migrations/1796600000001-ManagerAssetsMaintenance-CreateTable.js';
import { PublicAuthAccountRegistrationCreateTable1796600000001 } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-migrations/1796600000001-PublicAuthAccountRegistration-CreateTable.js';
import { AdminAccountingDailySettlementAddDiscrepancyReason1796600000002 } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-migrations/1796600000002-AdminAccountingDailySettlement-AddDiscrepancyReason.js';
import { PublicAuthPasswordRecoveryCreateOtpsTable1796600000002 } from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-migrations/1796600000002-PublicAuthPasswordRecovery-CreateOtpsTable.js';
import { AdminCommunicationComplaintsAddStudentName1796600000003 } from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-migrations/1796600000003-AdminCommunicationComplaints-AddStudentName.js';
import { AdminFinancePaymentsCreateLedgerEntriesTable1796600000004 } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-migrations/1796600000004-AdminFinancePayments-CreateLedgerEntriesTable.js';
import { SuperadminUsersAndSecurityAccountsConvertToRelational1796600000010 } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-migrations/1796600000010-SuperadminUsersAndSecurityAccounts-ConvertToRelational.js';
import { SuperadminBillingSubscriptionsUsageConvertToRelational1796600000011 } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-migrations/1796600000011-SuperadminBillingSubscriptionsUsage-ConvertToRelational.js';
import { SuperadminCommunicationSupportFeaturesConvertToRelational1796600000012 } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-migrations/1796600000012-SuperadminCommunicationSupportFeatures-ConvertToRelational.js';
import { SuperadminSecuritySuiteConvertToRelational1796600000013 } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-migrations/1796600000013-SuperadminSecuritySuite-ConvertToRelational.js';
import { SuperadminIntegrationsAndDataOpsConvertToRelational1796600000014 } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/overview-migrations/1796600000014-SuperadminIntegrationsAndDataOps-ConvertToRelational.js';
import { SuperadminSettingsAndHealthConvertToRelational1796600000015 } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-migrations/1796600000015-SuperadminSettingsAndHealth-ConvertToRelational.js';
import { ManagerAttendanceDailyCreateTable1796600000020 } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-migrations/1796600000020-ManagerAttendanceDaily-CreateTable.js';
import { ManagerFinanceFinesPaymentsCreateTable1796600000021 } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-migrations/1796600000021-ManagerFinanceFinesPayments-CreateTable.js';
import { ManagerFinancePaymentPromisesCreateTable1796600000022 } from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-migrations/1796600000022-ManagerFinancePaymentPromises-CreateTable.js';
import { ManagerFinanceSubscriptionsCreateTable1796600000023 } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-migrations/1796600000023-ManagerFinanceSubscriptions-CreateTable.js';
import { ManagerFinanceTrustScoresCreateTable1796600000024 } from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-migrations/1796600000024-ManagerFinanceTrustScores-CreateTable.js';
import { ManagerMembersAlumniCreateTable1796600000025 } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-migrations/1796600000025-ManagerMembersAlumni-CreateTable.js';
import { ManagerMembersGroupAdmissionCreateTable1796600000026 } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-migrations/1796600000026-ManagerMembersGroupAdmission-CreateTable.js';
import { ManagerMembersIdCardGeneratorCreateTable1796600000027 } from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-migrations/1796600000027-ManagerMembersIdCardGenerator-CreateTable.js';
import { ManagerSeatsHistoryCreateTable1796600000028 } from '@/backend-manager/manager-modules/manager-seats/seats-history/history-migrations/1796600000028-ManagerSeatsHistory-CreateTable.js';
import { ManagerCoreIdempotencyCreateTable1796600000029 } from '@/backend-manager/manager-core/manager-migrations/1796600000029-ManagerCoreIdempotency-CreateTable.js';
import { ManagerCoreReconcileFreshSchemaDrift1796600000050 } from '@/backend-manager/manager-core/manager-migrations/1796600000050-ManagerCore-ReconcileFreshSchemaDrift.js';
import { CoreIdempotencyAllowAnonymousActor1796600000060 } from '@/core/idempotency/migrations/master/1796600000060-CoreIdempotency-AllowAnonymousActor.js';
import { PublicAuthPasswordRecoveryEnsureDeletedAt1796600000061 } from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-migrations/1796600000061-PublicAuthPasswordRecovery-EnsureDeletedAt.js';
import { SuperadminCommunicationNoticesAddAudienceColumns1796600000062 } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-migrations/1796600000062-SuperadminCommunicationNotices-AddAudienceColumns.js';
import { AdminSettingsSupportAddAttachmentColumns1796600000063 } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-migrations/1796600000063-AdminSettingsSupport-AddAttachmentColumns.js';
import { AdminMembersDirectoryAddPhotoColumns1796600000064 } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-migrations/1796600000064-AdminMembersDirectory-AddPhotoColumns.js';
import { ManagerFinanceFinesPaymentsAddPartialStatusEnum1796600000065 } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-migrations/1796600000065-ManagerFinanceFinesPayments-AddPartialStatusEnum.js';
import { SuperadminFeaturesOverviewAddPortalScopeColumns1796600000066 } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-migrations/1796600000066-SuperadminFeaturesOverview-AddPortalScopeColumns.js';
import { SuperadminFeaturesTenantOverridesAddPortalScopeColumn1796600000067 } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/tenant-overrides-migrations/1796600000067-SuperadminFeaturesTenantOverrides-AddPortalScopeColumn.js';
import { SuperadminBranchesOverviewEnsureStateColumn1796600000030 } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-migrations/1796600000030-SuperadminBranchesOverview-EnsureStateColumn.js';
import { AdminCoreDropDuplicateIndexes1796600000040 } from '@/backend-admin/admin-core/admin-migrations/1796600000040-AdminCore-DropDuplicateIndexes.js';
import { AdminCoreSyncEnumAndPartialIndexes1796600000041 } from '@/backend-admin/admin-core/admin-migrations/1796600000041-AdminCore-SyncEnumAndPartialIndexes.js';
import { AdminCoreEnsureCanonicalEnumTypes1796600000068 } from '@/backend-admin/admin-core/admin-migrations/1796600000068-AdminCore-EnsureCanonicalEnumTypes.js';
import { SuperadminBranchesOverviewUniqueActiveCodeIndex1796600000069 } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-migrations/1796600000069-SuperadminBranchesOverview-UniqueActiveCodeIndex.js';
import { SuperadminPlansPricingCatalogAddSeatAndLockerLimits1796600000070 } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-migrations/1796600000070-SuperadminPlansPricingCatalog-AddSeatAndLockerLimits.js';
import { SuperadminSupportTicketsBackfillUnlinkedTenantTickets1796600000071 } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-migrations/1796600000071-SuperadminSupportTickets-BackfillUnlinkedTenantTickets.js';
import { CoreIdentityAddUserAvatarColumns1796600000072 } from '@/core/identity/migrations/master/1796600000072-CoreIdentity-AddUserAvatarColumns.js';
import { SuperadminPlansPromotionsAddPlanTargeting1796600000073 } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-migrations/1796600000073-SuperadminPlansPromotions-AddPlanTargeting.js';
import { SuperadminPlansPromotionsEnableAppendOnlyRedemptions1796600000074 } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-migrations/1796600000074-SuperadminPlansPromotions-EnableAppendOnlyRedemptions.js';
import { SuperadminSubscriptionsOverviewSyncWhatsappDispatchPermission1796600000075 } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-migrations/1796600000075-SuperadminSubscriptionsOverview-SyncWhatsappDispatchPermission.js';
import { SuperadminBillingInvoicesCreateCreditNoteRecordsAndSyncPermissions1796600000076 } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-migrations/1796600000076-SuperadminBillingInvoices-CreateCreditNoteRecordsAndSyncPermissions.js';
import { SuperadminFeaturesOverviewAlignBundlePlanDefaults1796600000077 } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-migrations/1796600000077-SuperadminFeaturesOverview-AlignBundlePlanDefaults.js';
import { CoreTenantRegistryDropLegacyLibraryModuleFlags1796600000078 } from '@/core/tenant-registry/migrations/master/1796600000078-CoreTenantRegistry-DropLegacyLibraryModuleFlags.js';
import { SuperadminSupportTicketsTwoWaySyncAndNormalize1796600000079 } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-migrations/1796600000079-SuperadminSupportTickets-TwoWaySyncAndNormalize.js';
import { SuperadminCommunicationNoticesSyncRolesPriorityAndDropUnused1796600000080 } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-migrations/1796600000080-SuperadminCommunicationNotices-SyncRolesPriorityAndDropUnused.js';
import { SuperadminBackupOperationsDropUnusedDataDuplicateTables1796600000081 } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-migrations/1796600000081-SuperadminBackupOperations-DropUnusedDataDuplicateTables.js';
import { SuperadminUsageCleanupDropRetiredTables1796600000082 } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-migrations/1796600000082-SuperadminUsageCleanup-DropRetiredTables.js';
import { SuperadminUsageCleanupRemoveRetiredPermissions1796600000083 } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-migrations/1796600000083-SuperadminUsageCleanup-RemoveRetiredPermissions.js';
import { SuperadminMessagingWalletsCreditOverviewSyncUpdatePermission1796600000084 } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/credit-overview-migrations/1796600000084-SuperadminMessagingWalletsCreditOverview-SyncUpdatePermission.js';
import { SuperadminExportManagementSyncCancelPermission1796600000085 } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-migrations/1796600000085-SuperadminExportManagement-SyncCancelPermission.js';
import { SuperadminImportMigrationSyncCommitRollbackPermissions1796600000086 } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-migrations/1796600000086-SuperadminImportMigration-SyncCommitRollbackPermissions.js';
import { SuperadminDataOverviewSyncManagePermission1796600000087 } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-overview/posture-migrations/1796600000087-SuperadminDataOverview-SyncManagePermission.js';
import { SuperadminRestoreOperationsAllowVerifiedReadyStatus1796600000088 } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-restore-operations/operations-migrations/1796600000088-SuperadminRestoreOperations-AllowVerifiedReadyStatus.js';
import { SuperadminSecurityActiveSessionsSyncPermissions1796600000089 } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-migrations/1796600000089-SuperadminSecurityActiveSessions-SyncPermissions.js';
import { SuperadminSecurityAuditLogsSyncViewPermission1796600000090 } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-audit-logs/audit-logs-migrations/1796600000090-SuperadminSecurityAuditLogs-SyncViewPermission.js';
import { SuperadminSecurityIpFirewallSyncPermissions1796600000091 } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-migrations/1796600000091-SuperadminSecurityIpFirewall-SyncPermissions.js';
import { SuperadminSecurityLoginSecuritySyncPermissions1796600000092 } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-migrations/1796600000092-SuperadminSecurityLoginSecurity-SyncPermissions.js';
import { SuperadminSecurityMfaSyncPermissions1796600000093 } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-migrations/1796600000093-SuperadminSecurityMfa-SyncPermissions.js';
import { SuperadminSecurityOverviewSyncViewPermission1796600000094 } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-migrations/1796600000094-SuperadminSecurityOverview-SyncViewPermission.js';
import { SuperadminSecurityPasswordPolicySyncPermissions1796600000095 } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-migrations/1796600000095-SuperadminSecurityPasswordPolicy-SyncPermissions.js';
import { SuperadminSecurityThreatsSyncPermissions1796600000096 } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-migrations/1796600000096-SuperadminSecurityThreats-SyncPermissions.js';
import { SuperadminSettingsBrandingSyncPermissions1796600000097 } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-migrations/1796600000097-SuperadminSettingsBranding-SyncPermissions.js';
import { SuperadminSettingsGeneralSyncPermissions1796600000098 } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-migrations/1796600000098-SuperadminSettingsGeneral-SyncPermissions.js';
import { SuperadminSettingsLibraryConfigurationSyncPermissions1796600000099 } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-migrations/1796600000099-SuperadminSettingsLibraryConfiguration-SyncPermissions.js';
import { SuperadminSubscriptionsOverviewSyncPermissions1796600000100 } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-migrations/1796600000100-SuperadminSubscriptionsOverview-SyncPermissions.js';
import { SuperadminSystemAuditLogsSyncPermissions1796600000101 } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-audit-logs/audit-logs-migrations/1796600000101-SuperadminSystemAuditLogs-SyncPermissions.js';
import { SuperadminSystemHealthOverviewSyncPermissions1796600000102 } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview/health-overview-migrations/1796600000102-SuperadminSystemHealthOverview-SyncPermissions.js';
import { SuperadminUsageOverviewSyncPermissions1796600000103 } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-migrations/1796600000103-SuperadminUsageOverview-SyncPermissions.js';
import { SuperadminUsersDirectorySyncPermissions1796600000104 } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-migrations/1796600000104-SuperadminUsersDirectory-SyncPermissions.js';
import { SuperadminNotificationCleanupDropUnusedLegacyTables1796600000105 } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/overview-dispatch-migrations/1796600000105-SuperadminNotificationCleanup-DropUnusedLegacyTables.js';
import { SuperadminNotificationFanoutAllowNullableBranchId1796600000106 } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/overview-dispatch-migrations/1796600000106-SuperadminNotificationFanout-AllowNullableBranchId.js';
import { CoreAuthorizationSupportAccessGrantsEnableTicketRecordLeases1796600000107 } from '@/core/authorization/migrations/master/1796600000107-CoreAuthorizationSupportAccessGrants-EnableTicketRecordLeases.js';
import { CoreIdentityAddLoginAttemptTenantColumns1796600000108 } from '@/core/identity/migrations/master/1796600000108-CoreIdentity-AddLoginAttemptTenantColumns.js';
import { AdminCoreRestoreDroppedIndexes1796600000109 } from '@/backend-admin/admin-core/admin-migrations/1796600000109-AdminCore-RestoreDroppedIndexes.js';
import { AdminCoreAlignPartialUniqueConstraints1796600000110 } from '@/backend-admin/admin-core/admin-migrations/1796600000110-AdminCore-AlignPartialUniqueConstraints.js';
import { CoreIdempotencyRedactSensitivePayloads1796600000111 } from '@/core/idempotency/migrations/master/1796600000111-CoreIdempotency-RedactSensitivePayloads.js';
import { AdminStaffPayrollAddMakerCheckerAndChecks1796600000120 } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-migrations/1796600000120-AdminStaffPayroll-AddMakerCheckerAndChecks.js';
import { AdminFinanceSecurityDepositsAddCheckConstraints1796600000121 } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-migrations/1796600000121-AdminFinanceSecurityDeposits-AddCheckConstraints.js';
import { AdminFinanceRefundsAddDisbursementColumns1796600000122 } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-migrations/1796600000122-AdminFinanceRefunds-AddDisbursementColumns.js';
import { AdminFinancePaymentsAddLedgerMetadataColumns1796600000123 } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-migrations/1796600000123-AdminFinancePayments-AddLedgerMetadataColumns.js';
import { AdminFinanceReferralsAddVoucherMetadataColumns1796600000124 } from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-migrations/1796600000124-AdminFinanceReferrals-AddVoucherMetadataColumns.js';
import { AdminFinanceAutoSuspendAddSuspendedSinceAndWarningFlag1796600000125 } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-migrations/1796600000125-AdminFinanceAutoSuspend-AddSuspendedSinceAndWarningFlag.js';
import { AdminCommunicationNoticesAddSortIndexAndChecks1796600000126 } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-migrations/1796600000126-AdminCommunicationNotices-AddSortIndexAndChecks.js';
import { AdminAccountingExpensesEnsureCategoryColumns1796600000127 } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-migrations/1796600000127-AdminAccountingExpenses-EnsureCategoryColumnsAndIndexes.js';
import { AdminCommunicationNoticesAllowNullableBranchAndAuthor1796600000131 } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-migrations/1796600000131-AdminCommunicationNotices-AllowNullableBranchAndAuthor.js';
import { AdminStaffDirectoryAddUniqueMasterUserIndex1796600000132 } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-migrations/1796600000132-AdminStaffDirectory-AddUniqueMasterUserIndex.js';
import { AdminAccountingExpensesAddPartialUniqueIndexes1796600000133 } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-migrations/1796600000133-AdminAccountingExpenses-AddPartialUniqueIndexes.js';
import { AdminMembersAddStatusChangedAt1796600000134 } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-migrations/1796600000134-AdminMembers-AddStatusChangedAt.js';
import { AdminFinancePaymentsAddHistoricalSnapshotColumns1796600000135 } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-migrations/1796600000135-AdminFinancePayments-AddHistoricalSnapshotColumns.js';
import { AdminCoreAddSafeTenantForeignKeys1796600000136 } from '@/backend-admin/admin-core/admin-migrations/1796600000136-AdminCore-AddSafeTenantForeignKeys.js';
import { AdminFinancePaymentsAddLedgerReceiptRef1796600000137 } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-migrations/1796600000137-AdminFinancePayments-AddLedgerReceiptRef.js';
import { AdminCommunicationNotificationsCreateReadsTable1796600000138 } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-migrations/1796600000138-AdminCommunicationNotifications-CreateReadsTable.js';
import { AdminCommunicationNoticesAddPinningLifecycleAndReads1796600000139 } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-migrations/1796600000139-AdminCommunicationNotices-AddPinningLifecycleAndReads.js';
import { AdminMembersCreateMetadataAndRemindersTables1796600000140 } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-migrations/1796600000140-AdminMembers-CreateMetadataAndRemindersTables.js';
import { CoreIdentityAddUserMfaColumns1796600000141 } from '@/core/identity/migrations/1796600000141-CoreIdentity-AddUserMfaColumns.js';
import { AdminCommunicationWhatsappLogsAddReadStatus1796600000142 } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-migrations/1796600000142-AdminCommunicationWhatsappLogs-AddReadStatus.js';
import { AdminShiftsManagementPartialUniqueActiveName1796600000143 } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-migrations/1796600000143-AdminShiftsManagement-PartialUniqueActiveName.js';
import { AdminLockersMatrixPartialUniqueActiveCode1796600000144 } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-migrations/1796600000144-AdminLockersMatrix-PartialUniqueActiveCode.js';
import { AdminStaffPayrollPartialUniqueActiveMonth1796600000145 } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-migrations/1796600000145-AdminStaffPayroll-PartialUniqueActiveMonth.js';
import { AdminStaffPartialUniqueActiveEmailUsername1796600000146 } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-migrations/1796600000146-AdminStaff-PartialUniqueActiveEmailUsername.js';
import { AdminStaffAttendancePartialUniqueActiveDate1796600000147 } from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-migrations/1796600000147-AdminStaffAttendance-PartialUniqueActiveDate.js';
import { AdminSecurityPoliciesPartialUniqueActiveLibrary1796600000148 } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-migrations/1796600000148-AdminSecurityPolicies-PartialUniqueActiveLibrary.js';
import { SuperadminBillingInvoicesPartialUniqueActiveInvoiceNumber1796600000149 } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-migrations/1796600000149-SuperadminBillingInvoices-PartialUniqueActiveInvoiceNumber.js';
import { AdminProfileSettingsPartialUniqueActiveLibrary1796600000150 } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-migrations/1796600000150-AdminProfileSettings-PartialUniqueActiveLibrary.js';
import { AdminSeatsManagementPartialUniqueActiveCodeFix1796600000151 } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-migrations/1796600000151-AdminSeatsManagement-PartialUniqueActiveCodeFix.js';
import { AdminCommunicationWhatsappTemplatesSeedStarter1796600000152 } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-migrations/1796600000152-AdminCommunicationWhatsappTemplates-SeedStarterTemplates.js';
import { AdminSettingsSupportAddCreatedByColumns1796600000153 } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-migrations/1796600000153-AdminSettingsSupport-AddCreatedByColumns.js';
import { SuperadminSecurityPoliciesSeedDefaults1796600000154 } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-migrations/1796600000154-SuperadminSecurityPolicies-SeedDefaultPolicies.js';
import { ManagerCoreRestoreDroppedEnumLabels1796600000155 } from '@/backend-manager/manager-core/manager-migrations/1796600000155-ManagerCore-RestoreDroppedEnumLabels.js';
import { ManagerCoreEnsureSubscriptionRevisionColumn1796600000156 } from '@/backend-manager/manager-core/manager-migrations/1796600000156-ManagerCore-EnsureSubscriptionRevisionColumn.js';
import { ManagerCoreContractColumnsAndTables1796600000165 } from '@/backend-manager/manager-core/manager-migrations/1796600000165-ManagerCore-ContractColumnsAndTables.js';
import { ManagerCoreListBColumns1796600000166 } from '@/backend-manager/manager-core/manager-migrations/1796600000166-ManagerCore-ListBColumns.js';
import { ManagerCoreRemainingSchemaColumns1796600000167 } from '@/backend-manager/manager-core/manager-migrations/1796600000167-ManagerCore-RemainingSchemaColumns.js';
import { ManagerCoreBackfillDepositMode1796600000168 } from '@/backend-manager/manager-core/manager-migrations/1796600000168-ManagerCore-BackfillDepositMode.js';
import { CoreIdentityAddLoginAttemptLocation1796600000169 } from '@/core/identity/migrations/master/1796600000169-CoreIdentity-AddLoginAttemptLocation.js';
import { AdminMembersPlansAddShiftBindingAndComparePrice1796600000170 } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-migrations/1796600000170-AdminMembersPlans-AddShiftBindingAndComparePrice.js';
import { AdminStaffDirectoryAddPhotoColumns1796600000171 } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-migrations/1796600000171-AdminStaffDirectory-AddPhotoColumns.js';
import { AdminSettingsBranchesAddLockerCapacity1796600000172 } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-migrations/1796600000172-AdminSettingsBranches-AddLockerCapacity.js';
import { AdminFinancePaymentsAddPartiallyRefundedStatus1796600000173 } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-migrations/1796600000173-AdminFinancePayments-AddPartiallyRefundedStatus.js';
import { ManagerAttendanceDailyMultiShiftUniqueIndex1796600000174 } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-migrations/1796600000174-ManagerAttendanceDaily-MultiShiftUniqueIndex.js';
import { SuperadminIntegrationsAddEncryptedSecretColumns1796600000175 } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/providers-migrations/1796600000175-SuperadminIntegrations-AddEncryptedSecretColumns.js';
import { CoreIdentityAddMfaRecoveryCodes1796600000176 } from '@/core/identity/migrations/master/1796600000176-CoreIdentity-AddMfaRecoveryCodes.js';
import { AdminStaffDirectoryAddJoinExitDates1796600000177 } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-migrations/1796600000177-AdminStaffDirectory-AddJoinExitDates.js';
import { ManagerFinanceFinesPaymentsAddRevisionColumn1796600000178 } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-migrations/1796600000178-ManagerFinanceFinesPayments-AddRevisionColumn.js';
import { ManagerFinanceFinesPaymentsAddSoftReversalColumns1796600000188 } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-migrations/1796600000188-ManagerFinanceFinesPayments-AddSoftReversalColumns.js';
import { ManagerAssetsMaintenanceAddRevisionColumn1796600000179 } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-migrations/1796600000179-ManagerAssetsMaintenance-AddRevisionColumn.js';
import { SuperadminSubscriptionsOverviewAllowNullMoneyOnEndedTrial1796600000180 } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-migrations/1796600000180-SuperadminSubscriptionsOverview-AllowNullMoneyOnEndedTrial.js';
import { ManagerMembersAlumniPartialUniqueActiveMember1796600000157 } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-migrations/1796600000157-ManagerMembersAlumni-PartialUniqueActiveMember.js';
import { ManagerFinanceCollectFeeAddFinesPaidMinor1796600000158 } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-migrations/1796600000158-ManagerFinanceCollectFee-AddFinesPaidMinor.js';
import { ManagerFinanceFinesPaymentsAddPaidInvariantAndJoinTable1796600000159 } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-migrations/1796600000159-ManagerFinanceFinesPayments-AddPaidInvariantAndJoinTable.js';
import { ManagerFinancePaymentPromisesActiveMemberUnique1796600000160 } from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-migrations/1796600000160-ManagerFinancePaymentPromises-ActiveMemberUnique.js';
import { ManagerSeatsMatrixAddSocketAvailable1796600000161 } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-migrations/1796600000161-ManagerSeatsMatrix-AddSocketAvailable.js';
import { ManagerAttendanceDailyTurnoverVerifiedAndPartialUnique1796600000162 } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-migrations/1796600000162-ManagerAttendanceDaily-TurnoverVerifiedAndPartialUnique.js';
import { ManagerAccountingDailySettlementPartialUniqueAndColumns1796600000163 } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-migrations/1796600000163-ManagerAccountingDailySettlement-PartialUniqueAndColumns.js';
import { ManagerAssetsRegisterPartialUniqueAndChecks1796600000164 } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-migrations/1796600000164-ManagerAssetsRegister-PartialUniqueAndChecks.js';

export const MASTER_RUNTIME_MIGRATIONS = [
  CoreIdentityCreateGlobalUsers1796474027874,
  CoreTenantRegistryCreateLibraryRegistry1796474027880,
  CoreAuthorizationCreateRolePermissionAssignments1796474027886,
  CoreIdentityCreateIdentitySecurityRecords1796474027892,
  CoreAuditCreateAuditRecords1796474027898,
  CoreEventInfrastructureCreateEventsAndOutbox1796474027905,
  CoreIdempotencyCreateDurableIdempotency1796474027911,
  SuperadminLibrariesOnboardingSetupCreateDrafts1796475552644,
  SuperadminBranchesOverviewCreateBranches1796475552645,
  SuperadminBranchesOverviewEnforceTenantAndHistory1796476031685,
  SuperadminPlansPricingCatalogCreatePlans1796476200001,
  SuperadminPlansPromotionsCreatePromotions1796476200002,
  SuperadminSubscriptionsOverviewCreateSubscriptions1796476200003,
  SuperadminSubscriptionsOverviewAddInvoiceReferenceKey1796476400001,
  SuperadminBillingInvoicesCreateDraftInvoices1796476400002,
  SuperadminAccountingFinancialLedgerCreatePlatformLedger1796476600001,
  SuperadminBillingInvoicesCreateConditionalFinancialEvidence1796476800001,
  SuperadminUsageQuotaRequestsCreateConditionalQuotaRequests1796477000001,
  CoreFeatureGovernanceCreateConditionalDefinitions1796477200001,
  SuperadminFeaturesOverviewCreateConditionalDefaults1796477200002,
  SuperadminFeaturesTenantOverridesCreateConditionalOverrides1796477200003,
  SuperadminFeaturesTenantOverridesCreateRecordsTable1796477200004,
  SuperadminFeaturesOverviewCreateConditionalEntitlements1796477300001,
  SuperadminFeaturesOverviewCreateRecordsTable1796477300002,
  SuperadminSecurityIpFirewallCreateConditionalSchema1796477400001,
  SuperadminSecurityIpFirewallCreateRecordsTable1796477400002,
  SuperadminSecurityLoginSecurityCreateConditionalSchema1796477400002,
  SuperadminSecurityLoginSecurityCreateRecordsTable1796477400003,
  SuperadminSecurityPasswordPolicyCreateConditionalSchema1796477400003,
  SuperadminSecurityMfaCreateConditionalSchema1796477400004,
  SuperadminSecurityPasswordPolicyCreateRecordsTable1796477400004,
  SuperadminSecurityMfaCreateRecordsTable1796477400005,
  SuperadminSecurityThreatsCreateConditionalSchema1796477400005,
  SuperadminSecurityThreatsCreateRecordsTable1796477400006,
  SuperadminBackupOperationsCreateConditionalResilience1796477500001,
  SuperadminRestoreOperationsCreateConditionalResilience1796477500002,
  SuperadminDataArchivalRetentionPolicyCreateConditionalResilience1796477500003,
  SuperadminRestoreOperationsCreateRecordsTable1796477500003,
  SuperadminImportMigrationCreateConditionalTransfer1796477600001,
  SuperadminExportManagementCreateConditionalTransfer1796477600002,
  SuperadminImportMigrationCreateOperationalTables1796477600003,
  SuperadminIntegrationsProvidersCreateConditionalProviderMetadata1796477700001,
  SuperadminIntegrationEntitlementsPlanAccessCreateConditionalEntitlements1796477700002,
  SuperadminApiAccessKeysCreateConditionalMetadata1796477700003,
  SuperadminIntegrationEntitlementsPlanAccessCreateRecordsTable1796477700003,
  SuperadminApiRateLimitsPolicyCreateConditionalPolicy1796477700004,
  SuperadminIntegrationsProvidersCreateRecordsTable1796477700004,
  SuperadminIntegrationsLogsCreateRecordsTable1796477700005,
  SuperadminWebhooksEndpointsCreateConditionalEndpoints1796477700005,
  SuperadminWebhookDeliveriesRetriesCreateConditionalDeliveries1796477700006,
  SuperadminCommunicationNoticesCreateConditionalNotices1796477800001,
  SuperadminMessagingWalletsCreditOverviewCreateRecordsTable1796477800001,
  SuperadminNotificationsTemplatesCreateConditionalTemplates1796477800002,
  SuperadminNotificationsOverviewDispatchCreateConditionalDispatch1796477800003,
  SuperadminNotificationsTemplatesCreateRecordsTable1796477800003,
  SuperadminNotificationsDeliveryLogsCreateConditionalAttempts1796477800004,
  SuperadminNotificationsDeliveryLogsCreateRecordsTable1796477800005,
  SuperadminSupportTicketsCreateConditionalSupport1796477800005,
  SuperadminSupportTicketsCreateRecordsTable1796477800006,
  SuperadminSettingsGeneralCreateConditionalSettings1796477900001,
  SuperadminSettingsBrandingCreateConditionalBranding1796477900002,
  SuperadminSettingsBrandingCreateRecordsTable1796477900003,
  SuperadminSettingsLibraryConfigurationCreateConditionalDefaults1796477900003,
  SuperadminPlansPromotionsCreateConditionalRedemptions1796477900004,
  SuperadminSettingsGeneralCreateRecordsTable1796477900004,
  SuperadminSettingsLibraryConfigurationCreateRecordsTable1796477900005,
  CoreAuditAddChangeEvidence1796478000000,
  SuperadminSecurityActiveSessionsCreateRecordsTable1796478000001,
  SuperadminSecurityAuditLogsCreateRecordsTable1796478000002,
  SuperadminSystemHealthOverviewCreateStateTable1796478000008,
  SuperadminCommunicationNoticesNoticeAudienceCreateConditional1796479500001,
  SuperadminNotificationsOverviewDispatchNotificationRecipientCreateConditional1796479500002,
  CoreObservabilityIntegrationDiagnosticEventCreateConditional1796479500003,
  SuperadminNotificationsOverviewDispatchCreateRecordsTable1796479500003,
  CoreAuthorizationSupportAccessGrantCreateConditional1796479500004,
  CoreIdentityAddSessionClientMetadata1796479600001,
  CoreAuditAddDeviceAndDetail1796479600002,
  CoreTenantRegistryAddLibraryUiAndIndexes1796479600003,
  SuperadminLibrariesOnboardingSetupAddCreatorActiveIndex1796479600004,
  SuperadminBranchesOverviewAddFieldsAndIndexes1796479600005,
  SuperadminPlansPricingCatalogAddCatalogIndexes1796479600006,
  SuperadminPlansPromotionsAddActiveExpiryIndex1796479600007,
  SuperadminSubscriptionsOverviewAddLifecycleAndIndexes1796479600008,
  SuperadminBillingInvoicesAddBillingCycleAndIndexes1796479600009,
  SuperadminSubscriptionsOverviewCreateRecordsTables1796479600009,
  SuperadminAccountingFinancialLedgerAddTenantEntryIndex1796479600010,
  SuperadminUsageOverviewCreateRecordsTable1796479600010,
  CoreIdentityAddUserLockAndSessionIndex1796479600011,
  SuperadminUsageQuotaRequestsCreateRecordsTable1796479600011,
  CoreAuditAddQueryIndexes1796479600012,
  SuperadminUsersDirectoryCreateRecordsTable1796479600012,
  CoreEventInfrastructureAddOutboxPollIndex1796479600013,
  SuperadminUsersRolesPermissionsCreateRecordsTable1796479600013,
  CoreIdempotencyAddExpiryIndex1796479600014,
  SuperadminUsersSecurityAccountsCreateTables1796479600014,
  SuperadminWebhookDeliveriesRetriesCreateRecordsTable1796479600015,
  SuperadminWebhooksEndpointsCreateRecordsTable1796479600016,
  SuperadminBillingInvoicesCreateInvoiceRecordsAndFailurePolicies1796479600017,
  SuperadminCommunicationNoticesCreateNoticesRecords1796479600018,
  SuperadminBackupOperationsCreateRecordsTable1796479600019,
  SuperadminMessagingWalletsCreditOverviewCreateTenantWalletsTable1796479600019,
  SuperadminDataArchivalRetentionPolicyCreatePoliciesRecordsTable1796479600020,
  SuperadminExportManagementCreateJobsTable1796479600021,
  SuperadminExportManagementAddJobMetadataColumns1796479600022,
  SuperadminImportMigrationAddBatchWorkflowColumns1796479600023,
  SuperadminApiAccessKeysCreateRecordsTable1796479600024,
  SuperadminApiRateLimitsPolicyCreateRecordsTable1796479600025,
  SuperadminIntegrationsLogsAddDetailColumns1796479600026,
  SuperadminNavigationShellCreateTables1796479600027,
  AdminAccountingDailySettlementCreateTable1796500000001,
  AdminAccountingExpensesCreateTables1796500000002,
  AdminAssetsRegisterCreateTable1796500000003,
  AdminCommunicationComplaintsCreateTable1796500000004,
  AdminCommunicationNoticesCreateTable1796500000005,
  AdminCommunicationNotificationCenterCreateTable1796500000006,
  AdminCommunicationWhatsappLogsCreateTable1796500000007,
  AdminCommunicationWhatsappTemplatesCreateTable1796500000008,
  AdminFinanceAutoSuspendCreateTable1796500000009,
  AdminFinancePaymentsCreateTable1796500000010,
  AdminFinanceReferralsCreateTables1796500000011,
  AdminFinanceRefundsCreateTable1796500000012,
  AdminFinanceSecurityDepositsCreateTable1796500000013,
  AdminLockersMatrixCreateTable1796500000014,
  AdminMembersBlacklistCreateTable1796500000015,
  AdminMembersCouponsCreateTable1796500000016,
  AdminMembersDirectoryCreateTable1796500000017,
  AdminMembersEnquiriesCreateTables1796500000018,
  AdminMembersPlansCreateTable1796500000019,
  AdminSeatsManagementCreateTable1796500000020,
  AdminSettingsBranchesCreateTable1796500000021,
  AdminSettingsProfileCreateTable1796500000022,
  AdminSettingsSecurityCreateTables1796500000023,
  AdminSettingsSupportCreateTable1796500000024,
  AdminShiftsManagementCreateTable1796500000025,
  AdminStaffAttendanceCreateTables1796500000026,
  AdminStaffDirectoryCreateTable1796500000027,
  AdminStaffPayrollCreateTable1796500000028,
  AdminMembersPlansCreatePricingRulesTable1796500000031,
  AdminLockersMatrixCreatePolicyTable1796500000032,
  AdminMembersBlacklistAddPardonColumns1796500000033,
  AdminMembersCouponsPartialUniqueActiveCode1796500000034,
  AdminMembersDirectoryPartialUniqueAndWaivers1796500000035,
  AdminMembersPlansPartialUniqueActiveName1796500000036,
  AdminSeatsManagementPartialUniqueActiveCode1796500000037,
  AdminSettingsBranchesAddressOverride1796500000038,
  ManagerAssetsMaintenanceCreateTable1796600000001,
  PublicAuthAccountRegistrationCreateTable1796600000001,
  AdminAccountingDailySettlementAddDiscrepancyReason1796600000002,
  PublicAuthPasswordRecoveryCreateOtpsTable1796600000002,
  AdminCommunicationComplaintsAddStudentName1796600000003,
  AdminFinancePaymentsCreateLedgerEntriesTable1796600000004,
  SuperadminUsersAndSecurityAccountsConvertToRelational1796600000010,
  SuperadminBillingSubscriptionsUsageConvertToRelational1796600000011,
  SuperadminCommunicationSupportFeaturesConvertToRelational1796600000012,
  SuperadminSecuritySuiteConvertToRelational1796600000013,
  SuperadminIntegrationsAndDataOpsConvertToRelational1796600000014,
  SuperadminSettingsAndHealthConvertToRelational1796600000015,
  ManagerAttendanceDailyCreateTable1796600000020,
  ManagerFinanceFinesPaymentsCreateTable1796600000021,
  ManagerFinancePaymentPromisesCreateTable1796600000022,
  ManagerFinanceSubscriptionsCreateTable1796600000023,
  ManagerFinanceTrustScoresCreateTable1796600000024,
  ManagerMembersAlumniCreateTable1796600000025,
  ManagerMembersGroupAdmissionCreateTable1796600000026,
  ManagerMembersIdCardGeneratorCreateTable1796600000027,
  ManagerSeatsHistoryCreateTable1796600000028,
  ManagerCoreIdempotencyCreateTable1796600000029,
  SuperadminBranchesOverviewEnsureStateColumn1796600000030,
  AdminCoreDropDuplicateIndexes1796600000040,
  AdminCoreSyncEnumAndPartialIndexes1796600000041,
  ManagerCoreReconcileFreshSchemaDrift1796600000050,
  CoreIdempotencyAllowAnonymousActor1796600000060,
  PublicAuthPasswordRecoveryEnsureDeletedAt1796600000061,
  SuperadminCommunicationNoticesAddAudienceColumns1796600000062,
  AdminSettingsSupportAddAttachmentColumns1796600000063,
  AdminMembersDirectoryAddPhotoColumns1796600000064,
  ManagerFinanceFinesPaymentsAddPartialStatusEnum1796600000065,
  SuperadminFeaturesOverviewAddPortalScopeColumns1796600000066,
  SuperadminFeaturesTenantOverridesAddPortalScopeColumn1796600000067,
  AdminCoreEnsureCanonicalEnumTypes1796600000068,
  SuperadminBranchesOverviewUniqueActiveCodeIndex1796600000069,
  SuperadminPlansPricingCatalogAddSeatAndLockerLimits1796600000070,
  SuperadminSupportTicketsBackfillUnlinkedTenantTickets1796600000071,
  CoreIdentityAddUserAvatarColumns1796600000072,
  SuperadminPlansPromotionsAddPlanTargeting1796600000073,
  SuperadminPlansPromotionsEnableAppendOnlyRedemptions1796600000074,
  SuperadminSubscriptionsOverviewSyncWhatsappDispatchPermission1796600000075,
  SuperadminBillingInvoicesCreateCreditNoteRecordsAndSyncPermissions1796600000076,
  SuperadminFeaturesOverviewAlignBundlePlanDefaults1796600000077,
  CoreTenantRegistryDropLegacyLibraryModuleFlags1796600000078,
  SuperadminSupportTicketsTwoWaySyncAndNormalize1796600000079,
  SuperadminCommunicationNoticesSyncRolesPriorityAndDropUnused1796600000080,
  SuperadminBackupOperationsDropUnusedDataDuplicateTables1796600000081,
  SuperadminUsageCleanupDropRetiredTables1796600000082,
  SuperadminUsageCleanupRemoveRetiredPermissions1796600000083,
  SuperadminMessagingWalletsCreditOverviewSyncUpdatePermission1796600000084,
  SuperadminExportManagementSyncCancelPermission1796600000085,
  SuperadminImportMigrationSyncCommitRollbackPermissions1796600000086,
  SuperadminDataOverviewSyncManagePermission1796600000087,
  SuperadminRestoreOperationsAllowVerifiedReadyStatus1796600000088,
  SuperadminSecurityActiveSessionsSyncPermissions1796600000089,
  SuperadminSecurityAuditLogsSyncViewPermission1796600000090,
  SuperadminSecurityIpFirewallSyncPermissions1796600000091,
  SuperadminSecurityLoginSecuritySyncPermissions1796600000092,
  SuperadminSecurityMfaSyncPermissions1796600000093,
  SuperadminSecurityOverviewSyncViewPermission1796600000094,
  SuperadminSecurityPasswordPolicySyncPermissions1796600000095,
  SuperadminSecurityThreatsSyncPermissions1796600000096,
  SuperadminSettingsBrandingSyncPermissions1796600000097,
  SuperadminSettingsGeneralSyncPermissions1796600000098,
  SuperadminSettingsLibraryConfigurationSyncPermissions1796600000099,
  SuperadminSubscriptionsOverviewSyncPermissions1796600000100,
  SuperadminSystemAuditLogsSyncPermissions1796600000101,
  SuperadminSystemHealthOverviewSyncPermissions1796600000102,
  SuperadminUsageOverviewSyncPermissions1796600000103,
  SuperadminUsersDirectorySyncPermissions1796600000104,
  SuperadminNotificationCleanupDropUnusedLegacyTables1796600000105,
  SuperadminNotificationFanoutAllowNullableBranchId1796600000106,
  CoreAuthorizationSupportAccessGrantsEnableTicketRecordLeases1796600000107,
  CoreIdentityAddLoginAttemptTenantColumns1796600000108,
  AdminCoreRestoreDroppedIndexes1796600000109,
  AdminCoreAlignPartialUniqueConstraints1796600000110,
  CoreIdempotencyRedactSensitivePayloads1796600000111,
  AdminStaffPayrollAddMakerCheckerAndChecks1796600000120,
  AdminFinanceSecurityDepositsAddCheckConstraints1796600000121,
  AdminFinanceRefundsAddDisbursementColumns1796600000122,
  AdminFinancePaymentsAddLedgerMetadataColumns1796600000123,
  AdminFinanceReferralsAddVoucherMetadataColumns1796600000124,
  AdminFinanceAutoSuspendAddSuspendedSinceAndWarningFlag1796600000125,
  AdminCommunicationNoticesAddSortIndexAndChecks1796600000126,
  AdminAccountingExpensesEnsureCategoryColumns1796600000127,
  AdminCommunicationNoticesAllowNullableBranchAndAuthor1796600000131,
  AdminStaffDirectoryAddUniqueMasterUserIndex1796600000132,
  AdminAccountingExpensesAddPartialUniqueIndexes1796600000133,
  AdminMembersAddStatusChangedAt1796600000134,
  AdminFinancePaymentsAddHistoricalSnapshotColumns1796600000135,
  AdminCoreAddSafeTenantForeignKeys1796600000136,
  AdminFinancePaymentsAddLedgerReceiptRef1796600000137,
  AdminCommunicationNotificationsCreateReadsTable1796600000138,
  AdminCommunicationNoticesAddPinningLifecycleAndReads1796600000139,
  AdminMembersCreateMetadataAndRemindersTables1796600000140,
  CoreIdentityAddUserMfaColumns1796600000141,
  AdminCommunicationWhatsappLogsAddReadStatus1796600000142,
  AdminShiftsManagementPartialUniqueActiveName1796600000143,
  AdminLockersMatrixPartialUniqueActiveCode1796600000144,
  AdminStaffPayrollPartialUniqueActiveMonth1796600000145,
  AdminStaffPartialUniqueActiveEmailUsername1796600000146,
  AdminStaffAttendancePartialUniqueActiveDate1796600000147,
  AdminSecurityPoliciesPartialUniqueActiveLibrary1796600000148,
  SuperadminBillingInvoicesPartialUniqueActiveInvoiceNumber1796600000149,
  AdminProfileSettingsPartialUniqueActiveLibrary1796600000150,
  AdminSeatsManagementPartialUniqueActiveCodeFix1796600000151,
  AdminCommunicationWhatsappTemplatesSeedStarter1796600000152,
  AdminSettingsSupportAddCreatedByColumns1796600000153,
  SuperadminSecurityPoliciesSeedDefaults1796600000154,
  ManagerCoreRestoreDroppedEnumLabels1796600000155,
  ManagerCoreEnsureSubscriptionRevisionColumn1796600000156,
  ManagerMembersAlumniPartialUniqueActiveMember1796600000157,
  ManagerFinanceCollectFeeAddFinesPaidMinor1796600000158,
  ManagerFinanceFinesPaymentsAddPaidInvariantAndJoinTable1796600000159,
  ManagerFinancePaymentPromisesActiveMemberUnique1796600000160,
  ManagerSeatsMatrixAddSocketAvailable1796600000161,
  ManagerAttendanceDailyTurnoverVerifiedAndPartialUnique1796600000162,
  ManagerAccountingDailySettlementPartialUniqueAndColumns1796600000163,
  ManagerAssetsRegisterPartialUniqueAndChecks1796600000164,
  ManagerCoreContractColumnsAndTables1796600000165,
  ManagerCoreListBColumns1796600000166,
  ManagerCoreRemainingSchemaColumns1796600000167,
  ManagerCoreBackfillDepositMode1796600000168,
  CoreIdentityAddLoginAttemptLocation1796600000169,
  AdminMembersPlansAddShiftBindingAndComparePrice1796600000170,
  AdminStaffDirectoryAddPhotoColumns1796600000171,
  AdminSettingsBranchesAddLockerCapacity1796600000172,
  AdminFinancePaymentsAddPartiallyRefundedStatus1796600000173,
  ManagerAttendanceDailyMultiShiftUniqueIndex1796600000174,
  SuperadminIntegrationsAddEncryptedSecretColumns1796600000175,
  CoreIdentityAddMfaRecoveryCodes1796600000176,
  AdminStaffDirectoryAddJoinExitDates1796600000177,
  ManagerFinanceFinesPaymentsAddRevisionColumn1796600000178,
  ManagerAssetsMaintenanceAddRevisionColumn1796600000179,
  SuperadminSubscriptionsOverviewAllowNullMoneyOnEndedTrial1796600000180,
  SuperadminFeaturesOverviewAddCustomPlanAllowed1796600000181,
  AdminStaffDirectoryAddUpiIdColumn1796600000182,
  AdminLockersMatrixAddMonthlyRentMinor1796600000183,
  ManagerFinancePaymentPromisesAddRevisionColumn1796600000184,
  SuperadminSubscriptionsTightenMoneyConstraint1796600000185,
  AdminMembersCouponsAddValidFromColumn1796600000186,
  CoreIdentityAddPasswordHistoryAndChangedAt1796600000187,
  ManagerFinanceFinesPaymentsAddSoftReversalColumns1796600000188,
  AdminMembersEnquiriesWidenPreferredShift1796600000189,
] as const;
