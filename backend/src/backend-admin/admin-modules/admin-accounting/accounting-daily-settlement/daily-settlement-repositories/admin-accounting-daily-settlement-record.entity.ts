// RESPONSIBILITY: TENANT_DB entity for end-of-day branch cash settlement & handover verification.
// FLOW: AdminAccountingDailySettlementRepository -> AdminAccountingDailySettlementRecordEntity -> PostgreSQL (admin_daily_settlements).
import { Check, Column, Entity, Index, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { BaseBranchScopedEntity } from '../../../../../core/entities/base-branch-scoped.entity.js';
import { SuperadminBranchesOverviewBranchEntity } from '../../../../../backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-branch.entity.js';
import { AdminStaffDirectoryStaffEntity } from '../../../admin-staff/staff-directory/directory-repositories/admin-staff-directory-staff.entity.js';

export enum AdminDailySettlementStatus {
  PENDING_APPROVAL = 'PENDING_APPROVAL',
  APPROVED = 'APPROVED',
  DISCREPANCY_FLAGGED = 'DISCREPANCY_FLAGGED',
}

export enum AdminSettlementDiscrepancyResolution {
  DEDUCT_SALARY = 'DEDUCT_SALARY',
  CARRY_FORWARD = 'CARRY_FORWARD',
  IMMEDIATE_DEPOSIT = 'IMMEDIATE_DEPOSIT',
  WRITE_OFF = 'WRITE_OFF',
}

/**
 * TENANT_DB schema for daily cash/UPI settlement records (minor units / paise).
 */
@Entity('admin_daily_settlements')
@Unique('UQ_adm_settle_gym_br_dt_sh', ['gymId', 'branchId', 'settlementDate', 'shiftName'])
@Index('IDX_adm_settle_gym_status', ['gymId', 'status'])
@Check('CHK_adm_settle_cash_nonneg', 'opening_cash_minor >= 0 AND cash_collected_minor >= 0 AND upi_collected_minor >= 0')
export class AdminAccountingDailySettlementRecordEntity extends BaseBranchScopedEntity {
  @ManyToOne(() => SuperadminBranchesOverviewBranchEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'branch_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_adm_settle_branch_id' })
  declare branch?: SuperadminBranchesOverviewBranchEntity;

  @Column({ name: 'settlement_date', type: 'date', comment: 'YYYY-MM-DD settlement business date (Rule 71).' })
  declare settlementDate: string;

  @Column({ name: 'shift_name', type: 'varchar', length: 80, comment: 'Shift name covered by settlement.' })
  declare shiftName: string;

  @Column({ name: 'manager_id', type: 'uuid', comment: 'Submitting manager staff FK.' })
  declare managerId: string;

  @ManyToOne(() => AdminStaffDirectoryStaffEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'manager_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_adm_settle_manager_id' })
  declare manager?: AdminStaffDirectoryStaffEntity;

  @Column({ name: 'manager_name', type: 'varchar', length: 120, nullable: true, comment: 'Snapshot of submitting manager name.' })
  declare managerName: string | null;

  @Column({ name: 'opening_cash_minor', type: 'bigint', default: '0', comment: 'Opening drawer cash in minor units.' })
  declare openingCashMinor: string;

  @Column({ name: 'cash_collected_minor', type: 'bigint', default: '0', comment: 'Cash collected in minor units.' })
  declare cashCollectedMinor: string;

  @Column({ name: 'upi_collected_minor', type: 'bigint', default: '0', comment: 'UPI collected in minor units.' })
  declare upiCollectedMinor: string;

  @Column({ name: 'expenses_paid_minor', type: 'bigint', default: '0', comment: 'Expenses paid from cash in minor units.' })
  declare expensesPaidMinor: string;

  @Column({ name: 'expected_closing_cash_minor', type: 'bigint', default: '0', comment: 'Expected cash in minor units.' })
  declare expectedClosingCashMinor: string;

  @Column({ name: 'actual_handover_cash_minor', type: 'bigint', default: '0', comment: 'Actual handover cash in minor units.' })
  declare actualHandoverCashMinor: string;

  @Column({ name: 'difference_minor', type: 'bigint', default: '0', comment: 'actual - expected in minor units.' })
  declare differenceMinor: string;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR', comment: 'ISO 4217 currency code.' })
  declare currency: string;

  @Column({ name: 'bank_deposit_slip_url', type: 'text', nullable: true, comment: 'Uploaded bank deposit / transfer slip URL.' })
  declare bankDepositSlipUrl: string | null;

  @Column({ name: 'bank_reference_number', type: 'varchar', length: 120, nullable: true, comment: 'Bank deposit reference.' })
  declare bankReferenceNumber: string | null;

  @Column({ name: 'manager_notes', type: 'text', nullable: true, comment: 'Notes submitted by branch manager.' })
  declare managerNotes: string | null;

  @Column({ name: 'admin_notes', type: 'text', nullable: true, comment: 'Verification / audit notes from admin.' })
  declare adminNotes: string | null;

  @Column({ name: 'status', type: 'enum', enum: AdminDailySettlementStatus, default: AdminDailySettlementStatus.PENDING_APPROVAL, comment: 'Approval status.' })
  declare status: AdminDailySettlementStatus;

  @Column({ name: 'resolution_action', type: 'enum', enum: AdminSettlementDiscrepancyResolution, nullable: true, comment: 'Discrepancy resolution action.' })
  declare resolutionAction: AdminSettlementDiscrepancyResolution | null;

  @Column({ name: 'approved_by', type: 'varchar', length: 120, nullable: true, comment: 'Admin approving settlement.' })
  declare approvedBy: string | null;

  @Column({ name: 'approved_at', type: 'timestamptz', nullable: true, comment: 'Timestamp when settlement was approved.' })
  declare approvedAt: Date | null;
}
