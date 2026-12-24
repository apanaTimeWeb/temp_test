// RESPONSIBILITY: Safely drops 6 empty unused legacy notification & wallet tables in exact FK order (refuses non-empty tables; historical migrations preserved).
// FLOW: run-master-migrations -> up() -> safety row-count check -> drop blocker triggers -> DROP TABLE

import type { MigrationInterface, QueryRunner } from 'typeorm';

const LEGACY_TABLES_DROP_ORDER = [
  {
    name: 'superadmin_notifications_notification_delivery_attempts',
    triggers: ['sa_nt_attempt_no_write', 'sa_nt_attempt_no_truncate'],
  },
  {
    name: 'superadmin_notifications_notification_recipients',
    triggers: ['sa_notification_recipient_no_write', 'sa_notification_recipient_no_truncate'],
  },
  {
    name: 'superadmin_notifications_notification_template_channels',
    triggers: ['sa_nt_variant_no_write', 'sa_nt_variant_no_truncate'],
  },
  {
    name: 'superadmin_notifications_notifications',
    triggers: ['sa_nt_dispatch_no_write', 'sa_nt_dispatch_no_truncate'],
  },
  {
    name: 'superadmin_notifications_notification_templates',
    triggers: ['sa_nt_tpl_no_write', 'sa_nt_tpl_no_truncate'],
  },
  {
    name: 'superadmin_messaging_wallets_credit_balances',
    triggers: [],
  },
] as const;

export class SuperadminNotificationCleanupDropUnusedLegacyTables1796600000105 implements MigrationInterface {
  name = 'SuperadminNotificationCleanupDropUnusedLegacyTables1796600000105';

  public async up(q: QueryRunner): Promise<void> {
    for (const entry of LEGACY_TABLES_DROP_ORDER) {
      const exists = (await q.query(
        `SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = $1 LIMIT 1`,
        [entry.name],
      )) as Array<unknown>;
      if (exists.length === 0) continue;

      const rows = (await q.query(`SELECT COUNT(*)::int AS cnt FROM public."${entry.name}"`)) as Array<{ cnt: number }>;
      const count = Number(rows[0]?.cnt ?? 0);
      if (count > 0) {
        throw new Error(`Refusing to drop non-empty legacy table public.${entry.name} (rows=${count})`);
      }

      for (const trg of entry.triggers) {
        await q.query(`DROP TRIGGER IF EXISTS "${trg}" ON public."${entry.name}"`);
      }
      await q.query(`DROP TABLE IF EXISTS public."${entry.name}"`);
    }
  }

  public async down(): Promise<void> {
    // Intentionally no-op: original CREATE TABLE migrations remain intact in history for fresh-DB replay & checksum safety.
  }
}
