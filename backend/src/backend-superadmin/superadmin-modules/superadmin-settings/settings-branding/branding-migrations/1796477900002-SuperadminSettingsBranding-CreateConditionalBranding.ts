// RESPONSIBILITY: TypeORM migration for settings-branding: 1796477900002 SuperadminSettingsBranding CreateConditionalBranding.ts.
// FLOW: migration runner -> SuperadminSettingsBrandingCreateConditionalBranding1796477900002 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Unregistered candidate; all writes remain blocked. */
export class SuperadminSettingsBrandingCreateConditionalBranding1796477900002 implements MigrationInterface {
  name = 'SuperadminSettingsBrandingCreateConditionalBranding1796477900002';
  async up(q:QueryRunner):Promise<void> {
    if(q.isTransactionActive!==true)throw Error('Conditional migration requires transaction');
    await q.query("CREATE TABLE public.superadmin_settings_branding_settings (\n  id uuid NOT NULL,\n  created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,\n  updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,\n  deleted_at timestamptz NULL,\n  display_name text NOT NULL,\n  tagline text NULL,\n  primary_color text NOT NULL,\n  accent_color varchar(7) NULL,\n  revision integer NOT NULL,\n  CONSTRAINT \"PK_sa_settings_branding\" PRIMARY KEY (id),\n  CONSTRAINT \"CHK_sa_settings_branding_display_name\" CHECK (length(btrim(display_name)) BETWEEN 2 AND 80),\n  CONSTRAINT \"CHK_sa_settings_branding_tagline\" CHECK (tagline IS NULL OR length(btrim(tagline)) <= 120),\n  CONSTRAINT \"CHK_sa_settings_branding_primary_color\" CHECK (primary_color ~ '^#[0-9A-Fa-f]{6}$'),\n  CONSTRAINT \"CHK_sa_settings_branding_accent_color\" CHECK (accent_color IS NULL OR accent_color ~ '^#[0-9A-Fa-f]{6}$'),\n  CONSTRAINT \"CHK_sa_settings_branding_revision\" CHECK (revision BETWEEN 0 AND 2147483647),\n  CONSTRAINT \"CHK_sa_settings_branding_retention\" CHECK (deleted_at IS NULL)\n)");
    await q.query("CREATE FUNCTION public.block_sa_settings_branding_write() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Conditional authority not activated' USING ERRCODE = '55000'; END; $$");
    await q.query("CREATE TRIGGER sa_settings_branding_no_write BEFORE INSERT OR UPDATE OR DELETE ON public.superadmin_settings_branding_settings FOR EACH STATEMENT EXECUTE FUNCTION public.block_sa_settings_branding_write()");
    await q.query("CREATE TRIGGER sa_settings_branding_no_truncate BEFORE TRUNCATE ON public.superadmin_settings_branding_settings FOR EACH STATEMENT EXECUTE FUNCTION public.block_sa_settings_branding_write()");
  }
  async down(q:QueryRunner):Promise<void> {
    if(q.isTransactionActive!==true)throw Error('Conditional rollback requires transaction');
    await q.query("LOCK TABLE public.superadmin_settings_branding_settings IN ACCESS EXCLUSIVE MODE");
    await q.query("DO $$ BEGIN IF EXISTS (SELECT 1 FROM public.superadmin_settings_branding_settings) THEN RAISE EXCEPTION 'Refusing to remove nonempty metadata'; END IF; END; $$");
    await q.query("DROP TABLE public.superadmin_settings_branding_settings");
    await q.query("DROP FUNCTION public.block_sa_settings_branding_write()");
  }
}
