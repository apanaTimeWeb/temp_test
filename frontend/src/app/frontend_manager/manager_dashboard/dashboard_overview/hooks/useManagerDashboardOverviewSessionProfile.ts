'use client';
// DATA FLOW: Host browserStorage ('user') -> useManagerDashboardOverviewSessionProfile -> ManagerDashboardOverviewHeaderBar

import { readBrowserStorageItem } from '@/lib/browserStorage';
import { useEffect, useState } from 'react';

export interface ManagerDashboardOverviewSessionProfile {
  managerName: string;
  tenantId: string;
  branchId: string | null;
  userId: string;
}

/**
 * @description Reads non-sensitive display metadata for the dashboard header without accessing browser storage directly in JSX.
 * @dependencies Requires @/lib/browserStorage.
 * @edge-case Falls back safely when storage is unavailable or malformed.
 */
export function useManagerDashboardOverviewSessionProfile(): ManagerDashboardOverviewSessionProfile {
  const [profile, setProfile] = useState<ManagerDashboardOverviewSessionProfile>({
    managerName: '',
    tenantId: 'active-tenant',
    branchId: null,
    userId: 'active-manager',
  });

  useEffect(() => {
    try {
      const stored = readBrowserStorageItem('user');
      if (!stored.available || !stored.value) return;
      const parsed = JSON.parse(stored.value) as Record<string, unknown>;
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
      const userId = typeof parsed.id === 'string' && parsed.id.trim() ? parsed.id.trim() : 'active-manager';
      setProfile({ managerName, tenantId, branchId, userId });
    } catch {
      // Safe fallback on malformed browser storage JSON
    }
  }, []);

  return profile;
}
