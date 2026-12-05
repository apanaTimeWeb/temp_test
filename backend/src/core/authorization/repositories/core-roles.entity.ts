// RESPONSIBILITY: MASTER_DB persistence schema for roles; owned exclusively by platform authorization.
import { Entity, Column, Check, Index } from 'typeorm';
import { BaseMasterEntity } from '../../entities/base-master.entity.js';

@Entity("roles")
@Check("CHK_roles_rule_1", "revision>=0")
@Check("CHK_roles_rule_2", "length(btrim(name)) > 0")
@Index("IDX_roles_created_at", ["createdAt"])
export class CoreRolesEntity extends BaseMasterEntity {
  @Column({"name":"name","type":"text","nullable":false})
  declare name: string;

  @Column({"name":"description","type":"text","nullable":false})
  declare description: string;

  @Column({"name":"role_category","type":"text","nullable":true})
  declare roleCategory: string | null;

  @Column({"name":"scope","type":"text","nullable":true})
  declare scope: string | null;

  @Column({"name":"is_system_role","type":"bool","nullable":true})
  declare isSystemRole: boolean | null;

  @Column({"name":"temporary_expiry_allowed","type":"bool","nullable":true})
  declare temporaryExpiryAllowed: boolean | null;

  @Column({"name":"revision","type":"int","nullable":false})
  declare revision: number;
}
