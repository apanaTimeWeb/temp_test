'use client';
// DATA FLOW: Host browserStorage ('user') -> useManagerDashboardOverviewSessionProfile -> ManagerDashboardOverviewClient / HeaderBar

import { getCurrentUser } from '@/lib/auth';
import { useEffect, useState } from 'react';

export interface ManagerDashboardOverviewSessionProfile {
  managerName: string;
  tenantId: string;
  branchId: string | null;
  userId: string;
  isReady: boolean;
}

/**
 * @description Reads non-sensitive display metadata for the dashboard header without accessing browser storage directly in JSX.
 * @edge-case Marks `isReady: true` only after client mount read completes so queries never collide on placeholder cache keys.
 */
export function useManagerDashboardOverviewSessionProfile(): ManagerDashboardOverviewSessionProfile {
  const [profile, setProfile] = useState<ManagerDashboardOverviewSessionProfile>({
    managerName: '',
    tenantId: 'active-tenant',
    branchId: null,
    userId: 'active-manager',
    isReady: false,
  });

  useEffect(() => {
    try {
      const parsed = getCurrentUser('manager');
      if (!parsed) {
        setProfile((prev) => ({ ...prev, isReady: true }));
        return;
      }
      const managerName =
        typeof parsed.displayName === 'string' && parsed.displayName.trim()
          ? parsed.displayName.trim()
          : typeof parsed.name === 'string' && parsed.name.trim()
            ? parsed.name.trim()
            : '';
      const tenantId =
        typeof parsed.libraryId === 'string' && parsed.libraryId.trim()
          ? parsed.libraryId.trim()
          : typeof parsed.tenantId === 'string' && parsed.tenantId.trim()
            ? parsed.tenantId.trim()
            : 'active-tenant';
      const branchId = typeof parsed.branchId === 'string' && parsed.branchId.trim() ? parsed.branchId.trim() : null;
      const userId =
        typeof parsed.id === 'string' && parsed.id.trim()
          ? parsed.id.trim()
          : typeof parsed.userId === 'string' && parsed.userId.trim()
            ? parsed.userId.trim()
            : 'active-manager';
      setProfile({ managerName, tenantId, branchId, userId, isReady: true });
    } catch {
      setProfile((prev) => ({ ...prev, isReady: true }));
    }
  }, []);

  return profile;
}
