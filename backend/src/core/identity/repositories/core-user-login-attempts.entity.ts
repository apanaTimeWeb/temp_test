// RESPONSIBILITY: MASTER_DB persistence schema for user_login_attempts; owned exclusively by platform identity.
import { Entity, Column, Index, ManyToOne, JoinColumn } from 'typeorm';
import { ImmutableBaseEntity } from '../../entities/immutable-base.entity.js';

@Entity("user_login_attempts")
@Index("IDX_user_login_attempts_user_id", ["userId"])
@Index("IDX_user_login_attempts_status", ["status"])
@Index("IDX_user_login_attempts_occurred_at", ["occurredAt"])
@Index("IDX_user_login_attempts_created_at", ["createdAt"])
export class CoreUserLoginAttemptsEntity extends ImmutableBaseEntity {
  @Column({"name":"user_id","type":"uuid","nullable":true})
  declare userId: string | null;

  @Column({"name":"occurred_at","type":"timestamptz","nullable":false})
  declare occurredAt: Date;

  @Column({"name":"ip_address","type":"inet","nullable":true})
  declare ipAddress: string | null;

  @Column({"name":"device","type":"text","nullable":true})
  declare device: string | null;

  @Column({"name":"browser","type":"text","nullable":true})
  declare browser: string | null;

  @Column({"name":"status","type":"text","nullable":false})
  declare status: string;

  @Column({"name":"failure_reason","type":"text","nullable":true})
  declare failureReason: string | null;

  @ManyToOne("CoreUsersEntity", { nullable: true, onDelete: 'RESTRICT', cascade: false })
  @JoinColumn({ name: "user_id", referencedColumnName: "id", foreignKeyConstraintName: "FK_user_login_attempts_users_user_id" })
  declare userIdRelation: unknown;
}
