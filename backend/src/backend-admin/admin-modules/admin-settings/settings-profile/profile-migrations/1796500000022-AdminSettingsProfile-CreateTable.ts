import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminSettingsProfileCreateTable1796500000022 implements MigrationInterface {
  name = 'AdminSettingsProfileCreateTable1796500000022';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.admin_profile_settings (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        library_id uuid NOT NULL,
        saas_plan_id uuid NULL,
        saas_subscription_id uuid NULL,
        platform_config_default_id uuid NULL,
        library_name varchar(160) NOT NULL,
        contact_email varchar(255) NOT NULL,
        contact_phone varchar(32) NOT NULL,
        business_timezone varchar(64) NOT NULL DEFAULT 'Asia/Kolkata',
        currency_code varchar(3) NOT NULL DEFAULT 'INR',
        logo_url varchar(512) NULL,
        initials varchar(8) NULL,
        bio text NULL,
        license_key varchar(64) NULL,
        saas_subscription_status varchar(32) NOT NULL DEFAULT 'Active',
        revision integer NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        deleted_at timestamptz NULL,
        CONSTRAINT "CHK_adm_prof_set_tz" CHECK (length(btrim(business_timezone)) >= 3)
      )
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "UQ_adm_prof_set_library_id"
      ON public.admin_profile_settings (library_id)
      WHERE deleted_at IS NULL
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_adm_prof_set_saas_plan"
      ON public.admin_profile_settings (saas_plan_id)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_adm_prof_set_saas_plan"`);
    await queryRunner.query(`DROP INDEX IF EXISTS public."UQ_adm_prof_set_library_id"`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.admin_profile_settings`);
  }
}
