// RESPONSIBILITY: Additive migration adding nullable local-disk avatar metadata columns to public.users (no base64 blobs).
// FLOW: run-master-migrations -> MASTER_RUNTIME_MIGRATIONS -> public.users

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CoreIdentityAddUserAvatarColumns1796600000072 implements MigrationInterface {
  name = 'CoreIdentityAddUserAvatarColumns1796600000072';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.users
        ADD COLUMN IF NOT EXISTS avatar_storage_key text NULL,
        ADD COLUMN IF NOT EXISTS avatar_mime text NULL,
        ADD COLUMN IF NOT EXISTS avatar_size_bytes integer NULL
    `);
    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'CHK_users_avatar_size_positive'
        ) THEN
          ALTER TABLE public.users
            ADD CONSTRAINT "CHK_users_avatar_size_positive"
            CHECK (avatar_size_bytes IS NULL OR avatar_size_bytes > 0);
        END IF;
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'CHK_users_avatar_mime_allowed'
        ) THEN
          ALTER TABLE public.users
            ADD CONSTRAINT "CHK_users_avatar_mime_allowed"
            CHECK (avatar_mime IS NULL OR avatar_mime IN ('image/png', 'image/jpeg', 'image/webp'));
        END IF;
      END $$;
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE public.users DROP CONSTRAINT IF EXISTS "CHK_users_avatar_mime_allowed"`);
    await queryRunner.query(`ALTER TABLE public.users DROP CONSTRAINT IF EXISTS "CHK_users_avatar_size_positive"`);
    await queryRunner.query(`ALTER TABLE public.users DROP COLUMN IF EXISTS avatar_size_bytes`);
    await queryRunner.query(`ALTER TABLE public.users DROP COLUMN IF EXISTS avatar_mime`);
    await queryRunner.query(`ALTER TABLE public.users DROP COLUMN IF EXISTS avatar_storage_key`);
  }
}
