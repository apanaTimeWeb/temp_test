// RESPONSIBILITY: MASTER_DB persistence schema for user_login_attempts; owned exclusively by platform identity.
import { Entity, Column, Index, ManyToOne, JoinColumn } from 'typeorm';
import { ImmutableBaseEntity } from '@/core/entities/immutable-base.entity.js';

/**
 * MASTER_DB persistence schema for user_login_attempts; owned exclusively by platform identity.
 * Maps persistence table `user_login_attempts`.
 */
@Entity("user_login_attempts")
@Index("IDX_user_login_attempts_user_id", ["userId"])
@Index("IDX_user_login_attempts_status", ["status"])
@Index("IDX_user_login_attempts_occurred_at", ["occurredAt"])
@Index("IDX_user_login_attempts_created_at", ["createdAt"])
export class CoreUserLoginAttemptsEntity extends ImmutableBaseEntity {
  @Column({"name":"user_id","type":"uuid","nullable":true,"comment":"Persisted user id value for user_login_attempts records."})
  declare userId: string | null;

  @Column({"name":"occurred_at","type":"timestamptz","nullable":false,"comment":"Persisted occurred at value for user_login_attempts records."})
  declare occurredAt: Date;

  @Column({"name":"ip_address","type":"inet","nullable":true,"select":false,"comment":"Persisted ip address value for user_login_attempts records (excluded from default projections)."})
  declare ipAddress: string | null;

  @Column({"name":"device","type":"text","nullable":true,"comment":"Persisted device value for user_login_attempts records."})
  declare device: string | null;

  @Column({"name":"browser","type":"text","nullable":true,"comment":"Persisted browser value for user_login_attempts records."})
  declare browser: string | null;

  @Column({"name":"location","type":"varchar","length":120,"nullable":true,"comment":"Persisted safe client location label (e.g. proxy geo header or Local Network) for user_login_attempts records."})
  declare location: string | null;

  @Column({"name":"status","type":"text","nullable":false,"comment":"Persisted status value for user_login_attempts records."})
  declare status: string;

  @Column({"name":"failure_reason","type":"text","nullable":true,"comment":"Persisted failure reason value for user_login_attempts records."})
  declare failureReason: string | null;

  @ManyToOne("CoreUsersEntity", { nullable: true, onDelete: 'RESTRICT', cascade: false })
  @JoinColumn({ name: "user_id", referencedColumnName: "id", foreignKeyConstraintName: "FK_user_login_attempts_users_user_id" })
  declare userIdRelation: unknown;
}
