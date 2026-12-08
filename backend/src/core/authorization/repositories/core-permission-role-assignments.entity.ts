// RESPONSIBILITY: MASTER_DB persistence schema for permission_role_assignments; owned exclusively by platform authorization.
import { Entity, Column, Unique, Index, ManyToOne, JoinColumn } from 'typeorm';
import { BaseMasterEntity } from '@/core/entities/base-master.entity.js';

/**
 * MASTER_DB persistence schema for permission_role_assignments; owned exclusively by platform authorization.
 * Maps persistence table `permission_role_assignments`.
 */
@Entity("permission_role_assignments")
@Unique("UQ_permission_role_assignments_role_id_permission_id", ["roleId","permissionId"])
@Index("IDX_permission_role_assignments_role_id", ["roleId"])
@Index("IDX_permission_role_assignments_permission_id", ["permissionId"])
@Index("IDX_permission_role_assignments_created_at", ["createdAt"])
export class CorePermissionRoleAssignmentsEntity extends BaseMasterEntity {
  @Column({"name":"role_id","type":"uuid","nullable":false,"comment":"Persisted role id value for permission_role_assignments records."})
  declare roleId: string;

  @Column({"name":"permission_id","type":"uuid","nullable":false,"comment":"Persisted permission id value for permission_role_assignments records."})
  declare permissionId: string;

  @ManyToOne("CoreRolesEntity", { nullable: false, onDelete: 'RESTRICT', cascade: false })
  @JoinColumn({ name: "role_id", referencedColumnName: "id", foreignKeyConstraintName: "FK_permission_role_assignments_roles_role_id" })
  declare roleIdRelation: unknown;

  @ManyToOne("CorePermissionsEntity", { nullable: false, onDelete: 'RESTRICT', cascade: false })
  @JoinColumn({ name: "permission_id", referencedColumnName: "id", foreignKeyConstraintName: "FK_permission_role_assignments_permissions_permission_id" })
  declare permissionIdRelation: unknown;
}
