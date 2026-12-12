// RESPONSIBILITY: Persistence layer for libraries-overview (settings): parameterized data access on libraries; ORM rows never leave this layer (Rule 89).
// FLOW: superadmin-libraries-overview-runtime.factory.ts -> LibrarySettingsRepository -> PostgreSQL (libraries)

import { invariant } from '@/core/database/database-policy.js';
import { extractReturningRows } from '@/backend-superadmin/superadmin-core/superadmin-utils/normalize-pg-rows.js';

import type { LibraryReceipt, LibraryTx } from '@/core/tenant-registry/repositories/core-library-draft.repository.js';
import type { DirectoryCommand } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-dto/superadmin-libraries-overview-library-update-request.dto.js';

type Change = Extract<DirectoryCommand, { kind: 'settings' | 'status' }>;
export class LibrarySettingsRepository {
  constructor(private readonly database: string) {}

  /** Compare the master revision in the same transaction that records the audit and outbox event. */
  async update(tx: LibraryTx, change: Change): Promise<LibraryReceipt> {
    invariant(tx.queryRunner?.isTransactionActive, 'LIBRARY.TRANSACTION.REQUIRED');
    const where = ' WHERE id=$1::uuid AND revision=$2 AND current_database()=$3 AND deleted_at IS NULL';
    const returning = ' RETURNING id::text AS id,revision';
    const args = [change.id, change.revision, this.database];
    const raw = change.kind === 'status'
      ? await tx.query("UPDATE public.libraries SET status=$4,timezone=COALESCE(NULLIF(btrim(timezone),''),'Asia/Kolkata'),revision=revision+1,updated_at=now()" + where
          + " AND status IN ('DRAFT','ACTIVE','MAINTENANCE','TRIAL','SUSPENDED')" + returning, [...args, change.status])
      : await tx.query('UPDATE public.libraries SET admin_panel_enabled=COALESCE($4::boolean,admin_panel_enabled),'
          + 'manager_modules=COALESCE($5::jsonb,manager_modules),revision=revision+1,updated_at=now()' + where + returning,
          [...args, change.settings.adminPanelEnabled ?? null, change.settings.managerModules && JSON.stringify(change.settings.managerModules)]);
    const rows = extractReturningRows<{ id?: string; revision?: number }>(raw);
    invariant(Array.isArray(rows) && rows.length === 1 && rows[0]?.id === change.id && rows[0].revision === change.revision+1,
      'LIBRARY.MUTATION.CONFLICT');
    return { id: change.id, revision: change.revision+1 };
  }
}
