// RESPONSIBILITY: Autonomous NestJS sub-module definition for shifts-management.
// FLOW: admin domain aggregator module -> ShiftsManagementModule -> controllers/providers

import { Module } from '@nestjs/common';

import { AdminShiftsManagementCommandController } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-controllers/admin-shifts-management-command.controller.js';
import { AdminShiftsManagementQueryController } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-controllers/admin-shifts-management-query.controller.js';
import { AdminShiftsManagementMapper } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-mappers/admin-shifts-management.mapper.js';
import { AdminShiftsManagementReadRepository } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-repositories/admin-shifts-management-read.repository.js';
import { AdminShiftsManagementWriteRepository } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-repositories/admin-shifts-management-write.repository.js';
import { AdminShiftsManagementService } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-services/admin-shifts-management.service.js';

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
