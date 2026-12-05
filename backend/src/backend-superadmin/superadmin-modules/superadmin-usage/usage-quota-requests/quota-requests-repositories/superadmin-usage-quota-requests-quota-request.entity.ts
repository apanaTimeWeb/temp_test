// RESPONSIBILITY: Conditional MASTER_DB quota-request persistence, not quota or billing authority.
import {Entity, Column, Check, Index, ManyToOne, JoinColumn} from 'typeorm';
import {BaseMasterEntity} from '../../../../../core/entities/base-master.entity.js';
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
export class SuperadminUsageQuotaRequestsQuotaRequestEntity extends BaseMasterEntity {
  @Column({"name":"library_id","type":"uuid","nullable":false})
  declare libraryId: string;

  @Column({"name":"resource_type","type":"text","nullable":false})
  declare resourceType: string;

  @Column({"name":"current_usage","type":"bigint","nullable":false})
  declare currentUsage: string;

  @Column({"name":"current_limit","type":"bigint","nullable":false})
  declare currentLimit: string;

  @Column({"name":"requested_limit","type":"bigint","nullable":false})
  declare requestedLimit: string;

  @Column({"name":"unit","type":"text","nullable":false})
  declare unit: string;

  @Column({"name":"business_justification","type":"text","nullable":false})
  declare businessJustification: string;

  @Column({"name":"submitted_by_id","type":"uuid","nullable":false})
  declare submittedById: string;

  @Column({"name":"submitted_at","type":"timestamptz","nullable":false})
  declare submittedAt: Date;

  @Column({"name":"status","type":"text","nullable":false})
  declare status: string;

  @Column({"name":"revision","type":"int","nullable":false})
  declare revision: number;

  @Column({"name":"reviewed_by_id","type":"uuid","nullable":true})
  declare reviewedById: string | null;

  @Column({"name":"reviewed_at","type":"timestamptz","nullable":true})
  declare reviewedAt: Date | null;

  @Column({"name":"review_notes","type":"text","nullable":true})
  declare reviewNotes: string | null;

  @Column({"name":"rejection_reason","type":"text","nullable":true})
  declare rejectionReason: string | null;

  @Column({"name":"approved_limit","type":"bigint","nullable":true})
  declare approvedLimit: string | null;

  @Column({"name":"addon_fee_minor","type":"bigint","nullable":true})
  declare addonFeeMinor: string | null;

  @Column({"name":"currency","type":"varchar","nullable":true,"length":3})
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
