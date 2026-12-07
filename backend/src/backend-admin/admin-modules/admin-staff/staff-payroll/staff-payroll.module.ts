import { Module } from '@nestjs/common';
import {
  AdminStaffPayrollCommandController,
  AdminStaffPayrollQueryController,
} from './payroll-controllers/admin-staff-payroll.controller.ts';
import { AdminStaffPayrollRepository } from './payroll-repositories/admin-staff-payroll.repository.ts';
import { AdminStaffPayrollService } from './payroll-services/admin-staff-payroll.service.ts';

@Module({
  controllers: [AdminStaffPayrollQueryController, AdminStaffPayrollCommandController],
  providers: [AdminStaffPayrollRepository, AdminStaffPayrollService],
  exports: [AdminStaffPayrollService],
})
export class StaffPayrollModule {}
