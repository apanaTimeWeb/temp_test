// RESPONSIBILITY: Persistence layer for libraries-overview (settings): parameterized data access on libraries; ORM rows never leave this layer (Rule 89).
// FLOW: superadmin-libraries-overview-runtime.factory.ts -> LibrarySettingsRepository -> PostgreSQL (libraries)

import { invariant } from '@/core/database/database-policy.js';
import type { CoreAuthorizationContextService } from '@/core/authorization/services/core-authorization-context.service.js';
import { extractReturningRows } from '@/backend-superadmin/superadmin-core/superadmin-utils/normalize-pg-rows.js';

import type { LibraryReceipt, LibraryTx } from '@/core/tenant-registry/repositories/core-library-draft.repository.js';
import type { DirectoryCommand } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-dto/superadmin-libraries-overview-library-update-request.dto.js';

type Change = Extract<DirectoryCommand, { kind: 'settings' | 'status' }>;
export class LibrarySettingsRepository {
  constructor(
    private readonly database: string,
    private readonly authContext?: CoreAuthorizationContextService,
  ) {}

  private async revokeTenantSessions(tx: LibraryTx, libraryId: string): Promise<void> {
    // `user_sessions` has no `library_id` column; scope via active library role assignments and exclude platform SuperAdmins.
    const rawRevoked = await tx.query(
      `UPDATE public.user_sessions us
          SET status = 'REVOKED', revoked_at = CURRENT_TIMESTAMP, revision = us.revision + 1, updated_at = CURRENT_TIMESTAMP
        WHERE us.deleted_at IS NULL AND us.revoked_at IS NULL
          AND us.user_id IN (
            SELECT DISTINCT rua.user_id FROM public.role_user_assignments rua
             WHERE rua.library_id = $1::uuid AND rua.deleted_at IS NULL
          )
          AND NOT EXISTS (
            SELECT 1 FROM public.role_user_assignments other_lib
              JOIN public.libraries l ON l.id = other_lib.library_id AND l.deleted_at IS NULL
             WHERE other_lib.user_id = us.user_id AND other_lib.deleted_at IS NULL
               AND other_lib.library_id <> $1::uuid AND UPPER(COALESCE(l.status, '')) IN ('ACTIVE', 'TRIAL')
          )
          AND NOT EXISTS (
            SELECT 1 FROM public.role_user_assignments sa
              JOIN public.roles r ON r.id = sa.role_id AND r.deleted_at IS NULL
             WHERE sa.user_id = us.user_id AND sa.deleted_at IS NULL AND LOWER(r.name) = 'superadmin'
          )
        RETURNING us.user_id::text AS user_id`,
      [libraryId],
    );
    const revokedRows = extractReturningRows<{ user_id?: string }>(rawRevoked);
    if (this.authContext && revokedRows.length > 0) {
      const uniqueIds = Array.from(new Set(revokedRows.map((r) => r.user_id).filter((id): id is string => typeof id === 'string' && id.length > 0)));
      await Promise.allSettled(uniqueIds.map((uid) => this.authContext!.invalidateUser(uid)));
    }
  }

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
      const nextLibStatus = String(change.status ?? '').toUpperCase();
      if (nextLibStatus === 'SUSPENDED' || nextLibStatus === 'MAINTENANCE' || nextLibStatus === 'DRAFT') {
        // SEC-03: Immediately revoke active sessions belonging to suspended/maintenance/draft tenant users.
        await this.revokeTenantSessions(tx, change.id);
      }
    } else {
      const s = change.settings;
      const hasOwner = Object.hasOwn(s, 'ownerName') && s.ownerName !== undefined;
      const hasEmail = Object.hasOwn(s, 'contactEmail') && s.contactEmail !== undefined;
      const hasPhone = Object.hasOwn(s, 'contactPhone') && s.contactPhone !== undefined;
      const hasTax = Object.hasOwn(s, 'taxRegistrationNumber') && s.taxRegistrationNumber !== undefined;
      raw = await tx.query(
        'UPDATE public.libraries SET '
          + 'name=COALESCE($4,name),'
          + 'city=COALESCE($5,city),'
          + 'owner_name=CASE WHEN $10::boolean THEN $6 ELSE owner_name END,'
          + 'contact_email=CASE WHEN $11::boolean THEN $7 ELSE contact_email END,'
          + 'contact_phone=CASE WHEN $12::boolean THEN $8 ELSE contact_phone END,'
          + 'tax_registration_number=CASE WHEN $13::boolean THEN $9 ELSE tax_registration_number END,'
          + 'revision=revision+1,updated_at=now()' + where + returning,
        [
          ...args,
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
   * Soft-deletes a library record inside an active transaction, enforcing optional revision CAS,
   * revoking active tenant sessions, and cascading soft-delete to all active operational children
   * while retaining immutable financial and audit history (`invoices`, `payments`, `refunds`,
   * `deposits`, `ledger_entries`, `audit_logs`).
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

    // Revoke active tenant sessions BEFORE soft-deleting role assignments so user lookup remains complete.
    await this.revokeTenantSessions(tx, id);

    // Cascade soft-delete strictly to operational child tables (immutable financial/audit history retained).
    await tx.query(
      `UPDATE public.superadmin_saas_subscriptions SET status = 'CANCELLED', deleted_at = now(), updated_at = now(), revision = revision + 1 WHERE library_id = $1::uuid AND deleted_at IS NULL`,
      [id],
    );
    await tx.query(
      `UPDATE public.superadmin_features_tenant_overrides_records SET deleted_at = now(), updated_at = now() WHERE tenant_id = $1::text AND deleted_at IS NULL`,
      [id],
    );
    await tx.query(
      `UPDATE public.role_user_assignments rua SET deleted_at = now(), updated_at = now()
        WHERE rua.library_id = $1::uuid AND rua.deleted_at IS NULL
          AND NOT EXISTS (SELECT 1 FROM public.roles r WHERE r.id = rua.role_id AND r.deleted_at IS NULL AND LOWER(r.name) = 'superadmin')`,
      [id],
    );
    for (const opTable of ['branch_manager_assignments', 'manager_member_id_cards']) {
      await tx.query(
        `UPDATE public.${opTable} SET deleted_at = now(), updated_at = now() WHERE library_id = $1::uuid AND deleted_at IS NULL`,
        [id],
      );
    }
    for (const opTable of [
      'branches', 'admin_branch_settings', 'admin_library_pricing_rules', 'admin_security_policies',
      'admin_blacklist_entries', 'admin_members', 'admin_seats', 'admin_shifts', 'admin_lockers',
      'admin_staff', 'admin_staff_leave_requests', 'admin_membership_plans', 'admin_coupons',
      'admin_assets', 'admin_notices', 'manager_member_subscriptions', 'manager_payment_promises',
    ]) {
      await tx.query(
        `UPDATE public.${opTable} SET deleted_at = now(), updated_at = now(), revision = revision + 1 WHERE library_id = $1::uuid AND deleted_at IS NULL`,
        [id],
      );
    }

    return Object.freeze({ id, revision: priorRevision + 1, priorRevision });
  }
}
