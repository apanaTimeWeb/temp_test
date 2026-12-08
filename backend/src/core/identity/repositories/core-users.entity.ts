// RESPONSIBILITY: MASTER_DB persistence schema for users; owned exclusively by platform identity.
import { Entity, Column, Unique, Check, Index, OneToMany } from 'typeorm';
import { BaseMasterEntity } from '@/core/entities/base-master.entity.js';

/**
 * MASTER_DB persistence schema for users; owned exclusively by platform identity.
 * Maps persistence table `users`.
 */
@Entity("users")
@Unique("UQ_users_email", ["email"])
@Check("CHK_users_rule_1", "revision>=0")
@Check("CHK_users_rule_2", "length(btrim(email)) > 0")
@Index("IDX_users_status", ["status"])
@Index("IDX_users_created_at", ["createdAt"])
export class CoreUsersEntity extends BaseMasterEntity {
  @Column({"name":"display_name","type":"text","nullable":false,"comment":"Persisted display name value for users records."})
  declare displayName: string;

  @Column({"name":"email","type":"text","nullable":false,"comment":"Persisted email value for users records."})
  declare email: string;

  @Column({"name":"username","type":"text","nullable":true,"comment":"Persisted username value for users records."})
  declare username: string | null;

  @Column({"name":"phone","type":"text","nullable":true,"comment":"Persisted phone value for users records."})
  declare phone: string | null;

  @Column({"name":"status","type":"text","nullable":false,"comment":"Persisted status value for users records."})
  declare status: string;

  @Column({"name":"revision","type":"int","nullable":false,"comment":"Persisted revision value for users records."})
  declare revision: number;

  @Column({"name":"password_hash","type":"text","nullable":true,"select":false,"comment":"Persisted password hash value for users records (excluded from default projections)."})
  declare passwordHash: string | null;

  @Column({"name":"locked_at","type":"timestamptz","nullable":true,"comment":"Persisted account lock timestamp for users security control."})
  declare lockedAt: Date | null;

  @Column({"name":"lock_reason","type":"text","nullable":true,"select":false,"comment":"Persisted security lock reason for users records (excluded from default projections)."})
  declare lockReason: string | null;

  @OneToMany("CoreUserInvitationsEntity", "userIdRelation")
  declare invitations: unknown[];

  @OneToMany("CoreUserLoginAttemptsEntity", "userIdRelation")
  declare loginAttempts: unknown[];

  @OneToMany("CoreUserMfaEnrollmentsEntity", "userIdRelation")
  declare mfaEnrollments: unknown[];

  @OneToMany("CoreUserSessionsEntity", "userIdRelation")
  declare sessions: unknown[];
}
