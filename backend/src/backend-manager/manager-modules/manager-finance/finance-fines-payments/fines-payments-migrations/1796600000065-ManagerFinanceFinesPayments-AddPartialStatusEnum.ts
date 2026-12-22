// RESPONSIBILITY: Forward-only migration adding PARTIAL to public.manager_fines_status_enum (Rule 24, 95).
// FLOW: master-runtime-migrations.registry.ts -> ManagerFinanceFinesPaymentsAddPartialStatusEnum1796600000065 -> PostgreSQL

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class ManagerFinanceFinesPaymentsAddPartialStatusEnum1796600000065 implements MigrationInterface {
  name = 'ManagerFinanceFinesPaymentsAddPartialStatusEnum1796600000065';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $enum_sync$
      BEGIN
        IF EXISTS (
          SELECT 1
          FROM pg_type t
          JOIN pg_namespace n ON n.oid = t.typnamespace
          WHERE n.nspname = 'public' AND t.typname = 'manager_fines_status_enum'
        ) THEN
          ALTER TYPE public.manager_fines_status_enum ADD VALUE IF NOT EXISTS 'PARTIAL';
        END IF;
      END $enum_sync$;
    `);
  }

  public async down(_queryRunner: QueryRunner): Promise<void> {
    // PostgreSQL enum values cannot be safely dropped without recreating the type.
  }
}
