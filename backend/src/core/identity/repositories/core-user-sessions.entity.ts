// RESPONSIBILITY: MASTER_DB persistence schema for user_sessions; owned exclusively by platform identity.
import { Entity, Column, Check, Index, ManyToOne, JoinColumn } from 'typeorm';
import { BaseMasterEntity } from '@/core/entities/base-master.entity.js';

/**
 * MASTER_DB persistence schema for user_sessions; owned exclusively by platform identity.
 * Maps persistence table `user_sessions`.
 */
@Entity("user_sessions")
@Check("CHK_user_sessions_rule_1", "revision>=0")
@Index("IDX_user_sessions_user_id", ["userId"])
@Index("IDX_user_sessions_status", ["status"])
@Index("IDX_user_sessions_created_at", ["createdAt"])
@Index("IDX_user_sessions_expires_at", ["expiresAt"])
@Index("IDX_user_sessions_user_active", ["userId","status","expiresAt"], { where: "deleted_at IS NULL" })
export class CoreUserSessionsEntity extends BaseMasterEntity {
  @Column({"name":"user_id","type":"uuid","nullable":false,"comment":"Persisted user id value for user_sessions records."})
  declare userId: string;

  @Column({"name":"device","type":"text","nullable":false,"comment":"Persisted device value for user_sessions records."})
  declare device: string;

  @Column({"name":"ip_address","type":"varchar","length":64,"nullable":true,"select":false,"comment":"Persisted ip address value for user_sessions records (excluded from default projections)."})
  declare ipAddress: string | null;

  @Column({"name":"browser","type":"text","nullable":true,"comment":"Persisted browser value for user_sessions records."})
  declare browser: string | null;

  @Column({"name":"location","type":"text","nullable":true,"comment":"Persisted location value for user_sessions records."})
  declare location: string | null;

  @Column({"name":"last_seen_at","type":"timestamptz","nullable":false,"comment":"Persisted last seen at value for user_sessions records."})
  declare lastSeenAt: Date;

  @Column({"name":"status","type":"text","nullable":false,"comment":"Persisted status value for user_sessions records."})
  declare status: string;

  @Column({"name":"started_at","type":"timestamptz","nullable":true,"comment":"Persisted started at value for user_sessions records."})
  declare startedAt: Date | null;

  @Column({"name":"expires_at","type":"timestamptz","nullable":true,"comment":"Persisted expires at value for user_sessions records."})
  declare expiresAt: Date | null;

  @Column({"name":"revoked_at","type":"timestamptz","nullable":true,"comment":"Persisted revoked at value for user_sessions records."})
  declare revokedAt: Date | null;

  @Column({"name":"session_token_hash","type":"text","nullable":true,"select":false,"comment":"Persisted session token hash value for user_sessions records (excluded from default projections)."})
  declare sessionTokenHash: string | null;

  @Column({"name":"revision","type":"int","nullable":false,"comment":"Persisted revision value for user_sessions records."})
  declare revision: number;

  @ManyToOne("CoreUsersEntity", { nullable: false, onDelete: 'RESTRICT', cascade: false })
  @JoinColumn({ name: "user_id", referencedColumnName: "id", foreignKeyConstraintName: "FK_user_sessions_users_user_id" })
  declare userIdRelation: unknown;
}
