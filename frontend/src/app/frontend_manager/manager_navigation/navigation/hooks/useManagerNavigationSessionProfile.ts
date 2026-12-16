'use client';
// DATA FLOW: Host browserStorage ('user') -> useManagerNavigationSessionProfile -> ManagerNavigationNavigationHeader

import { fetchManagerHeaderProfile } from '@/app/frontend_manager/manager_navigation/navigation/api/manager_navigation_navigation.api';
import { readBrowserStorageItem } from '@/lib/browserStorage';
import { useEffect, useState } from 'react';

export interface ManagerNavigationSessionProfile {
  userName: string;
  userEmail: string;
  branchLabel: string;
  tenantId: string;
  branchId: string | null;
  userId: string;
}

/**
 * @description Reads non-sensitive display metadata for the active manager header without accessing storage directly in JSX components.
 * @dependencies Requires @/lib/browserStorage.
 * @edge-case Falls back to empty strings when storage is unavailable or malformed; never crashes SSR.
 */
export function useManagerNavigationSessionProfile(): ManagerNavigationSessionProfile {
  const [profile, setProfile] = useState<ManagerNavigationSessionProfile>({
    userName: '',
    userEmail: '',
    branchLabel: '',
    tenantId: 'active-tenant',
    branchId: null,
    userId: 'active-manager',
  });

  useEffect(() => {
    try {
      const storedResult = readBrowserStorageItem('user');
      if (!storedResult.available || !storedResult.value) return;
      const parsed = JSON.parse(storedResult.value) as Record<string, unknown>;
      const userName =
        typeof parsed.displayName === 'string' && parsed.displayName.trim()
          ? parsed.displayName.trim()
          : typeof parsed.name === 'string' && parsed.name.trim()
            ? parsed.name.trim()
            : '';
      const userEmail = typeof parsed.email === 'string' && parsed.email.trim() ? parsed.email.trim() : '';
      const branchLabel =
        typeof parsed.branchName === 'string' && parsed.branchName.trim()
          ? parsed.branchName.trim()
          : typeof parsed.libraryName === 'string' && parsed.libraryName.trim()
            ? parsed.libraryName.trim()
            : '';
      const tenantId =
        typeof parsed.libraryId === 'string' && parsed.libraryId.trim()
          ? parsed.libraryId.trim()
          : typeof parsed.tenantId === 'string' && parsed.tenantId.trim()
            ? parsed.tenantId.trim()
            : 'active-tenant';
      const branchId = typeof parsed.branchId === 'string' && parsed.branchId.trim() ? parsed.branchId.trim() : null;
      const userId = typeof parsed.id === 'string' && parsed.id.trim() ? parsed.id.trim() : 'active-manager';

      setProfile({ userName, userEmail, branchLabel, tenantId, branchId, userId });
    } catch {
      // Safe fallback on malformed browser storage JSON
    }

    let cancelled = false;
    void fetchManagerHeaderProfile()
      .then((res) => {
        if (cancelled || !res.success || !res.data) return;
        const d = res.data;
        setProfile((prev) => ({
          userName: d.userName?.trim() || prev.userName,
          userEmail: d.userEmail?.trim() || prev.userEmail,
          branchLabel: d.branchLabel?.trim() || prev.branchLabel,
          tenantId: d.tenantId?.trim() || prev.tenantId,
          branchId: d.branchId ?? prev.branchId,
          userId: d.userId?.trim() || prev.userId,
        }));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  return profile;
}
