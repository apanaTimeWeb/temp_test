// RESPONSIBILITY: TENANT_DB entity for fee refunds.
// FLOW: AdminFinanceRefundsRepository -> AdminFinanceRefundsRefundEntity -> PostgreSQL (admin_refunds).
import { Check, Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseBranchScopedEntity } from '@/core/entities/base-branch-scoped.entity.js';
import { SuperadminBranchesOverviewBranchEntity } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-branch.entity.js';
import { AdminMembersDirectoryMemberEntity } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-repositories/admin-members-directory-member.entity.js';
import { AdminFinancePaymentsPaymentEntity } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-repositories/admin-finance-payments-payment.entity.js';
import { AdminFinanceSecurityDepositsDepositEntity } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-repositories/admin-finance-security-deposits-deposit.entity.js';

export enum AdminRefundStatus {
  PENDING = 'PENDING',
  REQUESTED = 'REQUESTED',
  APPROVED = 'APPROVED',
  PROCESSED = 'PROCESSED',
  DISBURSED = 'DISBURSED',
  REJECTED = 'REJECTED',
}

/**
 * TENANT_DB schema for member fee refund requests and disbursements.
 */
@Entity('admin_refunds')
@Index('IDX_adm_ref_gym_status', ['gymId', 'branchId', 'status'])
@Check('CHK_adm_ref_amt_pos', 'refund_amount_minor > 0')
export class AdminFinanceRefundsRefundEntity extends BaseBranchScopedEntity {
  @ManyToOne(() => SuperadminBranchesOverviewBranchEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'branch_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_adm_ref_branch_id' })
  declare branch?: SuperadminBranchesOverviewBranchEntity;

  @Column({ name: 'member_id', type: 'uuid', comment: 'Member FK.' })
  declare memberId: string;

  @ManyToOne(() => AdminMembersDirectoryMemberEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'member_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_adm_ref_member_id' })
  declare member?: AdminMembersDirectoryMemberEntity;

  @Column({ name: 'payment_id', type: 'uuid', nullable: true, comment: 'Original payment FK.' })
  declare paymentId: string | null;

  @ManyToOne(() => AdminFinancePaymentsPaymentEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'payment_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_adm_ref_payment_id' })
  declare payment?: AdminFinancePaymentsPaymentEntity | null;

  @Column({ name: 'security_deposit_id', type: 'uuid', nullable: true, comment: 'Optional refunded security deposit FK.' })
  declare securityDepositId: string | null;

  @ManyToOne(() => AdminFinanceSecurityDepositsDepositEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'security_deposit_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_adm_ref_sec_dep_id' })
  declare securityDeposit?: AdminFinanceSecurityDepositsDepositEntity | null;

  @Column({ name: 'exit_date', type: 'date', nullable: true, comment: 'YYYY-MM-DD member exit date (Rule 71).' })
  declare exitDate: string | null;

  @Column({ name: 'deposit_held_minor', type: 'bigint', default: '0', comment: 'Original held deposit in minor units (Rule 109).' })
  declare depositHeldMinor: string;

  @Column({ name: 'deduction_amount_minor', type: 'bigint', default: '0', comment: 'Deductions in minor units (Rule 109).' })
  declare deductionAmountMinor: string;

  @Column({ name: 'refund_amount_minor', type: 'bigint', comment: 'Net refund amount in minor units (Rule 109).' })
  declare refundAmountMinor: string;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR', comment: 'ISO 4217 currency code (Rule 109).' })
  declare currency: string;

  @Column({ name: 'reason', type: 'varchar', length: 255, comment: 'Refund justification.' })
  declare reason: string;

  @Column({ name: 'payment_method', type: 'varchar', length: 80, nullable: true, comment: 'Disbursement method (e.g., UPI (GPay), Direct Bank Transfer).' })
  declare paymentMethod: string | null;

  @Column({ name: 'rejection_reason', type: 'varchar', length: 255, nullable: true, comment: 'Reason if rejected.' })
  declare rejectionReason: string | null;

  @Column({ name: 'processed_date', type: 'date', nullable: true, comment: 'YYYY-MM-DD refund settlement date (Rule 71).' })
  declare processedDate: string | null;

  @Column({ name: 'status', type: 'enum', enum: AdminRefundStatus, default: AdminRefundStatus.REQUESTED, comment: 'Refund workflow status.' })
  declare status: AdminRefundStatus;

  @Column({ name: 'processed_by', type: 'varchar', length: 120, nullable: true, comment: 'Admin who processed the refund.' })
  declare processedBy: string | null;
}
