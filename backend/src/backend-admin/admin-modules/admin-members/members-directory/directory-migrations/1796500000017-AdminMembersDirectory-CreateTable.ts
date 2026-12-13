// RESPONSIBILITY: TypeORM migration creating TENANT_DB table admin_members (Rule 100, Rule 109).
// FLOW: TypeORM migration runner -> up() creates admin_members -> down() drops table safely

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminMembersDirectoryCreateTable1796500000017 implements MigrationInterface {
  name = 'AdminMembersDirectoryCreateTable1796500000017';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.admin_members (
        id uuid NOT NULL DEFAULT gen_random_uuid(),
        library_id uuid NOT NULL,
        branch_id uuid NOT NULL,
        master_user_id uuid,
        member_code varchar(32),
        name varchar(120) NOT NULL,
        email varchar(254) NOT NULL,
        phone varchar(32) NOT NULL,
        plan_id uuid,
        shift_id uuid,
        seat_id uuid,
        locker_id uuid,
        status varchar(24) NOT NULL DEFAULT 'ACTIVE',
        fee_status varchar(16) NOT NULL DEFAULT 'PAID',
        join_date date NOT NULL,
        expiry_date date NOT NULL,
        total_paid_minor bigint NOT NULL DEFAULT 0,
        due_fee_minor bigint NOT NULL DEFAULT 0,
        currency varchar(3) NOT NULL DEFAULT 'INR',
        consecutive_absent_days integer NOT NULL DEFAULT 0,
        category varchar(64),
        department varchar(80),
        address text,
        dob date,
        gender varchar(24),
        parent_phone varchar(32),
        parent_email varchar(254),
        referral_points integer NOT NULL DEFAULT 0,
        referred_by_member_id uuid,
        admission_group_id uuid,
        documents jsonb NOT NULL DEFAULT '[]'::jsonb,
        enquiry_id uuid,
        revision integer NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        deleted_at timestamptz,
        CONSTRAINT PK_adm_members PRIMARY KEY (id),
        CONSTRAINT UQ_adm_members_gym_email UNIQUE (library_id, email),
        CONSTRAINT FK_adm_members_referred_by FOREIGN KEY (referred_by_member_id) REFERENCES public.admin_members (id) ON DELETE SET NULL,
        CONSTRAINT CHK_adm_members_paid_nonneg CHECK (total_paid_minor >= 0 AND due_fee_minor >= 0),
        CONSTRAINT CHK_adm_members_status CHECK (status IN ('ACTIVE', 'EXPIRED', 'SUSPENDED', 'BLOCKED', 'PENDING')),
        CONSTRAINT CHK_adm_members_fee_status CHECK (fee_status IN ('PAID', 'DUE'))
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS IDX_adm_members_gym_branch_status
      ON public.admin_members (library_id, branch_id, status)
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS IDX_adm_members_master_user
      ON public.admin_members (master_user_id)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public.IDX_adm_members_master_user`);
    await queryRunner.query(`DROP INDEX IF EXISTS public.IDX_adm_members_gym_branch_status`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.admin_members`);
  }
}
