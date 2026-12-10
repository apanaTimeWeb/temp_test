// RESPONSIBILITY: MASTER_DB persistence schema for roles; owned exclusively by platform authorization.
import { Entity, Column, Check, Index, OneToMany } from 'typeorm';
import { BaseMasterEntity } from '@/core/entities/base-master.entity.js';

/**
 * MASTER_DB persistence schema for roles; owned exclusively by platform authorization.
 * Maps persistence table `roles`.
 */
@Entity("roles")
@Check("CHK_roles_rule_1", "revision>=0")
@Check("CHK_roles_rule_2", "length(btrim(name)) > 0")
@Index("IDX_roles_created_at", ["createdAt"])
export class CoreRolesEntity extends BaseMasterEntity {
  @Column({"name":"name","type":"text","nullable":false,"comment":"Persisted name value for roles records."})
  declare name: string;

  @Column({"name":"description","type":"text","nullable":false,"comment":"Persisted description value for roles records."})
  declare description: string;

  @Column({"name":"role_category","type":"text","nullable":true,"comment":"Persisted role category value for roles records."})
  declare roleCategory: string | null;

  @Column({"name":"scope","type":"text","nullable":true,"comment":"Persisted scope value for roles records."})
  declare scope: string | null;

  @Column({"name":"is_system_role","type":"bool","nullable":true,"comment":"Persisted is system role value for roles records."})
  declare isSystemRole: boolean | null;

  @Column({"name":"temporary_expiry_allowed","type":"bool","nullable":true,"comment":"Persisted temporary expiry allowed value for roles records."})
  declare temporaryExpiryAllowed: boolean | null;

  @Column({"name":"revision","type":"int","nullable":false,"comment":"Persisted revision value for roles records."})
  declare revision: number;

  @OneToMany("CorePermissionRoleAssignmentsEntity", "roleIdRelation")
  declare permissionAssignments: unknown[];

  @OneToMany("CoreRoleUserAssignmentsEntity", "roleIdRelation")
  declare userAssignments: unknown[];
}
