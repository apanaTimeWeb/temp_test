// RESPONSIBILITY: TypeORM migration creating TENANT_DB table admin_whatsapp_logs (Rule 100).
// FLOW: TypeORM migration runner -> up() creates admin_whatsapp_logs -> down() drops table safely

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminCommunicationWhatsappLogsCreateTable1796500000007 implements MigrationInterface {
  name = 'AdminCommunicationWhatsappLogsCreateTable1796500000007';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.admin_whatsapp_logs (
        id uuid NOT NULL DEFAULT gen_random_uuid(),
        library_id uuid NOT NULL,
        branch_id uuid NOT NULL,
        member_id uuid,
        template_id uuid,
        recipient_phone varchar(32) NOT NULL,
        status varchar(32) NOT NULL DEFAULT 'QUEUED',
        message_type varchar(32),
        dispatch_mode varchar(32),
        message_content text,
        error_message varchar(255),
        provider_message_id varchar(128),
        revision integer NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        deleted_at timestamptz,
        CONSTRAINT PK_adm_wa_logs PRIMARY KEY (id),
        CONSTRAINT CHK_adm_wa_log_status CHECK (status IN ('QUEUED', 'SENT', 'DELIVERED', 'FAILED'))
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS IDX_adm_wa_log_gym_status
      ON public.admin_whatsapp_logs (library_id, branch_id, status)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public.IDX_adm_wa_log_gym_status`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.admin_whatsapp_logs`);
  }
}
