// RESPONSIBILITY: Unregistered MASTER_DB candidate metadata owned by import-migration.
// FLOW: repositories -> SuperadminImportMigrationImportPreflightEntity -> table superadmin_import_preflights

import { Entity, Column, Check, Index, Unique, ManyToOne, OneToMany, JoinColumn } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity.js';

@Entity('superadmin_import_preflights')
@Check("CHK_superadmin_import_preflights_type", "entity_type IN ('SEATS_LOCKERS_INVENTORY','PATRONS','CIRCULATION_HISTORY','FINES_FEES')")
@Check("CHK_superadmin_import_preflights_strategy", "duplicate_strategy IN ('SKIP','OVERWRITE','ERROR')")
@Check("CHK_superadmin_import_preflights_file", "length(btrim(file_ref)) BETWEEN 1 AND 512 AND file_size_bytes > 0")
@Check("CHK_superadmin_import_preflights_counts", "total_rows >= 0 AND valid_rows BETWEEN 0 AND total_rows AND invalid_rows BETWEEN 0 AND total_rows AND duplicate_rows BETWEEN 0 AND total_rows")
@Check("CHK_superadmin_import_preflights_expiry", "expires_at IS NULL OR expires_at > created_at")
@Check("CHK_superadmin_import_preflights_not_deleted", "deleted_at IS NULL")
@Unique('UQ_superadmin_import_preflights_tenant', ["id","libraryId"])
@Index('IDX_superadmin_import_preflights_library_time', ["libraryId","createdAt"])
@Index('IDX_superadmin_import_preflights_expiry', ["expiresAt"])
/**
 * Candidate metadata only, no upload parsing, data transfer, rollback or provider authority.
 * All mutations blocked by conditional DDL; no secrets or raw data may be stored.
 * Tenant and host authorization must be verified before activation.
 */
export class SuperadminImportMigrationImportPreflightEntity extends BaseMasterEntity {
  @Column({"name":"library_id","type":"uuid","nullable":false,"comment":"Candidate library id; no live authority."})
  declare libraryId: string;

  @Column({"name":"entity_type","type":"text","nullable":false,"comment":"Candidate entity type; no live authority."})
  declare entityType: string;

  @Column({"name":"duplicate_strategy","type":"text","nullable":false,"comment":"Candidate duplicate strategy; no live authority."})
  declare duplicateStrategy: string;

  @Column({"name":"file_ref","type":"text","nullable":false,"comment":"Candidate file ref; no live authority."})
  declare fileRef: string;

  @Column({"name":"file_size_bytes","type":"bigint","nullable":false,"comment":"Candidate file size bytes; no live authority."})
  declare fileSizeBytes: string;

  @Column({"name":"total_rows","type":"integer","nullable":false,"comment":"Candidate total rows; no live authority."})
  declare totalRows: number;

  @Column({"name":"valid_rows","type":"integer","nullable":false,"comment":"Candidate valid rows; no live authority."})
  declare validRows: number;

  @Column({"name":"invalid_rows","type":"integer","nullable":false,"comment":"Candidate invalid rows; no live authority."})
  declare invalidRows: number;

  @Column({"name":"duplicate_rows","type":"integer","nullable":false,"comment":"Candidate duplicate rows; no live authority."})
  declare duplicateRows: number;

  @Column({"name":"can_proceed","type":"boolean","nullable":false,"comment":"Candidate can proceed; no live authority."})
  declare canProceed: boolean;

  @Column({"name":"expires_at","type":"timestamptz","nullable":true,"comment":"Candidate expires at; no live authority."})
  declare expiresAt: Date | null;

  @ManyToOne('CoreLibrariesEntity', {nullable:false,onDelete:'RESTRICT',cascade:false})
  @JoinColumn({"name":"library_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_superadmin_import_preflights_library"})
  declare libraryRelation: unknown;

  @OneToMany('SuperadminImportMigrationImportBatchEntity', 'preflightRelation')
  declare batches: unknown[];

  @OneToMany('SuperadminImportMigrationImportValidationIssueEntity', 'preflightRelation')
  declare validationIssues: unknown[];
}
