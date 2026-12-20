// RESPONSIBILITY: NestJS module wiring for staff-directory: registers controllers, service, and concern-split repositories.
// FLOW: AdminStaffDomainModule -> StaffDirectoryModule -> controllers/providers

import { Module } from '@nestjs/common';

import { AdminStaffDirectoryQueryController } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-controllers/admin-staff-directory-query.controller.js';
import { AdminStaffDirectoryCommandController } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-controllers/admin-staff-directory-command.controller.js';
import { AdminStaffDirectoryIdentityRepository } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-repositories/admin-staff-directory-identity.repository.js';
import { AdminStaffDirectoryReadRepository } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-repositories/admin-staff-directory-read.repository.js';
import { AdminStaffDirectoryWriteRepository } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-repositories/admin-staff-directory-write.repository.js';
import { AdminStaffDirectoryService } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-services/admin-staff-directory.service.js';

@Module({
  controllers: [AdminStaffDirectoryQueryController, AdminStaffDirectoryCommandController],
  providers: [
    AdminStaffDirectoryReadRepository,
    AdminStaffDirectoryWriteRepository,
    AdminStaffDirectoryIdentityRepository,
    AdminStaffDirectoryService,
  ],
  exports: [AdminStaffDirectoryService],
})
export class StaffDirectoryModule {}
