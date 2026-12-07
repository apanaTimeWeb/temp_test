// RESPONSIBILITY: Autonomous sub-module NestJS registration for seats-matrix (Rule 0A.2).
// FLOW: SeatsMatrixModule -> ManagerSeatsModule
import { Module } from '@nestjs/common';
import {
  ManagerSeatsMatrixCommandController,
  ManagerSeatsMatrixQueryController,
} from './matrix-controllers/manager-seats-matrix.controller.ts';
import { ManagerSeatsMatrixRepository } from './matrix-repositories/manager-seats-matrix.repository.ts';
import { ManagerSeatsMatrixService } from './matrix-services/manager-seats-matrix.service.ts';

@Module({
  controllers: [ManagerSeatsMatrixQueryController, ManagerSeatsMatrixCommandController],
  providers: [ManagerSeatsMatrixRepository, ManagerSeatsMatrixService],
  exports: [ManagerSeatsMatrixService],
})
export class SeatsMatrixModule {}
