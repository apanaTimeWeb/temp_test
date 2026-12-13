// RESPONSIBILITY: TypeORM migration creating public.superadmin_notifications_delivery_logs_records (Gate 5 Migration Safety).
// FLOW: TypeORM migration runner -> SuperadminNotificationsDeliveryLogsCreateRecordsTable1796477800005 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Creates operational table superadmin_notifications_delivery_logs_records.
 */
export class SuperadminNotificationsDeliveryLogsCreateRecordsTable1796477800005 implements MigrationInterface {
  name = 'SuperadminNotificationsDeliveryLogsCreateRecordsTable1796477800005';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_notifications_delivery_logs_records (
        id text PRIMARY KEY,
        channel text NOT NULL,
        recipient text NOT NULL,
        status text NOT NULL,
        sent_at timestamptz NOT NULL DEFAULT NOW(),
        deleted_at timestamptz NULL,
        CONSTRAINT "CHK_notifications_delivery_logs_channel" CHECK (channel IN ('EMAIL', 'SMS', 'WHATSAPP')),
        CONSTRAINT "CHK_notifications_delivery_logs_status" CHECK (status IN ('DELIVERED', 'SENT', 'PENDING', 'FAILED', 'BOUNCED'))
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_notifications_delivery_logs_channel_sent"
      ON public.superadmin_notifications_delivery_logs_records (channel, sent_at DESC)
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_notifications_delivery_logs_channel_sent"`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.superadmin_notifications_delivery_logs_records`);
  }
}
