// RESPONSIBILITY: Autonomous NestJS sub-module definition for lockers-matrix.
import { Module } from '@nestjs/common';
import {
  AdminLockersMatrixCommandController,
  AdminLockersMatrixQueryController,
} from './matrix-controllers/admin-lockers-matrix.controller.ts';
import { AdminLockersMatrixMapper } from './matrix-mappers/admin-lockers-matrix.mapper.ts';
import { AdminLockersMatrixRepository } from './matrix-repositories/admin-lockers-matrix.repository.ts';
import { AdminLockersMatrixService } from './matrix-services/admin-lockers-matrix.service.ts';

@Module({
  controllers: [AdminLockersMatrixQueryController, AdminLockersMatrixCommandController],
  providers: [AdminLockersMatrixMapper, AdminLockersMatrixRepository, AdminLockersMatrixService],
  exports: [AdminLockersMatrixService],
})
export class LockersMatrixModule {}
