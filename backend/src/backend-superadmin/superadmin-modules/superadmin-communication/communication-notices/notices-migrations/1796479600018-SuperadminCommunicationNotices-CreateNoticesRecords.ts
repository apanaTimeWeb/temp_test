// RESPONSIBILITY: Creates MASTER_DB table superadmin_communication_notices_records used by SuperadminCommunicationNoticesOverviewRepository.
// FLOW: migration runner -> SuperadminCommunicationNoticesCreateNoticesRecords1796479600018 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminCommunicationNoticesCreateNoticesRecords1796479600018 implements MigrationInterface {
  public readonly name = 'SuperadminCommunicationNoticesCreateNoticesRecords1796479600018';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Migration requires transaction');
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public."superadmin_communication_notices_records" (
        "id" text PRIMARY KEY,
        "payload" jsonb NOT NULL,
        "updated_at" timestamptz NOT NULL DEFAULT NOW(),
        "deleted_at" timestamptz
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Rollback requires transaction');
    await queryRunner.query('DROP TABLE IF EXISTS public."superadmin_communication_notices_records"');
  }
}
