// RESPONSIBILITY: Forward TENANT_DB migration adding socket_available column to public.admin_seats.
// FLOW: master-runtime-migrations.registry.ts -> ManagerSeatsMatrixAddSocketAvailable1796600000161 -> PostgreSQL

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class ManagerSeatsMatrixAddSocketAvailable1796600000161 implements MigrationInterface {
  public readonly name = 'ManagerSeatsMatrixAddSocketAvailable1796600000161';

  public async up(runner: QueryRunner): Promise<void> {
    await runner.query(`
      DO $mig$
      BEGIN
        IF to_regclass('public.admin_seats') IS NULL THEN
          RETURN;
        END IF;
        ALTER TABLE public.admin_seats
          ADD COLUMN IF NOT EXISTS socket_available boolean NOT NULL DEFAULT false;
      END $mig$;
    `);
  }

  public async down(runner: QueryRunner): Promise<void> {
    await runner.query(`
      DO $mig$
      BEGIN
        IF to_regclass('public.admin_seats') IS NULL THEN
          RETURN;
        END IF;
        ALTER TABLE public.admin_seats
          DROP COLUMN IF EXISTS socket_available;
      END $mig$;
    `);
  }
}
