// RESPONSIBILITY: Additive TENANT_DB migration adding optional private photo storage columns to admin_staff.
// FLOW: TypeORM migration runner -> up() adds nullable photo_storage_key & photo_mime -> down() drops them cleanly

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminStaffDirectoryAddPhotoColumns1796600000171 implements MigrationInterface {
  name = 'AdminStaffDirectoryAddPhotoColumns1796600000171';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.admin_staff
        ADD COLUMN IF NOT EXISTS photo_storage_key varchar(64) NULL,
        ADD COLUMN IF NOT EXISTS photo_mime varchar(32) NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.admin_staff
        DROP COLUMN IF EXISTS photo_mime,
        DROP COLUMN IF EXISTS photo_storage_key
    `);
  }
}
