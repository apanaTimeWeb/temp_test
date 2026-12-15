// RESPONSIBILITY: Additive migration adding pardon audit columns to admin_blacklist_entries (Rule 100).
// FLOW: TypeORM migration runner -> up() adds pardon_reason, pardon_date, pardoned_by -> down() drops columns

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminMembersBlacklistAddPardonColumns1796500000033 implements MigrationInterface {
  name = 'AdminMembersBlacklistAddPardonColumns1796500000033';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.admin_blacklist_entries
        ADD COLUMN IF NOT EXISTS pardon_reason text,
        ADD COLUMN IF NOT EXISTS pardon_date date,
        ADD COLUMN IF NOT EXISTS pardoned_by varchar(120)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.admin_blacklist_entries
        DROP COLUMN IF EXISTS pardoned_by,
        DROP COLUMN IF EXISTS pardon_date,
        DROP COLUMN IF EXISTS pardon_reason
    `);
  }
}
