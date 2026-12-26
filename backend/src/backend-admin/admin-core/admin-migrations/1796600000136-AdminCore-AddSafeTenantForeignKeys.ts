// RESPONSIBILITY: Forward additive reversible migration adding 8 safe same-DB TENANT_DB -> TENANT_DB NOT VALID foreign keys (AD-U21-B15, AD-U22-B25, AD-U30-B15, AD-U17-B23, AD-U25-B21).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> AdminCoreAddSafeTenantForeignKeys1796600000136 -> PostgreSQL

import type { MigrationInterface, QueryRunner } from 'typeorm';

interface TenantForeignKeySpec {
  readonly name: string;
  readonly table: string;
  readonly column: string;
  readonly refTable: string;
  readonly onDelete: 'RESTRICT' | 'SET NULL';
}

const TENANT_FOREIGN_KEYS: readonly TenantForeignKeySpec[] = [
  {
    name: 'FK_adm_sec_dep_member_id',
    table: 'admin_security_deposits',
    column: 'member_id',
    refTable: 'admin_members',
    onDelete: 'RESTRICT',
  },
  {
    name: 'FK_adm_ref_referrer_member_id',
    table: 'admin_referrals',
    column: 'referrer_member_id',
    refTable: 'admin_members',
    onDelete: 'RESTRICT',
  },
  {
    name: 'FK_adm_payroll_staff_id',
    table: 'admin_staff_payrolls',
    column: 'staff_id',
    refTable: 'admin_staff',
    onDelete: 'RESTRICT',
  },
  {
    name: 'FK_adm_members_plan_id',
    table: 'admin_members',
    column: 'plan_id',
    refTable: 'admin_membership_plans',
    onDelete: 'RESTRICT',
  },
  {
    name: 'FK_adm_members_shift_id',
    table: 'admin_members',
    column: 'shift_id',
    refTable: 'admin_shifts',
    onDelete: 'RESTRICT',
  },
  {
    name: 'FK_adm_members_seat_id',
    table: 'admin_members',
    column: 'seat_id',
    refTable: 'admin_seats',
    onDelete: 'SET NULL',
  },
  {
    name: 'FK_adm_members_locker_id',
    table: 'admin_members',
    column: 'locker_id',
    refTable: 'admin_lockers',
    onDelete: 'SET NULL',
  },
  {
    name: 'FK_adm_members_enquiry_id',
    table: 'admin_members',
    column: 'enquiry_id',
    refTable: 'admin_enquiries',
    onDelete: 'SET NULL',
  },
];

export class AdminCoreAddSafeTenantForeignKeys1796600000136 implements MigrationInterface {
  public readonly name = 'AdminCoreAddSafeTenantForeignKeys1796600000136';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Migration requires transaction');
    for (const fk of TENANT_FOREIGN_KEYS) {
      await queryRunner.query(`
        DO $$
        BEGIN
          IF NOT EXISTS (
            SELECT 1 FROM pg_constraint
            WHERE conrelid = 'public.${fk.table}'::regclass
              AND LOWER(conname) = LOWER('${fk.name}')
          )
          AND EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema = 'public' AND table_name = '${fk.table}' AND column_name = '${fk.column}'
          )
          AND EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema = 'public' AND table_name = '${fk.refTable}' AND column_name = 'id'
          ) THEN
            ALTER TABLE public.${fk.table}
              ADD CONSTRAINT "${fk.name}"
              FOREIGN KEY (${fk.column}) REFERENCES public.${fk.refTable} (id)
              ON DELETE ${fk.onDelete} NOT VALID;
          END IF;
        END $$;
      `);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Rollback requires transaction');
    for (const fk of [...TENANT_FOREIGN_KEYS].reverse()) {
      await queryRunner.query(
        `ALTER TABLE IF EXISTS public.${fk.table} DROP CONSTRAINT IF EXISTS "${fk.name}"`,
      );
    }
  }
}
