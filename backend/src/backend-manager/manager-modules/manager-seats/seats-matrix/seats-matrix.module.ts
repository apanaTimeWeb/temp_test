// RESPONSIBILITY: Autonomous sub-module NestJS registration for seats-matrix (Rule 0A.2).
// FLOW: manager domain aggregator module -> SeatsMatrixModule -> controllers/providers

import { Module } from '@nestjs/common';

import { ManagerSeatsMatrixQueryController } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-controllers/manager-seats-matrix-query.controller.js';
import { ManagerSeatsMatrixCommandController } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-controllers/manager-seats-matrix-command.controller.js';
import { ManagerSeatsMatrixRepository } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-repositories/manager-seats-matrix.repository.js';
import { ManagerSeatsMatrixService } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-services/manager-seats-matrix.service.js';

@Module({
  controllers: [ManagerSeatsMatrixQueryController, ManagerSeatsMatrixCommandController],
  providers: [ManagerSeatsMatrixRepository, ManagerSeatsMatrixService],
  exports: [ManagerSeatsMatrixService],
})
export class SeatsMatrixModule {}
