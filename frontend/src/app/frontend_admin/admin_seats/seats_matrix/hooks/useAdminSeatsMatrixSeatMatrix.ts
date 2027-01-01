'use client';
// DATA FLOW: AdminSeatsMatrixPage -> useAdminSeatMatrixSeatMatrix -> admin_seats_matrix_api -> backend.

import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
import {
  ADMIN_SEAT_MATRIX_QUERY_KEYS,
  buildSeatMatrixScopeKey,
  type AdminSeatsMatrixQueryScope,
} from '@/app/frontend_admin/admin_seats/seats_matrix/api/admin_seats_matrix.query_keys';
import {
  fetchAdminSeatMatrixOptions,
  fetchAdminSeatMatrixSeatMatrix,
} from '@/app/frontend_admin/admin_seats/seats_matrix/api/admin_seats_matrix_api';
import { ADMIN_SEAT_MATRIX_STATUS } from '@/app/frontend_admin/admin_seats/seats_matrix/constants/admin_seats_matrix.constants';
import type { AdminSeatMatrixSeatMatrixViewModel } from '@/app/frontend_admin/admin_seats/seats_matrix/types/AdminSeatsMatrixTypes';
import { getCurrentUser } from '@/lib/auth';
import { useQuery } from '@tanstack/react-query';
import { useRef } from 'react';

function buildSessionScope(branchId?: string): AdminSeatsMatrixQueryScope {
  const user = getCurrentUser('admin');
  const scope: AdminSeatsMatrixQueryScope = { branchId };
  if (user?.libraryId) scope.libraryId = user.libraryId;
  if (user?.userId) scope.userId = user.userId;
  if (user?.role) scope.role = user.role;
  return scope;
}

/** Owns the seat-matrix server state and prevents cross-scope placeholderData leaks. */
export function useAdminSeatMatrixSeatMatrix() {
  const { selectedBranchId } = useAdminBranch();
  const scope = buildSessionScope(selectedBranchId);
  const scopeKey = buildSeatMatrixScopeKey(scope);
  const prevScopeKeyRef = useRef(scopeKey);

  return useQuery({
    queryKey: ADMIN_SEAT_MATRIX_QUERY_KEYS.list(scope, { resource: 'seat-matrix' }),
    placeholderData: (previousData) => {
      if (prevScopeKeyRef.current !== scopeKey) {
        prevScopeKeyRef.current = scopeKey;
        return undefined;
      }
      return previousData;
    },
    queryFn: async (): Promise<AdminSeatMatrixSeatMatrixViewModel[]> => {
      const records = await fetchAdminSeatMatrixSeatMatrix(selectedBranchId);
      if (!records || records.length === 0) {
        return [];
      }
      return records.map((item) => {
        const normalizedStatus = typeof item.status === 'string' ? item.status.trim().toLowerCase() : '';
        const canonicalStatus =
          normalizedStatus === 'working' ? 'free' : normalizedStatus === 'assigned' ? 'occupied' : normalizedStatus;
        const status =
          !item.isActive || canonicalStatus === 'maintenance'
            ? ADMIN_SEAT_MATRIX_STATUS.MAINTENANCE
            : canonicalStatus === 'occupied' || canonicalStatus === 'expiring' || canonicalStatus === 'expired' || canonicalStatus === 'free'
              ? canonicalStatus
              : 'unknown';
        const record = item as Record<string, unknown>;

        return {
          uuid: item.id !== undefined ? String(item.id) : undefined,
          id: item.seatNumber.replace(/^S-/, ''),
          status,
          hardwareStatus: typeof record.hardwareStatus === 'string' ? record.hardwareStatus.trim().toUpperCase() : undefined,
          zoneLabel: typeof item.zoneLabel === 'string' ? item.zoneLabel : (typeof record.zoneLabel === 'string' ? record.zoneLabel : undefined),
          student: typeof item.student === 'string' ? item.student : undefined,
          smartId: typeof item.smartId === 'string' ? item.smartId : undefined,
          phone: typeof item.phone === 'string' ? item.phone : undefined,
          shift: typeof item.shift === 'string' ? item.shift : undefined,
          plan: typeof item.plan === 'string' ? item.plan : undefined,
          locker: typeof item.locker === 'string' ? item.locker : undefined,
          validFrom: typeof item.validFrom === 'string' ? item.validFrom : undefined,
          expiry: typeof item.expiry === 'string' ? item.expiry : undefined,
          branchId: typeof record.branchId === 'string' ? record.branchId : undefined,
          branchName: typeof record.branchName === 'string' ? record.branchName : undefined,
          shiftAllocations:
            record.shiftAllocations && typeof record.shiftAllocations === 'object' && !Array.isArray(record.shiftAllocations)
              ? (record.shiftAllocations as AdminSeatMatrixSeatMatrixViewModel['shiftAllocations'])
              : undefined,
        };
      });
    },
  });
}

export function useAdminSeatMatrixOptions(branchId?: string, enabled = true) {
  const scope = buildSessionScope(branchId);
  return useQuery({
    queryKey: ADMIN_SEAT_MATRIX_QUERY_KEYS.list(scope, { resource: 'seat-matrix-options' }),
    queryFn: () => fetchAdminSeatMatrixOptions(branchId),
    enabled,
    staleTime: 60_000,
  });
}
