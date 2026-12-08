// RESPONSIBILITY: Pure aggregator NestJS domain module for admin-lockers (Rule 2).
import { Module } from '@nestjs/common';
import { LockersMatrixModule } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/lockers-matrix.module.js';

@Module({
  imports: [LockersMatrixModule],
  exports: [LockersMatrixModule],
})
export class AdminLockersDomainModule {}
