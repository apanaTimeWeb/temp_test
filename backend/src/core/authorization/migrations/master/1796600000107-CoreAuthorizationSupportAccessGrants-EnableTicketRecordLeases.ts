// RESPONSIBILITY: Enables audited INSERT + revocation-only UPDATE on public.support_access_grants linked to live superadmin_support_tickets_records (no delete/truncate/tampering).
// FLOW: run-master-migrations -> up() -> drop legacy blocker & empty-table FK -> add append-only revocation trigger

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CoreAuthorizationSupportAccessGrantsEnableTicketRecordLeases1796600000107 implements MigrationInterface {
  name = 'CoreAuthorizationSupportAccessGrantsEnableTicketRecordLeases1796600000107';

  public async up(q: QueryRunner): Promise<void> {
    const exists = (await q.query(
      `SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'support_access_grants' LIMIT 1`,
    )) as Array<unknown>;
    if (exists.length === 0) return;

    await q.query(`DROP TRIGGER IF EXISTS support_access_grant_no_write ON public.support_access_grants`);
    await q.query(
      `ALTER TABLE public.support_access_grants DROP CONSTRAINT IF EXISTS "FK_support_access_grant_ticket_library"`,
    );

    await q.query(`
      CREATE OR REPLACE FUNCTION public.enforce_support_access_grant_append_only()
      RETURNS trigger
      LANGUAGE plpgsql
      AS $$
      BEGIN
        IF TG_OP = 'DELETE' THEN
          RAISE EXCEPTION 'support_access_grants rows cannot be deleted; revoke via revoked_at' USING ERRCODE = '55000';
        END IF;
        IF TG_OP = 'UPDATE' THEN
          IF OLD.revoked_at IS NOT NULL THEN
            RAISE EXCEPTION 'Revoked support_access_grants row is immutable' USING ERRCODE = '55000';
          END IF;
          IF NEW.id <> OLD.id
             OR NEW.created_at <> OLD.created_at
             OR NEW.ticket_id <> OLD.ticket_id
             OR NEW.library_id <> OLD.library_id
             OR NEW.grantee_user_id <> OLD.grantee_user_id
             OR NEW.grantor_user_id <> OLD.grantor_user_id
             OR NEW.scope_key <> OLD.scope_key
             OR NEW.justification <> OLD.justification
             OR NEW.granted_at <> OLD.granted_at
             OR NEW.expires_at <> OLD.expires_at
             OR NEW.audit_log_id <> OLD.audit_log_id
             OR NEW.revoked_at IS NULL THEN
            RAISE EXCEPTION 'Only revoked_at and updated_at may be updated on support_access_grants' USING ERRCODE = '55000';
          END IF;
          RETURN NEW;
        END IF;
        RETURN NEW;
      END;
      $$
    `);

    await q.query(`DROP TRIGGER IF EXISTS support_access_grant_append_only ON public.support_access_grants`);
    await q.query(`
      CREATE TRIGGER support_access_grant_append_only
      BEFORE UPDATE OR DELETE ON public.support_access_grants
      FOR EACH ROW
      EXECUTE FUNCTION public.enforce_support_access_grant_append_only()
    `);
  }

  public async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP TRIGGER IF EXISTS support_access_grant_append_only ON public.support_access_grants`);
    await q.query(`DROP FUNCTION IF EXISTS public.enforce_support_access_grant_append_only()`);
    await q.query(`
      CREATE TRIGGER support_access_grant_no_write
      BEFORE INSERT OR UPDATE OR DELETE ON public.support_access_grants
      FOR EACH STATEMENT
      EXECUTE FUNCTION public.block_support_access_grant_write()
    `);
  }
}
