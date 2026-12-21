// RESPONSIBILITY: Additive reversible migration adding attachment metadata columns to public.admin_support_tickets.
// FLOW: MASTER_RUNTIME_MIGRATIONS -> AdminSettingsSupportAddAttachmentColumns1796600000063 -> PostgreSQL

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminSettingsSupportAddAttachmentColumns1796600000063 implements MigrationInterface {
  public readonly name = 'AdminSettingsSupportAddAttachmentColumns1796600000063';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Migration requires transaction');
    await queryRunner.query(`
      ALTER TABLE public.admin_support_tickets
        ADD COLUMN IF NOT EXISTS attachment_storage_key varchar(128) NULL,
        ADD COLUMN IF NOT EXISTS attachment_name varchar(255) NULL,
        ADD COLUMN IF NOT EXISTS attachment_mime varchar(64) NULL,
        ADD COLUMN IF NOT EXISTS attachment_size_bytes integer NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Rollback requires transaction');
    await queryRunner.query(`
      ALTER TABLE public.admin_support_tickets
        DROP COLUMN IF EXISTS attachment_size_bytes,
        DROP COLUMN IF EXISTS attachment_mime,
        DROP COLUMN IF EXISTS attachment_name,
        DROP COLUMN IF EXISTS attachment_storage_key
    `);
  }
}
