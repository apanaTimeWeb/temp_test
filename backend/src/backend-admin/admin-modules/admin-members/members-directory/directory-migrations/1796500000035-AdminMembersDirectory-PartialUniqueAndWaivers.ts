// RESPONSIBILITY: Additive TENANT_DB migration replacing global unique email with active partial index and creating admin_member_waivers (Rule 100).
// FLOW: TypeORM migration runner -> up() updates admin_members index and creates admin_member_waivers -> down() reverses safely

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminMembersDirectoryPartialUniqueAndWaivers1796500000035 implements MigrationInterface {
  name = 'AdminMembersDirectoryPartialUniqueAndWaivers1796500000035';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE public.admin_members DROP CONSTRAINT IF EXISTS "UQ_adm_members_gym_email"`);
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "UQ_adm_members_gym_email_active"
      ON public.admin_members (library_id, email)
      WHERE deleted_at IS NULL
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.admin_member_waivers (
        id uuid NOT NULL DEFAULT gen_random_uuid(),
        library_id uuid NOT NULL,
        branch_id uuid NOT NULL,
        member_id uuid NOT NULL,
        receipt_number varchar(48) NOT NULL,
        category varchar(64) NOT NULL,
        amount_minor bigint NOT NULL,
        currency varchar(3) NOT NULL DEFAULT 'INR',
        reason text NOT NULL,
        status varchar(40) NOT NULL DEFAULT 'APPROVED',
        granted_at timestamptz NOT NULL DEFAULT now(),
        created_at timestamptz NOT NULL DEFAULT now(),
        deleted_at timestamptz,
        CONSTRAINT PK_adm_member_waivers PRIMARY KEY (id),
        CONSTRAINT FK_adm_member_waivers_member FOREIGN KEY (member_id) REFERENCES public.admin_members (id) ON DELETE CASCADE,
        CONSTRAINT CHK_adm_member_waivers_amount_pos CHECK (amount_minor > 0)
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS IDX_adm_member_waivers_gym_member
      ON public.admin_member_waivers (library_id, member_id)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public.IDX_adm_member_waivers_gym_member`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.admin_member_waivers`);
    await queryRunner.query(`DROP INDEX IF EXISTS public."UQ_adm_members_gym_email_active"`);
  }
}
