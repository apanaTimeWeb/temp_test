'use client';
// RESPONSIBILITY: Bulk CSV shift import mutation with per-row branch validation and idempotency keys.

import { createAdminShift } from '@/app/frontend_admin/admin_shifts/shifts_management/api/admin_shifts_management.api';
import type { AdminShiftsShift } from '@/app/frontend_admin/admin_shifts/shifts_management/types/AdminShiftsManagementTypes';
import {
  buildShiftCreatePayload,
  resolveShiftBranchId,
} from '@/app/frontend_admin/admin_shifts/shifts_management/utils/adminShiftsManagementMapper';
import { resolveAdminShiftsManagementErrorMessage } from '@/app/frontend_admin/admin_shifts/shifts_management/utils/resolveAdminShiftsManagementErrorMessage';
import { createIdempotencyKey } from '@/lib/api';
import { toast } from '@/lib/toast';

export function useAdminShiftsManagementImportMutation(
  selectedBranchId: string | undefined,
  invalidateShiftPeers: () => Promise<void>,
) {
  const handleImportShifts = async (
    newShifts: AdminShiftsShift[],
    fallbackBranchId: string | undefined,
    branches: readonly { id: string; name: string }[] = [],
  ) => {
    const branchIdByName = new Map(branches.map((b) => [b.name.trim().toLowerCase(), b.id]));
    const defaultBranchId = resolveShiftBranchId(selectedBranchId, fallbackBranchId);
    const importKeys = new Map<string, string>();
    let succeeded = 0;
    let firstError: unknown = null;
    const unknownBranches: string[] = [];

    const results = await Promise.allSettled(
      newShifts.map((s) => {
        const named = s.branchName?.trim().toLowerCase();
        const resolvedByName = named ? branchIdByName.get(named) : undefined;
        if (named && !resolvedByName && !s.branchId) {
          unknownBranches.push(s.branchName!.trim());
          return Promise.reject(new Error(`Unknown branch "${s.branchName!.trim()}" for shift "${s.name}"`));
        }
        const rowBranchId = s.branchId ?? resolvedByName ?? defaultBranchId;
        const body = buildShiftCreatePayload(s, rowBranchId);
        const sig = JSON.stringify(body);
        const key = importKeys.get(sig) ?? createIdempotencyKey();
        importKeys.set(sig, key);
        return createAdminShift(body, key);
      }),
    );

    for (const r of results) {
      if (r.status === 'fulfilled') succeeded += 1;
      else if (!firstError) firstError = r.reason;
    }

    if (succeeded > 0) {
      await invalidateShiftPeers();
    }

    const failed = newShifts.length - succeeded;
    if (failed === 0) {
      toast.success(`Imported ${succeeded} shift(s)`, { id: 'admin-shifts-import-success' });
    } else if (succeeded > 0) {
      toast.error(`Imported ${succeeded}/${newShifts.length} shift(s); ${failed} failed`, { id: 'admin-shifts-import-partial' });
    } else {
      const msg = unknownBranches.length > 0 && firstError instanceof Error
        ? firstError.message
        : resolveAdminShiftsManagementErrorMessage(firstError);
      toast.error(msg, { id: 'admin-shifts-import-error' });
    }
  };

  return { handleImportShifts };
}
