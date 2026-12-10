// RESPONSIBILITY: Autonomous sub-module NestJS registration for seats-history (Rule 0A.2).
// FLOW: manager domain aggregator module -> SeatsHistoryModule -> controllers/providers

import { Module } from '@nestjs/common';

import { ManagerSeatsHistoryQueryController } from '@/backend-manager/manager-modules/manager-seats/seats-history/history-controllers/manager-seats-history.controller.js';
import { ManagerSeatsHistoryRepository } from '@/backend-manager/manager-modules/manager-seats/seats-history/history-repositories/manager-seats-history.repository.js';
import { ManagerSeatsHistoryService } from '@/backend-manager/manager-modules/manager-seats/seats-history/history-services/manager-seats-history.service.js';

@Module({
  controllers: [ManagerSeatsHistoryQueryController],
  providers: [ManagerSeatsHistoryRepository, ManagerSeatsHistoryService],
  exports: [ManagerSeatsHistoryService],
})
export class SeatsHistoryModule {}
