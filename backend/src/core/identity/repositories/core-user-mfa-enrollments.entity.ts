// RESPONSIBILITY: MASTER_DB persistence schema for user_mfa_enrollments; owned exclusively by platform identity.
import { Entity, Column, Unique, Index, ManyToOne, JoinColumn } from 'typeorm';
import { BaseMasterEntity } from '@/core/entities/base-master.entity.js';

/**
 * MASTER_DB persistence schema for user_mfa_enrollments; owned exclusively by platform identity.
 * Maps persistence table `user_mfa_enrollments`.
 */
@Entity("user_mfa_enrollments")
@Unique("UQ_user_mfa_enrollments_user_id_method", ["userId","method"])
@Index("IDX_user_mfa_enrollments_user_id", ["userId"])
@Index("IDX_user_mfa_enrollments_status", ["status"])
@Index("IDX_user_mfa_enrollments_created_at", ["createdAt"])
export class CoreUserMfaEnrollmentsEntity extends BaseMasterEntity {
  @Column({"name":"user_id","type":"uuid","nullable":false,"comment":"Persisted user id value for user_mfa_enrollments records."})
  declare userId: string;

  @Column({"name":"method","type":"text","nullable":false,"comment":"Persisted method value for user_mfa_enrollments records."})
  declare method: string;

  @Column({"name":"status","type":"text","nullable":false,"comment":"Persisted status value for user_mfa_enrollments records."})
  declare status: string;

  @Column({"name":"enrolled_at","type":"timestamptz","nullable":true,"comment":"Persisted enrolled at value for user_mfa_enrollments records."})
  declare enrolledAt: Date | null;

  @Column({"name":"last_verified_at","type":"timestamptz","nullable":true,"comment":"Persisted last verified at value for user_mfa_enrollments records."})
  declare lastVerifiedAt: Date | null;

  @Column({"name":"secret_ref","type":"text","nullable":true,"select":false,"comment":"Persisted secret ref value for user_mfa_enrollments records (excluded from default projections)."})
  declare secretRef: string | null;

  @ManyToOne("CoreUsersEntity", { nullable: false, onDelete: 'RESTRICT', cascade: false })
  @JoinColumn({ name: "user_id", referencedColumnName: "id", foreignKeyConstraintName: "FK_user_mfa_enrollments_users_user_id" })
  declare userIdRelation: unknown;
}
