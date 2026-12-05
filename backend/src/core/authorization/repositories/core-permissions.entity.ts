// RESPONSIBILITY: MASTER_DB persistence schema for permissions; owned exclusively by platform authorization.
import { Entity, Column, Unique, Index } from 'typeorm';
import { BaseMasterEntity } from '../../entities/base-master.entity.js';

@Entity("permissions")
@Unique("UQ_permissions_permission_key", ["permissionKey"])
@Index("IDX_permissions_created_at", ["createdAt"])
export class CorePermissionsEntity extends BaseMasterEntity {
  @Column({"name":"permission_key","type":"text","nullable":false})
  declare permissionKey: string;

  @Column({"name":"module_key","type":"text","nullable":false})
  declare moduleKey: string;

  @Column({"name":"action_key","type":"text","nullable":false})
  declare actionKey: string;

  @Column({"name":"description","type":"text","nullable":true})
  declare description: string | null;
}
