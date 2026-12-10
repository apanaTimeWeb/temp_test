// RESPONSIBILITY: NestJS module wiring for backend-admin.module.ts: registers its controllers, services, repositories and mappers.
// FLOW: admin domain aggregator module -> BackendAdminModule -> controllers/providers

import { Module } from '@nestjs/common';

import { AdminCoreModule } from '@/backend-admin/admin-core/admin-core.module.js';

import { AdminAccountingDomainModule } from '@/backend-admin/admin-modules/admin-accounting/admin-accounting.module.js';
import { AdminAssetsDomainModule } from '@/backend-admin/admin-modules/admin-assets/admin-assets.module.js';
import { AdminCommunicationDomainModule } from '@/backend-admin/admin-modules/admin-communication/admin-communication.module.js';
import { AdminDashboardDomainModule } from '@/backend-admin/admin-modules/admin-dashboard/admin-dashboard.module.js';
import { AdminFinanceDomainModule } from '@/backend-admin/admin-modules/admin-finance/admin-finance.module.js';
import { AdminLockersDomainModule } from '@/backend-admin/admin-modules/admin-lockers/admin-lockers.module.js';
import { AdminMembersDomainModule } from '@/backend-admin/admin-modules/admin-members/admin-members.module.js';
import { AdminSeatsDomainModule } from '@/backend-admin/admin-modules/admin-seats/admin-seats.module.js';
import { AdminSettingsDomainModule } from '@/backend-admin/admin-modules/admin-settings/admin-settings.module.js';
import { AdminShiftsDomainModule } from '@/backend-admin/admin-modules/admin-shifts/admin-shifts.module.js';
import { AdminStaffDomainModule } from '@/backend-admin/admin-modules/admin-staff/admin-staff.module.js';

@Module({
  imports: [
    AdminCoreModule,
    AdminSettingsDomainModule,
    AdminShiftsDomainModule,
    AdminSeatsDomainModule,
    AdminLockersDomainModule,
    AdminMembersDomainModule,
    AdminFinanceDomainModule,
    AdminAccountingDomainModule,
    AdminAssetsDomainModule,
    AdminStaffDomainModule,
    AdminCommunicationDomainModule,
    AdminDashboardDomainModule,
  ],
  exports: [
    AdminCoreModule,
    AdminSettingsDomainModule,
    AdminShiftsDomainModule,
    AdminSeatsDomainModule,
    AdminLockersDomainModule,
    AdminMembersDomainModule,
    AdminFinanceDomainModule,
    AdminAccountingDomainModule,
    AdminAssetsDomainModule,
    AdminStaffDomainModule,
    AdminCommunicationDomainModule,
    AdminDashboardDomainModule,
  ],
})
export class BackendAdminModule {}
