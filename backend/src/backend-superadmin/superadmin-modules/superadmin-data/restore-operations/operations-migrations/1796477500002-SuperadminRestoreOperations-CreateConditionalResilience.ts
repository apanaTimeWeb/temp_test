// RESPONSIBILITY: Unregistered owner-local candidate schema, no provider or destructive authority.
// FLOW: migration runner -> SuperadminRestoreOperationsCreateConditionalResilience1796477500002 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Transactional candidate DDL. Blocks all writes and refuses rollback of nonempty evidence. */
export class SuperadminRestoreOperationsCreateConditionalResilience1796477500002 implements MigrationInterface {
  name = 'SuperadminRestoreOperationsCreateConditionalResilience1796477500002';
  async up(q: QueryRunner): Promise<void> {
    if(q.isTransactionActive!==true)throw Error('Conditional migration requires transaction');
    await q.query(`CREATE TABLE public.superadmin_restore_executions (
      id uuid NOT NULL,
      created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      deleted_at timestamptz NULL,
      snapshot_id uuid NOT NULL,
      target_type text NOT NULL,
      target_library_id uuid NULL,
      status text NOT NULL,
      started_at timestamptz NOT NULL,
      estimated_completion_at timestamptz NULL,
      point_in_time timestamptz NULL,
      reason text NOT NULL,
      operator_id uuid NULL,
      sandbox_isolation_verified boolean NULL,
      audit_log_id uuid NULL,
      CONSTRAINT "PK_superadmin_restore_executions" PRIMARY KEY (id),
      CONSTRAINT "CHK_superadmin_restore_executions_target" CHECK (target_type IN ('FULL_PLATFORM','SPECIFIC_TENANT','SANDBOX_DRILL')),
      CONSTRAINT "CHK_superadmin_restore_executions_tenant" CHECK ((target_type = 'SPECIFIC_TENANT' AND target_library_id IS NOT NULL) OR (target_type = 'FULL_PLATFORM' AND target_library_id IS NULL) OR target_type = 'SANDBOX_DRILL'),
      CONSTRAINT "CHK_superadmin_restore_executions_status" CHECK (status IN ('QUEUED','RUNNING','COMPLETED','FAILED')),
      CONSTRAINT "CHK_superadmin_restore_executions_reason" CHECK (length(btrim(reason)) BETWEEN 1 AND 4000),
      CONSTRAINT "CHK_superadmin_restore_executions_eta" CHECK (estimated_completion_at IS NULL OR estimated_completion_at >= started_at),
      CONSTRAINT "CHK_superadmin_restore_executions_pit" CHECK (point_in_time IS NULL OR point_in_time <= started_at),
      CONSTRAINT "CHK_superadmin_restore_executions_sandbox" CHECK (target_type <> 'SANDBOX_DRILL' OR status <> 'COMPLETED' OR sandbox_isolation_verified IS TRUE),
      CONSTRAINT "CHK_superadmin_restore_executions_not_deleted" CHECK (deleted_at IS NULL),
      CONSTRAINT "FK_superadmin_restore_executions_snapshot_id" FOREIGN KEY (snapshot_id) REFERENCES public.superadmin_backup_snapshots(id) ON DELETE RESTRICT,
      CONSTRAINT "FK_superadmin_restore_executions_target_library_id" FOREIGN KEY (target_library_id) REFERENCES public.libraries(id) ON DELETE RESTRICT,
      CONSTRAINT "FK_superadmin_restore_executions_operator_id" FOREIGN KEY (operator_id) REFERENCES public.users(id) ON DELETE RESTRICT,
      CONSTRAINT "FK_superadmin_restore_executions_audit_log_id" FOREIGN KEY (audit_log_id) REFERENCES public.audit_logs(id) ON DELETE RESTRICT
    )`);
    await q.query(`COMMENT ON COLUMN public.superadmin_restore_executions.snapshot_id IS 'Candidate snapshot id; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_restore_executions.target_type IS 'Candidate target type; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_restore_executions.target_library_id IS 'Candidate target library id; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_restore_executions.status IS 'Candidate status; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_restore_executions.started_at IS 'Candidate started at; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_restore_executions.estimated_completion_at IS 'Candidate estimated completion at; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_restore_executions.point_in_time IS 'Candidate point in time; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_restore_executions.reason IS 'Candidate reason; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_restore_executions.operator_id IS 'Candidate operator id; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_restore_executions.sandbox_isolation_verified IS 'Candidate sandbox isolation verified; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_restore_executions.audit_log_id IS 'Candidate audit log id; not authoritative until host activation.'`);
    await q.query(`CREATE INDEX "IDX_superadmin_restore_executions_snapshot" ON public.superadmin_restore_executions(snapshot_id)`);
    await q.query(`CREATE INDEX "IDX_superadmin_restore_executions_tenant_time" ON public.superadmin_restore_executions(target_library_id,started_at)`);
    await q.query(`CREATE INDEX "IDX_superadmin_restore_executions_operator" ON public.superadmin_restore_executions(operator_id)`);
    await q.query(`CREATE INDEX "IDX_superadmin_restore_executions_audit" ON public.superadmin_restore_executions(audit_log_id)`);
    await q.query(`CREATE INDEX "IDX_superadmin_restore_executions_status_time" ON public.superadmin_restore_executions(status,started_at)`);
    await q.query(`CREATE TABLE public.superadmin_restore_drills (
      id uuid NOT NULL,
      created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      snapshot_id uuid NOT NULL,
      executed_at timestamptz NOT NULL,
      duration_seconds integer NOT NULL,
      status text NOT NULL,
      simulated_rto_minutes integer NOT NULL,
      checksum_match boolean NOT NULL,
      tenant_isolation_pass boolean NOT NULL,
      notes text NULL,
      operator_id uuid NULL,
      CONSTRAINT "PK_superadmin_restore_drills" PRIMARY KEY (id),
      CONSTRAINT "CHK_superadmin_restore_drills_status" CHECK (status IN ('PASSED','FAILED')),
      CONSTRAINT "CHK_superadmin_restore_drills_duration" CHECK (duration_seconds >= 0),
      CONSTRAINT "CHK_superadmin_restore_drills_rto" CHECK (simulated_rto_minutes >= 0),
      CONSTRAINT "CHK_superadmin_restore_drills_passed" CHECK (status <> 'PASSED' OR (checksum_match IS TRUE AND tenant_isolation_pass IS TRUE)),
      CONSTRAINT "CHK_superadmin_restore_drills_notes" CHECK (notes IS NULL OR length(btrim(notes)) BETWEEN 1 AND 4000),
      CONSTRAINT "FK_superadmin_restore_drills_snapshot_id" FOREIGN KEY (snapshot_id) REFERENCES public.superadmin_backup_snapshots(id) ON DELETE RESTRICT,
      CONSTRAINT "FK_superadmin_restore_drills_operator_id" FOREIGN KEY (operator_id) REFERENCES public.users(id) ON DELETE RESTRICT
    )`);
    await q.query(`COMMENT ON COLUMN public.superadmin_restore_drills.snapshot_id IS 'Candidate snapshot id; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_restore_drills.executed_at IS 'Candidate executed at; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_restore_drills.duration_seconds IS 'Candidate duration seconds; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_restore_drills.status IS 'Candidate status; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_restore_drills.simulated_rto_minutes IS 'Candidate simulated rto minutes; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_restore_drills.checksum_match IS 'Candidate checksum match; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_restore_drills.tenant_isolation_pass IS 'Candidate tenant isolation pass; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_restore_drills.notes IS 'Candidate notes; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_restore_drills.operator_id IS 'Candidate operator id; not authoritative until host activation.'`);
    await q.query(`CREATE INDEX "IDX_superadmin_restore_drills_snapshot_time" ON public.superadmin_restore_drills(snapshot_id,executed_at)`);
    await q.query(`CREATE INDEX "IDX_superadmin_restore_drills_operator" ON public.superadmin_restore_drills(operator_id)`);
    await q.query(`CREATE FUNCTION public.block_superadmin_restore_candidate_write() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Resilience authority not activated' USING ERRCODE = '55000'; END; $$`);
    await q.query(`CREATE TRIGGER restore_candidate_no_write BEFORE INSERT OR UPDATE OR DELETE ON public.superadmin_restore_executions FOR EACH STATEMENT EXECUTE FUNCTION public.block_superadmin_restore_candidate_write()`);
    await q.query(`CREATE TRIGGER restore_candidate_no_truncate BEFORE TRUNCATE ON public.superadmin_restore_executions FOR EACH STATEMENT EXECUTE FUNCTION public.block_superadmin_restore_candidate_write()`);
    await q.query(`CREATE TRIGGER restore_candidate_no_write BEFORE INSERT OR UPDATE OR DELETE ON public.superadmin_restore_drills FOR EACH STATEMENT EXECUTE FUNCTION public.block_superadmin_restore_candidate_write()`);
    await q.query(`CREATE TRIGGER restore_candidate_no_truncate BEFORE TRUNCATE ON public.superadmin_restore_drills FOR EACH STATEMENT EXECUTE FUNCTION public.block_superadmin_restore_candidate_write()`);
  }
  async down(q: QueryRunner): Promise<void> {
    if(q.isTransactionActive!==true)throw Error('Conditional rollback requires transaction');
    await q.query(`LOCK TABLE public.superadmin_restore_executions IN ACCESS EXCLUSIVE MODE`);
    await q.query(`LOCK TABLE public.superadmin_restore_drills IN ACCESS EXCLUSIVE MODE`);
    await q.query(`DO $$ BEGIN IF EXISTS (SELECT 1 FROM public.superadmin_restore_executions) THEN RAISE EXCEPTION 'Refusing to remove nonempty resilience evidence'; END IF; END; $$`);
    await q.query(`DO $$ BEGIN IF EXISTS (SELECT 1 FROM public.superadmin_restore_drills) THEN RAISE EXCEPTION 'Refusing to remove nonempty resilience evidence'; END IF; END; $$`);
    await q.query(`DROP TABLE public.superadmin_restore_drills`);
    await q.query(`DROP TABLE public.superadmin_restore_executions`);
    await q.query(`DROP FUNCTION public.block_superadmin_restore_candidate_write()`);
  }
}
