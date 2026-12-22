// RESPONSIBILITY: Root aggregator NestJS module for backend-manager.
// FLOW: manager domain aggregator module -> BackendManagerModule -> controllers/providers

import { Module, type DynamicModule } from '@nestjs/common';

import { ManagerCoreModule } from '@/backend-manager/manager-core/manager-core.module.js';
import type { ManagerIdempotencyLeasePort } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import type { ManagerSystemStatusProbePort } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-services/manager-settings-help-support.service.js';

import { ManagerAccountingModule } from '@/backend-manager/manager-modules/manager-accounting/manager-accounting.module.js';
import { ManagerAssetsModule } from '@/backend-manager/manager-modules/manager-assets/manager-assets.module.js';
import { ManagerAttendanceModule } from '@/backend-manager/manager-modules/manager-attendance/manager-attendance.module.js';
import { ManagerCommunicationModule } from '@/backend-manager/manager-modules/manager-communication/manager-communication.module.js';
import { ManagerDashboardModule } from '@/backend-manager/manager-modules/manager-dashboard/manager-dashboard.module.js';
import { ManagerFinanceModule } from '@/backend-manager/manager-modules/manager-finance/manager-finance.module.js';
import { ManagerLockersModule } from '@/backend-manager/manager-modules/manager-lockers/manager-lockers.module.js';
import { ManagerMembersModule } from '@/backend-manager/manager-modules/manager-members/manager-members.module.js';
import { ManagerNavigationModule } from '@/backend-manager/manager-modules/manager-navigation/manager-navigation.module.js';
import { ManagerSeatsModule } from '@/backend-manager/manager-modules/manager-seats/manager-seats.module.js';
import { ManagerSettingsModule } from '@/backend-manager/manager-modules/manager-settings/manager-settings.module.js';

const DOMAIN_MODULES = [
  ManagerAccountingModule,
  ManagerAssetsModule,
  ManagerAttendanceModule,
  ManagerCommunicationModule,
  ManagerDashboardModule,
  ManagerFinanceModule,
  ManagerMembersModule,
  ManagerNavigationModule,
  ManagerSeatsModule,
  ManagerLockersModule,
  ManagerSettingsModule,
];

@Module({
  imports: [ManagerCoreModule, ...DOMAIN_MODULES],
  exports: [ManagerCoreModule, ...DOMAIN_MODULES],
})
export class BackendManagerModule {
  static register(
    redisLease?: ManagerIdempotencyLeasePort,
    systemStatusProbe?: ManagerSystemStatusProbePort,
  ): DynamicModule {
    const core = ManagerCoreModule.register(redisLease, systemStatusProbe);
    return {
      module: BackendManagerModule,
      imports: [core, ...DOMAIN_MODULES],
      exports: [core, ...DOMAIN_MODULES],
    };
  }
}
