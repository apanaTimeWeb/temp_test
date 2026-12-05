// RESPONSIBILITY: TENANT_DB schema, sole owner superadmin/branches-overview.
import { Entity, Column, Check, Index, ManyToOne, JoinColumn } from 'typeorm';
import { BaseBranchScopedEntity } from '../../../../../core/entities/base-branch-scoped.entity.js';

@Entity('branch_manager_assignments')
@Check('CHK_branch_manager_assignments_interval', "ends_at IS NULL OR ends_at > starts_at")
@Check('CHK_branch_manager_assignments_reason', "reason IS NULL OR length(btrim(reason)) >= 5")
@Index('IDX_branch_manager_assignments_gym_id_branch_id_starts_at', ["gymId","branchId","startsAt"])
@Index('IDX_branch_manager_assignments_user_id', ["userId"])
@Index('IDX_branch_manager_assignments_gym_id_user_id', ["gymId","userId"])
@Index('UQ_branch_manager_assignments_active', ["gymId","branchId"], { unique: true, where: "ends_at IS NULL AND deleted_at IS NULL" })
export class SuperadminBranchesOverviewManagerAssignmentEntity extends BaseBranchScopedEntity {
  @Column({"name":"user_id","type":"uuid","nullable":false})
  declare userId: string;

  @Column({"name":"starts_at","type":"timestamptz","nullable":false})
  declare startsAt: Date;

  @Column({"name":"ends_at","type":"timestamptz","nullable":true})
  declare endsAt: Date | null;

  @Column({"name":"reason","type":"text","nullable":true})
  declare reason: string | null;

  @ManyToOne('SuperadminBranchesOverviewBranchEntity', { nullable: false, onDelete: 'RESTRICT', cascade: false })
  @JoinColumn([{"name":"gym_id","referencedColumnName":"gymId","foreignKeyConstraintName":"FK_branch_manager_assignments_branches_gym_id_branch_id"},{"name":"branch_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_branch_manager_assignments_branches_gym_id_branch_id"}])
  declare branchRelation: unknown;
}
