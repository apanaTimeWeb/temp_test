'use client';

import { ADMIN_LOCKERS_MATRIX_QUERY_KEYS } from '@/app/frontend_admin/admin_seats_shifts_lockers/lockers_matrix/api/admin_lockers_matrix.query_keys';
import { fetchAdminLockersLockers } from '@/app/frontend_admin/admin_seats_shifts_lockers/lockers_matrix/api/admin_lockers_matrix_api';
import { generateFallbackLockerMatrix } from '@/app/frontend_admin/admin_seats_shifts_lockers/lockers_matrix/config/admin_lockers_matrix.demo_data';
import type { AdminLockersLockerMatrixViewModel } from '@/app/frontend_admin/admin_seats_shifts_lockers/lockers_matrix/types/AdminLockersMatrixTypes';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import { useQuery } from '@tanstack/react-query';

export { generateFallbackLockerMatrix };

export function useAdminLockersLockerMatrix() {
  const isDemo = isFrontendDemoModeEnabled();

  return useQuery({
    queryKey: ADMIN_LOCKERS_MATRIX_QUERY_KEYS.list({ resource: 'locker-matrix', demo: isDemo }),
    queryFn: async (): Promise<AdminLockersLockerMatrixViewModel[]> => {
      if (isDemo) {
        return generateFallbackLockerMatrix();
      }
      const records = await fetchAdminLockersLockers();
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
  });
}
