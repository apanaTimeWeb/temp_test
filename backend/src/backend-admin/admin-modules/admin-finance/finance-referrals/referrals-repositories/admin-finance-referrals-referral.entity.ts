// RESPONSIBILITY: TENANT_DB entity for member referral bonuses.
// FLOW: AdminFinanceReferralsRepository -> AdminFinanceReferralsReferralEntity -> PostgreSQL (admin_referrals).
import { Check, Column, Entity, Index, JoinColumn, ManyToOne, OneToMany } from 'typeorm';
import { BaseBranchScopedEntity } from '@/core/entities/base-branch-scoped.entity.js';
import { SuperadminBranchesOverviewBranchEntity } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-branch.entity.js';
import { AdminMembersDirectoryMemberEntity } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-repositories/admin-members-directory-member.entity.js';
import { AdminFinanceReferralsPayoutVoucherEntity } from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-repositories/admin-finance-referrals-payout-voucher.entity.js';

/**
 * TENANT_DB schema for member referral bonus balances.
 */
@Entity('admin_referrals')
@Index('IDX_adm_refr_gym_member', ['gymId', 'referrerMemberId'])
@Check('CHK_adm_refr_bal_nonneg', 'bonus_earned_minor >= 0 AND redeemed_minor >= 0 AND balance_minor >= 0')
export class AdminFinanceReferralsReferralEntity extends BaseBranchScopedEntity {
  @ManyToOne(() => SuperadminBranchesOverviewBranchEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'branch_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_adm_refr_branch_id' })
  declare branch?: SuperadminBranchesOverviewBranchEntity;

  @Column({ name: 'referrer_member_id', type: 'uuid', comment: 'Referrer member FK.' })
  declare referrerMemberId: string;

  @ManyToOne(() => AdminMembersDirectoryMemberEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'referrer_member_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_adm_refr_member_id' })
  declare referrerMember?: AdminMembersDirectoryMemberEntity;

  @Column({ name: 'referred_member_names', type: 'jsonb', default: () => "'[]'", comment: 'Referred member display names.' })
  declare referredMemberNames: string[];

  @Column({ name: 'bonus_earned_minor', type: 'bigint', default: '0', comment: 'Total bonus earned in minor units.' })
  declare bonusEarnedMinor: string;

  @Column({ name: 'redeemed_minor', type: 'bigint', default: '0', comment: 'Total redeemed minor units.' })
  declare redeemedMinor: string;

  @Column({ name: 'balance_minor', type: 'bigint', default: '0', comment: 'Remaining redeemable minor units.' })
  declare balanceMinor: string;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR', comment: 'ISO 4217 currency code.' })
  declare currency: string;

  @OneToMany(() => AdminFinanceReferralsPayoutVoucherEntity, (v) => v.referral)
  declare vouchers?: AdminFinanceReferralsPayoutVoucherEntity[];
}
