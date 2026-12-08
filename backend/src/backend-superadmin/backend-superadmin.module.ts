// RESPONSIBILITY: Aggregator module for all non-dynamic superadmin domain modules.
import { Module } from '@nestjs/common';
import { SuperadminAccountingModule } from '@/backend-superadmin/superadmin-modules/superadmin-accounting/superadmin-accounting.module.js';
import { SuperadminAnalyticsModule } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/superadmin-analytics.module.js';
import { SuperadminApiAccessModule } from '@/backend-superadmin/superadmin-modules/superadmin-api-access/superadmin-api-access.module.js';
import { SuperadminApiRateLimitsModule } from '@/backend-superadmin/superadmin-modules/superadmin-api-rate-limits/superadmin-api-rate-limits.module.js';
import { SuperadminBackupModule } from '@/backend-superadmin/superadmin-modules/superadmin-backup/superadmin-backup.module.js';
import { SuperadminBillingModule } from '@/backend-superadmin/superadmin-modules/superadmin-billing/superadmin-billing.module.js';
import { SuperadminBranchesModule } from '@/backend-superadmin/superadmin-modules/superadmin-branches/superadmin-branches.module.js';
import { SuperadminCommunicationModule } from '@/backend-superadmin/superadmin-modules/superadmin-communication/superadmin-communication.module.js';
import { SuperadminDashboardModule } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/superadmin-dashboard.module.js';
import { SuperadminDataArchivalModule } from '@/backend-superadmin/superadmin-modules/superadmin-data-archival/superadmin-data-archival.module.js';
import { SuperadminDataResilienceModule } from '@/backend-superadmin/superadmin-modules/superadmin-data-resilience/superadmin-data-resilience.module.js';
import { SuperadminExportModule } from '@/backend-superadmin/superadmin-modules/superadmin-export/superadmin-export.module.js';
import { SuperadminFeaturesModule } from '@/backend-superadmin/superadmin-modules/superadmin-features/superadmin-features.module.js';
import { SuperadminImportModule } from '@/backend-superadmin/superadmin-modules/superadmin-import/superadmin-import.module.js';
import { SuperadminIntegrationEntitlementsModule } from '@/backend-superadmin/superadmin-modules/superadmin-integration-entitlements/superadmin-integration-entitlements.module.js';
import { SuperadminIntegrationsModule } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/superadmin-integrations.module.js';
import { SuperadminMessagingWalletsModule } from '@/backend-superadmin/superadmin-modules/superadmin-messaging-wallets/superadmin-messaging-wallets.module.js';
import { SuperadminNotificationsModule } from '@/backend-superadmin/superadmin-modules/superadmin-notifications/superadmin-notifications.module.js';
import { SuperadminRestoreModule } from '@/backend-superadmin/superadmin-modules/superadmin-restore/superadmin-restore.module.js';
import { SuperadminSecurityModule } from '@/backend-superadmin/superadmin-modules/superadmin-security/superadmin-security.module.js';
import { SuperadminSettingsModule } from '@/backend-superadmin/superadmin-modules/superadmin-settings/superadmin-settings.module.js';
import { SuperadminSubscriptionsModule } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/superadmin-subscriptions.module.js';
import { SuperadminSupportModule } from '@/backend-superadmin/superadmin-modules/superadmin-support/superadmin-support.module.js';
import { SuperadminSystemModule } from '@/backend-superadmin/superadmin-modules/superadmin-system/superadmin-system.module.js';
import { SuperadminUsageModule } from '@/backend-superadmin/superadmin-modules/superadmin-usage/superadmin-usage.module.js';
import { SuperadminUsersModule } from '@/backend-superadmin/superadmin-modules/superadmin-users/superadmin-users.module.js';
import { SuperadminWebhookDeliveriesModule } from '@/backend-superadmin/superadmin-modules/superadmin-webhook-deliveries/superadmin-webhook-deliveries.module.js';
import { SuperadminWebhooksModule } from '@/backend-superadmin/superadmin-modules/superadmin-webhooks/superadmin-webhooks.module.js';
import { LibrariesOnboardingSetupModule } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/libraries-onboarding-setup.module.js';
import { LibrariesProfileConfigurationModule } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/libraries-profile-configuration.module.js';

@Module({
  imports: [
    SuperadminAccountingModule,
    SuperadminAnalyticsModule,
    SuperadminApiAccessModule,
    SuperadminApiRateLimitsModule,
    SuperadminBackupModule,
    SuperadminBillingModule,
    SuperadminBranchesModule,
    SuperadminCommunicationModule,
    SuperadminDashboardModule,
    SuperadminDataArchivalModule,
    SuperadminDataResilienceModule,
    SuperadminExportModule,
    SuperadminFeaturesModule,
    SuperadminImportModule,
    SuperadminIntegrationEntitlementsModule,
    SuperadminIntegrationsModule,
    SuperadminMessagingWalletsModule,
    SuperadminNotificationsModule,
    SuperadminRestoreModule,
    SuperadminSecurityModule,
    SuperadminSettingsModule,
    SuperadminSubscriptionsModule,
    SuperadminSupportModule,
    SuperadminSystemModule,
    SuperadminUsageModule,
    SuperadminUsersModule,
    SuperadminWebhookDeliveriesModule,
    SuperadminWebhooksModule,
    LibrariesOnboardingSetupModule,
    LibrariesProfileConfigurationModule,
  ],
  exports: [
    SuperadminAccountingModule,
    SuperadminAnalyticsModule,
    SuperadminApiAccessModule,
    SuperadminApiRateLimitsModule,
    SuperadminBackupModule,
    SuperadminBillingModule,
    SuperadminBranchesModule,
    SuperadminCommunicationModule,
    SuperadminDashboardModule,
    SuperadminDataArchivalModule,
    SuperadminDataResilienceModule,
    SuperadminExportModule,
    SuperadminFeaturesModule,
    SuperadminImportModule,
    SuperadminIntegrationEntitlementsModule,
    SuperadminIntegrationsModule,
    SuperadminMessagingWalletsModule,
    SuperadminNotificationsModule,
    SuperadminRestoreModule,
    SuperadminSecurityModule,
    SuperadminSettingsModule,
    SuperadminSubscriptionsModule,
    SuperadminSupportModule,
    SuperadminSystemModule,
    SuperadminUsageModule,
    SuperadminUsersModule,
    SuperadminWebhookDeliveriesModule,
    SuperadminWebhooksModule,
    LibrariesOnboardingSetupModule,
    LibrariesProfileConfigurationModule,
  ],
})
export class BackendSuperadminModule {}
