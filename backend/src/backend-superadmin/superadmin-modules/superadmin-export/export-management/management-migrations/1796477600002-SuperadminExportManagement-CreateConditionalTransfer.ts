// RESPONSIBILITY: Conditional candidate schema; never register before host approval.
// FLOW: migration runner -> SuperadminExportManagementCreateConditionalTransfer1796477600002 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Transactional metadata DDL; rejects all data mutations and destructive nonempty rollback. */
export class SuperadminExportManagementCreateConditionalTransfer1796477600002 implements MigrationInterface {
  name = 'SuperadminExportManagementCreateConditionalTransfer1796477600002';
  async up(q: QueryRunner): Promise<void> {
    if(q.isTransactionActive!==true)throw Error('Conditional migration requires transaction');
    await q.query(`CREATE TABLE public.superadmin_export_jobs (
      id uuid NOT NULL,
      created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      deleted_at timestamptz NULL,
      export_number text NOT NULL,
      scope text NOT NULL,
      library_id uuid NOT NULL,
      branch_ref_id uuid NULL,
      format text NOT NULL,
      entities jsonb NOT NULL,
      size_bytes bigint NULL,
      sha256_checksum char(64) NULL,
      artifact_ref text NULL,
      status text NOT NULL,
      progress_percent integer NOT NULL,
      expires_at timestamptz NOT NULL,
      requested_by_id uuid NULL,
      error_code text NULL,
      reason text NOT NULL,
      CONSTRAINT "PK_superadmin_export_jobs" PRIMARY KEY (id),
      CONSTRAINT "CHK_superadmin_export_jobs_number" CHECK (length(btrim(export_number)) BETWEEN 1 AND 128),
      CONSTRAINT "CHK_superadmin_export_jobs_scope" CHECK ((scope = 'TENANT' AND branch_ref_id IS NULL) OR (scope = 'BRANCH' AND branch_ref_id IS NOT NULL)),
      CONSTRAINT "CHK_superadmin_export_jobs_format" CHECK (format IN ('ENCRYPTED_ZIP','CSV_ARCHIVE')),
      CONSTRAINT "CHK_superadmin_export_jobs_entities" CHECK (CASE WHEN jsonb_typeof(entities) = 'array' THEN jsonb_array_length(entities) BETWEEN 1 AND 6 AND entities <@ '["catalogs","patrons","circulations","financials","configurations","audit_logs"]'::jsonb AND jsonb_array_length(entities) = ((entities ? 'catalogs')::integer + (entities ? 'patrons')::integer + (entities ? 'circulations')::integer + (entities ? 'financials')::integer + (entities ? 'configurations')::integer + (entities ? 'audit_logs')::integer) ELSE FALSE END),
      CONSTRAINT "CHK_superadmin_export_jobs_size" CHECK (size_bytes IS NULL OR size_bytes >= 0),
      CONSTRAINT "CHK_superadmin_export_jobs_checksum" CHECK (sha256_checksum IS NULL OR sha256_checksum ~ '^[0-9a-f]{64}$'),
      CONSTRAINT "CHK_superadmin_export_jobs_artifact" CHECK (artifact_ref IS NULL OR length(btrim(artifact_ref)) BETWEEN 1 AND 512),
      CONSTRAINT "CHK_superadmin_export_jobs_status" CHECK (status IN ('QUEUED','PROCESSING','READY','FAILED','EXPIRED')),
      CONSTRAINT "CHK_superadmin_export_jobs_progress" CHECK (progress_percent BETWEEN 0 AND 100),
      CONSTRAINT "CHK_superadmin_export_jobs_ready" CHECK (status <> 'READY' OR (progress_percent = 100 AND size_bytes IS NOT NULL AND sha256_checksum IS NOT NULL AND artifact_ref IS NOT NULL)),
      CONSTRAINT "CHK_superadmin_export_jobs_expiry" CHECK (expires_at > created_at),
      CONSTRAINT "CHK_superadmin_export_jobs_reason" CHECK (reason IS NOT NULL AND length(btrim(reason)) BETWEEN 5 AND 4000),
      CONSTRAINT "CHK_superadmin_export_jobs_not_deleted" CHECK (deleted_at IS NULL),
      CONSTRAINT "UQ_superadmin_export_jobs_number" UNIQUE (library_id,export_number),
      CONSTRAINT "FK_superadmin_export_jobs_library" FOREIGN KEY (library_id) REFERENCES public.libraries(id) ON DELETE RESTRICT,
      CONSTRAINT "FK_superadmin_export_jobs_actor" FOREIGN KEY (requested_by_id) REFERENCES public.users(id) ON DELETE RESTRICT
    )`);
    await q.query(`COMMENT ON COLUMN public.superadmin_export_jobs.export_number IS 'Candidate export number; no live authority.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_export_jobs.scope IS 'Candidate scope; no live authority.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_export_jobs.library_id IS 'Candidate library id; no live authority.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_export_jobs.branch_ref_id IS 'Candidate branch ref id; no live authority.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_export_jobs.format IS 'Candidate format; no live authority.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_export_jobs.entities IS 'Candidate entities; no live authority.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_export_jobs.size_bytes IS 'Candidate size bytes; no live authority.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_export_jobs.sha256_checksum IS 'Candidate sha256 checksum; no live authority.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_export_jobs.artifact_ref IS 'Candidate artifact ref; no live authority.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_export_jobs.status IS 'Candidate status; no live authority.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_export_jobs.progress_percent IS 'Candidate progress percent; no live authority.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_export_jobs.expires_at IS 'Candidate expires at; no live authority.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_export_jobs.requested_by_id IS 'Candidate requested by id; no live authority.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_export_jobs.error_code IS 'Candidate error code; no live authority.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_export_jobs.reason IS 'Candidate reason; no live authority.'`);
    await q.query(`CREATE INDEX "IDX_superadmin_export_jobs_library_time" ON public.superadmin_export_jobs(library_id,created_at)`);
    await q.query(`CREATE INDEX "IDX_superadmin_export_jobs_branch" ON public.superadmin_export_jobs(library_id,branch_ref_id)`);
    await q.query(`CREATE INDEX "IDX_superadmin_export_jobs_actor" ON public.superadmin_export_jobs(requested_by_id)`);
    await q.query(`CREATE INDEX "IDX_superadmin_export_jobs_expiry" ON public.superadmin_export_jobs(expires_at)`);
    await q.query(`CREATE INDEX "IDX_superadmin_export_jobs_status_time" ON public.superadmin_export_jobs(status,created_at)`);
    await q.query(`CREATE FUNCTION public.block_superadmin_export_candidate_write() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Transfer authority not activated' USING ERRCODE = '55000'; END; $$`);
    await q.query(`CREATE TRIGGER export_candidate_no_write BEFORE INSERT OR UPDATE OR DELETE ON public.superadmin_export_jobs FOR EACH STATEMENT EXECUTE FUNCTION public.block_superadmin_export_candidate_write()`);
    await q.query(`CREATE TRIGGER export_candidate_no_truncate BEFORE TRUNCATE ON public.superadmin_export_jobs FOR EACH STATEMENT EXECUTE FUNCTION public.block_superadmin_export_candidate_write()`);
  }
  async down(q: QueryRunner): Promise<void> {
    if(q.isTransactionActive!==true)throw Error('Conditional rollback requires transaction');
    await q.query(`LOCK TABLE public.superadmin_export_jobs IN ACCESS EXCLUSIVE MODE`);
    await q.query(`DO $$ BEGIN IF EXISTS (SELECT 1 FROM public.superadmin_export_jobs) THEN RAISE EXCEPTION 'Refusing to remove nonempty transfer evidence'; END IF; END; $$`);
    await q.query(`DROP TABLE public.superadmin_export_jobs`);
    await q.query(`DROP FUNCTION public.block_superadmin_export_candidate_write()`);
  }
}
