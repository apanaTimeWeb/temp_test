// RESPONSIBILITY: TENANT_DB migration creating admin_notices with Rule 100 constraints.
// FLOW: TypeORM migration runner -> public.admin_notices

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminCommunicationNoticesCreateTable1796500000005 implements MigrationInterface {
  name = 'AdminCommunicationNoticesCreateTable1796500000005';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.admin_notices (
        id uuid NOT NULL DEFAULT gen_random_uuid(),
        library_id uuid NOT NULL,
        branch_id uuid NOT NULL,
        superadmin_notice_id uuid NULL,
        title varchar(160) NOT NULL,
        message text NOT NULL,
        valid_till date NOT NULL,
        priority varchar(32) NOT NULL DEFAULT 'STANDARD',
        channels jsonb NOT NULL DEFAULT '[]'::jsonb,
        revision integer NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        deleted_at timestamptz NULL,
        CONSTRAINT "PK_adm_notices" PRIMARY KEY (id)
      );
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_adm_notices_gym_valid"
      ON public.admin_notices (library_id, valid_till)
      WHERE deleted_at IS NULL;
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_adm_notices_sa_id"
      ON public.admin_notices (superadmin_notice_id)
      WHERE deleted_at IS NULL;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_adm_notices_sa_id";`);
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_adm_notices_gym_valid";`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.admin_notices;`);
  }
}
