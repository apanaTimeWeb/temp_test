// RESPONSIBILITY: Root aggregator NestJS module for backend-manager.
// FLOW: BackendManagerModule -> AppModule
import { Module } from '@nestjs/common';
import { ManagerCoreModule } from './manager-core/manager-core.module.ts';
import { ManagerAccountingModule } from './manager-modules/manager-accounting/manager-accounting.module.ts';
import { ManagerAssetsModule } from './manager-modules/manager-assets/manager-assets.module.ts';
import { ManagerAttendanceModule } from './manager-modules/manager-attendance/manager-attendance.module.ts';
import { ManagerCommunicationModule } from './manager-modules/manager-communication/manager-communication.module.ts';
import { ManagerDashboardModule } from './manager-modules/manager-dashboard/manager-dashboard.module.ts';
import { ManagerFinanceModule } from './manager-modules/manager-finance/manager-finance.module.ts';
import { ManagerMembersModule } from './manager-modules/manager-members/manager-members.module.ts';
import { ManagerSeatsModule } from './manager-modules/manager-seats/manager-seats.module.ts';
import { ManagerLockersModule } from './manager-modules/manager-lockers/manager-lockers.module.ts';
import { ManagerSettingsModule } from './manager-modules/manager-settings/manager-settings.module.ts';

@Module({
  imports: [ManagerCoreModule, ManagerAccountingModule, ManagerAssetsModule, ManagerAttendanceModule, ManagerCommunicationModule, ManagerDashboardModule, ManagerFinanceModule, ManagerMembersModule, ManagerSeatsModule, ManagerLockersModule, ManagerSettingsModule],
  exports: [ManagerCoreModule, ManagerAccountingModule, ManagerAssetsModule, ManagerAttendanceModule, ManagerCommunicationModule, ManagerDashboardModule, ManagerFinanceModule, ManagerMembersModule, ManagerSeatsModule, ManagerLockersModule, ManagerSettingsModule],
})
export class BackendManagerModule {}
