// RESPONSIBILITY: Unregistered MASTER_DB candidate metadata owned by import-migration.
// FLOW: repositories -> SuperadminImportMigrationImportValidationIssueEntity -> table superadmin_import_validation_issues

import { Entity, Column, Check, Index, ManyToOne, JoinColumn } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity.js';

@Entity('superadmin_import_validation_issues')
@Check("CHK_superadmin_import_validation_issues_parent", "(preflight_id IS NOT NULL) <> (batch_id IS NOT NULL)")
@Check("CHK_superadmin_import_validation_issues_row", "row_number >= 0")
@Check("CHK_superadmin_import_validation_issues_field", "length(btrim(field)) BETWEEN 1 AND 128")
@Check("CHK_superadmin_import_validation_issues_message", "length(btrim(message)) BETWEEN 1 AND 1000")
@Check("CHK_superadmin_import_validation_issues_severity", "severity IN ('ERROR','WARNING','DUPLICATE')")
@Check("CHK_superadmin_import_validation_issues_redaction", "duplicate_identifier IS NULL")
@Check("CHK_superadmin_import_validation_issues_not_deleted", "deleted_at IS NULL")
@Index('IDX_superadmin_import_validation_issues_preflight', ["preflightId","libraryId"])
@Index('IDX_superadmin_import_validation_issues_batch', ["batchId","libraryId"])
@Index('IDX_superadmin_import_validation_issues_library', ["libraryId"])
/**
 * Candidate metadata only, no upload parsing, data transfer, rollback or provider authority.
 * All mutations blocked by conditional DDL; no secrets or raw data may be stored.
 * Tenant and host authorization must be verified before activation.
 */
export class SuperadminImportMigrationImportValidationIssueEntity extends BaseMasterEntity {
  @Column({"name":"preflight_id","type":"uuid","nullable":true,"comment":"Candidate preflight id; no live authority."})
  declare preflightId: string | null;

  @Column({"name":"batch_id","type":"uuid","nullable":true,"comment":"Candidate batch id; no live authority."})
  declare batchId: string | null;

  @Column({"name":"row_number","type":"integer","nullable":false,"comment":"Candidate row number; no live authority."})
  declare rowNumber: number;

  @Column({"name":"field","type":"text","nullable":false,"comment":"Candidate field; no live authority."})
  declare field: string;

  @Column({"name":"message","type":"text","nullable":false,"comment":"Candidate message; no live authority."})
  declare message: string;

  @Column({"name":"severity","type":"text","nullable":false,"comment":"Candidate severity; no live authority."})
  declare severity: string;

  @Column({"name":"duplicate_identifier","type":"text","nullable":true,"comment":"Candidate duplicate identifier; no live authority."})
  declare duplicateIdentifier: string | null;

  @Column({"name":"library_id","type":"uuid","nullable":false,"comment":"Candidate library id; no live authority."})
  declare libraryId: string;

  @ManyToOne('CoreLibrariesEntity', {nullable:false,onDelete:'RESTRICT',cascade:false})
  @JoinColumn({"name":"library_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_superadmin_import_validation_issues_library"})
  declare libraryRelation: unknown;

  @ManyToOne('SuperadminImportMigrationImportPreflightEntity', {nullable:true,onDelete:'RESTRICT',cascade:false})
  @JoinColumn([{"name":"preflight_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_superadmin_import_validation_issues_preflight"},{"name":"library_id","referencedColumnName":"libraryId","foreignKeyConstraintName":"FK_superadmin_import_validation_issues_preflight"}])
  declare preflightRelation: unknown;

  @ManyToOne('SuperadminImportMigrationImportBatchEntity', {nullable:true,onDelete:'RESTRICT',cascade:false})
  @JoinColumn([{"name":"batch_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_superadmin_import_validation_issues_batch"},{"name":"library_id","referencedColumnName":"libraryId","foreignKeyConstraintName":"FK_superadmin_import_validation_issues_batch"}])
  declare batchRelation: unknown;
}
