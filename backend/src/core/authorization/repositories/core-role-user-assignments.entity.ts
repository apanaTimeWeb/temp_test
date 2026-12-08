// RESPONSIBILITY: MASTER_DB persistence schema for role_user_assignments; owned exclusively by platform authorization.
import { Entity, Column, Check, Index, ManyToOne, JoinColumn } from 'typeorm';
import { BaseMasterEntity } from '@/core/entities/base-master.entity.js';

/**
 * MASTER_DB persistence schema for role_user_assignments; owned exclusively by platform authorization.
 * Maps persistence table `role_user_assignments`.
 */
@Entity("role_user_assignments")
@Check("CHK_role_user_assignments_rule_1", "branch_ref_id IS NULL OR library_id IS NOT NULL")
@Index("IDX_role_user_assignments_role_id", ["roleId"])
@Index("IDX_role_user_assignments_user_id", ["userId"])
@Index("IDX_role_user_assignments_library_id", ["libraryId"])
@Index("IDX_role_user_assignments_branch_ref_id", ["branchRefId"])
@Index("IDX_role_user_assignments_created_at", ["createdAt"])
@Index("IDX_role_user_assignments_expires_at", ["expiresAt"])
@Index("UQ_role_user_assignments_platform_live", ["roleId","userId"], { unique: true, where: "deleted_at IS NULL AND library_id IS NULL AND branch_ref_id IS NULL" })
@Index("UQ_role_user_assignments_library_live", ["roleId","userId","libraryId"], { unique: true, where: "deleted_at IS NULL AND library_id IS NOT NULL AND branch_ref_id IS NULL" })
@Index("UQ_role_user_assignments_branch_live", ["roleId","userId","libraryId","branchRefId"], { unique: true, where: "deleted_at IS NULL AND library_id IS NOT NULL AND branch_ref_id IS NOT NULL" })
export class CoreRoleUserAssignmentsEntity extends BaseMasterEntity {
  @Column({"name":"role_id","type":"uuid","nullable":false,"comment":"Persisted role id value for role_user_assignments records."})
  declare roleId: string;

  @Column({"name":"user_id","type":"uuid","nullable":false,"comment":"Persisted user id value for role_user_assignments records."})
  declare userId: string;

  @Column({"name":"library_id","type":"uuid","nullable":true,"comment":"Persisted library id value for role_user_assignments records."})
  declare libraryId: string | null;

  @Column({"name":"branch_ref_id","type":"uuid","nullable":true,"comment":"Persisted branch ref id value for role_user_assignments records."})
  declare branchRefId: string | null;

  @Column({"name":"expires_at","type":"timestamptz","nullable":true,"comment":"Persisted expires at value for role_user_assignments records."})
  declare expiresAt: Date | null;

  @ManyToOne("CoreRolesEntity", { nullable: false, onDelete: 'RESTRICT', cascade: false })
  @JoinColumn({ name: "role_id", referencedColumnName: "id", foreignKeyConstraintName: "FK_role_user_assignments_roles_role_id" })
  declare roleIdRelation: unknown;

  @ManyToOne("CoreUsersEntity", { nullable: false, onDelete: 'RESTRICT', cascade: false })
  @JoinColumn({ name: "user_id", referencedColumnName: "id", foreignKeyConstraintName: "FK_role_user_assignments_users_user_id" })
  declare userIdRelation: unknown;

  @ManyToOne("CoreLibrariesEntity", { nullable: true, onDelete: 'RESTRICT', cascade: false })
  @JoinColumn({ name: "library_id", referencedColumnName: "id", foreignKeyConstraintName: "FK_role_user_assignments_libraries_library_id" })
  declare libraryIdRelation: unknown;
}
