// RESPONSIBILITY: Non-destructive forward migration restoring enum labels dropped by 1796600000050 (U00-B03).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> ManagerCoreRestoreDroppedEnumLabels1796600000155 -> PostgreSQL pg_enum

import type { MigrationInterface, QueryRunner } from 'typeorm';

interface EnumLabelRestoreSpec {
  readonly typeName: string;
  readonly labels: readonly string[];
}

const RESTORE_SPECS: readonly EnumLabelRestoreSpec[] = [
  { typeName: 'manager_asset_maintenance_logs_status_enum', labels: ['OPEN'] },
  { typeName: 'manager_fines_status_enum', labels: ['PARTIAL'] },
  { typeName: 'manager_member_attendances_check_in_method_enum', labels: ['QR_SCAN'] },
  {
    typeName: 'manager_member_attendances_status_enum',
    labels: ['CHECKED_IN', 'CHECKED_OUT', 'OVERSTAY', 'ON_LEAVE'],
  },
];

/**
 * Safely appends enum labels dropped during fresh-DB drift reconciliation (`1796600000050`).
 * Uses `ALTER TYPE ... ADD VALUE IF NOT EXISTS` inside guarded `pg_type` existence checks
 * so already-migrated databases remain unaffected and retries are idempotent.
 */
export class ManagerCoreRestoreDroppedEnumLabels1796600000155 implements MigrationInterface {
  name = 'ManagerCoreRestoreDroppedEnumLabels1796600000155';
  transaction = false;

  public async up(queryRunner: QueryRunner): Promise<void> {
    for (const spec of RESTORE_SPECS) {
      for (const label of spec.labels) {
        await queryRunner.query(`
          DO $$
          BEGIN
            IF EXISTS (
              SELECT 1 FROM pg_type t
              JOIN pg_namespace n ON n.oid = t.typnamespace
              WHERE n.nspname = 'public' AND t.typname = '${spec.typeName}'
            ) THEN
              ALTER TYPE public.${spec.typeName} ADD VALUE IF NOT EXISTS '${label}';
            END IF;
          END $$;
        `);
      }
    }
  }

  public async down(): Promise<void> {
    // PostgreSQL cannot safely remove enum values in-place without rewriting tables; retained intentionally.
  }
}
