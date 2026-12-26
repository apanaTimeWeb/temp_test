import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminCommunicationWhatsappLogsAddReadStatus1796600000142 implements MigrationInterface {
  name = 'AdminCommunicationWhatsappLogsAddReadStatus1796600000142';
  // PostgreSQL forbids ALTER TYPE ... ADD VALUE inside a transaction block on older versions.
  transaction = false;

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TYPE public.admin_whatsapp_logs_status_enum ADD VALUE IF NOT EXISTS 'READ';`);
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM pg_constraint
          WHERE conname = 'CHK_adm_wa_log_status'
            AND conrelid = 'public.admin_whatsapp_logs'::regclass
        ) THEN
          ALTER TABLE public.admin_whatsapp_logs DROP CONSTRAINT "CHK_adm_wa_log_status";
        END IF;
        ALTER TABLE public.admin_whatsapp_logs
          ADD CONSTRAINT "CHK_adm_wa_log_status"
          CHECK (status::text IN ('QUEUED', 'SENT', 'DELIVERED', 'READ', 'FAILED')) NOT VALID;
      END $$;
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM pg_constraint
          WHERE conname = 'CHK_adm_wa_log_status'
            AND conrelid = 'public.admin_whatsapp_logs'::regclass
        ) THEN
          ALTER TABLE public.admin_whatsapp_logs DROP CONSTRAINT "CHK_adm_wa_log_status";
        END IF;
        ALTER TABLE public.admin_whatsapp_logs
          ADD CONSTRAINT "CHK_adm_wa_log_status"
          CHECK (status::text IN ('QUEUED', 'SENT', 'DELIVERED', 'FAILED')) NOT VALID;
      END $$;
    `);
  }
}
