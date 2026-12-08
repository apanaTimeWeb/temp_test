// RESPONSIBILITY: Parameterized SQL repository for monthly staff payroll generation, slips & disbursal.
// FLOW: Service -> Repository -> TenantDB
import { Injectable } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import type { AdminStaffPayrollDomain } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-domain/admin-staff-payroll.domain.js';
import {
  AdminStaffPayrollConflictException,
  AdminStaffPayrollNotFoundException,
  AdminStaffPayrollValidationException,
} from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-exceptions/admin-staff-payroll.exceptions.js';
import { type AdminStaffPayrollSqlRow, mapAdminPayrollRowToDomain } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-mappers/admin-staff-payroll.mapper.js';

/**
 * [Scope: TENANT_DB] admin-staff-payroll.repository implementation.
 */
@Injectable()
export class AdminStaffPayrollRepository {
  async listPayrolls(
    manager: EntityManager,
    gymId: string,
    branchId?: string,
    payrollMonth?: string,
    status?: string,
  ): Promise<AdminStaffPayrollDomain[]> {
    const params: unknown[] = [gymId];
    let sql = `
      SELECT p.*,
             b.name AS branch_name,
             s.name AS staff_name,
             s.staff_code,
             s.role_label
        FROM public.admin_staff_payrolls p
        LEFT JOIN public.branches b ON b.id = p.branch_id AND b.deleted_at IS NULL
        LEFT JOIN public.admin_staff s ON s.id = p.staff_id AND s.deleted_at IS NULL
       WHERE p.gym_id = $1::uuid AND p.deleted_at IS NULL
    `;
    if (branchId) {
      params.push(branchId);
      sql += ` AND p.branch_id = $${params.length}::uuid`;
    }
    if (payrollMonth) {
      params.push(payrollMonth);
      sql += ` AND p.payroll_month = $${params.length}`;
    }
    if (status) {
      params.push(status);
      sql += ` AND p.status = $${params.length}`;
    }
    sql += ` ORDER BY p.payroll_month DESC, p.created_at DESC`;

    const rows = (await manager.query(sql, params)) as AdminStaffPayrollSqlRow[];
    return rows.map(mapAdminPayrollRowToDomain);
  }

  async getSlipById(manager: EntityManager, gymId: string, id: string): Promise<AdminStaffPayrollDomain> {
    const rows = (await manager.query(
      `SELECT p.*,
              b.name AS branch_name,
              s.name AS staff_name,
              s.staff_code,
              s.role_label
         FROM public.admin_staff_payrolls p
         LEFT JOIN public.branches b ON b.id = p.branch_id AND b.deleted_at IS NULL
         LEFT JOIN public.admin_staff s ON s.id = p.staff_id AND s.deleted_at IS NULL
        WHERE p.gym_id = $1::uuid AND p.id = $2::uuid AND p.deleted_at IS NULL`,
      [gymId, id],
    )) as AdminStaffPayrollSqlRow[];
    if (rows.length === 0) throw new AdminStaffPayrollNotFoundException();
    return mapAdminPayrollRowToDomain(rows[0]!);
  }

  async createPayroll(
    manager: EntityManager,
    input: {
      gymId: string;
      branchId: string;
      staffId: string;
      payrollMonth: string;
      grossAmountMinor: string;
      allowancesMinor: string;
      deductionsMinor: string;
      advanceSalaryDeductionMinor: string;
      netAmountMinor: string;
      currency: string;
      attendanceStats: Record<string, number> | null;
    },
  ): Promise<AdminStaffPayrollDomain> {
    const staffCheck = (await manager.query(
      `SELECT id FROM public.admin_staff WHERE id = $1::uuid AND gym_id = $2::uuid AND branch_id = $3::uuid AND deleted_at IS NULL`,
      [input.staffId, input.gymId, input.branchId],
    )) as Array<{ id: string }>;
    if (staffCheck.length === 0) {
      throw new AdminStaffPayrollValidationException('Referenced staffId does not belong to branchId/gymId');
    }

    const dup = (await manager.query(
      `SELECT id FROM public.admin_staff_payrolls WHERE gym_id = $1::uuid AND staff_id = $2::uuid AND payroll_month = $3 AND deleted_at IS NULL`,
      [input.gymId, input.staffId, input.payrollMonth],
    )) as Array<{ id: string }>;
    if (dup.length > 0) {
      throw new AdminStaffPayrollConflictException('Payroll already exists for this staff member and month');
    }

    const rows = (await manager.query(
      `INSERT INTO public.admin_staff_payrolls (
        gym_id, branch_id, staff_id, payroll_month,
        gross_amount_minor, allowances_minor, deductions_minor, advance_salary_deduction_minor, net_amount_minor,
        currency, status, attendance_stats
      ) VALUES (
        $1::uuid, $2::uuid, $3::uuid, $4,
        $5::bigint, $6::bigint, $7::bigint, $8::bigint, $9::bigint,
        $10, 'PENDING', $11::jsonb
      ) RETURNING *`,
      [
        input.gymId,
        input.branchId,
        input.staffId,
        input.payrollMonth,
        input.grossAmountMinor,
        input.allowancesMinor,
        input.deductionsMinor,
        input.advanceSalaryDeductionMinor,
        input.netAmountMinor,
        input.currency,
        input.attendanceStats ? JSON.stringify(input.attendanceStats) : null,
      ],
    )) as AdminStaffPayrollSqlRow[];
    return mapAdminPayrollRowToDomain(rows[0]!);
  }

  async disbursePayroll(
    manager: EntityManager,
    gymId: string,
    payrollId: string,
    paymentMethod: string,
    transactionRef: string | null,
  ): Promise<AdminStaffPayrollDomain> {
    const existing = (await manager.query(
      `SELECT status FROM public.admin_staff_payrolls WHERE gym_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [gymId, payrollId],
    )) as Array<{ status: string }>;
    if (existing.length === 0) throw new AdminStaffPayrollNotFoundException();
    if (existing[0]!.status === 'DISBURSED') {
      throw new AdminStaffPayrollConflictException('Payroll has already been disbursed');
    }

    const rows = (await manager.query(
      `UPDATE public.admin_staff_payrolls
          SET status = 'DISBURSED',
              payment_method = $3,
              transaction_ref = $4,
              disbursed_at = NOW(),
              updated_at = NOW(),
              revision = revision + 1
        WHERE gym_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        RETURNING *`,
      [gymId, payrollId, paymentMethod, transactionRef],
    )) as AdminStaffPayrollSqlRow[];
    if (rows.length === 0) throw new AdminStaffPayrollNotFoundException();
    return mapAdminPayrollRowToDomain(rows[0]!);
  }
}
