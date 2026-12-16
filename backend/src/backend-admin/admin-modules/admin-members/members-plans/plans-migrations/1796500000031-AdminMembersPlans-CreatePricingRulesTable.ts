// RESPONSIBILITY: TypeORM migration creating TENANT_DB table admin_library_pricing_rules.
// FLOW: TypeORM migration runner -> up() creates admin_library_pricing_rules -> down() drops table safely

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminMembersPlansCreatePricingRulesTable1796500000031 implements MigrationInterface {
  name = 'AdminMembersPlansCreatePricingRulesTable1796500000031';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.admin_library_pricing_rules (
        id uuid NOT NULL DEFAULT gen_random_uuid(),
        library_id uuid NOT NULL,
        config jsonb NOT NULL,
        revision integer NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        deleted_at timestamptz,
        CONSTRAINT PK_adm_lib_pricing_rules PRIMARY KEY (id)
      )
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS UQ_adm_lib_pricing_rules_library_id
      ON public.admin_library_pricing_rules (library_id)
      WHERE deleted_at IS NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public.UQ_adm_lib_pricing_rules_library_id`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.admin_library_pricing_rules`);
  }
}
