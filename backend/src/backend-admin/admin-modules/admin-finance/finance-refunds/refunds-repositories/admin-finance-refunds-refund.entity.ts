// RESPONSIBILITY: TENANT_DB entity for fee refunds.
// FLOW: AdminFinanceRefundsRepository -> AdminFinanceRefundsRefundEntity -> PostgreSQL (admin_refunds).
import { Check, Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseBranchScopedEntity } from '../../../../../core/entities/base-branch-scoped.entity.js';
import { AdminMembersDirectoryMemberEntity } from '../../../admin-members/members-directory/directory-repositories/admin-members-directory-member.entity.js';
import { AdminFinancePaymentsPaymentEntity } from '../../finance-payments/payments-repositories/admin-finance-payments-payment.entity.js';

export enum AdminRefundStatus {
  REQUESTED = 'REQUESTED',
  APPROVED = 'APPROVED',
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

  @Column({ name: 'refund_amount_minor', type: 'bigint', comment: 'Refund amount in minor units (Rule 109).' })
  declare refundAmountMinor: string;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR', comment: 'ISO 4217 currency code (Rule 109).' })
  declare currency: string;

  @Column({ name: 'reason', type: 'varchar', length: 255, comment: 'Refund justification.' })
  declare reason: string;

  @Column({ name: 'status', type: 'enum', enum: AdminRefundStatus, default: AdminRefundStatus.REQUESTED, comment: 'Refund workflow status.' })
  declare status: AdminRefundStatus;

  @Column({ name: 'processed_by', type: 'varchar', length: 120, nullable: true, comment: 'Admin who processed the refund.' })
  declare processedBy: string | null;
}
