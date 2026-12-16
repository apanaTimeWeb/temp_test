// RESPONSIBILITY: TypeORM migration for Superadmin navigation shell PostgreSQL tables (preferences, alerts, alert_reads).
import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminNavigationShellCreateTables1796479600027 implements MigrationInterface {
  public readonly name = 'SuperadminNavigationShellCreateTables1796479600027';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_navigation_shell_preferences (
        actor_id UUID PRIMARY KEY,
        density TEXT NOT NULL DEFAULT 'comfortable',
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "CHK_sa_nav_shell_pref_density" CHECK (density IN ('compact', 'comfortable'))
      )
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_navigation_shell_alerts (
        id UUID PRIMARY KEY,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        tone TEXT NOT NULL DEFAULT 'primary',
        link TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        deleted_at TIMESTAMPTZ,
        CONSTRAINT "CHK_sa_nav_shell_alert_tone" CHECK (tone IN ('success', 'danger', 'primary', 'warning'))
      )
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_navigation_shell_alert_reads (
        alert_id UUID NOT NULL,
        actor_id UUID NOT NULL,
        read_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "PK_sa_nav_shell_alert_reads" PRIMARY KEY (alert_id, actor_id),
        CONSTRAINT "FK_sa_nav_shell_reads_alert_id" FOREIGN KEY (alert_id)
          REFERENCES public.superadmin_navigation_shell_alerts (id) ON DELETE CASCADE
      )
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_sa_nav_shell_alerts_active"
      ON public.superadmin_navigation_shell_alerts (created_at DESC)
      WHERE deleted_at IS NULL
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_sa_nav_shell_alert_reads_actor"
      ON public.superadmin_navigation_shell_alert_reads (actor_id)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_sa_nav_shell_alert_reads_actor"`);
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_sa_nav_shell_alerts_active"`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.superadmin_navigation_shell_alert_reads`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.superadmin_navigation_shell_alerts`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.superadmin_navigation_shell_preferences`);
  }
}
