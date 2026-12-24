// RESPONSIBILITY: Live PostgreSQL duplicate key lookup & transactional rollback engine for Reading Room imports.
// FLOW: SuperadminImportMigrationStoreRepository -> rollback.helper.ts -> admin_members | admin_seats | admin_lockers | admin_payments

import type { OverwrittenRowSnapshot } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-types/superadmin-import-migration.types.js';

type QueryFn = (sql: string, params?: unknown[]) => Promise<unknown>;

export async function lookupExistingImportKeysAsync(
  query: QueryFn,
  entityType: string,
  libraryId: string,
  branchId: string,
): Promise<{ dbKeys: Set<string>; memberRefMap: Map<string, string> }> {
  const dbKeys = new Set<string>();
  const memberRefMap = new Map<string, string>();
  if (entityType === 'MEMBERS') {
    const rows = (await query(`SELECT LOWER(email) AS k FROM public.admin_members WHERE library_id = $1::uuid AND deleted_at IS NULL`, [libraryId])) as Array<{ k: string }>;
    for (const r of rows) if (r.k) dbKeys.add(r.k);
  } else if (entityType === 'SEATS') {
    const rows = (await query(`SELECT LOWER(seat_code) AS k FROM public.admin_seats WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL`, [libraryId, branchId])) as Array<{ k: string }>;
    for (const r of rows) if (r.k) dbKeys.add(r.k);
  } else if (entityType === 'LOCKERS') {
    const rows = (await query(`SELECT LOWER(locker_code) AS k FROM public.admin_lockers WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL`, [libraryId, branchId])) as Array<{ k: string }>;
    for (const r of rows) if (r.k) dbKeys.add(r.k);
  } else if (entityType === 'PAYMENTS') {
    const [payRows, memRows] = (await Promise.all([
      query(`SELECT LOWER(receipt_number) AS k FROM public.admin_payments WHERE library_id = $1::uuid AND deleted_at IS NULL`, [libraryId]),
      query(`SELECT id::text AS id, LOWER(email) AS email, LOWER(COALESCE(member_code, '')) AS code FROM public.admin_members WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL`, [libraryId, branchId]),
    ])) as [Array<{ k: string }>, Array<{ id: string; email: string; code: string }>];
    for (const r of payRows) if (r.k) dbKeys.add(r.k);
    for (const m of memRows) {
      memberRefMap.set(m.id.toLowerCase(), m.id);
      if (m.email) memberRefMap.set(m.email, m.id);
      if (m.code) memberRefMap.set(m.code, m.id);
    }
  }
  return { dbKeys, memberRefMap };
}

export async function executeImportRollbackAsync(
  query: QueryFn,
  entityType: string,
  libraryId: string,
  metadata: Record<string, unknown> | null | undefined,
): Promise<number> {
  const table = entityType === 'MEMBERS' ? 'admin_members' : entityType === 'SEATS' ? 'admin_seats' : entityType === 'LOCKERS' ? 'admin_lockers' : entityType === 'PAYMENTS' ? 'admin_payments' : null;
  if (!table || !metadata) return 0;
  let reverted = 0;
  const insertedIds = Array.isArray(metadata.insertedIds) ? metadata.insertedIds.map(String).filter(Boolean) : [];
  if (insertedIds.length > 0) {
    await query(`UPDATE public.${table} SET deleted_at = NOW(), revision = revision + 1, updated_at = NOW() WHERE id = ANY($1::uuid[]) AND library_id = $2::uuid AND deleted_at IS NULL`, [insertedIds, libraryId]);
    reverted += insertedIds.length;
  }
  const snapshots = Array.isArray(metadata.overwrittenRows) ? (metadata.overwrittenRows as OverwrittenRowSnapshot[]) : [];
  for (const snap of snapshots) {
    const p = snap.previous ?? {};
    if (snap.table === 'admin_members') {
      await query(`UPDATE public.admin_members SET name = $2, phone = $3, member_code = $4, status = $5::admin_members_status_enum, fee_status = $6::admin_members_fee_status_enum, join_date = $7::date, expiry_date = $8::date, total_paid_minor = $9::bigint, due_fee_minor = $10::bigint, revision = revision + 1, updated_at = NOW() WHERE id = $1::uuid AND library_id = $11::uuid`, [snap.id, p.name, p.phone, p.member_code ?? null, p.status ?? 'ACTIVE', p.fee_status ?? 'PAID', p.join_date, p.expiry_date, p.total_paid_minor ?? 0, p.due_fee_minor ?? 0, libraryId]);
    } else if (snap.table === 'admin_seats') {
      await query(`UPDATE public.admin_seats SET zone_label = $2, status = $3::admin_seats_status_enum, maintenance_note = $4, revision = revision + 1, updated_at = NOW() WHERE id = $1::uuid AND library_id = $5::uuid`, [snap.id, p.zone_label ?? null, p.status ?? 'FREE', p.maintenance_note ?? null, libraryId]);
    } else if (snap.table === 'admin_lockers') {
      await query(`UPDATE public.admin_lockers SET key_number = $2, seat_number = $3, status = $4::admin_lockers_status_enum, deleted_at = $5::timestamptz, revision = revision + 1, updated_at = NOW() WHERE id = $1::uuid AND library_id = $6::uuid`, [snap.id, p.key_number ?? null, p.seat_number ?? null, p.status ?? 'FREE', p.deleted_at ?? null, libraryId]);
    } else if (snap.table === 'admin_payments') {
      await query(`UPDATE public.admin_payments SET payment_date = $2::date, amount_minor = $3::bigint, late_fee_minor = $4::bigint, mode = $5::admin_payments_mode_enum, status = $6::admin_payments_status_enum, remark = $7, deleted_at = $8::timestamptz, revision = revision + 1, updated_at = NOW() WHERE id = $1::uuid AND library_id = $9::uuid`, [snap.id, p.payment_date, p.amount_minor ?? 0, p.late_fee_minor ?? 0, p.mode ?? 'CASH', p.status ?? 'PAID', p.remark ?? null, p.deleted_at ?? null, libraryId]);
    }
    reverted += 1;
  }
  return reverted;
}
