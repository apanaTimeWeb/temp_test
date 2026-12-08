// RESPONSIBILITY: TENANT_DB entity for member fee payments & receipts.
// FLOW: AdminFinancePaymentsRepository -> AdminFinancePaymentsPaymentEntity -> PostgreSQL (admin_payments).
import { Check, Column, Entity, Index, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { BaseBranchScopedEntity } from '@/core/entities/base-branch-scoped.entity.js';
import { SuperadminBranchesOverviewBranchEntity } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-branch.entity.js';
import { AdminMembersCouponsCouponEntity } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-repositories/admin-members-coupons-coupon.entity.js';
import { AdminMembersDirectoryMemberEntity } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-repositories/admin-members-directory-member.entity.js';

export enum AdminPaymentMode {
  CASH = 'CASH',
  UPI = 'UPI',
  CARD = 'CARD',
  BANK = 'BANK',
}

export enum AdminPaymentStatus {
  PAID = 'PAID',
  COMPLETED = 'COMPLETED',
  PENDING = 'PENDING',
  REVERSED = 'REVERSED',
  REFUNDED = 'REFUNDED',
  VOIDED = 'VOIDED',
}

/**
 * TENANT_DB schema for member fee payment records.
 */
@Entity('admin_payments')
@Unique('UQ_adm_pay_gym_receipt', ['gymId', 'receiptNumber'])
@Index('IDX_adm_pay_gym_branch_date', ['gymId', 'branchId', 'paymentDate'])
@Check('CHK_adm_pay_amt_nonneg', 'amount_minor >= 0 AND late_fee_minor >= 0')
export class AdminFinancePaymentsPaymentEntity extends BaseBranchScopedEntity {
  @ManyToOne(() => SuperadminBranchesOverviewBranchEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'branch_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_adm_pay_branch_id' })
  declare branch?: SuperadminBranchesOverviewBranchEntity;

  @Column({ name: 'receipt_number', type: 'varchar', length: 64, comment: 'Unique tenant receipt number.' })
  declare receiptNumber: string;

  @Column({ name: 'member_id', type: 'uuid', comment: 'Paying member FK.' })
  declare memberId: string;

  @ManyToOne(() => AdminMembersDirectoryMemberEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'member_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_adm_pay_member_id' })
  declare member?: AdminMembersDirectoryMemberEntity;

  @Column({ name: 'coupon_id', type: 'uuid', nullable: true, comment: 'Optional applied coupon FK.' })
  declare couponId: string | null;

  @ManyToOne(() => AdminMembersCouponsCouponEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'coupon_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_adm_pay_coupon_id' })
  declare coupon?: AdminMembersCouponsCouponEntity | null;

  @Column({ name: 'payment_date', type: 'date', comment: 'YYYY-MM-DD payment date (Rule 71).' })
  declare paymentDate: string;

  @Column({ name: 'amount_minor', type: 'bigint', comment: 'Payment amount in minor units (Rule 109).' })
  declare amountMinor: string;

  @Column({ name: 'late_fee_minor', type: 'bigint', default: '0', comment: 'Late fee in minor units (Rule 109).' })
  declare lateFeeMinor: string;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR', comment: 'ISO 4217 currency code (Rule 109).' })
  declare currency: string;

  @Column({ name: 'mode', type: 'enum', enum: AdminPaymentMode, comment: 'Payment mode.' })
  declare mode: AdminPaymentMode;

  @Column({ name: 'txn_id', type: 'varchar', length: 120, nullable: true, comment: 'External UTR / gateway transaction ID.' })
  declare txnId: string | null;

  @Column({ name: 'received_by', type: 'varchar', length: 120, nullable: true, comment: 'Staff name collecting fee.' })
  declare receivedBy: string | null;

  @Column({ name: 'status', type: 'enum', enum: AdminPaymentStatus, default: AdminPaymentStatus.PAID, comment: 'Payment status.' })
  declare status: AdminPaymentStatus;

  @Column({ name: 'remark', type: 'varchar', length: 255, nullable: true, comment: 'Optional payment note.' })
  declare remark: string | null;
}
