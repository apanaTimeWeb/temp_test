// RESPONSIBILITY: Additive reversible migration adding member photo metadata columns to public.admin_members.
// FLOW: MASTER_RUNTIME_MIGRATIONS -> AdminMembersDirectoryAddPhotoColumns1796600000064 -> PostgreSQL

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminMembersDirectoryAddPhotoColumns1796600000064 implements MigrationInterface {
  public readonly name = 'AdminMembersDirectoryAddPhotoColumns1796600000064';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Migration requires transaction');
    await queryRunner.query(`
      ALTER TABLE public.admin_members
        ADD COLUMN IF NOT EXISTS photo_storage_key varchar(128) NULL,
        ADD COLUMN IF NOT EXISTS photo_mime varchar(64) NULL,
        ADD COLUMN IF NOT EXISTS photo_size_bytes integer NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Rollback requires transaction');
    await queryRunner.query(`
      ALTER TABLE public.admin_members
        DROP COLUMN IF EXISTS photo_size_bytes,
        DROP COLUMN IF EXISTS photo_mime,
        DROP COLUMN IF EXISTS photo_storage_key
    `);
  }
}
