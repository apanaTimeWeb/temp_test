// RESPONSIBILITY: Pure aggregator NestJS domain module for admin-seats (Rule 2).
import { Module } from '@nestjs/common';
import { SeatsManagementModule } from './seats-management/seats-management.module.ts';
import { SeatsMatrixModule } from './seats-matrix/seats-matrix.module.ts';

@Module({
  imports: [SeatsManagementModule, SeatsMatrixModule],
  exports: [SeatsManagementModule, SeatsMatrixModule],
})
export class AdminSeatsDomainModule {}
