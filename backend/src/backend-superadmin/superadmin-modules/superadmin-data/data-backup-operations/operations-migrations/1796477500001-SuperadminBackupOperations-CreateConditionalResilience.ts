// RESPONSIBILITY: Unregistered owner-local candidate schema, no provider or destructive authority.
// FLOW: migration runner -> SuperadminBackupOperationsCreateConditionalResilience1796477500001 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Transactional candidate DDL. Blocks all writes and refuses rollback of nonempty evidence. */
export class SuperadminBackupOperationsCreateConditionalResilience1796477500001 implements MigrationInterface {
  name = 'SuperadminBackupOperationsCreateConditionalResilience1796477500001';
  async up(q: QueryRunner): Promise<void> {
    if(q.isTransactionActive!==true)throw Error('Conditional migration requires transaction');
    await q.query(`CREATE TABLE public.superadmin_backup_schedules (
      id uuid NOT NULL,
      created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      deleted_at timestamptz NULL,
      name text NOT NULL,
      frequency text NOT NULL,
      cron_expression text NOT NULL,
      scope text NOT NULL,
      storage_target text NOT NULL,
      retention_days integer NOT NULL,
      encryption_standard text NOT NULL,
      is_active boolean NOT NULL,
      next_run_at timestamptz NULL,
      CONSTRAINT "PK_superadmin_backup_schedules" PRIMARY KEY (id),
      CONSTRAINT "CHK_superadmin_backup_schedules_name" CHECK (length(btrim(name)) BETWEEN 1 AND 200),
      CONSTRAINT "CHK_superadmin_backup_schedules_cron" CHECK (length(btrim(cron_expression)) BETWEEN 1 AND 128),
      CONSTRAINT "CHK_superadmin_backup_schedules_freq" CHECK (frequency IN ('HOURLY_WAL','DAILY','TWICE_DAILY','WEEKLY')),
      CONSTRAINT "CHK_superadmin_backup_schedules_scope" CHECK (scope IN ('FULL_PLATFORM','TENANT_DATABASES','BINARY_BLOBS')),
      CONSTRAINT "CHK_superadmin_backup_schedules_storage" CHECK (storage_target IN ('DUAL_REGION','PRIMARY_ONLY','GLACIER_ARCHIVE')),
      CONSTRAINT "CHK_superadmin_backup_schedules_retention" CHECK (retention_days > 0),
      CONSTRAINT "CHK_superadmin_backup_schedules_encryption" CHECK (encryption_standard IN ('AES_256_GCM','CHACHA20')),
      CONSTRAINT "CHK_superadmin_backup_schedules_not_deleted" CHECK (deleted_at IS NULL)
    )`);
    await q.query(`COMMENT ON COLUMN public.superadmin_backup_schedules.name IS 'Candidate name; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_backup_schedules.frequency IS 'Candidate frequency; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_backup_schedules.cron_expression IS 'Candidate cron expression; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_backup_schedules.scope IS 'Candidate scope; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_backup_schedules.storage_target IS 'Candidate storage target; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_backup_schedules.retention_days IS 'Candidate retention days; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_backup_schedules.encryption_standard IS 'Candidate encryption standard; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_backup_schedules.is_active IS 'Candidate is active; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_backup_schedules.next_run_at IS 'Candidate next run at; not authoritative until host activation.'`);
    await q.query(`CREATE INDEX "IDX_superadmin_backup_schedules_active_next" ON public.superadmin_backup_schedules(is_active,next_run_at)`);
    await q.query(`CREATE TABLE public.superadmin_backup_executions (
      id uuid NOT NULL,
      created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      deleted_at timestamptz NULL,
      schedule_id uuid NULL,
      library_id uuid NULL,
      snapshot_label text NULL,
      scope text NOT NULL,
      status text NOT NULL,
      started_at timestamptz NOT NULL,
      completed_at timestamptz NULL,
      reason text NULL,
      requested_by_id uuid NULL,
      dual_cloud_sync boolean NULL,
      include_audit_logs boolean NULL,
      CONSTRAINT "PK_superadmin_backup_executions" PRIMARY KEY (id),
      CONSTRAINT "CHK_superadmin_backup_executions_scope" CHECK (scope IN ('FULL_PLATFORM','TENANT_DATABASES','BINARY_BLOBS')),
      CONSTRAINT "CHK_superadmin_backup_executions_status" CHECK (status IN ('SUCCESS','FAILED','IN_PROGRESS')),
      CONSTRAINT "CHK_superadmin_backup_executions_time" CHECK ((completed_at IS NULL OR completed_at >= started_at) AND ((status = 'IN_PROGRESS') = (completed_at IS NULL))),
      CONSTRAINT "CHK_superadmin_backup_executions_label" CHECK (snapshot_label IS NULL OR length(btrim(snapshot_label)) BETWEEN 1 AND 200),
      CONSTRAINT "CHK_superadmin_backup_executions_reason" CHECK (reason IS NULL OR length(btrim(reason)) BETWEEN 1 AND 4000),
      CONSTRAINT "CHK_superadmin_backup_executions_manual" CHECK (schedule_id IS NOT NULL OR (requested_by_id IS NOT NULL AND reason IS NOT NULL AND snapshot_label IS NOT NULL)),
      CONSTRAINT "CHK_superadmin_backup_executions_not_deleted" CHECK (deleted_at IS NULL),
      CONSTRAINT "FK_superadmin_backup_executions_schedule_id" FOREIGN KEY (schedule_id) REFERENCES public.superadmin_backup_schedules(id) ON DELETE RESTRICT,
      CONSTRAINT "FK_superadmin_backup_executions_library_id" FOREIGN KEY (library_id) REFERENCES public.libraries(id) ON DELETE RESTRICT,
      CONSTRAINT "FK_superadmin_backup_executions_requested_by_id" FOREIGN KEY (requested_by_id) REFERENCES public.users(id) ON DELETE RESTRICT
    )`);
    await q.query(`COMMENT ON COLUMN public.superadmin_backup_executions.schedule_id IS 'Candidate schedule id; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_backup_executions.library_id IS 'Candidate library id; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_backup_executions.snapshot_label IS 'Candidate snapshot label; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_backup_executions.scope IS 'Candidate scope; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_backup_executions.status IS 'Candidate status; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_backup_executions.started_at IS 'Candidate started at; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_backup_executions.completed_at IS 'Candidate completed at; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_backup_executions.reason IS 'Candidate reason; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_backup_executions.requested_by_id IS 'Candidate requested by id; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_backup_executions.dual_cloud_sync IS 'Candidate dual cloud sync; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_backup_executions.include_audit_logs IS 'Candidate include audit logs; not authoritative until host activation.'`);
    await q.query(`CREATE INDEX "IDX_superadmin_backup_executions_schedule_time" ON public.superadmin_backup_executions(schedule_id,started_at)`);
    await q.query(`CREATE INDEX "IDX_superadmin_backup_executions_library_time" ON public.superadmin_backup_executions(library_id,started_at)`);
    await q.query(`CREATE INDEX "IDX_superadmin_backup_executions_actor" ON public.superadmin_backup_executions(requested_by_id)`);
    await q.query(`CREATE INDEX "IDX_superadmin_backup_executions_status_time" ON public.superadmin_backup_executions(status,started_at)`);
    await q.query(`CREATE TABLE public.superadmin_backup_snapshots (
      id uuid NOT NULL,
      created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      deleted_at timestamptz NULL,
      execution_id uuid NULL,
      library_id uuid NULL,
      snapshot_number text NOT NULL,
      scope text NOT NULL,
      size_bytes bigint NOT NULL,
      sha256_checksum char(64) NOT NULL,
      encryption_algorithm text NOT NULL,
      storage_ref text NOT NULL,
      verification_status text NOT NULL,
      retention_expires_at timestamptz NULL,
      database_version text NULL,
      schema_migration_version text NULL,
      total_records bigint NULL,
      CONSTRAINT "PK_superadmin_backup_snapshots" PRIMARY KEY (id),
      CONSTRAINT "CHK_superadmin_backup_snapshots_number" CHECK (length(btrim(snapshot_number)) BETWEEN 1 AND 128),
      CONSTRAINT "CHK_superadmin_backup_snapshots_scope" CHECK (scope IN ('FULL','INCREMENTAL','TENANT_ISOLATED')),
      CONSTRAINT "CHK_superadmin_backup_snapshots_tenant" CHECK ((scope = 'TENANT_ISOLATED') = (library_id IS NOT NULL)),
      CONSTRAINT "CHK_superadmin_backup_snapshots_size" CHECK (size_bytes >= 0),
      CONSTRAINT "CHK_superadmin_backup_snapshots_checksum" CHECK (sha256_checksum ~ '^[0-9a-f]{64}$'),
      CONSTRAINT "CHK_superadmin_backup_snapshots_encryption" CHECK (encryption_algorithm IN ('AES-GCM-256','CHACHA20-POLY1305')),
      CONSTRAINT "CHK_superadmin_backup_snapshots_storage" CHECK (length(btrim(storage_ref)) BETWEEN 1 AND 512),
      CONSTRAINT "CHK_superadmin_backup_snapshots_verify" CHECK (verification_status IN ('VERIFIED','TESTING','FAILED','UNTESTED')),
      CONSTRAINT "CHK_superadmin_backup_snapshots_retention" CHECK (retention_expires_at IS NULL OR retention_expires_at > created_at),
      CONSTRAINT "CHK_superadmin_backup_snapshots_records" CHECK (total_records IS NULL OR total_records >= 0),
      CONSTRAINT "CHK_superadmin_backup_snapshots_not_deleted" CHECK (deleted_at IS NULL),
      CONSTRAINT "UQ_superadmin_backup_snapshots_number" UNIQUE (snapshot_number),
      CONSTRAINT "FK_superadmin_backup_snapshots_execution_id" FOREIGN KEY (execution_id) REFERENCES public.superadmin_backup_executions(id) ON DELETE RESTRICT,
      CONSTRAINT "FK_superadmin_backup_snapshots_library_id" FOREIGN KEY (library_id) REFERENCES public.libraries(id) ON DELETE RESTRICT
    )`);
    await q.query(`COMMENT ON COLUMN public.superadmin_backup_snapshots.execution_id IS 'Candidate execution id; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_backup_snapshots.library_id IS 'Candidate library id; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_backup_snapshots.snapshot_number IS 'Candidate snapshot number; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_backup_snapshots.scope IS 'Candidate scope; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_backup_snapshots.size_bytes IS 'Candidate size bytes; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_backup_snapshots.sha256_checksum IS 'Candidate sha256 checksum; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_backup_snapshots.encryption_algorithm IS 'Candidate encryption algorithm; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_backup_snapshots.storage_ref IS 'Candidate storage ref; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_backup_snapshots.verification_status IS 'Candidate verification status; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_backup_snapshots.retention_expires_at IS 'Candidate retention expires at; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_backup_snapshots.database_version IS 'Candidate database version; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_backup_snapshots.schema_migration_version IS 'Candidate schema migration version; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_backup_snapshots.total_records IS 'Candidate total records; not authoritative until host activation.'`);
    await q.query(`CREATE INDEX "IDX_superadmin_backup_snapshots_execution" ON public.superadmin_backup_snapshots(execution_id)`);
    await q.query(`CREATE INDEX "IDX_superadmin_backup_snapshots_library_time" ON public.superadmin_backup_snapshots(library_id,created_at)`);
    await q.query(`CREATE INDEX "IDX_superadmin_backup_snapshots_expiry" ON public.superadmin_backup_snapshots(retention_expires_at)`);
    await q.query(`CREATE INDEX "IDX_superadmin_backup_snapshots_verify_time" ON public.superadmin_backup_snapshots(verification_status,created_at)`);
    await q.query(`CREATE FUNCTION public.block_superadmin_backup_candidate_write() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Resilience authority not activated' USING ERRCODE = '55000'; END; $$`);
    await q.query(`CREATE TRIGGER backup_candidate_no_write BEFORE INSERT OR UPDATE OR DELETE ON public.superadmin_backup_schedules FOR EACH STATEMENT EXECUTE FUNCTION public.block_superadmin_backup_candidate_write()`);
    await q.query(`CREATE TRIGGER backup_candidate_no_truncate BEFORE TRUNCATE ON public.superadmin_backup_schedules FOR EACH STATEMENT EXECUTE FUNCTION public.block_superadmin_backup_candidate_write()`);
    await q.query(`CREATE TRIGGER backup_candidate_no_write BEFORE INSERT OR UPDATE OR DELETE ON public.superadmin_backup_executions FOR EACH STATEMENT EXECUTE FUNCTION public.block_superadmin_backup_candidate_write()`);
    await q.query(`CREATE TRIGGER backup_candidate_no_truncate BEFORE TRUNCATE ON public.superadmin_backup_executions FOR EACH STATEMENT EXECUTE FUNCTION public.block_superadmin_backup_candidate_write()`);
    await q.query(`CREATE TRIGGER backup_candidate_no_write BEFORE INSERT OR UPDATE OR DELETE ON public.superadmin_backup_snapshots FOR EACH STATEMENT EXECUTE FUNCTION public.block_superadmin_backup_candidate_write()`);
    await q.query(`CREATE TRIGGER backup_candidate_no_truncate BEFORE TRUNCATE ON public.superadmin_backup_snapshots FOR EACH STATEMENT EXECUTE FUNCTION public.block_superadmin_backup_candidate_write()`);
  }
  async down(q: QueryRunner): Promise<void> {
    if(q.isTransactionActive!==true)throw Error('Conditional rollback requires transaction');
    await q.query(`LOCK TABLE public.superadmin_backup_schedules IN ACCESS EXCLUSIVE MODE`);
    await q.query(`LOCK TABLE public.superadmin_backup_executions IN ACCESS EXCLUSIVE MODE`);
    await q.query(`LOCK TABLE public.superadmin_backup_snapshots IN ACCESS EXCLUSIVE MODE`);
    await q.query(`DO $$ BEGIN IF EXISTS (SELECT 1 FROM public.superadmin_backup_schedules) THEN RAISE EXCEPTION 'Refusing to remove nonempty resilience evidence'; END IF; END; $$`);
    await q.query(`DO $$ BEGIN IF EXISTS (SELECT 1 FROM public.superadmin_backup_executions) THEN RAISE EXCEPTION 'Refusing to remove nonempty resilience evidence'; END IF; END; $$`);
    await q.query(`DO $$ BEGIN IF EXISTS (SELECT 1 FROM public.superadmin_backup_snapshots) THEN RAISE EXCEPTION 'Refusing to remove nonempty resilience evidence'; END IF; END; $$`);
    await q.query(`DROP TABLE public.superadmin_backup_snapshots`);
    await q.query(`DROP TABLE public.superadmin_backup_executions`);
    await q.query(`DROP TABLE public.superadmin_backup_schedules`);
    await q.query(`DROP FUNCTION public.block_superadmin_backup_candidate_write()`);
  }
}
