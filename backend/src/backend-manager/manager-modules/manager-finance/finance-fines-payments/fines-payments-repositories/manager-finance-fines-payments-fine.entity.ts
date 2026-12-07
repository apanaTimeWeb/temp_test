// RESPONSIBILITY: TENANT_DB entity for late-fee & discipline fines (Rule 39A).
// FLOW: ManagerFinanceFinesPaymentsRepository -> ManagerFinanceFinesPaymentsFineEntity -> PostgreSQL (manager_fines).
import { Check, Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseBranchScopedEntity } from '../../../../../core/entities/base-branch-scoped.entity.js';
import { SuperadminBranchesOverviewBranchEntity } from '../../../../../backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-branch.entity.js';
import { AdminMembersDirectoryMemberEntity } from '../../../../../backend-admin/admin-modules/admin-members/members-directory/directory-repositories/admin-members-directory-member.entity.js';
import { AdminFinancePaymentsPaymentEntity } from '../../../../../backend-admin/admin-modules/admin-finance/finance-payments/payments-repositories/admin-finance-payments-payment.entity.js';

export enum ManagerFineType {
  LATE_FEE = 'LATE_FEE',
  LOST_KEY = 'LOST_KEY',
  DISCIPLINE = 'DISCIPLINE',
  DAMAGE = 'DAMAGE',
}

export enum ManagerFineStatus {
  PENDING = 'PENDING',
  PAID = 'PAID',
  WAIVED = 'WAIVED',
  OVERDUE = 'OVERDUE',
}

/**
 * TENANT_DB schema for member fines & late-fee penalties.
 */
@Entity('manager_fines')
@Index('IDX_mgr_fines_gym_br_status', ['gymId', 'branchId', 'status'])
@Index('IDX_mgr_fines_member', ['gymId', 'memberId'])
@Check('CHK_mgr_fines_amt_nonneg', 'amount_minor >= 0 AND waived_minor >= 0')
export class ManagerFinanceFinesPaymentsFineEntity extends BaseBranchScopedEntity {
  @ManyToOne(() => SuperadminBranchesOverviewBranchEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'branch_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_mgr_fines_branch_id' })
  declare branch?: SuperadminBranchesOverviewBranchEntity;

  @Column({ name: 'member_id', type: 'uuid', comment: 'Fined member FK (admin_members.id).' })
  declare memberId: string;

  @ManyToOne(() => AdminMembersDirectoryMemberEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'member_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_mgr_fines_member_id' })
  declare member?: AdminMembersDirectoryMemberEntity;

  @Column({ name: 'payment_id', type: 'uuid', nullable: true, comment: 'Settling payment FK (admin_payments.id).' })
  declare paymentId: string | null;

  @ManyToOne(() => AdminFinancePaymentsPaymentEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'payment_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_mgr_fines_payment_id' })
  declare payment?: AdminFinancePaymentsPaymentEntity | null;

  @Column({ name: 'fine_type', type: 'enum', enum: ManagerFineType, default: ManagerFineType.LATE_FEE, comment: 'Fine classification.' })
  declare fineType: ManagerFineType;

  @Column({ name: 'amount_minor', type: 'bigint', comment: 'Fine amount in minor units (Rule 109).' })
  declare amountMinor: string;

  @Column({ name: 'waived_minor', type: 'bigint', default: '0', comment: 'Waived portion in minor units (Rule 109).' })
  declare waivedMinor: string;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR', comment: 'ISO 4217 currency code.' })
  declare currency: string;

  @Column({ name: 'days_overdue', type: 'integer', default: 0, comment: 'Number of overdue days when assessed.' })
  declare daysOverdue: number;

  @Column({ name: 'due_date', type: 'date', comment: 'YYYY-MM-DD original due date (Rule 71).' })
  declare dueDate: string;

  @Column({ name: 'waive_reason', type: 'varchar', length: 255, nullable: true, comment: 'Justification if waived.' })
  declare waiveReason: string | null;

  @Column({ name: 'status', type: 'enum', enum: ManagerFineStatus, default: ManagerFineStatus.PENDING, comment: 'Fine collection status.' })
  declare status: ManagerFineStatus;

  @Column({ name: 'paid_at', type: 'timestamptz', nullable: true, comment: 'UTC payment settlement timestamp.' })
  declare paidAt: Date | null;
}
