'use client';
// DATA FLOW: AdminLockersLockerMatrixPage -> useAdminLockersLockerMatrix -> admin_lockers_matrix_api -> backend.

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ADMIN_LOCKERS_MATRIX_QUERY_KEYS } from '@/app/frontend_admin/admin_lockers/lockers_matrix/api/admin_lockers_matrix.query_keys';
import { fetchAdminLockersLockers } from '@/app/frontend_admin/admin_lockers/lockers_matrix/api/admin_lockers_matrix_api';
import type { AdminLockersLockerMatrixViewModel } from '@/app/frontend_admin/admin_lockers/lockers_matrix/types/AdminLockersMatrixTypes';

export function useAdminLockersLockerMatrix(branchId?: string) {
  return useQuery({
    queryKey: ADMIN_LOCKERS_MATRIX_QUERY_KEYS.list(
      { branchId: branchId ?? 'all' },
      { resource: 'locker-matrix' },
    ),
    queryFn: async (): Promise<AdminLockersLockerMatrixViewModel[]> => {
      const records = await fetchAdminLockersLockers(branchId);
      if (!records || records.length === 0) {
        return [];
      }
      return records.map((item) => {
        const declaredStatus = (item as { status?: unknown }).status;
        const status =
          declaredStatus === 'free' || declaredStatus === 'occupied' || declaredStatus === 'maintenance'
            ? declaredStatus
            : 'unknown';

        const rec = item as Record<string, unknown>;
        return {
          uuid: item.id !== undefined ? String(item.id) : undefined,
          id: item.lockerNumber.replace(/^L-/, ''),
          status,
          student: typeof rec.student === 'string' ? rec.student : undefined,
          smartId: typeof rec.smartId === 'string' ? rec.smartId : undefined,
          phone: typeof rec.phone === 'string' ? rec.phone : undefined,
          shift: typeof rec.shift === 'string' ? rec.shift : undefined,
          expiry: typeof rec.expiry === 'string' ? rec.expiry : undefined,
          branchId: typeof rec.branchId === 'string' ? rec.branchId : undefined,
          branchName: typeof rec.branchName === 'string' ? rec.branchName : undefined,
          allottedByManager: typeof rec.allottedByManager === 'string' ? rec.allottedByManager : undefined,
          allottedDate: typeof rec.allottedDate === 'string' ? rec.allottedDate : undefined,
        };
      });
    },
    placeholderData: keepPreviousData,
  });
}
