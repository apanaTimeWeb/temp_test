// RESPONSIBILITY: Unregistered persistence candidate only; no audience, dispatch, logging or access authority.
import { Entity, Column, Check, Index, Unique, ManyToOne, JoinColumn } from 'typeorm';
import { BaseMutableEntity } from '@/core/entities/base-mutable.entity.js';

/**
 * Unregistered persistence candidate only; no audience, dispatch, logging or access authority.
 * Maps persistence table `support_access_grants`.
 */
@Entity("support_access_grants")
@Check("CHK_support_access_grant_different_actor", "grantee_user_id <> grantor_user_id")
@Check("CHK_support_access_grant_expiry", "expires_at > granted_at")
@Check("CHK_support_access_grant_revocation", "revoked_at IS NULL OR revoked_at >= granted_at")
@Check("CHK_support_access_grant_scope", "scope_key ~ '^[a-z][a-z0-9._:-]{0,127}$'")
@Check("CHK_support_access_grant_reason", "length(btrim(justification)) BETWEEN 1 AND 2000")
@Check("CHK_support_access_grant_time", "updated_at >= created_at")
@Index("IDX_support_access_grant_ticket_library", ["ticketId", "libraryId"])
@Index("IDX_support_access_grant_grantee_expiry", ["granteeUserId", "expiresAt"])
@Index("IDX_support_access_grant_grantor", ["grantorUserId"])
@Index("IDX_support_access_grant_library", ["libraryId"])
@Unique("UQ_support_access_grant_audit", ["auditLogId"])
export class CoreAuthorizationSupportAccessGrantEntity extends BaseMutableEntity {
  @Column({"name":"ticket_id","type":"uuid","nullable":false,"comment":"Persisted ticket id value for support_access_grants records."}) declare ticketId: string;
  @Column({"name":"library_id","type":"uuid","nullable":false,"comment":"Persisted library id value for support_access_grants records."}) declare libraryId: string;
  @ManyToOne("CoreLibrariesEntity", {nullable:false,onDelete:"RESTRICT",cascade:false})
  @JoinColumn({name:"library_id",referencedColumnName:"id",foreignKeyConstraintName:"FK_support_access_grant_library_id"})
  declare libraryIdRelation: unknown;
  @Column({"name":"grantee_user_id","type":"uuid","nullable":false,"comment":"Persisted grantee user id value for support_access_grants records."}) declare granteeUserId: string;
  @ManyToOne("CoreUsersEntity", {nullable:false,onDelete:"RESTRICT",cascade:false})
  @JoinColumn({name:"grantee_user_id",referencedColumnName:"id",foreignKeyConstraintName:"FK_support_access_grant_grantee_user_id"})
  declare granteeUserIdRelation: unknown;
  @Column({"name":"grantor_user_id","type":"uuid","nullable":false,"comment":"Persisted grantor user id value for support_access_grants records."}) declare grantorUserId: string;
  @ManyToOne("CoreUsersEntity", {nullable:false,onDelete:"RESTRICT",cascade:false})
  @JoinColumn({name:"grantor_user_id",referencedColumnName:"id",foreignKeyConstraintName:"FK_support_access_grant_grantor_user_id"})
  declare grantorUserIdRelation: unknown;
  @Column({"name":"scope_key","type":"text","nullable":false,"comment":"Persisted scope key value for support_access_grants records."}) declare scopeKey: string;
  @Column({"name":"justification","type":"text","nullable":false,"select":false,"comment":"Persisted justification value for support_access_grants records (excluded from default projections)."}) declare justification: string;
  @Column({"name":"granted_at","type":"timestamptz","nullable":false,"comment":"Persisted granted at value for support_access_grants records."}) declare grantedAt: Date;
  @Column({"name":"expires_at","type":"timestamptz","nullable":false,"comment":"Persisted expires at value for support_access_grants records."}) declare expiresAt: Date;
  @Column({"name":"revoked_at","type":"timestamptz","nullable":true,"comment":"Persisted revoked at value for support_access_grants records."}) declare revokedAt: Date | null;
  @Column({"name":"audit_log_id","type":"uuid","nullable":false,"comment":"Persisted audit log id value for support_access_grants records."}) declare auditLogId: string;
  @ManyToOne("CoreAuditLogsEntity", {nullable:false,onDelete:"RESTRICT",cascade:false})
  @JoinColumn({name:"audit_log_id",referencedColumnName:"id",foreignKeyConstraintName:"FK_support_access_grant_audit_log_id"})
  declare auditLogIdRelation: unknown;
  @ManyToOne("SuperadminSupportTicketsSupportTicketEntity", {nullable:false,onDelete:"RESTRICT",cascade:false})
  @JoinColumn([{name:"ticket_id",referencedColumnName:"id",foreignKeyConstraintName:"FK_support_access_grant_ticket_library"},{name:"library_id",referencedColumnName:"libraryId",foreignKeyConstraintName:"FK_support_access_grant_ticket_library"}])
  declare ticketRelation: unknown;
}
