// RESPONSIBILITY: Creates MASTER_DB table superadmin_data_archival_policies_records used by SuperadminDataArchivalRetentionPolicyReadRepository.
// FLOW: migration runner -> SuperadminDataArchivalRetentionPolicyCreatePoliciesRecordsTable1796479600020 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminDataArchivalRetentionPolicyCreatePoliciesRecordsTable1796479600020 implements MigrationInterface {
  public readonly name = 'SuperadminDataArchivalRetentionPolicyCreatePoliciesRecordsTable1796479600020';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Migration requires transaction');
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public."superadmin_data_archival_policies_records" (
        "id" text PRIMARY KEY,
        "payload" jsonb NOT NULL,
        "updated_at" timestamptz NOT NULL DEFAULT NOW(),
        "deleted_at" timestamptz
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Rollback requires transaction');
    await queryRunner.query('DROP TABLE IF EXISTS public."superadmin_data_archival_policies_records"');
  }
}
