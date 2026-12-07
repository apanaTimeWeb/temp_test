// RESPONSIBILITY: TENANT_DB entity for monthly staff salary payroll & disbursal.
// FLOW: AdminStaffPayrollRepository -> AdminStaffPayrollSalaryEntity -> PostgreSQL (admin_staff_payrolls).
import { Check, Column, Entity, Index, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { BaseBranchScopedEntity } from '../../../../../core/entities/base-branch-scoped.entity.js';
import { AdminStaffDirectoryStaffEntity } from '../../staff-directory/directory-repositories/admin-staff-directory-staff.entity.js';

export enum AdminPayrollDisbursalStatus {
  PENDING = 'PENDING',
  DISBURSED = 'DISBURSED',
}

/**
 * TENANT_DB schema for monthly staff salary calculations & payouts.
 */
@Entity('admin_staff_payrolls')
@Unique('UQ_adm_stf_pay_staff_mo', ['gymId', 'staffId', 'payrollMonth'])
@Index('IDX_adm_stf_pay_gym_mo_st', ['gymId', 'payrollMonth', 'status'])
@Check('CHK_adm_stf_pay_amt_nonneg', 'gross_amount_minor >= 0 AND deductions_minor >= 0 AND net_amount_minor >= 0')
export class AdminStaffPayrollSalaryEntity extends BaseBranchScopedEntity {
  @Column({ name: 'staff_id', type: 'uuid', comment: 'Staff member FK.' })
  declare staffId: string;

  @ManyToOne(() => AdminStaffDirectoryStaffEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'staff_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_adm_stf_pay_staff_id' })
  declare staff?: AdminStaffDirectoryStaffEntity;

  @Column({ name: 'payroll_month', type: 'varchar', length: 7, comment: 'YYYY-MM payroll period.' })
  declare payrollMonth: string;

  @Column({ name: 'gross_amount_minor', type: 'bigint', comment: 'Gross salary in minor units (Rule 109).' })
  declare grossAmountMinor: string;

  @Column({ name: 'deductions_minor', type: 'bigint', default: '0', comment: 'Total deductions in minor units.' })
  declare deductionsMinor: string;

  @Column({ name: 'net_amount_minor', type: 'bigint', comment: 'Net payable salary in minor units.' })
  declare netAmountMinor: string;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR', comment: 'ISO 4217 currency code.' })
  declare currency: string;

  @Column({ name: 'status', type: 'enum', enum: AdminPayrollDisbursalStatus, default: AdminPayrollDisbursalStatus.PENDING, comment: 'Disbursal status.' })
  declare status: AdminPayrollDisbursalStatus;

  @Column({ name: 'disbursed_at', type: 'timestamptz', nullable: true, comment: 'UTC disbursal timestamp.' })
  declare disbursedAt: Date | null;
}
