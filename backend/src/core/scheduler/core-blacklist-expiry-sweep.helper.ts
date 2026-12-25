// RESPONSIBILITY: Advisory-locked daily blacklist expiry sweep transitioning past ban_valid_until entries to EXPIRED (AD-U18-B14).
// FLOW: CoreBackgroundSchedulerService.runTick() -> runBlacklistExpirySweep() -> PostgreSQL

import { randomUUID } from 'node:crypto';
import type { DataSource } from 'typeorm';

export async function runBlacklistExpirySweep(dataSource: DataSource): Promise<number> {
  return dataSource.transaction(async (manager) => {
    const updated = (await manager.query(
      `WITH expired AS (
         UPDATE public.admin_blacklist_entries e
            SET status = 'EXPIRED',
                revision = e.revision + 1,
                updated_at = CURRENT_TIMESTAMP
           FROM public.libraries l
          WHERE l.id = e.library_id
            AND l.deleted_at IS NULL
            AND e.deleted_at IS NULL
            AND e.status = 'BLACKLISTED'
            AND e.ban_valid_until IS NOT NULL
            AND e.ban_valid_until < (NOW() AT TIME ZONE COALESCE(NULLIF(TRIM(l.timezone), ''), 'Asia/Kolkata'))::date
          RETURNING e.id::text AS id, e.library_id::text AS library_id, e.branch_id::text AS branch_id
       )
       SELECT id, library_id, branch_id FROM expired`,
    )) as Array<{ id: string; library_id: string; branch_id?: string | null }>;

    for (const row of updated) {
      const eventId = randomUUID();
      await manager.query(
        `INSERT INTO public.outbox_events
           (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status)
         VALUES ($1::uuid, $2::uuid, 'ADMIN.MEMBERS_BLACKLIST.EXPIRED', $3::uuid, $4::jsonb, 1, NOW(), 0, 'PENDING')`,
        [
          randomUUID(),
          eventId,
          row.id,
          JSON.stringify({ eventId, libraryId: row.library_id, branchId: row.branch_id ?? null, blacklistId: row.id, source: 'SCHEDULER' }),
        ],
      );
    }
    return updated.length;
  });
}
