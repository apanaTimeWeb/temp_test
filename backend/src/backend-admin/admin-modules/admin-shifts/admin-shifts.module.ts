// RESPONSIBILITY: Pure aggregator NestJS domain module for admin-shifts (Rule 2).
// FLOW: admin domain aggregator module -> AdminShiftsDomainModule -> controllers/providers

import { Module } from '@nestjs/common';

import { ShiftsGapModule } from '@/backend-admin/admin-modules/admin-shifts/shifts-gap/shifts-gap.module.js';
import { ShiftsManagementModule } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/shifts-management.module.js';

@Module({
  imports: [ShiftsManagementModule, ShiftsGapModule],
  exports: [ShiftsManagementModule, ShiftsGapModule],
})
export class AdminShiftsDomainModule {}
