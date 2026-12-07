// RESPONSIBILITY: Autonomous sub-module NestJS registration for seats-history (Rule 0A.2).
// FLOW: SeatsHistoryModule -> ManagerSeatsModule
import { Module } from '@nestjs/common';
import { ManagerSeatsHistoryQueryController } from './history-controllers/manager-seats-history.controller.ts';
import { ManagerSeatsHistoryRepository } from './history-repositories/manager-seats-history.repository.ts';
import { ManagerSeatsHistoryService } from './history-services/manager-seats-history.service.ts';

@Module({
  controllers: [ManagerSeatsHistoryQueryController],
  providers: [ManagerSeatsHistoryRepository, ManagerSeatsHistoryService],
  exports: [ManagerSeatsHistoryService],
})
export class SeatsHistoryModule {}
