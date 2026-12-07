// RESPONSIBILITY: TENANT_DB entity for branch-level admin configuration extensions (Rule 39A preserves `branches` ownership in superadmin).
// FLOW: AdminSettingsBranchesRepository -> AdminSettingsBranchesBranchSettingEntity -> PostgreSQL (admin_branch_settings).
import { Check, Column, Entity, Index, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { BaseBranchScopedEntity } from '../../../../../core/entities/base-branch-scoped.entity.js';
import { SuperadminBranchesOverviewBranchEntity } from '../../../../../backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-branch.entity.js';

export enum AdminBranchOperationalStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
}

/**
 * TENANT_DB schema for branch-scoped operational settings managed by Admin.
 */
@Entity('admin_branch_settings')
@Unique('UQ_adm_br_set_gym_branch', ['gymId', 'branchId'])
@Index('IDX_adm_br_set_gym_status', ['gymId', 'status'])
@Check('CHK_adm_br_set_cap', 'total_capacity >= 0')
export class AdminSettingsBranchesBranchSettingEntity extends BaseBranchScopedEntity {
  @ManyToOne(() => SuperadminBranchesOverviewBranchEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'branch_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_adm_br_set_branch_id' })
  declare branch?: SuperadminBranchesOverviewBranchEntity;
  @Column({ name: 'manager_name', type: 'varchar', length: 120, nullable: true, comment: 'Assigned branch manager display name.' })
  declare managerName: string | null;

  @Column({ name: 'timing_label', type: 'varchar', length: 120, nullable: true, comment: 'Branch operating hours summary.' })
  declare timingLabel: string | null;

  @Column({ name: 'total_capacity', type: 'integer', default: 0, comment: 'Configured total seating capacity.' })
  declare totalCapacity: number;

  @Column({ name: 'status', type: 'enum', enum: AdminBranchOperationalStatus, default: AdminBranchOperationalStatus.ACTIVE, comment: 'Operational status.' })
  declare status: AdminBranchOperationalStatus;
}
