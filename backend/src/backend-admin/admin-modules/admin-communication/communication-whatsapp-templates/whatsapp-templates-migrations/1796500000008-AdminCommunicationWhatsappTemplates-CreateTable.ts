// RESPONSIBILITY: TypeORM migration creating TENANT_DB table admin_whatsapp_templates (Rule 100).
// FLOW: TypeORM migration runner -> up() creates admin_whatsapp_templates -> down() drops table safely

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminCommunicationWhatsappTemplatesCreateTable1796500000008 implements MigrationInterface {
  name = 'AdminCommunicationWhatsappTemplatesCreateTable1796500000008';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.admin_whatsapp_templates (
        id uuid NOT NULL DEFAULT gen_random_uuid(),
        library_id uuid NOT NULL,
        template_key varchar(64) NOT NULL,
        title varchar(120) NOT NULL,
        category varchar(64),
        icon varchar(16),
        body text NOT NULL,
        trigger_event varchar(120),
        dispatch_mode varchar(32) NOT NULL DEFAULT 'AUTO_API_SINGLE',
        revision integer NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        deleted_at timestamptz,
        CONSTRAINT PK_adm_wa_templates PRIMARY KEY (id),
        CONSTRAINT UQ_adm_wa_tpl_gym_key UNIQUE (library_id, template_key),
        CONSTRAINT CHK_adm_wa_tpl_mode CHECK (dispatch_mode IN ('AUTO_API_SINGLE', 'MANUAL_FREE_WEB'))
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS public.admin_whatsapp_templates`);
  }
}
