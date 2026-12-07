// RESPONSIBILITY: Autonomous NestJS sub-module definition for shifts-management.
import { Module } from '@nestjs/common';
import { AdminShiftsManagementCommandController } from './management-controllers/admin-shifts-management-command.controller.ts';
import { AdminShiftsManagementQueryController } from './management-controllers/admin-shifts-management-query.controller.ts';
import { AdminShiftsManagementMapper } from './management-mappers/admin-shifts-management.mapper.ts';
import { AdminShiftsManagementReadRepository } from './management-repositories/admin-shifts-management-read.repository.ts';
import { AdminShiftsManagementWriteRepository } from './management-repositories/admin-shifts-management-write.repository.ts';
import { AdminShiftsManagementService } from './management-services/admin-shifts-management.service.ts';

@Module({
  controllers: [AdminShiftsManagementQueryController, AdminShiftsManagementCommandController],
  providers: [
    AdminShiftsManagementMapper,
    AdminShiftsManagementReadRepository,
    AdminShiftsManagementWriteRepository,
    AdminShiftsManagementService,
  ],
  exports: [AdminShiftsManagementService],
})
export class ShiftsManagementModule {}
