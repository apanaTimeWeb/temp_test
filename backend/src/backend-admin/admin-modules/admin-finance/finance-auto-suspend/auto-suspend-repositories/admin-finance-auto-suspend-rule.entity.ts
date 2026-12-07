// RESPONSIBILITY: TENANT_DB entity for automated member suspension policies.
// FLOW: AdminFinanceAutoSuspendRepository -> AdminFinanceAutoSuspendRuleEntity -> PostgreSQL (admin_auto_suspend_rules).
import { Check, Column, Entity, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { BaseBranchScopedEntity } from '../../../../../core/entities/base-branch-scoped.entity.js';
import { SuperadminBranchesOverviewBranchEntity } from '../../../../../backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-branch.entity.js';

/**
 * TENANT_DB schema for branch auto-suspend thresholds (overdue fee days & consecutive absence).
 */
@Entity('admin_auto_suspend_rules')
@Unique('UQ_adm_auto_susp_gym_branch', ['gymId', 'branchId'])
@Check('CHK_adm_auto_susp_days', 'overdue_grace_days >= 0 AND max_consecutive_absent_days >= 1')
export class AdminFinanceAutoSuspendRuleEntity extends BaseBranchScopedEntity {
  @ManyToOne(() => SuperadminBranchesOverviewBranchEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'branch_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_adm_auto_susp_branch_id' })
  declare branch?: SuperadminBranchesOverviewBranchEntity;
  @Column({ name: 'enabled', type: 'boolean', default: false, comment: 'Whether auto-suspend job is active.' })
  declare enabled: boolean;

  @Column({ name: 'overdue_grace_days', type: 'integer', default: 7, comment: 'Grace days after fee due date.' })
  declare overdueGraceDays: number;

  @Column({ name: 'max_consecutive_absent_days', type: 'integer', default: 14, comment: 'Absence threshold before seat warning/suspend.' })
  declare maxConsecutiveAbsentDays: number;

  @Column({ name: 'release_seat_on_suspend', type: 'boolean', default: false, comment: 'Auto-free seat when member is suspended.' })
  declare releaseSeatOnSuspend: boolean;
}
