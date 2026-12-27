// RESPONSIBILITY: Autonomous NestJS sub-module definition for seats-matrix.
// FLOW: admin domain aggregator module -> SeatsMatrixModule -> controllers/providers

import { Module } from '@nestjs/common';

import { AdminSeatsMatrixQueryController } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-controllers/admin-seats-matrix-query.controller.js';
import { AdminSeatsMatrixCommandController } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-controllers/admin-seats-matrix-command.controller.js';
import { AdminSeatsMatrixRepository } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-repositories/admin-seats-matrix.repository.js';
import { AdminSeatsMatrixBulkWriteRepository } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-repositories/admin-seats-matrix-bulk-write.repository.js';
import { AdminSeatsMatrixService } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-services/admin-seats-matrix.service.js';

@Module({
  controllers: [AdminSeatsMatrixQueryController, AdminSeatsMatrixCommandController],
  providers: [AdminSeatsMatrixRepository, AdminSeatsMatrixBulkWriteRepository, AdminSeatsMatrixService],
  exports: [AdminSeatsMatrixService],
})
export class SeatsMatrixModule {}
