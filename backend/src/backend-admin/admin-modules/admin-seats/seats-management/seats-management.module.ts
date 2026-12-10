// RESPONSIBILITY: Autonomous NestJS sub-module definition for seats-management.
// FLOW: admin domain aggregator module -> SeatsManagementModule -> controllers/providers

import { Module } from '@nestjs/common';

import { AdminSeatsManagementCommandController } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-controllers/admin-seats-management-command.controller.js';
import { AdminSeatsManagementQueryController } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-controllers/admin-seats-management-query.controller.js';
import { AdminSeatsManagementMapper } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-mappers/admin-seats-management.mapper.js';
import { AdminSeatsManagementReadRepository } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-repositories/admin-seats-management-read.repository.js';
import { AdminSeatsManagementWriteRepository } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-repositories/admin-seats-management-write.repository.js';
import { AdminSeatsManagementService } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-services/admin-seats-management.service.js';

@Module({
  controllers: [AdminSeatsManagementQueryController, AdminSeatsManagementCommandController],
  providers: [
    AdminSeatsManagementMapper,
    AdminSeatsManagementReadRepository,
    AdminSeatsManagementWriteRepository,
    AdminSeatsManagementService,
  ],
  exports: [AdminSeatsManagementService],
})
export class SeatsManagementModule {}
