import { Module } from '@nestjs/common';
import {
  AdminStaffDirectoryCommandController,
  AdminStaffDirectoryQueryController,
} from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-controllers/admin-staff-directory.controller.js';
import { AdminStaffDirectoryRepository } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-repositories/admin-staff-directory.repository.js';
import { AdminStaffDirectoryService } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-services/admin-staff-directory.service.js';

@Module({
  controllers: [AdminStaffDirectoryQueryController, AdminStaffDirectoryCommandController],
  providers: [AdminStaffDirectoryRepository, AdminStaffDirectoryService],
  exports: [AdminStaffDirectoryService],
})
export class StaffDirectoryModule {}
