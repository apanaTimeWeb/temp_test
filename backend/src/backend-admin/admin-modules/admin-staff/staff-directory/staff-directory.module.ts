import { Module } from '@nestjs/common';
import {
  AdminStaffDirectoryCommandController,
  AdminStaffDirectoryQueryController,
} from './directory-controllers/admin-staff-directory.controller.ts';
import { AdminStaffDirectoryRepository } from './directory-repositories/admin-staff-directory.repository.ts';
import { AdminStaffDirectoryService } from './directory-services/admin-staff-directory.service.ts';

@Module({
  controllers: [AdminStaffDirectoryQueryController, AdminStaffDirectoryCommandController],
  providers: [AdminStaffDirectoryRepository, AdminStaffDirectoryService],
  exports: [AdminStaffDirectoryService],
})
export class StaffDirectoryModule {}
