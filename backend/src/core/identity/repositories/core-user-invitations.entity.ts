// RESPONSIBILITY: MASTER_DB persistence schema for user_invitations; owned exclusively by platform identity.
import { Entity, Column, Unique, Check, Index, ManyToOne, JoinColumn } from 'typeorm';
import { BaseMutableEntity } from '@/core/entities/base-mutable.entity.js';

/**
 * MASTER_DB persistence schema for user_invitations; owned exclusively by platform identity.
 * Maps persistence table `user_invitations`.
 */
@Entity("user_invitations")
@Unique("UQ_user_invitations_token_digest", ["tokenDigest"])
@Check("CHK_user_invitations_rule_1", "consumed_at IS NULL OR consumed_at <= expires_at")
@Check("CHK_user_invitations_rule_2", "expires_at > created_at")
@Check("CHK_user_invitations_rule_3", "consumed_at IS NULL OR consumed_at >= created_at")
@Check("CHK_user_invitations_rule_4", "revoked_at IS NULL OR revoked_at >= created_at")
@Check("CHK_user_invitations_rule_5", "NOT (consumed_at IS NOT NULL AND revoked_at IS NOT NULL)")
@Index("IDX_user_invitations_library_id", ["libraryId"])
@Index("IDX_user_invitations_user_id", ["userId"])
export class CoreUserInvitationsEntity extends BaseMutableEntity {
  @Column({"name":"library_id","type":"uuid","nullable":false,"comment":"Persisted library id value for user_invitations records."})
  declare libraryId: string;

  @Column({"name":"user_id","type":"uuid","nullable":true,"comment":"Persisted user id value for user_invitations records."})
  declare userId: string | null;

  @Column({"name":"recipient_email","type":"text","nullable":false,"comment":"Persisted recipient email value for user_invitations records."})
  declare recipientEmail: string;

  @Column({"name":"token_digest","type":"text","nullable":false,"select":false,"comment":"Persisted token digest value for user_invitations records (excluded from default projections)."})
  declare tokenDigest: string;

  @Column({"name":"expires_at","type":"timestamptz","nullable":false,"comment":"Persisted expires at value for user_invitations records."})
  declare expiresAt: Date;

  @Column({"name":"consumed_at","type":"timestamptz","nullable":true,"comment":"Persisted consumed at value for user_invitations records."})
  declare consumedAt: Date | null;

  @Column({"name":"revoked_at","type":"timestamptz","nullable":true,"comment":"Persisted revoked at value for user_invitations records."})
  declare revokedAt: Date | null;

  @ManyToOne("CoreLibrariesEntity", { nullable: false, onDelete: 'RESTRICT', cascade: false })
  @JoinColumn({ name: "library_id", referencedColumnName: "id", foreignKeyConstraintName: "FK_user_invitations_libraries_library_id" })
  declare libraryIdRelation: unknown;

  @ManyToOne("CoreUsersEntity", { nullable: true, onDelete: 'RESTRICT', cascade: false })
  @JoinColumn({ name: "user_id", referencedColumnName: "id", foreignKeyConstraintName: "FK_user_invitations_users_user_id" })
  declare userIdRelation: unknown;
}
