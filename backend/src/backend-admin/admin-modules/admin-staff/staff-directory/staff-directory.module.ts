// RESPONSIBILITY: Admin module artifact for staff-directory.module.ts.
import { Module } from '@nestjs/common';
import { AdminStaffDirectoryQueryController } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-controllers/admin-staff-directory-query.controller.js';
import { AdminStaffDirectoryCommandController } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-controllers/admin-staff-directory-command.controller.js';
import { AdminStaffDirectoryRepository } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-repositories/admin-staff-directory.repository.js';
import { AdminStaffDirectoryService } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-services/admin-staff-directory.service.js';

@Module({
  controllers: [AdminStaffDirectoryQueryController, AdminStaffDirectoryCommandController],
  providers: [AdminStaffDirectoryRepository, AdminStaffDirectoryService],
  exports: [AdminStaffDirectoryService],
})
export class StaffDirectoryModule {}
