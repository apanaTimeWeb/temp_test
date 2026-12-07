// RESPONSIBILITY: Autonomous NestJS sub-module definition for seats-matrix.
import { Module } from '@nestjs/common';
import {
  AdminSeatsMatrixCommandController,
  AdminSeatsMatrixQueryController,
} from './matrix-controllers/admin-seats-matrix.controller.ts';
import { AdminSeatsMatrixRepository } from './matrix-repositories/admin-seats-matrix.repository.ts';
import { AdminSeatsMatrixService } from './matrix-services/admin-seats-matrix.service.ts';

@Module({
  controllers: [AdminSeatsMatrixQueryController, AdminSeatsMatrixCommandController],
  providers: [AdminSeatsMatrixRepository, AdminSeatsMatrixService],
  exports: [AdminSeatsMatrixService],
})
export class SeatsMatrixModule {}
