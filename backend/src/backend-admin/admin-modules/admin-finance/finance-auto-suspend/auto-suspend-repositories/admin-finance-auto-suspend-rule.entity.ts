// RESPONSIBILITY: TENANT_DB entity for automated member suspension policies.
// FLOW: repositories -> AdminFinanceAutoSuspendRuleEntity -> table admin_auto_suspend_rules

import { Check, Column, Entity, Index } from 'typeorm';

import { BaseBranchScopedEntity } from '@/core/entities/base-branch-scoped.entity.js';

/**
 * TENANT_DB schema for branch auto-suspend thresholds (overdue fee days & consecutive absence).
 */
@Entity('admin_auto_suspend_rules')
@Index('UQ_adm_auto_susp_gym_branch', ['libraryId', 'branchId'], { unique: true, where: 'deleted_at IS NULL' })
@Check('CHK_adm_auto_susp_days', 'overdue_grace_days >= 0 AND max_consecutive_absent_days >= 1')
export class AdminFinanceAutoSuspendRuleEntity extends BaseBranchScopedEntity {
  @Column({ name: 'enabled', type: 'boolean', default: false, comment: 'Whether auto-suspend job is active.' })
  declare enabled: boolean;

  @Column({ name: 'overdue_grace_days', type: 'integer', default: 7, comment: 'Grace days after fee due date.' })
  declare overdueGraceDays: number;

  @Column({ name: 'max_consecutive_absent_days', type: 'integer', default: 14, comment: 'Absence threshold before seat warning/suspend.' })
  declare maxConsecutiveAbsentDays: number;

  @Column({ name: 'release_seat_on_suspend', type: 'boolean', default: false, comment: 'Auto-free seat when member is suspended.' })
  declare releaseSeatOnSuspend: boolean;

  @Column({ name: 'send_whatsapp_warning', type: 'boolean', default: false, comment: 'Whether to send WhatsApp warning prior to auto-suspend.' })
  declare sendWhatsappWarning: boolean;
}
