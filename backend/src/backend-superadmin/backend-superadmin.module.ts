// RESPONSIBILITY: Aggregator module for all non-dynamic superadmin domain modules.
// FLOW: superadmin domain aggregator module -> BackendSuperadminModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminAnalyticsModule } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/superadmin-analytics.module.js';
import { SuperadminBillingModule } from '@/backend-superadmin/superadmin-modules/superadmin-billing/superadmin-billing.module.js';
import { SuperadminBranchesModule } from '@/backend-superadmin/superadmin-modules/superadmin-branches/superadmin-branches.module.js';
import { SuperadminCommunicationModule } from '@/backend-superadmin/superadmin-modules/superadmin-communication/superadmin-communication.module.js';
import { SuperadminDashboardModule } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/superadmin-dashboard.module.js';
import { SuperadminDataModule } from '@/backend-superadmin/superadmin-modules/superadmin-data/superadmin-data.module.js';
import { SuperadminFeaturesModule } from '@/backend-superadmin/superadmin-modules/superadmin-features/superadmin-features.module.js';
import { SuperadminIntegrationsModule } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/superadmin-integrations.module.js';
import { SuperadminNavigationModule } from '@/backend-superadmin/superadmin-modules/superadmin-navigation/superadmin-navigation.module.js';
import { SuperadminPlansModule } from '@/backend-superadmin/superadmin-modules/superadmin-plans/superadmin-plans.module.js';
import { SuperadminSecurityModule } from '@/backend-superadmin/superadmin-modules/superadmin-security/superadmin-security.module.js';
import { SuperadminSettingsModule } from '@/backend-superadmin/superadmin-modules/superadmin-settings/superadmin-settings.module.js';
import { SuperadminSubscriptionsModule } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/superadmin-subscriptions.module.js';
import { SuperadminSupportModule } from '@/backend-superadmin/superadmin-modules/superadmin-support/superadmin-support.module.js';
import { SuperadminSystemModule } from '@/backend-superadmin/superadmin-modules/superadmin-system/superadmin-system.module.js';
import { SuperadminUsageModule } from '@/backend-superadmin/superadmin-modules/superadmin-usage/superadmin-usage.module.js';
import { SuperadminUsersModule } from '@/backend-superadmin/superadmin-modules/superadmin-users/superadmin-users.module.js';
import { LibrariesOnboardingSetupModule } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/libraries-onboarding-setup.module.js';
import { LibrariesProfileConfigurationModule } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/libraries-profile-configuration.module.js';

const SUPERADMIN_DOMAIN_MODULES = [
  SuperadminAnalyticsModule,
  SuperadminBillingModule,
  SuperadminBranchesModule,
  SuperadminCommunicationModule,
  SuperadminDashboardModule,
  SuperadminDataModule,
  SuperadminFeaturesModule,
  SuperadminIntegrationsModule,
  SuperadminNavigationModule,
  SuperadminPlansModule,
  SuperadminSecurityModule,
  SuperadminSettingsModule,
  SuperadminSubscriptionsModule,
  SuperadminSupportModule,
  SuperadminSystemModule,
  SuperadminUsageModule,
  SuperadminUsersModule,
  LibrariesOnboardingSetupModule,
  LibrariesProfileConfigurationModule,
] as const;

@Module({
  imports: [...SUPERADMIN_DOMAIN_MODULES],
  exports: [...SUPERADMIN_DOMAIN_MODULES],
})
export class BackendSuperadminModule {}
