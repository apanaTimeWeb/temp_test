// RESPONSIBILITY: Consistent read-only PostgreSQL queries for internal communication notices with soft-delete filtering and invariant checks.
// FLOW: SuperadminCommunicationNoticesQueryService | superadmin-communication-notices-runtime.factory.ts -> SuperadminCommunicationNoticesReadRepository -> PostgreSQL (superadmin_communication_notices)

import { databaseName, invariant } from '@/core/database/database-policy.js';

import {
  mapNotice,
  noticeId,
  pageInput,
  type NoticePage,
  type NoticeSnapshot,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-domain/superadmin-communication-notices-snapshot.domain.js';
import {
  active,
  noticeColumns,
  verifyNoticeTransaction,
  type NoticeTransaction,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-repositories/superadmin-communication-notices-transaction.repository.js';

export class SuperadminCommunicationNoticesReadRepository {
  constructor(private readonly masterDatabase: string) {
    invariant(databaseName(masterDatabase), 'NOTICES.DATABASE.INVALID');
  }

  /**
   * Reads a consistent repeatable-read page of non-deleted notices with deterministic ordering and invariant validation.
   */
  async findPage(tx: NoticeTransaction, page: unknown, limit: unknown): Promise<Readonly<NoticePage>> {
    const p = pageInput(page, limit);
    await verifyNoticeTransaction(tx, this.masterDatabase, false);
    const offset = (p.page - 1) * p.limit;
    const countRows = await tx.query(
      'SELECT count(*)::text AS total FROM public.superadmin_communication_notices WHERE deleted_at IS NULL',
    );
    active(tx);
    invariant(Array.isArray(countRows) && countRows.length === 1, 'NOTICES.PAGE.INCONSISTENT');
    const rawTotal = (countRows[0] as { total?: unknown } | null)?.total;
    invariant(typeof rawTotal === 'string' || typeof rawTotal === 'number', 'NOTICES.PAGE.INCONSISTENT');
    const totalStr = String(rawTotal).trim();
    invariant(/^\d+$/.test(totalStr), 'NOTICES.PAGE.INCONSISTENT');
    const total = Number(totalStr);
    invariant(Number.isSafeInteger(total) && total >= 0, 'NOTICES.PAGE.INCONSISTENT');

    const rows = await tx.query(
      `SELECT ${noticeColumns} FROM public.superadmin_communication_notices WHERE deleted_at IS NULL ORDER BY created_at DESC,id DESC LIMIT $1 OFFSET $2`,
      [p.limit, offset],
    );
    active(tx);
    invariant(Array.isArray(rows), 'NOTICES.PAGE.INCONSISTENT');
    const expectedLen = Math.max(0, Math.min(p.limit, total - offset));
    invariant(rows.length === expectedLen, 'NOTICES.PAGE.INCONSISTENT');

    const seen = new Set<string>();
    const items: Readonly<NoticeSnapshot>[] = [];
    for (const row of rows) {
      const item = mapNotice(row);
      invariant(item.deletedAt === null && !seen.has(item.id), 'NOTICES.PAGE.INCONSISTENT');
      seen.add(item.id);
      items.push(item);
    }
    return Object.freeze({ items: Object.freeze(items), page: p.page, limit: p.limit, total });
  }

  /**
   * Finds one non-deleted notice by exact UUID and fails closed on deleted, duplicate, or mismatched rows.
   */
  async findById(tx: NoticeTransaction, id: unknown): Promise<Readonly<NoticeSnapshot> | null> {
    const key = noticeId(id);
    await verifyNoticeTransaction(tx, this.masterDatabase, false);
    const rows = await tx.query(
      `SELECT ${noticeColumns} FROM public.superadmin_communication_notices WHERE id = $1::uuid AND deleted_at IS NULL`,
      [key],
    );
    active(tx);
    invariant(Array.isArray(rows) && rows.length <= 1, 'NOTICES.ROW.INVALID');
    if (rows.length === 0) return null;
    const item = mapNotice(rows[0]);
    invariant(item.id === key && item.deletedAt === null, 'NOTICES.ROW.INVALID');
    return item;
  }
}
