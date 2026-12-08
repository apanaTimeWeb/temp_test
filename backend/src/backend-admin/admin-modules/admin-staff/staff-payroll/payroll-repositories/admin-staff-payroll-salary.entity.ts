// RESPONSIBILITY: TENANT_DB entity for monthly staff salary payroll & disbursal.
// FLOW: AdminStaffPayrollRepository -> AdminStaffPayrollSalaryEntity -> PostgreSQL (admin_staff_payrolls).
import { Check, Column, Entity, Index, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { BaseBranchScopedEntity } from '@/core/entities/base-branch-scoped.entity.js';
import { SuperadminBranchesOverviewBranchEntity } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-branch.entity.js';
import { AdminStaffDirectoryStaffEntity } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-repositories/admin-staff-directory-staff.entity.js';

export enum AdminPayrollDisbursalStatus {
  PENDING = 'PENDING',
  DISBURSED = 'DISBURSED',
  ON_HOLD = 'ON_HOLD',
}

/**
 * TENANT_DB schema for monthly staff salary calculations & payouts.
 */
@Entity('admin_staff_payrolls')
@Unique('UQ_adm_stf_pay_staff_mo', ['gymId', 'staffId', 'payrollMonth'])
@Index('IDX_adm_stf_pay_gym_mo_st', ['gymId', 'payrollMonth', 'status'])
@Check('CHK_adm_stf_pay_amt_nonneg', 'gross_amount_minor >= 0 AND deductions_minor >= 0 AND net_amount_minor >= 0')
export class AdminStaffPayrollSalaryEntity extends BaseBranchScopedEntity {
  @ManyToOne(() => SuperadminBranchesOverviewBranchEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'branch_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_adm_stf_pay_branch_id' })
  declare branch?: SuperadminBranchesOverviewBranchEntity;

  @Column({ name: 'staff_id', type: 'uuid', comment: 'Staff member FK.' })
  declare staffId: string;

  @ManyToOne(() => AdminStaffDirectoryStaffEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'staff_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_adm_stf_pay_staff_id' })
  declare staff?: AdminStaffDirectoryStaffEntity;

  @Column({ name: 'payroll_month', type: 'varchar', length: 7, comment: 'YYYY-MM payroll period.' })
  declare payrollMonth: string;

  @Column({ name: 'gross_amount_minor', type: 'bigint', comment: 'Gross salary in minor units (Rule 109).' })
  declare grossAmountMinor: string;

  @Column({ name: 'allowances_minor', type: 'bigint', default: '0', comment: 'Monthly allowances in minor units (Rule 109).' })
  declare allowancesMinor: string;

  @Column({ name: 'deductions_minor', type: 'bigint', default: '0', comment: 'Total deductions in minor units.' })
  declare deductionsMinor: string;

  @Column({ name: 'advance_salary_deduction_minor', type: 'bigint', default: '0', comment: 'Advance salary recovery in minor units (Rule 109).' })
  declare advanceSalaryDeductionMinor: string;

  @Column({ name: 'net_amount_minor', type: 'bigint', comment: 'Net payable salary in minor units.' })
  declare netAmountMinor: string;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR', comment: 'ISO 4217 currency code.' })
  declare currency: string;

  @Column({ name: 'status', type: 'enum', enum: AdminPayrollDisbursalStatus, default: AdminPayrollDisbursalStatus.PENDING, comment: 'Disbursal status.' })
  declare status: AdminPayrollDisbursalStatus;

  @Column({ name: 'payment_method', type: 'varchar', length: 40, nullable: true, comment: 'Disbursal payment method (BANK_TRANSFER, UPI, CASH).' })
  declare paymentMethod: string | null;

  @Column({ name: 'transaction_ref', type: 'varchar', length: 120, nullable: true, comment: 'Bank UTR or UPI transaction reference.' })
  declare transactionRef: string | null;

  @Column({ name: 'attendance_stats', type: 'jsonb', nullable: true, comment: 'Attendance summary snapshot { totalWorkingDays, presentDays, absentDays, leavesTaken }.' })
  declare attendanceStats: Record<string, number> | null;

  @Column({ name: 'disbursed_at', type: 'timestamptz', nullable: true, comment: 'UTC disbursal timestamp.' })
  declare disbursedAt: Date | null;
}
