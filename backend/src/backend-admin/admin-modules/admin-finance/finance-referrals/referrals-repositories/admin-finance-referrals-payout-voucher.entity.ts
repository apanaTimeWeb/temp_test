// RESPONSIBILITY: TENANT_DB entity for referral payout vouchers.
// FLOW: AdminFinanceReferralsRepository -> AdminFinanceReferralsPayoutVoucherEntity -> PostgreSQL (admin_referral_payout_vouchers).
import { Check, Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseBranchScopedEntity } from '@/core/entities/base-branch-scoped.entity.js';
import { AdminFinanceReferralsReferralEntity } from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-repositories/admin-finance-referrals-referral.entity.js';

export enum AdminReferralPayoutMode {
  FEE_ADJUSTMENT = 'FEE_ADJUSTMENT',
  CASH_UPI = 'CASH_UPI',
}

/**
 * TENANT_DB schema for referral bonus redemption vouchers.
 */
@Entity('admin_referral_payout_vouchers')
@Index('IDX_adm_ref_vch_ref_id', ['referralId'])
@Check('CHK_adm_ref_vch_amt_pos', 'amount_minor > 0')
export class AdminFinanceReferralsPayoutVoucherEntity extends BaseBranchScopedEntity {
  @Column({ name: 'referral_id', type: 'uuid', comment: 'Parent referral record FK.' })
  declare referralId: string;

  @ManyToOne(() => AdminFinanceReferralsReferralEntity, (r) => r.vouchers, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'referral_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_adm_ref_vch_referral_id' })
  declare referral?: AdminFinanceReferralsReferralEntity;

  @Column({ name: 'amount_minor', type: 'bigint', comment: 'Voucher payout amount in minor units.' })
  declare amountMinor: string;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR', comment: 'ISO 4217 currency code.' })
  declare currency: string;

  @Column({ name: 'mode', type: 'enum', enum: AdminReferralPayoutMode, comment: 'Payout mode.' })
  declare mode: AdminReferralPayoutMode;

  @Column({ name: 'utr_reference', type: 'varchar', length: 120, nullable: true, comment: 'Optional UTR reference.' })
  declare utrReference: string | null;

  @Column({ name: 'authorized_by', type: 'varchar', length: 120, comment: 'Admin authorizing payout.' })
  declare authorizedBy: string;

  @Column({ name: 'notes', type: 'text', nullable: true, comment: 'Payout notes.' })
  declare notes: string | null;
}
