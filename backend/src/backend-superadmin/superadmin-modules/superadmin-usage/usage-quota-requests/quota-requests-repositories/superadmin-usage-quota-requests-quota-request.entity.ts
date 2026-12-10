// RESPONSIBILITY: Conditional MASTER_DB quota-request persistence, not quota or billing authority.
// FLOW: repositories -> SuperadminUsageQuotaRequestsQuotaRequestEntity -> table superadmin_usage_quota_requests

import {Entity, Column, Check, Index, ManyToOne, JoinColumn} from 'typeorm';

import {BaseMasterEntity} from '@/core/entities/base-master.entity.js';

/**
 * Conditional MASTER_DB quota-request persistence, not quota or billing authority.
 * Maps persistence table `superadmin_usage_quota_requests`.
 */
@Entity('superadmin_usage_quota_requests')
@Check('CHK_superadmin_usage_quota_requests_resource', "resource_type IN ('BRANCH','ADMIN','STAFF','MEMBER','STORAGE','SMS','WHATSAPP','API')")
@Check('CHK_superadmin_usage_quota_requests_quantities', "current_usage >= 0 AND current_limit >= 0 AND requested_limit > current_limit")
@Check('CHK_superadmin_usage_quota_requests_text', "length(btrim(unit)) BETWEEN 1 AND 32 AND length(btrim(business_justification)) BETWEEN 1 AND 4000")
@Check('CHK_superadmin_usage_quota_requests_revision', "revision >= 0")
@Check('CHK_superadmin_usage_quota_requests_pending_only', "status = 'PENDING' AND reviewed_by_id IS NULL AND reviewed_at IS NULL AND review_notes IS NULL AND rejection_reason IS NULL AND approved_limit IS NULL AND addon_fee_minor IS NULL AND currency IS NULL")
@Check('CHK_superadmin_usage_quota_requests_not_deleted', "deleted_at IS NULL")
@Index('IDX_superadmin_usage_quota_requests_library_status', ['libraryId','status','submittedAt'])
@Index('IDX_superadmin_usage_quota_requests_submitter', ['submittedById'])
@Index('IDX_superadmin_usage_quota_requests_reviewer', ['reviewedById'])
@Index('IDX_sa_quota_requests_status_res_time', ['status','resourceType','submittedAt'])
export class SuperadminUsageQuotaRequestsQuotaRequestEntity extends BaseMasterEntity {
  @Column({"name":"library_id","type":"uuid","nullable":false,"comment":"Persisted library id value for superadmin_usage_quota_requests records."})
  declare libraryId: string;

  @Column({"name":"resource_type","type":"text","nullable":false,"comment":"Persisted resource type value for superadmin_usage_quota_requests records."})
  declare resourceType: string;

  @Column({"name":"current_usage","type":"bigint","nullable":false,"comment":"Persisted current usage value for superadmin_usage_quota_requests records."})
  declare currentUsage: string;

  @Column({"name":"current_limit","type":"bigint","nullable":false,"comment":"Persisted current limit value for superadmin_usage_quota_requests records."})
  declare currentLimit: string;

  @Column({"name":"requested_limit","type":"bigint","nullable":false,"comment":"Persisted requested limit value for superadmin_usage_quota_requests records."})
  declare requestedLimit: string;

  @Column({"name":"unit","type":"text","nullable":false,"comment":"Persisted unit value for superadmin_usage_quota_requests records."})
  declare unit: string;

  @Column({"name":"business_justification","type":"text","nullable":false,"comment":"Persisted business justification value for superadmin_usage_quota_requests records."})
  declare businessJustification: string;

  @Column({"name":"submitted_by_id","type":"uuid","nullable":false,"comment":"Persisted submitted by id value for superadmin_usage_quota_requests records."})
  declare submittedById: string;

  @Column({"name":"submitted_at","type":"timestamptz","nullable":false,"comment":"Persisted submitted at value for superadmin_usage_quota_requests records."})
  declare submittedAt: Date;

  @Column({"name":"status","type":"text","nullable":false,"comment":"Persisted status value for superadmin_usage_quota_requests records."})
  declare status: string;

  @Column({"name":"revision","type":"int","nullable":false,"comment":"Persisted revision value for superadmin_usage_quota_requests records."})
  declare revision: number;

  @Column({"name":"reviewed_by_id","type":"uuid","nullable":true,"comment":"Persisted reviewed by id value for superadmin_usage_quota_requests records."})
  declare reviewedById: string | null;

  @Column({"name":"reviewed_at","type":"timestamptz","nullable":true,"comment":"Persisted reviewed at value for superadmin_usage_quota_requests records."})
  declare reviewedAt: Date | null;

  @Column({"name":"review_notes","type":"text","nullable":true,"comment":"Persisted review notes value for superadmin_usage_quota_requests records."})
  declare reviewNotes: string | null;

  @Column({"name":"rejection_reason","type":"text","nullable":true,"comment":"Persisted rejection reason value for superadmin_usage_quota_requests records."})
  declare rejectionReason: string | null;

  @Column({"name":"approved_limit","type":"bigint","nullable":true,"comment":"Persisted approved limit value for superadmin_usage_quota_requests records."})
  declare approvedLimit: string | null;

  @Column({"name":"addon_fee_minor","type":"bigint","nullable":true,"comment":"Persisted addon fee minor value for superadmin_usage_quota_requests records."})
  declare addonFeeMinor: string | null;

  @Column({"name":"currency","type":"varchar","nullable":true,"length":3,"comment":"Persisted currency value for superadmin_usage_quota_requests records."})
  declare currency: string | null;
  @ManyToOne('CoreLibrariesEntity', {nullable:false,onDelete:'RESTRICT',cascade:false})
  @JoinColumn({name:'library_id',referencedColumnName:'id',foreignKeyConstraintName:'FK_superadmin_usage_quota_requests_library'})
  declare libraryRelation: unknown;

  @ManyToOne('CoreUsersEntity', {nullable:false,onDelete:'RESTRICT',cascade:false})
  @JoinColumn({name:'submitted_by_id',referencedColumnName:'id',foreignKeyConstraintName:'FK_superadmin_usage_quota_requests_submitter'})
  declare submitterRelation: unknown;

  @ManyToOne('CoreUsersEntity', {nullable:true,onDelete:'RESTRICT',cascade:false})
  @JoinColumn({name:'reviewed_by_id',referencedColumnName:'id',foreignKeyConstraintName:'FK_superadmin_usage_quota_requests_reviewer'})
  declare reviewerRelation: unknown;
}
