// RESPONSIBILITY: Pure aggregator NestJS domain module for admin-lockers (Rule 2).
import { Module } from '@nestjs/common';
import { LockersMatrixModule } from './lockers-matrix/lockers-matrix.module.ts';

@Module({
  imports: [LockersMatrixModule],
  exports: [LockersMatrixModule],
})
export class AdminLockersDomainModule {}
