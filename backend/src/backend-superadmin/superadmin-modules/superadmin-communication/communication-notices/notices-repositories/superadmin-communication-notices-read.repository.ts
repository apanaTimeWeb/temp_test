// RESPONSIBILITY: Consistent read-only PostgreSQL queries for internal communication notices with soft-delete filtering.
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
   * @description Executes findPage operation.
   * @returns Promise resolving to the operation result.
   */
  async findPage(tx: NoticeTransaction, page: unknown, limit: unknown): Promise<Readonly<NoticePage>> {
    const p = pageInput(page, limit);
    await verifyNoticeTransaction(tx, this.masterDatabase, false);
    const offset = (p.page - 1) * p.limit;
    const countRows = await tx.query(
      `SELECT COUNT(*)::int AS total FROM public.superadmin_communication_notices WHERE deleted_at IS NULL`,
    );
    active(tx);
    const total = Array.isArray(countRows) && countRows[0] ? Number((countRows[0] as { total?: number }).total ?? 0) : 0;
    const rows = await tx.query(
      `SELECT ${noticeColumns} FROM public.superadmin_communication_notices WHERE deleted_at IS NULL ORDER BY created_at DESC LIMIT $1 OFFSET $2`,
      [p.limit, offset],
    );
    active(tx);
    const items = Array.isArray(rows) ? rows.map((row) => mapNotice(row)) : [];
    return Object.freeze({ items: Object.freeze(items), page: p.page, limit: p.limit, total });
  }

  /**
   * @description Executes findById operation.
   * @returns Promise resolving to the operation result.
   */
  async findById(tx: NoticeTransaction, id: unknown): Promise<Readonly<NoticeSnapshot> | null> {
    const key = noticeId(id);
    await verifyNoticeTransaction(tx, this.masterDatabase, false);
    const rows = await tx.query(
      `SELECT ${noticeColumns} FROM public.superadmin_communication_notices WHERE id = $1::uuid AND deleted_at IS NULL`,
      [key],
    );
    active(tx);
    if (!Array.isArray(rows) || rows.length === 0) return null;
    return mapNotice(rows[0]);
  }
}
