// RESPONSIBILITY: MASTER_DB persistence schema for permissions; owned exclusively by platform authorization.
import { Entity, Column, Unique, Index, OneToMany } from 'typeorm';
import { BaseMasterEntity } from '@/core/entities/base-master.entity.js';

/**
 * MASTER_DB persistence schema for permissions; owned exclusively by platform authorization.
 * Maps persistence table `permissions`.
 */
@Entity("permissions")
@Unique("UQ_permissions_permission_key", ["permissionKey"])
@Index("IDX_permissions_created_at", ["createdAt"])
export class CorePermissionsEntity extends BaseMasterEntity {
  @Column({"name":"permission_key","type":"text","nullable":false,"comment":"Persisted permission key value for permissions records."})
  declare permissionKey: string;

  @Column({"name":"module_key","type":"text","nullable":false,"comment":"Persisted module key value for permissions records."})
  declare moduleKey: string;

  @Column({"name":"action_key","type":"text","nullable":false,"comment":"Persisted action key value for permissions records."})
  declare actionKey: string;

  @Column({"name":"description","type":"text","nullable":true,"comment":"Persisted description value for permissions records."})
  declare description: string | null;

  @OneToMany("CorePermissionRoleAssignmentsEntity", "permissionIdRelation")
  declare roleAssignments: unknown[];
}
