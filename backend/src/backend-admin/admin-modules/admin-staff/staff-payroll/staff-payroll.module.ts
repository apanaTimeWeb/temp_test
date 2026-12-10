// RESPONSIBILITY: NestJS module wiring for staff-payroll: registers its controllers, services, repositories and mappers.
// FLOW: admin domain aggregator module -> StaffPayrollModule -> controllers/providers

import { Module } from '@nestjs/common';

import { AdminStaffPayrollQueryController } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-controllers/admin-staff-payroll-query.controller.js';
import { AdminStaffPayrollCommandController } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-controllers/admin-staff-payroll-command.controller.js';
import { AdminStaffPayrollRepository } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-repositories/admin-staff-payroll.repository.js';
import { AdminStaffPayrollService } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-services/admin-staff-payroll.service.js';

@Module({
  controllers: [AdminStaffPayrollQueryController, AdminStaffPayrollCommandController],
  providers: [AdminStaffPayrollRepository, AdminStaffPayrollService],
  exports: [AdminStaffPayrollService],
})
export class StaffPayrollModule {}
