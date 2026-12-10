// RESPONSIBILITY: Admin module artifact for staff-payroll.module.ts.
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
