// RESPONSIBILITY: TENANT_DB entity for Admin anti-fraud & high-risk action alerts.
// FLOW: AdminSettingsSecurityRepository -> AdminSettingsSecurityFraudAlertEntity -> PostgreSQL (admin_security_fraud_alerts).
import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseBranchScopedEntity } from '../../../../../core/entities/base-branch-scoped.entity.js';
import { SuperadminBranchesOverviewBranchEntity } from '../../../../../backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-branch.entity.js';

export enum AdminFraudAlertSeverity {
  LOW_RISK = 'LOW_RISK',
  MEDIUM_RISK = 'MEDIUM_RISK',
  HIGH_RISK = 'HIGH_RISK',
}

/**
 * TENANT_DB schema for anti-fraud alerts (manual fee reductions, seat overrides).
 */
@Entity('admin_security_fraud_alerts')
@Index('IDX_adm_sec_fraud_gym_sev', ['gymId', 'branchId', 'severity'])
export class AdminSettingsSecurityFraudAlertEntity extends BaseBranchScopedEntity {
  @ManyToOne(() => SuperadminBranchesOverviewBranchEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'branch_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_adm_sec_fraud_br_id' })
  declare branch?: SuperadminBranchesOverviewBranchEntity;

  @Column({ name: 'severity', type: 'enum', enum: AdminFraudAlertSeverity, default: AdminFraudAlertSeverity.HIGH_RISK, comment: 'Alert severity.' })
  declare severity: AdminFraudAlertSeverity;

  @Column({ name: 'entity_type', type: 'varchar', length: 64, comment: 'Affected entity type (FEE_DISCOUNT, SEAT_STATUS, etc.).' })
  declare entityType: string;

  @Column({ name: 'action_title', type: 'varchar', length: 160, comment: 'Human-readable action summary.' })
  declare actionTitle: string;

  @Column({ name: 'target_entity', type: 'varchar', length: 160, comment: 'Target member/seat label.' })
  declare targetEntity: string;

  @Column({ name: 'old_value', type: 'varchar', length: 255, nullable: true, comment: 'Previous value snapshot.' })
  declare oldValue: string | null;

  @Column({ name: 'new_value', type: 'varchar', length: 255, nullable: true, comment: 'New value snapshot.' })
  declare newValue: string | null;

  @Column({ name: 'manager_name', type: 'varchar', length: 120, comment: 'Manager performing action.' })
  declare managerName: string;

  @Column({ name: 'manager_role', type: 'varchar', length: 64, comment: 'Manager role title.' })
  declare managerRole: string;

  @Column({ name: 'justification_notes', type: 'text', nullable: true, comment: 'Provided justification.' })
  declare justificationNotes: string | null;

  @Column({ name: 'ip_address', type: 'varchar', length: 64, nullable: true, comment: 'Origin IP address.' })
  declare ipAddress: string | null;
}
