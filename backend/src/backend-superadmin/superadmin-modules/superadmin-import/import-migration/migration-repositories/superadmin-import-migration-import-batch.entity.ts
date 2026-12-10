// RESPONSIBILITY: Unregistered MASTER_DB candidate metadata owned by import-migration.
// FLOW: repositories -> SuperadminImportMigrationImportBatchEntity -> table superadmin_import_batches

import { Entity, Column, Check, Index, Unique, ManyToOne, OneToMany, JoinColumn } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity.js';

@Entity('superadmin_import_batches')
@Check("CHK_superadmin_import_batches_type", "entity_type IN ('SEATS_LOCKERS_INVENTORY','PATRONS','CIRCULATION_HISTORY','FINES_FEES')")
@Check("CHK_superadmin_import_batches_number", "length(btrim(batch_number)) BETWEEN 1 AND 128")
@Check("CHK_superadmin_import_batches_file", "length(btrim(file_ref)) BETWEEN 1 AND 512")
@Check("CHK_superadmin_import_batches_counts", "total_records >= 0 AND imported_records BETWEEN 0 AND total_records AND failed_records BETWEEN 0 AND total_records AND duplicate_records BETWEEN 0 AND total_records")
@Check("CHK_superadmin_import_batches_status", "status IN ('VALIDATING','VALIDATED','COMMITTING','COMPLETED','FAILED','ROLLED_BACK')")
@Check("CHK_superadmin_import_batches_time", "completed_at IS NULL OR completed_at >= created_at")
@Check("CHK_superadmin_import_batches_artifact", "error_artifact_ref IS NULL OR length(btrim(error_artifact_ref)) BETWEEN 1 AND 512")
@Check("CHK_superadmin_import_batches_not_deleted", "deleted_at IS NULL")
@Unique('UQ_superadmin_import_batches_tenant', ["id","libraryId"])
@Unique('UQ_superadmin_import_batches_number', ["libraryId","batchNumber"])
@Index('IDX_superadmin_import_batches_library_time', ["libraryId","createdAt"])
@Index('IDX_superadmin_import_batches_preflight', ["preflightId","libraryId"])
@Index('IDX_superadmin_import_batches_operator', ["operatorId"])
@Index('IDX_superadmin_import_batches_status_time', ["status","createdAt"])
/**
 * Candidate metadata only, no upload parsing, data transfer, rollback or provider authority.
 * All mutations blocked by conditional DDL; no secrets or raw data may be stored.
 * Tenant and host authorization must be verified before activation.
 */
export class SuperadminImportMigrationImportBatchEntity extends BaseMasterEntity {
  @Column({"name":"library_id","type":"uuid","nullable":false,"comment":"Candidate library id; no live authority."})
  declare libraryId: string;

  @Column({"name":"preflight_id","type":"uuid","nullable":true,"comment":"Candidate preflight id; no live authority."})
  declare preflightId: string | null;

  @Column({"name":"batch_number","type":"text","nullable":false,"comment":"Candidate batch number; no live authority."})
  declare batchNumber: string;

  @Column({"name":"entity_type","type":"text","nullable":false,"comment":"Candidate entity type; no live authority."})
  declare entityType: string;

  @Column({"name":"file_ref","type":"text","nullable":false,"comment":"Candidate file ref; no live authority."})
  declare fileRef: string;

  @Column({"name":"total_records","type":"integer","nullable":false,"comment":"Candidate total records; no live authority."})
  declare totalRecords: number;

  @Column({"name":"imported_records","type":"integer","nullable":false,"comment":"Candidate imported records; no live authority."})
  declare importedRecords: number;

  @Column({"name":"failed_records","type":"integer","nullable":false,"comment":"Candidate failed records; no live authority."})
  declare failedRecords: number;

  @Column({"name":"duplicate_records","type":"integer","nullable":false,"comment":"Candidate duplicate records; no live authority."})
  declare duplicateRecords: number;

  @Column({"name":"status","type":"text","nullable":false,"comment":"Candidate status; no live authority."})
  declare status: string;

  @Column({"name":"rollback_snapshot_id","type":"uuid","nullable":true,"comment":"Candidate rollback snapshot id; no live authority."})
  declare rollbackSnapshotId: string | null;

  @Column({"name":"error_artifact_ref","type":"text","nullable":true,"comment":"Candidate error artifact ref; no live authority."})
  declare errorArtifactRef: string | null;

  @Column({"name":"completed_at","type":"timestamptz","nullable":true,"comment":"Candidate completed at; no live authority."})
  declare completedAt: Date | null;

  @Column({"name":"operator_id","type":"uuid","nullable":true,"comment":"Candidate operator id; no live authority."})
  declare operatorId: string | null;

  @ManyToOne('CoreLibrariesEntity', {nullable:false,onDelete:'RESTRICT',cascade:false})
  @JoinColumn({"name":"library_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_superadmin_import_batches_library"})
  declare libraryRelation: unknown;

  @ManyToOne('SuperadminImportMigrationImportPreflightEntity', {nullable:true,onDelete:'RESTRICT',cascade:false})
  @JoinColumn([{"name":"preflight_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_superadmin_import_batches_preflight"},{"name":"library_id","referencedColumnName":"libraryId","foreignKeyConstraintName":"FK_superadmin_import_batches_preflight"}])
  declare preflightRelation: unknown;

  @ManyToOne('CoreUsersEntity', {nullable:true,onDelete:'RESTRICT',cascade:false})
  @JoinColumn({"name":"operator_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_superadmin_import_batches_operator"})
  declare operatorRelation: unknown;

  @OneToMany('SuperadminImportMigrationImportValidationIssueEntity', 'batchRelation')
  declare validationIssues: unknown[];
}
