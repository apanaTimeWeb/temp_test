// RESPONSIBILITY: MASTER_DB persistence schema for user_mfa_enrollments; owned exclusively by platform identity.
import { Entity, Column, Unique, Index, ManyToOne, JoinColumn } from 'typeorm';
import { BaseMasterEntity } from '../../entities/base-master.entity.js';

@Entity("user_mfa_enrollments")
@Unique("UQ_user_mfa_enrollments_user_id_method", ["userId","method"])
@Index("IDX_user_mfa_enrollments_user_id", ["userId"])
@Index("IDX_user_mfa_enrollments_status", ["status"])
@Index("IDX_user_mfa_enrollments_created_at", ["createdAt"])
export class CoreUserMfaEnrollmentsEntity extends BaseMasterEntity {
  @Column({"name":"user_id","type":"uuid","nullable":false})
  declare userId: string;

  @Column({"name":"method","type":"text","nullable":false})
  declare method: string;

  @Column({"name":"status","type":"text","nullable":false})
  declare status: string;

  @Column({"name":"enrolled_at","type":"timestamptz","nullable":true})
  declare enrolledAt: Date | null;

  @Column({"name":"last_verified_at","type":"timestamptz","nullable":true})
  declare lastVerifiedAt: Date | null;

  @Column({"name":"secret_ref","type":"text","nullable":true,"select":false})
  declare secretRef: string | null;

  @ManyToOne("CoreUsersEntity", { nullable: false, onDelete: 'RESTRICT', cascade: false })
  @JoinColumn({ name: "user_id", referencedColumnName: "id", foreignKeyConstraintName: "FK_user_mfa_enrollments_users_user_id" })
  declare userIdRelation: unknown;
}
