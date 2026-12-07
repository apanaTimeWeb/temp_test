// RESPONSIBILITY: TENANT_DB entity for member Promises-to-Pay (PTP) tracking (Rule 39A).
// FLOW: ManagerFinancePaymentPromisesRepository -> ManagerFinancePaymentPromisesPromiseEntity -> PostgreSQL (manager_payment_promises).
import { Check, Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseBranchScopedEntity } from '../../../../../core/entities/base-branch-scoped.entity.js';
import { SuperadminBranchesOverviewBranchEntity } from '../../../../../backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-branch.entity.js';
import { AdminMembersDirectoryMemberEntity } from '../../../../../backend-admin/admin-modules/admin-members/members-directory/directory-repositories/admin-members-directory-member.entity.js';

export enum ManagerPaymentPromiseStatus {
  PENDING = 'PENDING',
  OVERDUE = 'OVERDUE',
  FULFILLED = 'FULFILLED',
  BROKEN = 'BROKEN',
}

/**
 * TENANT_DB schema for member fee payment promise commitments & reschedules.
 */
@Entity('manager_payment_promises')
@Index('IDX_mgr_ptp_gym_br_status', ['gymId', 'branchId', 'status'])
@Index('IDX_mgr_ptp_member', ['gymId', 'memberId'])
@Check('CHK_mgr_ptp_amt_pos', 'promised_amount_minor > 0 AND times_changed >= 0')
export class ManagerFinancePaymentPromisesPromiseEntity extends BaseBranchScopedEntity {
  @ManyToOne(() => SuperadminBranchesOverviewBranchEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'branch_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_mgr_ptp_branch_id' })
  declare branch?: SuperadminBranchesOverviewBranchEntity;

  @Column({ name: 'member_id', type: 'uuid', comment: 'Promising member FK (admin_members.id).' })
  declare memberId: string;

  @ManyToOne(() => AdminMembersDirectoryMemberEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'member_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_mgr_ptp_member_id' })
  declare member?: AdminMembersDirectoryMemberEntity;

  @Column({ name: 'promised_amount_minor', type: 'bigint', comment: 'Promised fee amount in minor units (Rule 109).' })
  declare promisedAmountMinor: string;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR', comment: 'ISO 4217 currency code.' })
  declare currency: string;

  @Column({ name: 'expected_date', type: 'date', comment: 'YYYY-MM-DD committed payment date (Rule 71).' })
  declare expectedDate: string;

  @Column({ name: 'times_changed', type: 'integer', default: 0, comment: 'Count of promise date reschedules.' })
  declare timesChanged: number;

  @Column({ name: 'status', type: 'enum', enum: ManagerPaymentPromiseStatus, default: ManagerPaymentPromiseStatus.PENDING, comment: 'Promise lifecycle state.' })
  declare status: ManagerPaymentPromiseStatus;

  @Column({ name: 'fulfilled_date', type: 'date', nullable: true, comment: 'YYYY-MM-DD actual fulfillment date (Rule 71).' })
  declare fulfilledDate: string | null;

  @Column({ name: 'notes', type: 'varchar', length: 255, nullable: true, comment: 'Manager remark.' })
  declare notes: string | null;
}
