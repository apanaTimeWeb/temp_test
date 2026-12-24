// RESPONSIBILITY: Unregistered conditional quota schema; no live quota authority.
// FLOW: migration runner -> SuperadminUsageQuotaRequestsCreateConditionalQuotaRequests1796477000001 -> PostgreSQL schema

import type {MigrationInterface, QueryRunner} from 'typeorm';

export class SuperadminUsageQuotaRequestsCreateConditionalQuotaRequests1796477000001 implements MigrationInterface {
  name = 'SuperadminUsageQuotaRequestsCreateConditionalQuotaRequests1796477000001';
  async up(q: QueryRunner): Promise<void> {
    if(q.isTransactionActive!==true)throw new Error('Conditional migration requires transaction');
    await q.query(`CREATE TABLE public.superadmin_usage_quota_requests (
      id uuid NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), deleted_at timestamptz NULL,
      library_id uuid NOT NULL,
      resource_type text NOT NULL,
      current_usage bigint NOT NULL,
      current_limit bigint NOT NULL,
      requested_limit bigint NOT NULL,
      unit text NOT NULL,
      business_justification text NOT NULL,
      submitted_by_id uuid NOT NULL,
      submitted_at timestamptz NOT NULL,
      status text NOT NULL,
      revision int NOT NULL,
      reviewed_by_id uuid NULL,
      reviewed_at timestamptz NULL,
      review_notes text NULL,
      rejection_reason text NULL,
      approved_limit bigint NULL,
      addon_fee_minor bigint NULL,
      currency varchar(3) NULL,
      CONSTRAINT "PK_superadmin_usage_quota_requests" PRIMARY KEY (id),
      CONSTRAINT "CHK_superadmin_usage_quota_requests_resource" CHECK (resource_type IN ('BRANCH','ADMIN','STAFF','MEMBER','STORAGE','SMS','WHATSAPP','API')),
      CONSTRAINT "CHK_superadmin_usage_quota_requests_quantities" CHECK (current_usage >= 0 AND current_limit >= 0 AND requested_limit > current_limit),
      CONSTRAINT "CHK_superadmin_usage_quota_requests_text" CHECK (length(btrim(unit)) BETWEEN 1 AND 32 AND length(btrim(business_justification)) BETWEEN 1 AND 4000),
      CONSTRAINT "CHK_superadmin_usage_quota_requests_revision" CHECK (revision >= 0),
      CONSTRAINT "CHK_superadmin_usage_quota_requests_pending_only" CHECK (status = 'PENDING' AND reviewed_by_id IS NULL AND reviewed_at IS NULL AND review_notes IS NULL AND rejection_reason IS NULL AND approved_limit IS NULL AND addon_fee_minor IS NULL AND currency IS NULL),
      CONSTRAINT "CHK_superadmin_usage_quota_requests_not_deleted" CHECK (deleted_at IS NULL),
      CONSTRAINT "FK_superadmin_usage_quota_requests_library" FOREIGN KEY (library_id) REFERENCES public.libraries(id) ON DELETE RESTRICT,
      CONSTRAINT "FK_superadmin_usage_quota_requests_submitter" FOREIGN KEY (submitted_by_id) REFERENCES public.users(id) ON DELETE RESTRICT,
      CONSTRAINT "FK_superadmin_usage_quota_requests_reviewer" FOREIGN KEY (reviewed_by_id) REFERENCES public.users(id) ON DELETE RESTRICT
    )`);
    await q.query('CREATE INDEX "IDX_superadmin_usage_quota_requests_library_status" ON public.superadmin_usage_quota_requests(library_id,status,submitted_at)');
    await q.query('CREATE INDEX "IDX_superadmin_usage_quota_requests_submitter" ON public.superadmin_usage_quota_requests(submitted_by_id)');
    await q.query('CREATE INDEX "IDX_superadmin_usage_quota_requests_reviewer" ON public.superadmin_usage_quota_requests(reviewed_by_id)');
    await q.query('CREATE INDEX "IDX_sa_quota_requests_status_res_time" ON public.superadmin_usage_quota_requests(status,resource_type,submitted_at)');
    await q.query(`CREATE FUNCTION public.block_superadmin_quota_candidate_write() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Quota authority not activated' USING ERRCODE = '55000'; END; $$`);
    await q.query('CREATE TRIGGER quota_candidate_no_write BEFORE INSERT OR UPDATE OR DELETE ON public.superadmin_usage_quota_requests FOR EACH STATEMENT EXECUTE FUNCTION public.block_superadmin_quota_candidate_write()');
    await q.query('CREATE TRIGGER quota_candidate_no_truncate BEFORE TRUNCATE ON public.superadmin_usage_quota_requests FOR EACH STATEMENT EXECUTE FUNCTION public.block_superadmin_quota_candidate_write()');
  }
  async down(q: QueryRunner): Promise<void> {
    if(q.isTransactionActive!==true)throw new Error('Conditional rollback requires transaction');
    await q.query('LOCK TABLE public.superadmin_usage_quota_requests IN ACCESS EXCLUSIVE MODE');
    await q.query(`DO $$ BEGIN IF EXISTS (SELECT 1 FROM public.superadmin_usage_quota_requests) THEN RAISE EXCEPTION 'Refusing to remove nonempty quota evidence'; END IF; END; $$`);
    await q.query('DROP TABLE public.superadmin_usage_quota_requests');
    await q.query('DROP FUNCTION public.block_superadmin_quota_candidate_write()');
  }
}
