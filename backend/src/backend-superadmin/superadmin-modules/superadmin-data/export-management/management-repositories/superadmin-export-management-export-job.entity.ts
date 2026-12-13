// RESPONSIBILITY: Unregistered MASTER_DB candidate metadata owned by export-management.
// FLOW: repositories -> SuperadminExportManagementExportJobEntity -> table superadmin_export_jobs

import { Entity, Column, Check, Index, Unique, ManyToOne, JoinColumn } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity.js';

@Entity('superadmin_export_jobs')
@Check("CHK_superadmin_export_jobs_number", "length(btrim(export_number)) BETWEEN 1 AND 128")
@Check("CHK_superadmin_export_jobs_scope", "(scope = 'TENANT' AND branch_ref_id IS NULL) OR (scope = 'BRANCH' AND branch_ref_id IS NOT NULL)")
@Check("CHK_superadmin_export_jobs_format", "format IN ('ENCRYPTED_ZIP','CSV_ARCHIVE')")
@Check("CHK_superadmin_export_jobs_entities", "CASE WHEN jsonb_typeof(entities) = 'array' THEN jsonb_array_length(entities) BETWEEN 1 AND 6 AND entities <@ '[\"catalogs\",\"patrons\",\"circulations\",\"financials\",\"configurations\",\"audit_logs\"]'::jsonb AND jsonb_array_length(entities) = ((entities ? 'catalogs')::integer + (entities ? 'patrons')::integer + (entities ? 'circulations')::integer + (entities ? 'financials')::integer + (entities ? 'configurations')::integer + (entities ? 'audit_logs')::integer) ELSE FALSE END")
@Check("CHK_superadmin_export_jobs_size", "size_bytes IS NULL OR size_bytes >= 0")
@Check("CHK_superadmin_export_jobs_checksum", "sha256_checksum IS NULL OR sha256_checksum ~ '^[0-9a-f]{64}$'")
@Check("CHK_superadmin_export_jobs_artifact", "artifact_ref IS NULL OR length(btrim(artifact_ref)) BETWEEN 1 AND 512")
@Check("CHK_superadmin_export_jobs_status", "status IN ('QUEUED','PROCESSING','READY','FAILED','EXPIRED')")
@Check("CHK_superadmin_export_jobs_progress", "progress_percent BETWEEN 0 AND 100")
@Check("CHK_superadmin_export_jobs_ready", "status <> 'READY' OR (progress_percent = 100 AND size_bytes IS NOT NULL AND sha256_checksum IS NOT NULL AND artifact_ref IS NOT NULL)")
@Check("CHK_superadmin_export_jobs_expiry", "expires_at > created_at")
@Check("CHK_superadmin_export_jobs_reason", "reason IS NOT NULL AND length(btrim(reason)) BETWEEN 5 AND 4000")
@Check("CHK_superadmin_export_jobs_not_deleted", "deleted_at IS NULL")
@Unique('UQ_superadmin_export_jobs_number', ["libraryId","exportNumber"])
@Index('IDX_superadmin_export_jobs_library_time', ["libraryId","createdAt"])
@Index('IDX_superadmin_export_jobs_branch', ["libraryId","branchRefId"])
@Index('IDX_superadmin_export_jobs_actor', ["requestedById"])
@Index('IDX_superadmin_export_jobs_expiry', ["expiresAt"])
@Index('IDX_superadmin_export_jobs_status_time', ["status","createdAt"])
/**
 * Candidate metadata only, no upload parsing, data transfer, rollback or provider authority.
 * All mutations blocked by conditional DDL; no secrets or raw data may be stored.
 * Tenant and host authorization must be verified before activation.
 */
export class SuperadminExportManagementExportJobEntity extends BaseMasterEntity {
  @Column({"name":"export_number","type":"text","nullable":false,"comment":"Candidate export number; no live authority."})
  declare exportNumber: string;

  @Column({"name":"scope","type":"text","nullable":false,"comment":"Candidate scope; no live authority."})
  declare scope: string;

  @Column({"name":"library_id","type":"uuid","nullable":false,"comment":"Candidate library id; no live authority."})
  declare libraryId: string;

  @Column({"name":"branch_ref_id","type":"uuid","nullable":true,"comment":"Candidate branch ref id; no live authority."})
  declare branchRefId: string | null;

  @Column({"name":"format","type":"text","nullable":false,"comment":"Candidate format; no live authority."})
  declare format: string;

  @Column({"name":"entities","type":"jsonb","nullable":false,"comment":"Candidate entities; no live authority."})
  declare entities: string[];

  @Column({"name":"size_bytes","type":"bigint","nullable":true,"comment":"Candidate size bytes; no live authority."})
  declare sizeBytes: string | null;

  @Column({"name":"sha256_checksum","type":"char","length":64,"nullable":true,"comment":"Candidate sha256 checksum; no live authority."})
  declare sha256Checksum: string | null;

  @Column({"name":"artifact_ref","type":"text","nullable":true,"comment":"Candidate artifact ref; no live authority."})
  declare artifactRef: string | null;

  @Column({"name":"status","type":"text","nullable":false,"comment":"Candidate status; no live authority."})
  declare status: string;

  @Column({"name":"progress_percent","type":"integer","nullable":false,"comment":"Candidate progress percent; no live authority."})
  declare progressPercent: number;

  @Column({"name":"expires_at","type":"timestamptz","nullable":false,"comment":"Candidate expires at; no live authority."})
  declare expiresAt: Date;

  @Column({"name":"requested_by_id","type":"uuid","nullable":true,"comment":"Candidate requested by id; no live authority."})
  declare requestedById: string | null;

  @Column({"name":"error_code","type":"text","nullable":true,"comment":"Candidate error code; no live authority."})
  declare errorCode: string | null;

  @Column({"name":"reason","type":"text","nullable":false,"comment":"Candidate reason; no live authority."})
  declare reason: string;

  @ManyToOne('CoreLibrariesEntity', {nullable:false,onDelete:'RESTRICT',cascade:false})
  @JoinColumn({"name":"library_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_superadmin_export_jobs_library"})
  declare libraryRelation: unknown;

  @ManyToOne('CoreUsersEntity', {nullable:true,onDelete:'RESTRICT',cascade:false})
  @JoinColumn({"name":"requested_by_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_superadmin_export_jobs_actor"})
  declare actorRelation: unknown;
}
