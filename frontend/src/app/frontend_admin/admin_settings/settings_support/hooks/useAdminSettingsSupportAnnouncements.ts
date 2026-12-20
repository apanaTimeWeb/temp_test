'use client';
// DATA FLOW: AdminSettingsSupportAnnouncementsPanel -> useAdminSupportAnnouncementsData -> GET /api/v1/admin/support/announcements.

import {
  fetchAdminSupportAnnouncements,
  type AdminSupportAnnouncementDto,
} from '@/app/frontend_admin/admin_settings/settings_support/api/admin_settings_support.api';
import {
  ADMIN_SETTINGS_SUPPORT_QUERY_KEYS,
  buildSettingsSupportScopeKey,
  readAdminSupportQueryScope,
} from '@/app/frontend_admin/admin_settings/settings_support/api/admin_settings_support.query_keys';
import { toSupportApiError } from '@/app/frontend_admin/admin_settings/settings_support/utils/resolveAdminSettingsSupportErrorMessage';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

export function useAdminSupportAnnouncementsData() {
  const scope = readAdminSupportQueryScope();
  const scopeKey = buildSettingsSupportScopeKey(scope);
  const prevScopeRef = useRef<string>(scopeKey);
  const canKeep = prevScopeRef.current === scopeKey;
  useEffect(() => { prevScopeRef.current = scopeKey; }, [scopeKey]);

  const query = useQuery({
    queryKey: ADMIN_SETTINGS_SUPPORT_QUERY_KEYS.announcements(scope),
    placeholderData: (prev) => (canKeep ? prev : undefined),
    queryFn: async (): Promise<readonly AdminSupportAnnouncementDto[]> => {
      const res = await fetchAdminSupportAnnouncements();
      if (!res.success) {
        throw toSupportApiError(res, 'Failed to load platform announcements');
      }
      return Array.isArray(res.data) ? res.data : [];
    },
  });

  return {
    announcements: query.data ?? [],
    isLoading: query.isPending,
    isError: query.isError,
    error: query.error,
    reload: query.refetch,
  };
}
