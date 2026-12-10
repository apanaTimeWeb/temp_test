// RESPONSIBILITY: Root aggregator NestJS module for backend-manager.
// FLOW: manager domain aggregator module -> BackendManagerModule -> controllers/providers

import { Module } from '@nestjs/common';

import { ManagerCoreModule } from '@/backend-manager/manager-core/manager-core.module.js';

import { ManagerAccountingModule } from '@/backend-manager/manager-modules/manager-accounting/manager-accounting.module.js';
import { ManagerAssetsModule } from '@/backend-manager/manager-modules/manager-assets/manager-assets.module.js';
import { ManagerAttendanceModule } from '@/backend-manager/manager-modules/manager-attendance/manager-attendance.module.js';
import { ManagerCommunicationModule } from '@/backend-manager/manager-modules/manager-communication/manager-communication.module.js';
import { ManagerDashboardModule } from '@/backend-manager/manager-modules/manager-dashboard/manager-dashboard.module.js';
import { ManagerFinanceModule } from '@/backend-manager/manager-modules/manager-finance/manager-finance.module.js';
import { ManagerMembersModule } from '@/backend-manager/manager-modules/manager-members/manager-members.module.js';
import { ManagerSeatsModule } from '@/backend-manager/manager-modules/manager-seats/manager-seats.module.js';
import { ManagerLockersModule } from '@/backend-manager/manager-modules/manager-lockers/manager-lockers.module.js';
import { ManagerSettingsModule } from '@/backend-manager/manager-modules/manager-settings/manager-settings.module.js';

@Module({
  imports: [ManagerCoreModule, ManagerAccountingModule, ManagerAssetsModule, ManagerAttendanceModule, ManagerCommunicationModule, ManagerDashboardModule, ManagerFinanceModule, ManagerMembersModule, ManagerSeatsModule, ManagerLockersModule, ManagerSettingsModule],
  exports: [ManagerCoreModule, ManagerAccountingModule, ManagerAssetsModule, ManagerAttendanceModule, ManagerCommunicationModule, ManagerDashboardModule, ManagerFinanceModule, ManagerMembersModule, ManagerSeatsModule, ManagerLockersModule, ManagerSettingsModule],
})
export class BackendManagerModule {}
