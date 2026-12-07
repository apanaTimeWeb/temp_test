// RESPONSIBILITY: MASTER_DB persistence schema for user_sessions; owned exclusively by platform identity.
import { Entity, Column, Check, Index, ManyToOne, JoinColumn } from 'typeorm';
import { BaseMasterEntity } from '../../entities/base-master.entity.js';

@Entity("user_sessions")
@Check("CHK_user_sessions_rule_1", "revision>=0")
@Index("IDX_user_sessions_user_id", ["userId"])
@Index("IDX_user_sessions_status", ["status"])
@Index("IDX_user_sessions_created_at", ["createdAt"])
@Index("IDX_user_sessions_expires_at", ["expiresAt"])
export class CoreUserSessionsEntity extends BaseMasterEntity {
  @Column({"name":"user_id","type":"uuid","nullable":false})
  declare userId: string;

  @Column({"name":"device","type":"text","nullable":false})
  declare device: string;

  @Column({"name":"ip_address","type":"varchar","length":64,"nullable":true})
  declare ipAddress: string | null;

  @Column({"name":"browser","type":"text","nullable":true})
  declare browser: string | null;

  @Column({"name":"location","type":"text","nullable":true})
  declare location: string | null;

  @Column({"name":"last_seen_at","type":"timestamptz","nullable":false})
  declare lastSeenAt: Date;

  @Column({"name":"status","type":"text","nullable":false})
  declare status: string;

  @Column({"name":"started_at","type":"timestamptz","nullable":true})
  declare startedAt: Date | null;

  @Column({"name":"expires_at","type":"timestamptz","nullable":true})
  declare expiresAt: Date | null;

  @Column({"name":"revoked_at","type":"timestamptz","nullable":true})
  declare revokedAt: Date | null;

  @Column({"name":"session_token_hash","type":"text","nullable":true,"select":false})
  declare sessionTokenHash: string | null;

  @Column({"name":"revision","type":"int","nullable":false})
  declare revision: number;

  @ManyToOne("CoreUsersEntity", { nullable: false, onDelete: 'RESTRICT', cascade: false })
  @JoinColumn({ name: "user_id", referencedColumnName: "id", foreignKeyConstraintName: "FK_user_sessions_users_user_id" })
  declare userIdRelation: unknown;
}
