// RESPONSIBILITY: Autonomous NestJS sub-module definition for lockers-matrix.
// FLOW: admin domain aggregator module -> LockersMatrixModule -> controllers/providers

import { Module } from '@nestjs/common';

import { AdminLockersMatrixQueryController } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-controllers/admin-lockers-matrix-query.controller.js';
import { AdminLockersMatrixCommandController } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-controllers/admin-lockers-matrix-command.controller.js';
import { AdminLockersMatrixMapper } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-mappers/admin-lockers-matrix.mapper.js';
import { AdminLockersMatrixRepository } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-repositories/admin-lockers-matrix.repository.js';
import { AdminLockersMatrixBulkWriteRepository } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-repositories/admin-lockers-matrix-bulk-write.repository.js';
import { AdminLockersMatrixService } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-services/admin-lockers-matrix.service.js';

@Module({
  controllers: [AdminLockersMatrixQueryController, AdminLockersMatrixCommandController],
  providers: [
    AdminLockersMatrixMapper,
    AdminLockersMatrixRepository,
    AdminLockersMatrixBulkWriteRepository,
    AdminLockersMatrixService,
  ],
  exports: [AdminLockersMatrixService],
})
export class LockersMatrixModule {}
