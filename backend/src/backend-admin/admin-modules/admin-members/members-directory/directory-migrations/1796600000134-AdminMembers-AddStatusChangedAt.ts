// RESPONSIBILITY: Forward additive reversible migration adding nullable status_changed_at column to public.admin_members (AD-U02-B08).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> AdminMembersAddStatusChangedAt1796600000134 -> PostgreSQL

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminMembersAddStatusChangedAt1796600000134 implements MigrationInterface {
  public readonly name = 'AdminMembersAddStatusChangedAt1796600000134';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Migration requires transaction');
    await queryRunner.query(`
      ALTER TABLE public.admin_members
        ADD COLUMN IF NOT EXISTS status_changed_at timestamptz NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Rollback requires transaction');
    await queryRunner.query(`
      ALTER TABLE public.admin_members
        DROP COLUMN IF EXISTS status_changed_at
    `);
  }
}
