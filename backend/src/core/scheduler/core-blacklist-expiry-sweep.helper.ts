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
          RETURNING e.id::text AS id, e.library_id::text AS library_id, e.branch_id::text AS branch_id, e.member_id::text AS member_id
       )
       SELECT id, library_id, branch_id, member_id FROM expired`,
    )) as Array<{ id: string; library_id: string; branch_id?: string | null; member_id?: string | null }>;

    const memberPairs = updated.filter((r): r is { id: string; library_id: string; branch_id?: string | null; member_id: string } => Boolean(r.member_id));
    for (const row of memberPairs) {
      await manager.query(
        `UPDATE public.admin_members m
            SET status = (CASE WHEN m.expiry_date IS NOT NULL AND m.expiry_date < (NOW() AT TIME ZONE COALESCE((SELECT NULLIF(TRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1), 'Asia/Kolkata'))::date THEN 'EXPIRED' ELSE 'ACTIVE' END)::public.admin_members_status_enum,
                status_changed_at = clock_timestamp(), revision = m.revision + 1, updated_at = CURRENT_TIMESTAMP
          WHERE m.library_id = $1::uuid AND m.id = $2::uuid AND m.status::text = 'BLOCKED' AND m.deleted_at IS NULL
            AND NOT EXISTS (
              SELECT 1 FROM public.admin_blacklist_entries e2
               WHERE e2.library_id = $1::uuid AND e2.member_id = $2::uuid
                 AND e2.status::text = 'BLACKLISTED' AND e2.deleted_at IS NULL
            )`,
        [row.library_id, row.member_id],
      );
    }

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
