import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminSettingsSecurityCreateTables1796500000023 implements MigrationInterface {
  name = 'AdminSettingsSecurityCreateTables1796500000023';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.admin_security_policies (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        library_id uuid NOT NULL,
        mfa_required boolean NOT NULL DEFAULT false,
        session_timeout_minutes integer NOT NULL DEFAULT 60,
        max_failed_attempts integer NOT NULL DEFAULT 5,
        ip_allowlist jsonb NOT NULL DEFAULT '[]'::jsonb,
        revision integer NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        deleted_at timestamptz NULL,
        CONSTRAINT "CHK_adm_sec_pol_timeout" CHECK (session_timeout_minutes BETWEEN 5 AND 1440)
      )
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "UQ_adm_sec_pol_library_id"
      ON public.admin_security_policies (library_id)
      WHERE deleted_at IS NULL
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.admin_security_fraud_alerts (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        library_id uuid NOT NULL,
        branch_id uuid NOT NULL,
        severity varchar(16) NOT NULL DEFAULT 'HIGH_RISK',
        entity_type varchar(64) NOT NULL,
        action_title varchar(160) NOT NULL,
        target_entity varchar(160) NOT NULL,
        old_value varchar(255) NULL,
        new_value varchar(255) NULL,
        manager_name varchar(120) NOT NULL,
        manager_role varchar(64) NOT NULL,
        justification_notes text NULL,
        ip_address varchar(64) NULL,
        revision integer NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        deleted_at timestamptz NULL,
        CONSTRAINT "CHK_adm_sec_fraud_sev" CHECK (severity IN ('LOW_RISK', 'MEDIUM_RISK', 'HIGH_RISK'))
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_adm_sec_fraud_gym_sev"
      ON public.admin_security_fraud_alerts (library_id, branch_id, severity)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_adm_sec_fraud_gym_sev"`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.admin_security_fraud_alerts`);
    await queryRunner.query(`DROP INDEX IF EXISTS public."UQ_adm_sec_pol_library_id"`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.admin_security_policies`);
  }
}
