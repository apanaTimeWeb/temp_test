'use client';
// DATA FLOW: settings_security panel components -> this hook -> backend query/command endpoints.

import { ADMIN_SETTINGS_SECURITY_QUERY_KEYS } from '@/app/frontend_admin/admin_settings/settings_security/api/admin_settings_security.query_keys';
import {
  fetchAdminSecurityEvents,
  fetchAdminSecurityFailedLogins,
  fetchAdminSecurityManagedUsers,
  updateAdminSecurityUserStatus,
} from '@/app/frontend_admin/admin_settings/settings_security/api/admin_settings_security.api';
import type {
  AdminSecurityEvent,
  AdminSecurityEventFilter,
  AdminSecurityFailedLoginRecord,
  AdminSecurityManagedUserRecord,
} from '@/app/frontend_admin/admin_settings/settings_security/types/AdminSettingsSecurityTypes';
import { createIdempotencyKey } from '@/lib/api';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useRef } from 'react';

export function useAdminSecurityFailedLoginsQuery() {
  const query = useQuery({
    queryKey: ADMIN_SETTINGS_SECURITY_QUERY_KEYS.failedLogins(),
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<readonly AdminSecurityFailedLoginRecord[]> => {
      const res = await fetchAdminSecurityFailedLogins();
      if (!res.success) throw new Error(res.message || 'Failed to load failed login attempts');
      return Array.isArray(res.data) ? res.data : [];
    },
  });

  return { failedLogins: query.data ?? [], isLoading: query.isPending, isError: query.isError, error: query.error, reload: query.refetch };
}

export function useAdminSecurityManagedUsers() {
  const queryClient = useQueryClient();
  const keysRef = useRef<Record<string, string>>({});

  const usersQuery = useQuery({
    queryKey: ADMIN_SETTINGS_SECURITY_QUERY_KEYS.users(),
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<readonly AdminSecurityManagedUserRecord[]> => {
      const res = await fetchAdminSecurityManagedUsers();
      if (!res.success) throw new Error(res.message || 'Failed to load tenant accounts');
      return Array.isArray(res.data) ? res.data : [];
    },
  });

  const statusMutation = useMutation({
    mutationFn: async (vars: { userId: string; status: 'ACTIVE' | 'LOCKED'; reason?: string; idempotencyKey: string }) => {
      const res = await updateAdminSecurityUserStatus(vars.userId, { status: vars.status, reason: vars.reason }, vars.idempotencyKey);
      if (!res.success || !res.data) throw new Error(res.message || 'Failed to update account lock status');
      return res.data;
    },
    onSuccess: async (_, vars) => {
      delete keysRef.current[`${vars.userId}:${vars.status}`];
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ADMIN_SETTINGS_SECURITY_QUERY_KEYS.users() }),
        queryClient.invalidateQueries({ queryKey: ADMIN_SETTINGS_SECURITY_QUERY_KEYS.sessions() }),
        queryClient.invalidateQueries({ queryKey: ADMIN_SETTINGS_SECURITY_QUERY_KEYS.all }),
      ]);
    },
  });

  const toggleUserStatus = useCallback(
    async (userId: string, status: 'ACTIVE' | 'LOCKED', reason?: string) => {
      const intent = `${userId}:${status}`;
      const idempotencyKey = keysRef.current[intent] ?? (keysRef.current[intent] = createIdempotencyKey());
      return statusMutation.mutateAsync({ userId, status, reason, idempotencyKey });
    },
    [statusMutation],
  );

  return {
    users: usersQuery.data ?? [],
    isLoading: usersQuery.isPending,
    isError: usersQuery.isError,
    error: usersQuery.error,
    reload: usersQuery.refetch,
    isUpdating: statusMutation.isPending,
    toggleUserStatus,
  };
}

export function useAdminSecurityEventsQuery(category: AdminSecurityEventFilter) {
  const query = useQuery({
    queryKey: ADMIN_SETTINGS_SECURITY_QUERY_KEYS.events(category),
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<readonly AdminSecurityEvent[]> => {
      const res = await fetchAdminSecurityEvents(category);
      if (!res.success) throw new Error(res.message || 'Failed to load security events');
      return Array.isArray(res.data) ? res.data : [];
    },
  });

  return { events: query.data ?? [], isLoading: query.isPending, isError: query.isError, error: query.error, reload: query.refetch };
}
