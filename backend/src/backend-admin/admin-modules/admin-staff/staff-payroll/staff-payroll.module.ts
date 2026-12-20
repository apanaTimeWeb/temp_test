// RESPONSIBILITY: NestJS module wiring for staff-payroll: registers controllers, service, and concern-split repositories.
// FLOW: AdminStaffDomainModule -> StaffPayrollModule -> controllers/providers

import { Module } from '@nestjs/common';

import { AdminStaffPayrollQueryController } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-controllers/admin-staff-payroll-query.controller.js';
import { AdminStaffPayrollCommandController } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-controllers/admin-staff-payroll-command.controller.js';
import { AdminStaffPayrollReadRepository } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-repositories/admin-staff-payroll-read.repository.js';
import { AdminStaffPayrollWriteRepository } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-repositories/admin-staff-payroll-write.repository.js';
import { AdminStaffPayrollService } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-services/admin-staff-payroll.service.js';

@Module({
  controllers: [AdminStaffPayrollQueryController, AdminStaffPayrollCommandController],
  providers: [AdminStaffPayrollReadRepository, AdminStaffPayrollWriteRepository, AdminStaffPayrollService],
  exports: [AdminStaffPayrollService],
})
export class StaffPayrollModule {}
