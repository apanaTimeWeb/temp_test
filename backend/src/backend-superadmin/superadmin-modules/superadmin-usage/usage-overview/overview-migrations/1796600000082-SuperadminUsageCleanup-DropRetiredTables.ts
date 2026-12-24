// RESPONSIBILITY: Drops 3 empty retired usage tables + trigger function safely (refuses non-empty tables; historical migrations preserved).
// FLOW: run-master-migrations -> up() -> safety row-count check -> DROP TABLE IF EXISTS / DROP FUNCTION IF EXISTS

import type { MigrationInterface, QueryRunner } from 'typeorm';

const RETIRED_EMPTY_USAGE_TABLES = [
  'superadmin_usage_overview_records',
  'superadmin_usage_quota_requests_records',
  'superadmin_usage_quota_requests',
] as const;

export class SuperadminUsageCleanupDropRetiredTables1796600000082 implements MigrationInterface {
  name = 'SuperadminUsageCleanupDropRetiredTables1796600000082';

  public async up(q: QueryRunner): Promise<void> {
    for (const table of RETIRED_EMPTY_USAGE_TABLES) {
      const exists = (await q.query(
        `SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = $1 LIMIT 1`,
        [table],
      )) as Array<unknown>;
      if (exists.length === 0) continue;
      const rows = (await q.query(`SELECT COUNT(*)::int AS cnt FROM public."${table}"`)) as Array<{ cnt: number }>;
      const count = Number(rows[0]?.cnt ?? 0);
      if (count > 0) {
        throw new Error(`Refusing to drop non-empty table public.${table} (rows=${count})`);
      }
      await q.query(`DROP TABLE IF EXISTS public."${table}"`);
    }
    await q.query(`DROP FUNCTION IF EXISTS public.block_superadmin_quota_candidate_write()`);
  }

  public async down(): Promise<void> {
    // Intentionally no-op: original CREATE TABLE migrations remain intact in history for fresh-DB replay & checksum safety.
  }
}
