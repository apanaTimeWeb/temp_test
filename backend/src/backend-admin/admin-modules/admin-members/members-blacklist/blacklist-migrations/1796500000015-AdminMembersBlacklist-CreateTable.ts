// RESPONSIBILITY: TypeORM migration creating TENANT_DB table admin_blacklist_entries (Rule 100).
// FLOW: TypeORM migration runner -> up() creates admin_blacklist_entries -> down() drops table safely

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminMembersBlacklistCreateTable1796500000015 implements MigrationInterface {
  name = 'AdminMembersBlacklistCreateTable1796500000015';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.admin_blacklist_entries (
        id uuid NOT NULL DEFAULT gen_random_uuid(),
        library_id uuid NOT NULL,
        member_id uuid,
        branch_id uuid,
        student_name varchar(120) NOT NULL,
        phone varchar(32) NOT NULL,
        reason text NOT NULL,
        category varchar(48) NOT NULL DEFAULT 'OTHER',
        ban_scope varchar(32) NOT NULL DEFAULT 'BRANCH_SPECIFIC',
        ban_duration varchar(32) NOT NULL DEFAULT 'PERMANENT',
        blacklisted_by varchar(120) NOT NULL,
        blacklisted_on date,
        previous_seat varchar(32),
        status varchar(24) NOT NULL DEFAULT 'BLACKLISTED',
        ban_valid_until date,
        incident_date date,
        incident_location varchar(160),
        fir_ref_no varchar(80),
        revoked_seat boolean NOT NULL DEFAULT false,
        revoked_locker boolean NOT NULL DEFAULT false,
        blocked_biometric boolean NOT NULL DEFAULT false,
        confiscated_deposit boolean NOT NULL DEFAULT false,
        incident_notes text,
        revision integer NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        deleted_at timestamptz,
        CONSTRAINT PK_adm_blacklist_entries PRIMARY KEY (id),
        CONSTRAINT CHK_adm_blk_status CHECK (status IN ('BLACKLISTED', 'REVOKED', 'EXPIRED'))
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS IDX_adm_blk_gym_phone
      ON public.admin_blacklist_entries (library_id, phone)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public.IDX_adm_blk_gym_phone`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.admin_blacklist_entries`);
  }
}
