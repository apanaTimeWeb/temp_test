// RESPONSIBILITY: Pure aggregator NestJS domain module for admin-shifts (Rule 2).
import { Module } from '@nestjs/common';
import { ShiftsGapModule } from './shifts-gap/shifts-gap.module.ts';
import { ShiftsManagementModule } from './shifts-management/shifts-management.module.ts';

@Module({
  imports: [ShiftsManagementModule, ShiftsGapModule],
  exports: [ShiftsManagementModule, ShiftsGapModule],
})
export class AdminShiftsDomainModule {}
