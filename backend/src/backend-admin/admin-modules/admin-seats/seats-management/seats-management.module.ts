// RESPONSIBILITY: Autonomous NestJS sub-module definition for seats-management.
import { Module } from '@nestjs/common';
import { AdminSeatsManagementCommandController } from './management-controllers/admin-seats-management-command.controller.ts';
import { AdminSeatsManagementQueryController } from './management-controllers/admin-seats-management-query.controller.ts';
import { AdminSeatsManagementMapper } from './management-mappers/admin-seats-management.mapper.ts';
import { AdminSeatsManagementReadRepository } from './management-repositories/admin-seats-management-read.repository.ts';
import { AdminSeatsManagementWriteRepository } from './management-repositories/admin-seats-management-write.repository.ts';
import { AdminSeatsManagementService } from './management-services/admin-seats-management.service.ts';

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
