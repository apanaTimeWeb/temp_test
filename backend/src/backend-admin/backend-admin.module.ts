import { Module } from '@nestjs/common';
import { AdminAccountingDomainModule } from './admin-modules/admin-accounting/admin-accounting.module.ts';
import { AdminAssetsDomainModule } from './admin-modules/admin-assets/admin-assets.module.ts';
import { AdminCommunicationDomainModule } from './admin-modules/admin-communication/admin-communication.module.ts';
import { AdminDashboardDomainModule } from './admin-modules/admin-dashboard/admin-dashboard.module.ts';
import { AdminFinanceDomainModule } from './admin-modules/admin-finance/admin-finance.module.ts';
import { AdminLockersDomainModule } from './admin-modules/admin-lockers/admin-lockers.module.ts';
import { AdminMembersDomainModule } from './admin-modules/admin-members/admin-members.module.ts';
import { AdminSeatsDomainModule } from './admin-modules/admin-seats/admin-seats.module.ts';
import { AdminSettingsDomainModule } from './admin-modules/admin-settings/admin-settings.module.ts';
import { AdminShiftsDomainModule } from './admin-modules/admin-shifts/admin-shifts.module.ts';
import { AdminStaffDomainModule } from './admin-modules/admin-staff/admin-staff.module.ts';

@Module({
  imports: [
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
