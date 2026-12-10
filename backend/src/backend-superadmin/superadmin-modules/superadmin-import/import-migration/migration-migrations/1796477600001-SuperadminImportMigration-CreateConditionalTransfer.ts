// RESPONSIBILITY: Conditional candidate schema; never register before host approval.
// FLOW: migration runner -> SuperadminImportMigrationCreateConditionalTransfer1796477600001 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Transactional metadata DDL; rejects all data mutations and destructive nonempty rollback. */
export class SuperadminImportMigrationCreateConditionalTransfer1796477600001 implements MigrationInterface {
  name = 'SuperadminImportMigrationCreateConditionalTransfer1796477600001';
  async up(q: QueryRunner): Promise<void> {
    if(q.isTransactionActive!==true)throw Error('Conditional migration requires transaction');
    await q.query(`CREATE TABLE public.superadmin_import_preflights (
      id uuid NOT NULL,
      created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      deleted_at timestamptz NULL,
      library_id uuid NOT NULL,
      entity_type text NOT NULL,
      duplicate_strategy text NOT NULL,
      file_ref text NOT NULL,
      file_size_bytes bigint NOT NULL,
      total_rows integer NOT NULL,
      valid_rows integer NOT NULL,
      invalid_rows integer NOT NULL,
      duplicate_rows integer NOT NULL,
      can_proceed boolean NOT NULL,
      expires_at timestamptz NULL,
      CONSTRAINT "PK_superadmin_import_preflights" PRIMARY KEY (id),
      CONSTRAINT "CHK_superadmin_import_preflights_type" CHECK (entity_type IN ('SEATS_LOCKERS_INVENTORY','PATRONS','CIRCULATION_HISTORY','FINES_FEES')),
      CONSTRAINT "CHK_superadmin_import_preflights_strategy" CHECK (duplicate_strategy IN ('SKIP','OVERWRITE','ERROR')),
      CONSTRAINT "CHK_superadmin_import_preflights_file" CHECK (length(btrim(file_ref)) BETWEEN 1 AND 512 AND file_size_bytes > 0),
      CONSTRAINT "CHK_superadmin_import_preflights_counts" CHECK (total_rows >= 0 AND valid_rows BETWEEN 0 AND total_rows AND invalid_rows BETWEEN 0 AND total_rows AND duplicate_rows BETWEEN 0 AND total_rows),
      CONSTRAINT "CHK_superadmin_import_preflights_expiry" CHECK (expires_at IS NULL OR expires_at > created_at),
      CONSTRAINT "CHK_superadmin_import_preflights_not_deleted" CHECK (deleted_at IS NULL),
      CONSTRAINT "UQ_superadmin_import_preflights_tenant" UNIQUE (id,library_id),
      CONSTRAINT "FK_superadmin_import_preflights_library" FOREIGN KEY (library_id) REFERENCES public.libraries(id) ON DELETE RESTRICT
    )`);
    await q.query(`COMMENT ON COLUMN public.superadmin_import_preflights.library_id IS 'Candidate library id; no live authority.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_import_preflights.entity_type IS 'Candidate entity type; no live authority.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_import_preflights.duplicate_strategy IS 'Candidate duplicate strategy; no live authority.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_import_preflights.file_ref IS 'Candidate file ref; no live authority.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_import_preflights.file_size_bytes IS 'Candidate file size bytes; no live authority.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_import_preflights.total_rows IS 'Candidate total rows; no live authority.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_import_preflights.valid_rows IS 'Candidate valid rows; no live authority.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_import_preflights.invalid_rows IS 'Candidate invalid rows; no live authority.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_import_preflights.duplicate_rows IS 'Candidate duplicate rows; no live authority.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_import_preflights.can_proceed IS 'Candidate can proceed; no live authority.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_import_preflights.expires_at IS 'Candidate expires at; no live authority.'`);
    await q.query(`CREATE INDEX "IDX_superadmin_import_preflights_library_time" ON public.superadmin_import_preflights(library_id,created_at)`);
    await q.query(`CREATE INDEX "IDX_superadmin_import_preflights_expiry" ON public.superadmin_import_preflights(expires_at)`);
    await q.query(`CREATE TABLE public.superadmin_import_batches (
      id uuid NOT NULL,
      created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      deleted_at timestamptz NULL,
      library_id uuid NOT NULL,
      preflight_id uuid NULL,
      batch_number text NOT NULL,
      entity_type text NOT NULL,
      file_ref text NOT NULL,
      total_records integer NOT NULL,
      imported_records integer NOT NULL,
      failed_records integer NOT NULL,
      duplicate_records integer NOT NULL,
      status text NOT NULL,
      rollback_snapshot_id uuid NULL,
      error_artifact_ref text NULL,
      completed_at timestamptz NULL,
      operator_id uuid NULL,
      CONSTRAINT "PK_superadmin_import_batches" PRIMARY KEY (id),
      CONSTRAINT "CHK_superadmin_import_batches_type" CHECK (entity_type IN ('SEATS_LOCKERS_INVENTORY','PATRONS','CIRCULATION_HISTORY','FINES_FEES')),
      CONSTRAINT "CHK_superadmin_import_batches_number" CHECK (length(btrim(batch_number)) BETWEEN 1 AND 128),
      CONSTRAINT "CHK_superadmin_import_batches_file" CHECK (length(btrim(file_ref)) BETWEEN 1 AND 512),
      CONSTRAINT "CHK_superadmin_import_batches_counts" CHECK (total_records >= 0 AND imported_records BETWEEN 0 AND total_records AND failed_records BETWEEN 0 AND total_records AND duplicate_records BETWEEN 0 AND total_records),
      CONSTRAINT "CHK_superadmin_import_batches_status" CHECK (status IN ('VALIDATING','VALIDATED','COMMITTING','COMPLETED','FAILED','ROLLED_BACK')),
      CONSTRAINT "CHK_superadmin_import_batches_time" CHECK (completed_at IS NULL OR completed_at >= created_at),
      CONSTRAINT "CHK_superadmin_import_batches_artifact" CHECK (error_artifact_ref IS NULL OR length(btrim(error_artifact_ref)) BETWEEN 1 AND 512),
      CONSTRAINT "CHK_superadmin_import_batches_not_deleted" CHECK (deleted_at IS NULL),
      CONSTRAINT "UQ_superadmin_import_batches_tenant" UNIQUE (id,library_id),
      CONSTRAINT "UQ_superadmin_import_batches_number" UNIQUE (library_id,batch_number),
      CONSTRAINT "FK_superadmin_import_batches_library" FOREIGN KEY (library_id) REFERENCES public.libraries(id) ON DELETE RESTRICT,
      CONSTRAINT "FK_superadmin_import_batches_preflight" FOREIGN KEY (preflight_id,library_id) REFERENCES public.superadmin_import_preflights(id,library_id) ON DELETE RESTRICT,
      CONSTRAINT "FK_superadmin_import_batches_operator" FOREIGN KEY (operator_id) REFERENCES public.users(id) ON DELETE RESTRICT
    )`);
    await q.query(`COMMENT ON COLUMN public.superadmin_import_batches.library_id IS 'Candidate library id; no live authority.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_import_batches.preflight_id IS 'Candidate preflight id; no live authority.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_import_batches.batch_number IS 'Candidate batch number; no live authority.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_import_batches.entity_type IS 'Candidate entity type; no live authority.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_import_batches.file_ref IS 'Candidate file ref; no live authority.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_import_batches.total_records IS 'Candidate total records; no live authority.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_import_batches.imported_records IS 'Candidate imported records; no live authority.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_import_batches.failed_records IS 'Candidate failed records; no live authority.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_import_batches.duplicate_records IS 'Candidate duplicate records; no live authority.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_import_batches.status IS 'Candidate status; no live authority.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_import_batches.rollback_snapshot_id IS 'Candidate rollback snapshot id; no live authority.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_import_batches.error_artifact_ref IS 'Candidate error artifact ref; no live authority.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_import_batches.completed_at IS 'Candidate completed at; no live authority.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_import_batches.operator_id IS 'Candidate operator id; no live authority.'`);
    await q.query(`CREATE INDEX "IDX_superadmin_import_batches_library_time" ON public.superadmin_import_batches(library_id,created_at)`);
    await q.query(`CREATE INDEX "IDX_superadmin_import_batches_preflight" ON public.superadmin_import_batches(preflight_id,library_id)`);
    await q.query(`CREATE INDEX "IDX_superadmin_import_batches_operator" ON public.superadmin_import_batches(operator_id)`);
    await q.query(`CREATE INDEX "IDX_superadmin_import_batches_status_time" ON public.superadmin_import_batches(status,created_at)`);
    await q.query(`CREATE TABLE public.superadmin_import_validation_issues (
      id uuid NOT NULL,
      created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      deleted_at timestamptz NULL,
      preflight_id uuid NULL,
      batch_id uuid NULL,
      row_number integer NOT NULL,
      field text NOT NULL,
      message text NOT NULL,
      severity text NOT NULL,
      duplicate_identifier text NULL,
      library_id uuid NOT NULL,
      CONSTRAINT "PK_superadmin_import_validation_issues" PRIMARY KEY (id),
      CONSTRAINT "CHK_superadmin_import_validation_issues_parent" CHECK ((preflight_id IS NOT NULL) <> (batch_id IS NOT NULL)),
      CONSTRAINT "CHK_superadmin_import_validation_issues_row" CHECK (row_number >= 0),
      CONSTRAINT "CHK_superadmin_import_validation_issues_field" CHECK (length(btrim(field)) BETWEEN 1 AND 128),
      CONSTRAINT "CHK_superadmin_import_validation_issues_message" CHECK (length(btrim(message)) BETWEEN 1 AND 1000),
      CONSTRAINT "CHK_superadmin_import_validation_issues_severity" CHECK (severity IN ('ERROR','WARNING','DUPLICATE')),
      CONSTRAINT "CHK_superadmin_import_validation_issues_redaction" CHECK (duplicate_identifier IS NULL),
      CONSTRAINT "CHK_superadmin_import_validation_issues_not_deleted" CHECK (deleted_at IS NULL),
      CONSTRAINT "FK_superadmin_import_validation_issues_library" FOREIGN KEY (library_id) REFERENCES public.libraries(id) ON DELETE RESTRICT,
      CONSTRAINT "FK_superadmin_import_validation_issues_preflight" FOREIGN KEY (preflight_id,library_id) REFERENCES public.superadmin_import_preflights(id,library_id) ON DELETE RESTRICT,
      CONSTRAINT "FK_superadmin_import_validation_issues_batch" FOREIGN KEY (batch_id,library_id) REFERENCES public.superadmin_import_batches(id,library_id) ON DELETE RESTRICT
    )`);
    await q.query(`COMMENT ON COLUMN public.superadmin_import_validation_issues.preflight_id IS 'Candidate preflight id; no live authority.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_import_validation_issues.batch_id IS 'Candidate batch id; no live authority.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_import_validation_issues.row_number IS 'Candidate row number; no live authority.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_import_validation_issues.field IS 'Candidate field; no live authority.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_import_validation_issues.message IS 'Candidate message; no live authority.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_import_validation_issues.severity IS 'Candidate severity; no live authority.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_import_validation_issues.duplicate_identifier IS 'Candidate duplicate identifier; no live authority.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_import_validation_issues.library_id IS 'Candidate library id; no live authority.'`);
    await q.query(`CREATE INDEX "IDX_superadmin_import_validation_issues_preflight" ON public.superadmin_import_validation_issues(preflight_id,library_id)`);
    await q.query(`CREATE INDEX "IDX_superadmin_import_validation_issues_batch" ON public.superadmin_import_validation_issues(batch_id,library_id)`);
    await q.query(`CREATE INDEX "IDX_superadmin_import_validation_issues_library" ON public.superadmin_import_validation_issues(library_id)`);
    await q.query(`CREATE FUNCTION public.block_superadmin_import_candidate_write() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Transfer authority not activated' USING ERRCODE = '55000'; END; $$`);
    await q.query(`CREATE TRIGGER import_candidate_no_write BEFORE INSERT OR UPDATE OR DELETE ON public.superadmin_import_preflights FOR EACH STATEMENT EXECUTE FUNCTION public.block_superadmin_import_candidate_write()`);
    await q.query(`CREATE TRIGGER import_candidate_no_truncate BEFORE TRUNCATE ON public.superadmin_import_preflights FOR EACH STATEMENT EXECUTE FUNCTION public.block_superadmin_import_candidate_write()`);
    await q.query(`CREATE TRIGGER import_candidate_no_write BEFORE INSERT OR UPDATE OR DELETE ON public.superadmin_import_batches FOR EACH STATEMENT EXECUTE FUNCTION public.block_superadmin_import_candidate_write()`);
    await q.query(`CREATE TRIGGER import_candidate_no_truncate BEFORE TRUNCATE ON public.superadmin_import_batches FOR EACH STATEMENT EXECUTE FUNCTION public.block_superadmin_import_candidate_write()`);
    await q.query(`CREATE TRIGGER import_candidate_no_write BEFORE INSERT OR UPDATE OR DELETE ON public.superadmin_import_validation_issues FOR EACH STATEMENT EXECUTE FUNCTION public.block_superadmin_import_candidate_write()`);
    await q.query(`CREATE TRIGGER import_candidate_no_truncate BEFORE TRUNCATE ON public.superadmin_import_validation_issues FOR EACH STATEMENT EXECUTE FUNCTION public.block_superadmin_import_candidate_write()`);
  }
  async down(q: QueryRunner): Promise<void> {
    if(q.isTransactionActive!==true)throw Error('Conditional rollback requires transaction');
    await q.query(`LOCK TABLE public.superadmin_import_preflights IN ACCESS EXCLUSIVE MODE`);
    await q.query(`LOCK TABLE public.superadmin_import_batches IN ACCESS EXCLUSIVE MODE`);
    await q.query(`LOCK TABLE public.superadmin_import_validation_issues IN ACCESS EXCLUSIVE MODE`);
    await q.query(`DO $$ BEGIN IF EXISTS (SELECT 1 FROM public.superadmin_import_preflights) THEN RAISE EXCEPTION 'Refusing to remove nonempty transfer evidence'; END IF; END; $$`);
    await q.query(`DO $$ BEGIN IF EXISTS (SELECT 1 FROM public.superadmin_import_batches) THEN RAISE EXCEPTION 'Refusing to remove nonempty transfer evidence'; END IF; END; $$`);
    await q.query(`DO $$ BEGIN IF EXISTS (SELECT 1 FROM public.superadmin_import_validation_issues) THEN RAISE EXCEPTION 'Refusing to remove nonempty transfer evidence'; END IF; END; $$`);
    await q.query(`DROP TABLE public.superadmin_import_validation_issues`);
    await q.query(`DROP TABLE public.superadmin_import_batches`);
    await q.query(`DROP TABLE public.superadmin_import_preflights`);
    await q.query(`DROP FUNCTION public.block_superadmin_import_candidate_write()`);
  }
}
