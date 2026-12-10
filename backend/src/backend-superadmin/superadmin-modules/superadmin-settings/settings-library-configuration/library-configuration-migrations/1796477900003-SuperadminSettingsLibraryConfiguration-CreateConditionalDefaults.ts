// RESPONSIBILITY: TypeORM migration for settings-library-configuration: 1796477900003 SuperadminSettingsLibraryConfiguration CreateConditionalDefaults.ts.
// FLOW: migration runner -> SuperadminSettingsLibraryConfigurationCreateConditionalDefaults1796477900003 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Unregistered candidate; all writes remain blocked. */
export class SuperadminSettingsLibraryConfigurationCreateConditionalDefaults1796477900003 implements MigrationInterface {
  name = 'SuperadminSettingsLibraryConfigurationCreateConditionalDefaults1796477900003';
  async up(q:QueryRunner):Promise<void> {
    if(q.isTransactionActive!==true)throw Error('Conditional migration requires transaction');
    await q.query("CREATE TABLE public.superadmin_settings_library_configuration_defaults (\n  id uuid NOT NULL,\n  created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,\n  updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,\n  deleted_at timestamptz NULL,\n  app_name text NOT NULL,\n  primary_color text NOT NULL,\n  secondary_color text NOT NULL,\n  grace_period_days integer NOT NULL,\n  penalty_minor_per_day bigint NULL,\n  currency char(3) NOT NULL,\n  enable_late_fees boolean NOT NULL,\n  days_before integer NOT NULL,\n  enable_auto_suspend boolean NOT NULL,\n  enable_auto_restore boolean NOT NULL,\n  upi_identifier_ref text NULL,\n  accept_cash boolean NOT NULL,\n  accept_upi boolean NOT NULL,\n  accept_card boolean NOT NULL,\n  accept_bank boolean NOT NULL,\n  library_name text NOT NULL,\n  library_timezone text NOT NULL,\n  revision integer NOT NULL,\n  CONSTRAINT \"PK_sa_settings_lib\" PRIMARY KEY (id),\n  CONSTRAINT \"CHK_sa_settings_lib_app_name\" CHECK (length(btrim(app_name)) BETWEEN 2 AND 80),\n  CONSTRAINT \"CHK_sa_settings_lib_primary_color\" CHECK (primary_color ~ '^#[0-9A-Fa-f]{6}$'),\n  CONSTRAINT \"CHK_sa_settings_lib_secondary_color\" CHECK (secondary_color ~ '^#[0-9A-Fa-f]{6}$'),\n  CONSTRAINT \"CHK_sa_settings_lib_grace_period_days\" CHECK (grace_period_days BETWEEN 0 AND 365),\n  CONSTRAINT \"CHK_sa_settings_lib_penalty_minor_per_day\" CHECK (penalty_minor_per_day IS NULL),\n  CONSTRAINT \"CHK_sa_settings_lib_currency\" CHECK (currency IN ('INR','USD','AED','EUR','GBP')),\n  CONSTRAINT \"CHK_sa_settings_lib_days_before\" CHECK (days_before BETWEEN 0 AND 365),\n  CONSTRAINT \"CHK_sa_settings_lib_upi_identifier_ref\" CHECK (upi_identifier_ref IS NULL),\n  CONSTRAINT \"CHK_sa_settings_lib_library_name\" CHECK (length(btrim(library_name)) BETWEEN 2 AND 120),\n  CONSTRAINT \"CHK_sa_settings_lib_library_timezone\" CHECK (library_timezone IN ('Asia/Kolkata','UTC','America/New_York','Europe/London','Asia/Dubai')),\n  CONSTRAINT \"CHK_sa_settings_lib_revision\" CHECK (revision BETWEEN 0 AND 2147483647),\n  CONSTRAINT \"CHK_sa_settings_lib_retention\" CHECK (deleted_at IS NULL)\n)");
    await q.query("CREATE FUNCTION public.block_sa_settings_lib_write() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Conditional authority not activated' USING ERRCODE = '55000'; END; $$");
    await q.query("CREATE TRIGGER sa_settings_lib_no_write BEFORE INSERT OR UPDATE OR DELETE ON public.superadmin_settings_library_configuration_defaults FOR EACH STATEMENT EXECUTE FUNCTION public.block_sa_settings_lib_write()");
    await q.query("CREATE TRIGGER sa_settings_lib_no_truncate BEFORE TRUNCATE ON public.superadmin_settings_library_configuration_defaults FOR EACH STATEMENT EXECUTE FUNCTION public.block_sa_settings_lib_write()");
  }
  async down(q:QueryRunner):Promise<void> {
    if(q.isTransactionActive!==true)throw Error('Conditional rollback requires transaction');
    await q.query("LOCK TABLE public.superadmin_settings_library_configuration_defaults IN ACCESS EXCLUSIVE MODE");
    await q.query("DO $$ BEGIN IF EXISTS (SELECT 1 FROM public.superadmin_settings_library_configuration_defaults) THEN RAISE EXCEPTION 'Refusing to remove nonempty metadata'; END IF; END; $$");
    await q.query("DROP TABLE public.superadmin_settings_library_configuration_defaults");
    await q.query("DROP FUNCTION public.block_sa_settings_lib_write()");
  }
}
