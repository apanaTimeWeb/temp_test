'use client';
// DATA FLOW: AdminSettingsSupportAnnouncementsPanel -> useAdminSupportAnnouncementsData -> GET /api/v1/admin/support/announcements.

import {
  fetchAdminSupportAnnouncements,
  type AdminSupportAnnouncementDto,
} from '@/app/frontend_admin/admin_settings/settings_support/api/admin_settings_support.api';
import { ADMIN_SETTINGS_SUPPORT_QUERY_KEYS } from '@/app/frontend_admin/admin_settings/settings_support/api/admin_settings_support.query_keys';
import { keepPreviousData, useQuery } from '@tanstack/react-query';

export function useAdminSupportAnnouncementsData() {
  const query = useQuery({
    queryKey: ADMIN_SETTINGS_SUPPORT_QUERY_KEYS.announcements(),
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<readonly AdminSupportAnnouncementDto[]> => {
      const res = await fetchAdminSupportAnnouncements();
      if (!res.success) {
        throw new Error(res.message || 'Failed to load platform announcements');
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
