// RESPONSIBILITY: ADDITIVE / reversible MASTER_DB migration adding in-app audience targeting & delivery channel columns to superadmin_communication_notices_records.
// FLOW: MASTER_RUNTIME_MIGRATIONS -> SuperadminCommunicationNoticesAddAudienceColumns1796600000062 -> PostgreSQL

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminCommunicationNoticesAddAudienceColumns1796600000062 implements MigrationInterface {
  public readonly name = 'SuperadminCommunicationNoticesAddAudienceColumns1796600000062';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('MASTER migration requires transaction');
    await queryRunner.query(`
      ALTER TABLE public.superadmin_communication_notices_records
        ADD COLUMN IF NOT EXISTS audience_scope text NOT NULL DEFAULT 'ALL_LIBRARIES',
        ADD COLUMN IF NOT EXISTS target_library_ids jsonb NOT NULL DEFAULT '[]'::jsonb,
        ADD COLUMN IF NOT EXISTS target_roles jsonb NOT NULL DEFAULT '["ADMIN","MANAGER"]'::jsonb,
        ADD COLUMN IF NOT EXISTS delivery_channels jsonb NOT NULL DEFAULT '["IN_APP"]'::jsonb
    `);
    await queryRunner.query(`
      DO $chk$
      BEGIN
        IF NOT EXISTS (
          SELECT 1
          FROM pg_constraint c
          JOIN pg_class r ON r.oid = c.conrelid
          JOIN pg_namespace n ON n.oid = r.relnamespace
          WHERE n.nspname = 'public'
            AND r.relname = 'superadmin_communication_notices_records'
            AND c.conname = 'CHK_sa_comm_notices_audience_scope'
        ) THEN
          ALTER TABLE public.superadmin_communication_notices_records
            ADD CONSTRAINT "CHK_sa_comm_notices_audience_scope"
            CHECK (audience_scope IN ('ALL_LIBRARIES', 'SPECIFIC_LIBRARIES'));
        END IF;
      END $chk$;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('MASTER rollback requires transaction');
    await queryRunner.query(`
      ALTER TABLE public.superadmin_communication_notices_records
        DROP CONSTRAINT IF EXISTS "CHK_sa_comm_notices_audience_scope"
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_communication_notices_records
        DROP COLUMN IF EXISTS delivery_channels,
        DROP COLUMN IF EXISTS target_roles,
        DROP COLUMN IF EXISTS target_library_ids,
        DROP COLUMN IF EXISTS audience_scope
    `);
  }
}
