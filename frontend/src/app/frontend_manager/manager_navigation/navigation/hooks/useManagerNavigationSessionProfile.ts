'use client';
// DATA FLOW: Auth metadata (@/lib/auth) + API (manager_navigation_navigation.api) -> TanStack Query v5 -> useManagerNavigationSessionProfile -> ManagerNavigationNavigationHeader

import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';

import { fetchManagerHeaderProfile } from '@/app/frontend_manager/manager_navigation/navigation/api/manager_navigation_navigation.api';
import { MANAGER_NAVIGATION_NAVIGATION_QUERY_KEYS } from '@/app/frontend_manager/manager_navigation/navigation/api/manager_navigation_navigation.query_keys';
import type {
  ManagerNavigationSessionProfile,
  ManagerNavigationTenantScope,
} from '@/app/frontend_manager/manager_navigation/navigation/types/ManagerNavigationNavigationComponentTypes';
import { getCurrentUser } from '@/lib/auth';
import { logger } from '@/lib/logger';

const PROFILE_STALE_TIME_MS = 60_000;

interface LocalAuthProfileSnapshot {
  userName: string;
  userEmail: string;
  libraryName: string;
  branchLabel: string;
  tenantId: string;
  branchId: string | null;
  userId: string;
}

const EMPTY_LOCAL_PROFILE: LocalAuthProfileSnapshot = {
  userName: '',
  userEmail: '',
  libraryName: '',
  branchLabel: '',
  tenantId: 'active-tenant',
  branchId: null,
  userId: 'active-manager',
};

function readLocalAuthProfile(): LocalAuthProfileSnapshot {
  try {
    const parsed = getCurrentUser('manager');
    if (!parsed) return EMPTY_LOCAL_PROFILE;
    const userName =
      typeof parsed.displayName === 'string' && parsed.displayName.trim()
        ? parsed.displayName.trim()
        : typeof parsed.name === 'string' && parsed.name.trim()
          ? parsed.name.trim()
          : '';
    const userEmail = typeof parsed.email === 'string' && parsed.email.trim() ? parsed.email.trim() : '';
    const libraryName =
      typeof parsed.libraryName === 'string' && parsed.libraryName.trim() ? parsed.libraryName.trim() : '';
    const branchLabel =
      typeof parsed.branchName === 'string' && parsed.branchName.trim() ? parsed.branchName.trim() : '';
    const tenantId =
      typeof parsed.libraryId === 'string' && parsed.libraryId.trim()
        ? parsed.libraryId.trim()
        : typeof parsed.tenantId === 'string' && parsed.tenantId.trim()
          ? parsed.tenantId.trim()
          : EMPTY_LOCAL_PROFILE.tenantId;
    const branchId =
      typeof parsed.branchId === 'string' && parsed.branchId.trim() ? parsed.branchId.trim() : null;
    const userId =
      typeof parsed.id === 'string' && parsed.id.trim() ? parsed.id.trim() : EMPTY_LOCAL_PROFILE.userId;
    return { userName, userEmail, libraryName, branchLabel, tenantId, branchId, userId };
  } catch (err) {
    logger.warn('Failed to parse local manager auth metadata for header profile', err);
    return EMPTY_LOCAL_PROFILE;
  }
}

/**
 * @description Hydrates non-sensitive display metadata from auth session and reconciles with the live profile endpoint via TanStack Query v5.
 * @dependencies Requires @/lib/auth, @/lib/logger, and QueryClientProvider.
 * @edge-case Defers remote queries until client mount so downstream hooks avoid duplicate pre-mount fetches.
 */
export function useManagerNavigationSessionProfile(): ManagerNavigationSessionProfile {
  const [localProfile, setLocalProfile] = useState<LocalAuthProfileSnapshot>(EMPTY_LOCAL_PROFILE);
  const [isReady, setIsReady] = useState(false);

  // Dependency rationale: read non-sensitive auth metadata once after client mount to avoid SSR hydration drift.
  useEffect(() => {
    setLocalProfile(readLocalAuthProfile());
    setIsReady(true);
  }, []);

  const tenantScope = useMemo<ManagerNavigationTenantScope>(
    () => ({
      tenantId: localProfile.tenantId,
      branchId: localProfile.branchId,
      userId: localProfile.userId,
    }),
    [localProfile.branchId, localProfile.tenantId, localProfile.userId],
  );

  const profileQuery = useQuery({
    queryKey: MANAGER_NAVIGATION_NAVIGATION_QUERY_KEYS.profile(tenantScope),
    enabled: isReady,
    staleTime: PROFILE_STALE_TIME_MS,
    retry: false,
    queryFn: async () => {
      try {
        const res = await fetchManagerHeaderProfile();
        if (!res.success || !res.data) {
          logger.warn('Manager header profile response rejected', {
            status: res.success ? undefined : res.statusCode,
            code: res.success ? undefined : res.errorCode,
          });
          return null;
        }
        return res.data;
      } catch (err) {
        logger.warn('Failed to fetch manager header profile', err);
        return null;
      }
    },
  });

  return useMemo<ManagerNavigationSessionProfile>(() => {
    const d = profileQuery.data;
    return {
      userName: d?.userName?.trim() || localProfile.userName,
      userEmail: d?.userEmail?.trim() || localProfile.userEmail,
      libraryName: d?.libraryName?.trim() || localProfile.libraryName,
      branchLabel: d?.branchLabel?.trim() || localProfile.branchLabel,
      tenantId: d?.tenantId?.trim() || localProfile.tenantId,
      branchId: d?.branchId !== undefined ? d.branchId : localProfile.branchId,
      userId: d?.userId?.trim() || localProfile.userId,
      photoUrl: typeof d?.photoUrl === 'string' && d.photoUrl.trim() ? d.photoUrl.trim() : null,
      isReady,
    };
  }, [isReady, localProfile, profileQuery.data]);
}
