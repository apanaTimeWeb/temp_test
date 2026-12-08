// RESPONSIBILITY: Pure aggregator NestJS domain module for admin-seats (Rule 2).
import { Module } from '@nestjs/common';
import { SeatsManagementModule } from '@/backend-admin/admin-modules/admin-seats/seats-management/seats-management.module.js';
import { SeatsMatrixModule } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/seats-matrix.module.js';

@Module({
  imports: [SeatsManagementModule, SeatsMatrixModule],
  exports: [SeatsManagementModule, SeatsMatrixModule],
})
export class AdminSeatsDomainModule {}
