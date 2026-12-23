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
    let raw: unknown;
    if (change.kind === 'status') {
      raw = await tx.query(
        "UPDATE public.libraries SET status=$4,timezone=COALESCE(NULLIF(btrim(timezone),''),'Asia/Kolkata'),revision=revision+1,updated_at=now()" + where
          + " AND status IN ('DRAFT','ACTIVE','MAINTENANCE','TRIAL','SUSPENDED')" + returning,
        [...args, change.status],
      );
    } else {
      const s = change.settings;
      const hasOwner = Object.hasOwn(s, 'ownerName') && s.ownerName !== undefined;
      const hasEmail = Object.hasOwn(s, 'contactEmail') && s.contactEmail !== undefined;
      const hasPhone = Object.hasOwn(s, 'contactPhone') && s.contactPhone !== undefined;
      const hasTax = Object.hasOwn(s, 'taxRegistrationNumber') && s.taxRegistrationNumber !== undefined;
      raw = await tx.query(
        'UPDATE public.libraries SET '
          + 'admin_panel_enabled=COALESCE($4::boolean,admin_panel_enabled),'
          + 'manager_modules=COALESCE($5::jsonb,manager_modules),'
          + 'name=COALESCE($6,name),'
          + 'city=COALESCE($7,city),'
          + 'owner_name=CASE WHEN $12::boolean THEN $8 ELSE owner_name END,'
          + 'contact_email=CASE WHEN $13::boolean THEN $9 ELSE contact_email END,'
          + 'contact_phone=CASE WHEN $14::boolean THEN $10 ELSE contact_phone END,'
          + 'tax_registration_number=CASE WHEN $15::boolean THEN $11 ELSE tax_registration_number END,'
          + 'revision=revision+1,updated_at=now()' + where + returning,
        [
          ...args,
          s.adminPanelEnabled ?? null,
          s.managerModules ? JSON.stringify(s.managerModules) : null,
          s.name ?? null,
          s.city ?? null,
          s.ownerName ?? null,
          s.contactEmail ?? null,
          s.contactPhone ?? null,
          s.taxRegistrationNumber ?? null,
          hasOwner,
          hasEmail,
          hasPhone,
          hasTax,
        ],
      );
    }
    const rows = extractReturningRows<{ id?: string; revision?: number }>(raw);
    invariant(Array.isArray(rows) && rows.length === 1 && rows[0]?.id === change.id && rows[0].revision === change.revision+1,
      'LIBRARY.MUTATION.CONFLICT');
    return { id: change.id, revision: change.revision+1 };
  }

  /**
   * Soft-deletes a library record inside an active transaction, enforcing optional revision CAS and deleting no child history rows.
   */
  async softDelete(
    tx: LibraryTx,
    id: string,
    expectedRevision: number | null,
  ): Promise<Readonly<{ id: string; revision: number; priorRevision: number }>> {
    invariant(tx.queryRunner?.isTransactionActive, 'LIBRARY.TRANSACTION.REQUIRED');
    const currentRaw = await tx.query(
      'SELECT id::text AS id, revision FROM public.libraries WHERE id=$1::uuid AND current_database()=$2 AND deleted_at IS NULL FOR UPDATE',
      [id, this.database],
    );
    const currentRows = extractReturningRows<{ id?: string; revision?: number }>(currentRaw);
    invariant(Array.isArray(currentRows) && currentRows.length === 1 && currentRows[0]?.id === id, 'LIBRARY.NOT_FOUND');
    const priorRevision = Number(currentRows[0].revision ?? 0);
    if (expectedRevision !== null) {
      invariant(priorRevision === expectedRevision, 'LIBRARY.MUTATION.CONFLICT');
    }
    const raw = await tx.query(
      'UPDATE public.libraries SET deleted_at=now(),updated_at=now(),revision=revision+1 WHERE id=$1::uuid AND revision=$2 AND current_database()=$3 AND deleted_at IS NULL RETURNING id::text AS id,revision',
      [id, priorRevision, this.database],
    );
    const rows = extractReturningRows<{ id?: string; revision?: number }>(raw);
    invariant(Array.isArray(rows) && rows.length === 1 && rows[0]?.id === id && rows[0].revision === priorRevision + 1, 'LIBRARY.MUTATION.CONFLICT');
    return Object.freeze({ id, revision: priorRevision + 1, priorRevision });
  }
}
