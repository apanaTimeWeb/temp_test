// RESPONSIBILITY: TENANT_DB schema, sole owner superadmin/branches-overview.
// FLOW: SuperadminBranchesOverviewManagerAssignmentMapper -> SuperadminBranchesOverviewManagerAssignmentEntity -> table branch_manager_assignments

import { Entity, Column, Check, Index, ManyToOne, JoinColumn } from 'typeorm';

import { BaseBranchScopedEntity } from '@/core/entities/base-branch-scoped.entity.js';

/**
 * TENANT_DB schema, sole owner superadmin/branches-overview.
 * Maps persistence table `branch_manager_assignments`.
 */
@Entity('branch_manager_assignments')
@Check('CHK_branch_manager_assignments_interval', "ends_at IS NULL OR ends_at > starts_at")
@Check('CHK_branch_manager_assignments_reason', "reason IS NULL OR length(btrim(reason)) >= 5")
@Index('IDX_branch_manager_assignments_library_id_branch_id_starts_at', ["libraryId","branchId","startsAt"])
@Index('IDX_branch_manager_assignments_user_id', ["userId"])
@Index('IDX_branch_manager_assignments_library_id_user_id', ["libraryId","userId"])
@Index('UQ_branch_manager_assignments_active', ["libraryId","branchId"], { unique: true, where: "ends_at IS NULL AND deleted_at IS NULL" })
export class SuperadminBranchesOverviewManagerAssignmentEntity extends BaseBranchScopedEntity {
  @Column({"name":"user_id","type":"uuid","nullable":false,"comment":"Persisted user id value for branch_manager_assignments records."})
  declare userId: string;

  @Column({"name":"starts_at","type":"timestamptz","nullable":false,"comment":"Persisted starts at value for branch_manager_assignments records."})
  declare startsAt: Date;

  @Column({"name":"ends_at","type":"timestamptz","nullable":true,"comment":"Persisted ends at value for branch_manager_assignments records."})
  declare endsAt: Date | null;

  @Column({"name":"reason","type":"text","nullable":true,"comment":"Persisted reason value for branch_manager_assignments records."})
  declare reason: string | null;

  @ManyToOne('SuperadminBranchesOverviewBranchEntity', { nullable: false, onDelete: 'RESTRICT', cascade: false })
  @JoinColumn([{"name":"library_id","referencedColumnName":"libraryId","foreignKeyConstraintName":"FK_branch_manager_assignments_branches_library_id_branch_id"},{"name":"branch_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_branch_manager_assignments_branches_library_id_branch_id"}])
  declare branchRelation: unknown;
}
