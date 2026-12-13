// RESPONSIBILITY: Unregistered owner-local candidate schema, no provider or destructive authority.
// FLOW: migration runner -> SuperadminDataArchivalRetentionPolicyCreateConditionalResilience1796477500003 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Transactional candidate DDL. Blocks all writes and refuses rollback of nonempty evidence. */
export class SuperadminDataArchivalRetentionPolicyCreateConditionalResilience1796477500003 implements MigrationInterface {
  name = 'SuperadminDataArchivalRetentionPolicyCreateConditionalResilience1796477500003';
  async up(q: QueryRunner): Promise<void> {
    if(q.isTransactionActive!==true)throw Error('Conditional migration requires transaction');
    await q.query(`CREATE TABLE public.superadmin_retention_rules (
      id uuid NOT NULL,
      created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      deleted_at timestamptz NULL,
      entity_type text NOT NULL,
      description text NOT NULL,
      retention_period_days integer NOT NULL,
      post_retention_action text NOT NULL,
      target_storage_tier text NOT NULL,
      is_enabled boolean NOT NULL,
      auto_purge_schedule text NULL,
      next_run_at timestamptz NULL,
      last_run_at timestamptz NULL,
      CONSTRAINT "PK_superadmin_retention_rules" PRIMARY KEY (id),
      CONSTRAINT "CHK_superadmin_retention_rules_type" CHECK (entity_type IN ('CLOSED_PATRONS','EXPIRED_CIRCULATION_LOGS','INACTIVE_FINANCIAL_INVOICES','SECURITY_AUDIT_TRAILS','ARCHIVED_SEAT_LOGS')),
      CONSTRAINT "CHK_superadmin_retention_rules_description" CHECK (length(btrim(description)) BETWEEN 1 AND 4000),
      CONSTRAINT "CHK_superadmin_retention_rules_period" CHECK (retention_period_days > 0),
      CONSTRAINT "CHK_superadmin_retention_rules_action" CHECK (post_retention_action IN ('ARCHIVE_TO_COLD_STORAGE','HARD_PURGE','LEGAL_HOLD')),
      CONSTRAINT "CHK_superadmin_retention_rules_tier" CHECK (target_storage_tier IN ('HOT_POSTGRES','WARM_S3_STANDARD','COLD_GLACIER_VAULT')),
      CONSTRAINT "CHK_superadmin_retention_rules_schedule" CHECK (auto_purge_schedule IS NULL OR auto_purge_schedule IN ('DAILY','WEEKLY','MONTHLY')),
      CONSTRAINT "CHK_superadmin_retention_rules_not_deleted" CHECK (deleted_at IS NULL),
      CONSTRAINT "UQ_superadmin_retention_rules_type" UNIQUE (entity_type)
    )`);
    await q.query(`COMMENT ON COLUMN public.superadmin_retention_rules.entity_type IS 'Candidate entity type; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_retention_rules.description IS 'Candidate description; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_retention_rules.retention_period_days IS 'Candidate retention period days; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_retention_rules.post_retention_action IS 'Candidate post retention action; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_retention_rules.target_storage_tier IS 'Candidate target storage tier; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_retention_rules.is_enabled IS 'Candidate is enabled; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_retention_rules.auto_purge_schedule IS 'Candidate auto purge schedule; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_retention_rules.next_run_at IS 'Candidate next run at; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_retention_rules.last_run_at IS 'Last execution timestamp for retention rule parity with RetentionRuleRecord.'`);
    await q.query(`CREATE INDEX "IDX_superadmin_retention_rules_enabled_next" ON public.superadmin_retention_rules(is_enabled,next_run_at)`);
    await q.query(`CREATE TABLE public.superadmin_archive_records (
      id uuid NOT NULL,
      created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      deleted_at timestamptz NULL,
      library_id uuid NOT NULL,
      retention_rule_id uuid NULL,
      entity_type text NOT NULL,
      record_identifier text NOT NULL,
      summary text NULL,
      archived_at timestamptz NOT NULL,
      storage_tier text NOT NULL,
      storage_ref text NULL,
      size_bytes bigint NOT NULL,
      original_created_at timestamptz NOT NULL,
      purge_scheduled_at timestamptz NULL,
      CONSTRAINT "PK_superadmin_archive_records" PRIMARY KEY (id),
      CONSTRAINT "CHK_superadmin_archive_records_type" CHECK (entity_type IN ('CLOSED_PATRONS','EXPIRED_CIRCULATION_LOGS','INACTIVE_FINANCIAL_INVOICES','SECURITY_AUDIT_TRAILS','ARCHIVED_SEAT_LOGS')),
      CONSTRAINT "CHK_superadmin_archive_records_record" CHECK (length(btrim(record_identifier)) BETWEEN 1 AND 256),
      CONSTRAINT "CHK_superadmin_archive_records_tier" CHECK (storage_tier IN ('HOT_POSTGRES','WARM_S3_STANDARD','COLD_GLACIER_VAULT')),
      CONSTRAINT "CHK_superadmin_archive_records_size" CHECK (size_bytes >= 0),
      CONSTRAINT "CHK_superadmin_archive_records_time" CHECK (archived_at >= original_created_at),
      CONSTRAINT "CHK_superadmin_archive_records_purge" CHECK (purge_scheduled_at IS NULL OR purge_scheduled_at >= archived_at),
      CONSTRAINT "CHK_superadmin_archive_records_storage" CHECK (storage_ref IS NULL OR length(btrim(storage_ref)) BETWEEN 1 AND 512),
      CONSTRAINT "CHK_superadmin_archive_records_not_deleted" CHECK (deleted_at IS NULL),
      CONSTRAINT "FK_superadmin_archive_records_library_id" FOREIGN KEY (library_id) REFERENCES public.libraries(id) ON DELETE RESTRICT,
      CONSTRAINT "FK_superadmin_archive_records_retention_rule_id" FOREIGN KEY (retention_rule_id) REFERENCES public.superadmin_retention_rules(id) ON DELETE RESTRICT
    )`);
    await q.query(`COMMENT ON COLUMN public.superadmin_archive_records.library_id IS 'Candidate library id; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_archive_records.retention_rule_id IS 'Candidate retention rule id; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_archive_records.entity_type IS 'Candidate entity type; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_archive_records.record_identifier IS 'Candidate record identifier; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_archive_records.summary IS 'Candidate summary; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_archive_records.archived_at IS 'Candidate archived at; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_archive_records.storage_tier IS 'Candidate storage tier; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_archive_records.storage_ref IS 'Candidate storage ref; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_archive_records.size_bytes IS 'Candidate size bytes; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_archive_records.original_created_at IS 'Candidate original created at; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_archive_records.purge_scheduled_at IS 'Candidate purge scheduled at; not authoritative until host activation.'`);
    await q.query(`CREATE INDEX "IDX_superadmin_archive_records_library_time" ON public.superadmin_archive_records(library_id,archived_at)`);
    await q.query(`CREATE INDEX "IDX_superadmin_archive_records_rule" ON public.superadmin_archive_records(retention_rule_id)`);
    await q.query(`CREATE INDEX "IDX_superadmin_archive_records_purge" ON public.superadmin_archive_records(purge_scheduled_at)`);
    await q.query(`CREATE INDEX "IDX_superadmin_archive_records_type_tier_time" ON public.superadmin_archive_records(entity_type,storage_tier,archived_at)`);
    await q.query(`CREATE TABLE public.superadmin_legal_holds (
      id uuid NOT NULL,
      created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      archive_record_id uuid NOT NULL,
      action text NOT NULL,
      actor_id uuid NOT NULL,
      reason text NULL,
      occurred_at timestamptz NOT NULL,
      CONSTRAINT "PK_superadmin_legal_holds" PRIMARY KEY (id),
      CONSTRAINT "CHK_superadmin_legal_holds_action" CHECK (action IN ('HOLD','RELEASE')),
      CONSTRAINT "CHK_superadmin_legal_holds_reason" CHECK (reason IS NOT NULL AND length(btrim(reason)) BETWEEN 1 AND 4000),
      CONSTRAINT "FK_superadmin_legal_holds_archive_record_id" FOREIGN KEY (archive_record_id) REFERENCES public.superadmin_archive_records(id) ON DELETE RESTRICT,
      CONSTRAINT "FK_superadmin_legal_holds_actor_id" FOREIGN KEY (actor_id) REFERENCES public.users(id) ON DELETE RESTRICT
    )`);
    await q.query(`COMMENT ON COLUMN public.superadmin_legal_holds.archive_record_id IS 'Candidate archive record id; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_legal_holds.action IS 'Candidate action; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_legal_holds.actor_id IS 'Candidate actor id; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_legal_holds.reason IS 'Candidate reason; not authoritative until host activation.'`);
    await q.query(`COMMENT ON COLUMN public.superadmin_legal_holds.occurred_at IS 'Candidate occurred at; not authoritative until host activation.'`);
    await q.query(`CREATE INDEX "IDX_superadmin_legal_holds_record_time" ON public.superadmin_legal_holds(archive_record_id,occurred_at)`);
    await q.query(`CREATE INDEX "IDX_superadmin_legal_holds_actor" ON public.superadmin_legal_holds(actor_id)`);
    await q.query(`CREATE FUNCTION public.block_superadmin_archive_candidate_write() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Resilience authority not activated' USING ERRCODE = '55000'; END; $$`);
    await q.query(`CREATE TRIGGER archive_candidate_no_write BEFORE INSERT OR UPDATE OR DELETE ON public.superadmin_retention_rules FOR EACH STATEMENT EXECUTE FUNCTION public.block_superadmin_archive_candidate_write()`);
    await q.query(`CREATE TRIGGER archive_candidate_no_truncate BEFORE TRUNCATE ON public.superadmin_retention_rules FOR EACH STATEMENT EXECUTE FUNCTION public.block_superadmin_archive_candidate_write()`);
    await q.query(`CREATE TRIGGER archive_candidate_no_write BEFORE INSERT OR UPDATE OR DELETE ON public.superadmin_archive_records FOR EACH STATEMENT EXECUTE FUNCTION public.block_superadmin_archive_candidate_write()`);
    await q.query(`CREATE TRIGGER archive_candidate_no_truncate BEFORE TRUNCATE ON public.superadmin_archive_records FOR EACH STATEMENT EXECUTE FUNCTION public.block_superadmin_archive_candidate_write()`);
    await q.query(`CREATE TRIGGER archive_candidate_no_write BEFORE INSERT OR UPDATE OR DELETE ON public.superadmin_legal_holds FOR EACH STATEMENT EXECUTE FUNCTION public.block_superadmin_archive_candidate_write()`);
    await q.query(`CREATE TRIGGER archive_candidate_no_truncate BEFORE TRUNCATE ON public.superadmin_legal_holds FOR EACH STATEMENT EXECUTE FUNCTION public.block_superadmin_archive_candidate_write()`);
  }
  async down(q: QueryRunner): Promise<void> {
    if(q.isTransactionActive!==true)throw Error('Conditional rollback requires transaction');
    await q.query(`LOCK TABLE public.superadmin_retention_rules IN ACCESS EXCLUSIVE MODE`);
    await q.query(`LOCK TABLE public.superadmin_archive_records IN ACCESS EXCLUSIVE MODE`);
    await q.query(`LOCK TABLE public.superadmin_legal_holds IN ACCESS EXCLUSIVE MODE`);
    await q.query(`DO $$ BEGIN IF EXISTS (SELECT 1 FROM public.superadmin_retention_rules) THEN RAISE EXCEPTION 'Refusing to remove nonempty resilience evidence'; END IF; END; $$`);
    await q.query(`DO $$ BEGIN IF EXISTS (SELECT 1 FROM public.superadmin_archive_records) THEN RAISE EXCEPTION 'Refusing to remove nonempty resilience evidence'; END IF; END; $$`);
    await q.query(`DO $$ BEGIN IF EXISTS (SELECT 1 FROM public.superadmin_legal_holds) THEN RAISE EXCEPTION 'Refusing to remove nonempty resilience evidence'; END IF; END; $$`);
    await q.query(`DROP TABLE public.superadmin_legal_holds`);
    await q.query(`DROP TABLE public.superadmin_archive_records`);
    await q.query(`DROP TABLE public.superadmin_retention_rules`);
    await q.query(`DROP FUNCTION public.block_superadmin_archive_candidate_write()`);
  }
}
