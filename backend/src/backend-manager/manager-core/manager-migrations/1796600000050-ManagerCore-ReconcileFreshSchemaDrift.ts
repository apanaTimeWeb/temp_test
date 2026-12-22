// RESPONSIBILITY: Safe idempotent forward migration aligning fresh-DB manager enum columns with live PG schema (B6).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> ManagerCoreReconcileFreshSchemaDrift1796600000050 (NO-OP if already enum)

import type { MigrationInterface, QueryRunner } from 'typeorm';

interface EnumColumnSpec {
  readonly table: string;
  readonly column: string;
  readonly typeName: string;
  readonly labels: readonly string[];
  readonly defaultValue: string;
}

const ENUM_SPECS: readonly EnumColumnSpec[] = [
  { table: 'manager_admission_groups', column: 'status', typeName: 'manager_admission_groups_status_enum', labels: ['PENDING', 'COMPLETED', 'CANCELLED'], defaultValue: 'COMPLETED' },
  { table: 'manager_alumni_records', column: 'current_status', typeName: 'manager_alumni_records_current_status_enum', labels: ['CLEARED_EXAM', 'EMPLOYED', 'HIGHER_STUDIES', 'OTHER'], defaultValue: 'OTHER' },
  { table: 'manager_alumni_records', column: 'deposit_settlement_status', typeName: 'manager_alumni_records_deposit_settlement_status_enum', labels: ['HELD', 'SETTLED', 'REFUNDED', 'NONE'], defaultValue: 'NONE' },
  { table: 'manager_asset_maintenance_logs', column: 'status', typeName: 'manager_asset_maintenance_logs_status_enum', labels: ['PENDING', 'IN_PROGRESS', 'COMPLETED'], defaultValue: 'PENDING' },
  { table: 'manager_fines', column: 'fine_type', typeName: 'manager_fines_fine_type_enum', labels: ['LATE_FEE', 'LOST_KEY', 'DISCIPLINE', 'DAMAGE'], defaultValue: 'LATE_FEE' },
  { table: 'manager_fines', column: 'status', typeName: 'manager_fines_status_enum', labels: ['PENDING', 'PAID', 'WAIVED', 'OVERDUE'], defaultValue: 'PENDING' },
  { table: 'manager_member_attendances', column: 'check_in_method', typeName: 'manager_member_attendances_check_in_method_enum', labels: ['MANUAL', 'QR_SCANNER', 'BIOMETRIC'], defaultValue: 'MANUAL' },
  { table: 'manager_member_attendances', column: 'status', typeName: 'manager_member_attendances_status_enum', labels: ['PRESENT', 'ABSENT', 'LATE', 'EXCUSED'], defaultValue: 'PRESENT' },
  { table: 'manager_member_id_cards', column: 'status', typeName: 'manager_member_id_cards_status_enum', labels: ['ACTIVE', 'EXPIRED', 'REVOKED'], defaultValue: 'ACTIVE' },
  { table: 'manager_member_subscriptions', column: 'status', typeName: 'manager_member_subscriptions_status_enum', labels: ['ACTIVE', 'EXPIRED', 'SUSPENDED', 'CANCELLED'], defaultValue: 'ACTIVE' },
  { table: 'manager_member_trust_scores', column: 'badge', typeName: 'manager_member_trust_scores_badge_enum', labels: ['RELIABLE', 'MODERATE', 'LOW'], defaultValue: 'RELIABLE' },
  { table: 'manager_payment_promises', column: 'status', typeName: 'manager_payment_promises_status_enum', labels: ['PENDING', 'OVERDUE', 'FULFILLED', 'BROKEN'], defaultValue: 'PENDING' },
  { table: 'manager_seat_allocation_history', column: 'status', typeName: 'manager_seat_allocation_history_status_enum', labels: ['ACTIVE', 'COMPLETED', 'RELEASED'], defaultValue: 'ACTIVE' },
];

export class ManagerCoreReconcileFreshSchemaDrift1796600000050 implements MigrationInterface {
  name = 'ManagerCoreReconcileFreshSchemaDrift1796600000050';

  public async up(queryRunner: QueryRunner): Promise<void> {
    for (const s of ENUM_SPECS) {
      const enumList = s.labels.map((l) => `'${l}'`).join(', ');
      const enumListExec = s.labels.map((l) => `''${l}''`).join(', ');
      await queryRunner.query(`
        DO $$
        DECLARE chk record;
        BEGIN
          IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace WHERE n.nspname = 'public' AND t.typname = '${s.typeName}') THEN
            CREATE TYPE public.${s.typeName} AS ENUM (${enumList});
          END IF;
          IF EXISTS (
            SELECT 1 FROM information_schema.columns
             WHERE table_schema = 'public' AND table_name = '${s.table}' AND column_name = '${s.column}'
               AND data_type IN ('character varying', 'text')
          ) THEN
            FOR chk IN
              SELECT con.conname
              FROM pg_constraint con
              JOIN pg_class rel ON rel.oid = con.conrelid
              JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
              WHERE nsp.nspname = 'public' AND rel.relname = '${s.table}'
                AND con.contype = 'c'
                AND pg_get_constraintdef(con.oid) ILIKE '%${s.column}%'
            LOOP
              EXECUTE format('ALTER TABLE public.%I DROP CONSTRAINT IF EXISTS %I', '${s.table}', chk.conname);
            END LOOP;
            EXECUTE 'ALTER TABLE public.${s.table} ALTER COLUMN ${s.column} DROP DEFAULT';
            EXECUTE 'ALTER TABLE public.${s.table} ALTER COLUMN ${s.column} TYPE public.${s.typeName} USING (CASE WHEN ${s.column} IN (${enumListExec}) THEN ${s.column}::public.${s.typeName} ELSE ''${s.defaultValue}''::public.${s.typeName} END)';
            EXECUTE 'ALTER TABLE public.${s.table} ALTER COLUMN ${s.column} SET DEFAULT ''${s.defaultValue}''::public.${s.typeName}';
          END IF;
        END $$;
      `);
    }
  }

  public async down(): Promise<void> {
    // Non-destructive forward reconciliation migration: enum types are retained to preserve live schema parity.
  }
}
