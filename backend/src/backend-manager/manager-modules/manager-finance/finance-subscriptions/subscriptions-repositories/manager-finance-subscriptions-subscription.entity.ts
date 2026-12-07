// RESPONSIBILITY: TENANT_DB entity for member subscription billing cycles & renewals (Rule 39A).
// FLOW: ManagerFinanceSubscriptionsRepository -> ManagerFinanceSubscriptionsSubscriptionEntity -> PostgreSQL (manager_member_subscriptions).
import { Check, Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseBranchScopedEntity } from '../../../../../core/entities/base-branch-scoped.entity.js';
import { SuperadminBranchesOverviewBranchEntity } from '../../../../../backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-branch.entity.js';
import { AdminMembersDirectoryMemberEntity } from '../../../../../backend-admin/admin-modules/admin-members/members-directory/directory-repositories/admin-members-directory-member.entity.js';
import { AdminMembersPlansPlanEntity } from '../../../../../backend-admin/admin-modules/admin-members/members-plans/plans-repositories/admin-members-plans-plan.entity.js';
import { AdminShiftsManagementShiftEntity } from '../../../../../backend-admin/admin-modules/admin-shifts/shifts-management/management-repositories/admin-shifts-management-shift.entity.js';

export enum ManagerMemberSubscriptionStatus {
  ACTIVE = 'ACTIVE',
  EXPIRED = 'EXPIRED',
  SUSPENDED = 'SUSPENDED',
  CANCELLED = 'CANCELLED',
}

/**
 * TENANT_DB schema for member subscription cycles, discounts, and dues.
 */
@Entity('manager_member_subscriptions')
@Index('IDX_mgr_sub_gym_br_status', ['gymId', 'branchId', 'status'])
@Index('IDX_mgr_sub_member', ['gymId', 'memberId'])
@Check('CHK_mgr_sub_amts_nonneg', 'base_amount_minor >= 0 AND discount_minor >= 0 AND total_amount_minor >= 0 AND paid_amount_minor >= 0 AND due_amount_minor >= 0')
export class ManagerFinanceSubscriptionsSubscriptionEntity extends BaseBranchScopedEntity {
  @ManyToOne(() => SuperadminBranchesOverviewBranchEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'branch_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_mgr_sub_branch_id' })
  declare branch?: SuperadminBranchesOverviewBranchEntity;

  @Column({ name: 'member_id', type: 'uuid', comment: 'Subscribed member FK (admin_members.id).' })
  declare memberId: string;

  @ManyToOne(() => AdminMembersDirectoryMemberEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'member_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_mgr_sub_member_id' })
  declare member?: AdminMembersDirectoryMemberEntity;

  @Column({ name: 'plan_id', type: 'uuid', nullable: true, comment: 'Subscribed membership plan FK (admin_membership_plans.id).' })
  declare planId: string | null;

  @ManyToOne(() => AdminMembersPlansPlanEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'plan_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_mgr_sub_plan_id' })
  declare plan?: AdminMembersPlansPlanEntity | null;

  @Column({ name: 'shift_id', type: 'uuid', nullable: true, comment: 'Subscribed shift FK (admin_shifts.id).' })
  declare shiftId: string | null;

  @ManyToOne(() => AdminShiftsManagementShiftEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'shift_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_mgr_sub_shift_id' })
  declare shift?: AdminShiftsManagementShiftEntity | null;

  @Column({ name: 'start_date', type: 'date', comment: 'YYYY-MM-DD cycle start date (Rule 71).' })
  declare startDate: string;

  @Column({ name: 'end_date', type: 'date', comment: 'YYYY-MM-DD cycle end date (Rule 71).' })
  declare endDate: string;

  @Column({ name: 'base_amount_minor', type: 'bigint', comment: 'Base plan price in minor units (Rule 109).' })
  declare baseAmountMinor: string;

  @Column({ name: 'discount_minor', type: 'bigint', default: '0', comment: 'Applied discount in minor units (Rule 109).' })
  declare discountMinor: string;

  @Column({ name: 'total_amount_minor', type: 'bigint', comment: 'Net payable in minor units (Rule 109).' })
  declare totalAmountMinor: string;

  @Column({ name: 'paid_amount_minor', type: 'bigint', default: '0', comment: 'Total collected in minor units (Rule 109).' })
  declare paidAmountMinor: string;

  @Column({ name: 'due_amount_minor', type: 'bigint', default: '0', comment: 'Remaining balance due in minor units (Rule 109).' })
  declare dueAmountMinor: string;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR', comment: 'ISO 4217 currency code.' })
  declare currency: string;

  @Column({ name: 'status', type: 'enum', enum: ManagerMemberSubscriptionStatus, default: ManagerMemberSubscriptionStatus.ACTIVE, comment: 'Subscription status.' })
  declare status: ManagerMemberSubscriptionStatus;
}
