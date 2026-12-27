// RESPONSIBILITY: TENANT_DB entity for refundable member security deposits.
// FLOW: repositories -> AdminFinanceSecurityDepositsDepositEntity -> table admin_security_deposits

import { Check, Column, Entity, Index } from 'typeorm';

import { BaseBranchScopedEntity } from '@/core/entities/base-branch-scoped.entity.js';

export enum AdminSecurityDepositStatus {
  HELD = 'HELD',
  REFUNDED = 'REFUNDED',
  FORFEITED = 'FORFEITED',
}

/**
 * TENANT_DB schema for member security deposits and deductions.
 */
@Entity('admin_security_deposits')
@Index('IDX_adm_sec_dep_gym_status', ['libraryId', 'branchId', 'status'])
@Check('CHK_adm_sec_dep_amt_nonneg', 'deposit_amount_minor >= 0 AND deduction_amount_minor >= 0')
export class AdminFinanceSecurityDepositsDepositEntity extends BaseBranchScopedEntity {

  @Column({ name: 'member_id', type: 'uuid', comment: 'Member FK.' })
  declare memberId: string;


  @Column({ name: 'deposit_amount_minor', type: 'bigint', comment: 'Deposit amount in minor units (Rule 109).' })
  declare depositAmountMinor: string;

  @Column({ name: 'deduction_amount_minor', type: 'bigint', default: '0', comment: 'Deduction amount in minor units (Rule 109).' })
  declare deductionAmountMinor: string;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR', comment: 'ISO 4217 currency code (Rule 109).' })
  declare currency: string;

  @Column({ name: 'mode', type: 'varchar', length: 24, nullable: true, comment: 'Payment mode (CASH/UPI/CARD/BANK).' })
  declare mode: string | null;

  @Column({ name: 'deduction_reason', type: 'varchar', length: 255, nullable: true, comment: 'Reason for any deduction.' })
  declare deductionReason: string | null;

  @Column({ name: 'collected_by', type: 'varchar', length: 120, comment: 'Staff collecting deposit.' })
  declare collectedBy: string;

  @Column({ name: 'collected_date', type: 'date', comment: 'YYYY-MM-DD collection date.' })
  declare collectedDate: string;

  @Column({ name: 'refunded_date', type: 'date', nullable: true, comment: 'YYYY-MM-DD refund date.' })
  declare refundedDate: string | null;

  @Column({ name: 'seat_code', type: 'varchar', length: 32, nullable: true, comment: 'Seat code snapshot at collection time.' })
  declare seatCode: string | null;

  @Column({ name: 'status', type: 'enum', enum: AdminSecurityDepositStatus, default: AdminSecurityDepositStatus.HELD, comment: 'Deposit status.' })
  declare status: AdminSecurityDepositStatus;
}
