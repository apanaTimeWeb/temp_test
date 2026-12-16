// RESPONSIBILITY: TENANT_DB migration creating manager_member_id_cards with Rule 100 constraints.
// FLOW: TypeORM migration runner -> public.manager_member_id_cards

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class ManagerMembersIdCardGeneratorCreateTable1796600000027 implements MigrationInterface {
  name = 'ManagerMembersIdCardGeneratorCreateTable1796600000027';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.manager_member_id_cards (
        id uuid NOT NULL DEFAULT gen_random_uuid(),
        library_id uuid NOT NULL,
        branch_id uuid NOT NULL,
        member_id uuid NOT NULL,
        card_number varchar(40) NOT NULL,
        qr_payload varchar(255) NOT NULL,
        template_code varchar(40) NOT NULL DEFAULT 'STANDARD',
        issued_date date NOT NULL,
        expiry_date date NULL,
        print_count integer NOT NULL DEFAULT 1,
        status varchar(32) NOT NULL DEFAULT 'ACTIVE',
        revision integer NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        deleted_at timestamptz NULL,
        CONSTRAINT "PK_mgr_id_card" PRIMARY KEY (id),
        CONSTRAINT "UQ_mgr_id_card_gym_num" UNIQUE (library_id, card_number),
        CONSTRAINT "CHK_mgr_id_card_print_nonneg" CHECK (print_count >= 0),
        CONSTRAINT "CHK_mgr_id_card_status" CHECK (status IN ('ACTIVE', 'EXPIRED', 'REVOKED'))
      );
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_mgr_id_card_member"
      ON public.manager_member_id_cards (library_id, member_id)
      WHERE deleted_at IS NULL;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_mgr_id_card_member";`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.manager_member_id_cards;`);
  }
}
