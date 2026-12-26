// RESPONSIBILITY: TENANT_DB entity for fee refunds.
// FLOW: repositories -> AdminFinanceRefundsRefundEntity -> table admin_refunds

import { Check, Column, Entity, Index } from 'typeorm';

import { BaseBranchScopedEntity } from '@/core/entities/base-branch-scoped.entity.js';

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
@Index('IDX_adm_ref_gym_status', ['libraryId', 'branchId', 'status'])
@Check('CHK_adm_ref_amt_pos', 'refund_amount_minor > 0')
export class AdminFinanceRefundsRefundEntity extends BaseBranchScopedEntity {

  @Column({ name: 'member_id', type: 'uuid', comment: 'Member FK.' })
  declare memberId: string;


  @Column({ name: 'payment_id', type: 'uuid', nullable: true, comment: 'Original payment FK.' })
  declare paymentId: string | null;


  @Column({ name: 'security_deposit_id', type: 'uuid', nullable: true, comment: 'Optional refunded security deposit FK.' })
  declare securityDepositId: string | null;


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

  @Column({ name: 'transaction_utr', type: 'varchar', length: 120, nullable: true, comment: 'Bank/UPI disbursement UTR reference.' })
  declare transactionUtr: string | null;

  @Column({ name: 'beneficiary_account', type: 'varchar', length: 160, nullable: true, comment: 'Masked/recorded beneficiary account or UPI handle.' })
  declare beneficiaryAccount: string | null;

  @Column({ name: 'receipt_number', type: 'varchar', length: 120, nullable: true, comment: 'Issued refund payout receipt number.' })
  declare receiptNumber: string | null;

  @Column({ name: 'notes', type: 'text', nullable: true, comment: 'Optional disbursement/clearance accounting remarks.' })
  declare notes: string | null;

  @Column({ name: 'processed_date', type: 'date', nullable: true, comment: 'YYYY-MM-DD refund settlement date (Rule 71).' })
  declare processedDate: string | null;

  @Column({ name: 'status', type: 'enum', enum: AdminRefundStatus, default: AdminRefundStatus.REQUESTED, comment: 'Refund workflow status.' })
  declare status: AdminRefundStatus;

  @Column({ name: 'processed_by', type: 'varchar', length: 120, nullable: true, comment: 'Admin who processed the refund.' })
  declare processedBy: string | null;
}
