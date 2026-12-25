// RESPONSIBILITY: Forward additive reversible migration creating public.admin_member_metadata_options and public.admin_member_renewal_reminders (AD-U17-B14).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> AdminMembersCreateMetadataAndRemindersTables1796600000140 -> PostgreSQL

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminMembersCreateMetadataAndRemindersTables1796600000140 implements MigrationInterface {
  public readonly name = 'AdminMembersCreateMetadataAndRemindersTables1796600000140';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Migration requires transaction');
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.admin_member_metadata_options (
        id uuid NOT NULL DEFAULT gen_random_uuid(),
        library_id uuid NOT NULL,
        kind varchar(24) NOT NULL,
        value varchar(80) NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        deleted_at timestamptz NULL,
        CONSTRAINT "PK_adm_mem_meta_opts" PRIMARY KEY (id),
        CONSTRAINT "CHK_adm_mem_meta_opts_kind" CHECK (kind IN ('CATEGORY', 'DEPARTMENT'))
      )
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "UQ_adm_mem_meta_opts_lib_kind_val"
      ON public.admin_member_metadata_options (library_id, kind, LOWER(value))
      WHERE deleted_at IS NULL
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.admin_member_renewal_reminders (
        id uuid NOT NULL DEFAULT gen_random_uuid(),
        library_id uuid NOT NULL,
        branch_id uuid NULL,
        member_id uuid NOT NULL,
        reminded_at timestamptz NOT NULL DEFAULT now(),
        reminded_by uuid NULL,
        channel varchar(24) NOT NULL DEFAULT 'WHATSAPP',
        CONSTRAINT "PK_adm_mem_ren_rem" PRIMARY KEY (id),
        CONSTRAINT "FK_adm_mem_ren_rem_member_id"
          FOREIGN KEY (member_id) REFERENCES public.admin_members (id) ON DELETE CASCADE
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Rollback requires transaction');
    await queryRunner.query(`DROP TABLE IF EXISTS public.admin_member_renewal_reminders`);
    await queryRunner.query(`DROP INDEX IF EXISTS public."UQ_adm_mem_meta_opts_lib_kind_val"`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.admin_member_metadata_options`);
  }
}
