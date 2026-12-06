// RESPONSIBILITY: Transactional, unregistered conditional DDL; fail closed on every write.
import type { MigrationInterface, QueryRunner } from 'typeorm';
export class CoreAuthorizationSupportAccessGrantCreateConditional1796479500004 implements MigrationInterface {
  name = 'CoreAuthorizationSupportAccessGrantCreateConditional1796479500004';
  async up(q:QueryRunner):Promise<void> {
    if(q.isTransactionActive!==true)throw Error('Conditional migration requires transaction');
    await q.query('ALTER TABLE public.superadmin_support_tickets ADD CONSTRAINT "UQ_sa_support_ticket_id_library_grant" UNIQUE (id,library_id)');
    await q.query(`CREATE TABLE public.support_access_grants (
      id uuid NOT NULL,
      created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      ticket_id uuid NOT NULL,
      library_id uuid NOT NULL,
      grantee_user_id uuid NOT NULL,
      grantor_user_id uuid NOT NULL,
      scope_key text NOT NULL,
      justification text NOT NULL,
      granted_at timestamptz NOT NULL,
      expires_at timestamptz NOT NULL,
      revoked_at timestamptz NULL,
      audit_log_id uuid NOT NULL,
      CONSTRAINT "PK_support_access_grant" PRIMARY KEY (id),
      CONSTRAINT "FK_support_access_grant_library_id" FOREIGN KEY (library_id) REFERENCES public.libraries(id) ON DELETE RESTRICT,
      CONSTRAINT "FK_support_access_grant_grantee_user_id" FOREIGN KEY (grantee_user_id) REFERENCES public.users(id) ON DELETE RESTRICT,
      CONSTRAINT "FK_support_access_grant_grantor_user_id" FOREIGN KEY (grantor_user_id) REFERENCES public.users(id) ON DELETE RESTRICT,
      CONSTRAINT "FK_support_access_grant_audit_log_id" FOREIGN KEY (audit_log_id) REFERENCES public.audit_logs(id) ON DELETE RESTRICT,
      CONSTRAINT "CHK_support_access_grant_different_actor" CHECK (grantee_user_id <> grantor_user_id),
      CONSTRAINT "CHK_support_access_grant_expiry" CHECK (expires_at > granted_at),
      CONSTRAINT "CHK_support_access_grant_revocation" CHECK (revoked_at IS NULL OR revoked_at >= granted_at),
      CONSTRAINT "CHK_support_access_grant_scope" CHECK (scope_key ~ '^[a-z][a-z0-9._:-]{0,127}$'),
      CONSTRAINT "CHK_support_access_grant_reason" CHECK (length(btrim(justification)) BETWEEN 1 AND 2000),
      CONSTRAINT "CHK_support_access_grant_time" CHECK (updated_at >= created_at),
      CONSTRAINT "UQ_support_access_grant_audit" UNIQUE (audit_log_id),
      CONSTRAINT "FK_support_access_grant_ticket_library" FOREIGN KEY (ticket_id,library_id) REFERENCES public.superadmin_support_tickets(id,library_id) ON DELETE RESTRICT
    )`);
    await q.query('CREATE INDEX "IDX_support_access_grant_ticket_library" ON public.support_access_grants(ticket_id,library_id)');
    await q.query('CREATE INDEX "IDX_support_access_grant_grantee_expiry" ON public.support_access_grants(grantee_user_id,expires_at)');
    await q.query('CREATE INDEX "IDX_support_access_grant_library" ON public.support_access_grants(library_id)');
    await q.query(`CREATE FUNCTION public.block_support_access_grant_write() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Conditional authority not activated' USING ERRCODE = '55000'; END; $$`);
    await q.query('CREATE TRIGGER support_access_grant_no_write BEFORE INSERT OR UPDATE OR DELETE ON public.support_access_grants FOR EACH STATEMENT EXECUTE FUNCTION public.block_support_access_grant_write()');
    await q.query('CREATE TRIGGER support_access_grant_no_truncate BEFORE TRUNCATE ON public.support_access_grants FOR EACH STATEMENT EXECUTE FUNCTION public.block_support_access_grant_write()');
  }
  async down(q:QueryRunner):Promise<void> {
    if(q.isTransactionActive!==true)throw Error('Conditional rollback requires transaction');
    await q.query('LOCK TABLE public.support_access_grants IN ACCESS EXCLUSIVE MODE');
    await q.query(`DO $$ BEGIN IF EXISTS (SELECT 1 FROM public.support_access_grants) THEN RAISE EXCEPTION 'Refusing to remove nonempty conditional table'; END IF; END; $$`);
    await q.query('DROP TABLE public.support_access_grants');
    await q.query('DROP FUNCTION public.block_support_access_grant_write()');
    await q.query('ALTER TABLE public.superadmin_support_tickets DROP CONSTRAINT "UQ_sa_support_ticket_id_library_grant"');
  }
}
