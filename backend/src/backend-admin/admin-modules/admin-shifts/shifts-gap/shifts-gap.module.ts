// RESPONSIBILITY: Autonomous NestJS sub-module definition for shifts-gap.
import { Module } from '@nestjs/common';
import { AdminShiftsGapQueryController } from './gap-controllers/admin-shifts-gap-query.controller.ts';
import { AdminShiftsGapReadRepository } from './gap-repositories/admin-shifts-gap-read.repository.ts';
import { AdminShiftsGapService } from './gap-services/admin-shifts-gap.service.ts';

@Module({
  controllers: [AdminShiftsGapQueryController],
  providers: [AdminShiftsGapReadRepository, AdminShiftsGapService],
  exports: [AdminShiftsGapService],
})
export class ShiftsGapModule {}
