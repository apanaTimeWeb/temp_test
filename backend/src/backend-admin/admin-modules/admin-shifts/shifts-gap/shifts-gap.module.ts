// RESPONSIBILITY: Autonomous NestJS sub-module definition for shifts-gap.
// FLOW: admin domain aggregator module -> ShiftsGapModule -> controllers/providers

import { Module } from '@nestjs/common';

import { AdminShiftsGapQueryController } from '@/backend-admin/admin-modules/admin-shifts/shifts-gap/gap-controllers/admin-shifts-gap-query.controller.js';
import { AdminShiftsGapMapper } from '@/backend-admin/admin-modules/admin-shifts/shifts-gap/gap-mappers/admin-shifts-gap.mapper.js';
import { AdminShiftsGapReadRepository } from '@/backend-admin/admin-modules/admin-shifts/shifts-gap/gap-repositories/admin-shifts-gap-read.repository.js';
import { AdminShiftsGapService } from '@/backend-admin/admin-modules/admin-shifts/shifts-gap/gap-services/admin-shifts-gap.service.js';

@Module({
  controllers: [AdminShiftsGapQueryController],
  providers: [AdminShiftsGapMapper, AdminShiftsGapReadRepository, AdminShiftsGapService],
  exports: [AdminShiftsGapService],
})
export class ShiftsGapModule {}
