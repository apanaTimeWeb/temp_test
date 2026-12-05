// RESPONSIBILITY: MASTER_DB persistence schema for users; owned exclusively by platform identity.
import { Entity, Column, Unique, Check, Index } from 'typeorm';
import { BaseMasterEntity } from '../../entities/base-master.entity.js';

@Entity("users")
@Unique("UQ_users_email", ["email"])
@Check("CHK_users_rule_1", "revision>=0")
@Check("CHK_users_rule_2", "length(btrim(email)) > 0")
@Index("IDX_users_status", ["status"])
@Index("IDX_users_created_at", ["createdAt"])
export class CoreUsersEntity extends BaseMasterEntity {
  @Column({"name":"display_name","type":"text","nullable":false})
  declare displayName: string;

  @Column({"name":"email","type":"text","nullable":false})
  declare email: string;

  @Column({"name":"username","type":"text","nullable":true})
  declare username: string | null;

  @Column({"name":"phone","type":"text","nullable":true})
  declare phone: string | null;

  @Column({"name":"status","type":"text","nullable":false})
  declare status: string;

  @Column({"name":"revision","type":"int","nullable":false})
  declare revision: number;

  @Column({"name":"password_hash","type":"text","nullable":true,"select":false})
  declare passwordHash: string | null;
}
