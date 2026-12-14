// RESPONSIBILITY: TypeORM migration creating public.superadmin_security_ip_firewall_records (Gate 5 Migration Safety).
// FLOW: TypeORM migration runner -> SuperadminSecurityIpFirewallCreateRecordsTable1796477400002 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Creates operational table superadmin_security_ip_firewall_records.
 */
export class SuperadminSecurityIpFirewallCreateRecordsTable1796477400002 implements MigrationInterface {
  name = 'SuperadminSecurityIpFirewallCreateRecordsTable1796477400002';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_security_ip_firewall_records (
        id text PRIMARY KEY,
        payload jsonb NOT NULL,
        updated_at timestamptz NOT NULL DEFAULT NOW(),
        deleted_at timestamptz NULL
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_security_ip_firewall_updated"
      ON public.superadmin_security_ip_firewall_records (updated_at DESC)
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_security_ip_firewall_updated"`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.superadmin_security_ip_firewall_records`);
  }
}
