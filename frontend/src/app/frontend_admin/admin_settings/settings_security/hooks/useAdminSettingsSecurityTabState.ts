'use client';
// DATA FLOW: settings_security route/container -> this hook -> owning module components; state and query updates return through explicit typed callbacks.

import { ADMIN_SETTINGS_SECURITY_QUERY_KEYS } from '@/app/frontend_admin/admin_settings/settings_security/api/admin_settings_security.query_keys';
import {
  fetchAdminSecurityPolicy,
  upsertAdminSecurityPolicy,
} from '@/app/frontend_admin/admin_settings/settings_security/api/admin_settings_security.api';
import type {
  AdminSecurityPolicyRecord,
  AdminSecurityTab,
} from '@/app/frontend_admin/admin_settings/settings_security/types/AdminSettingsSecurityTypes';
import { createIdempotencyKey } from '@/lib/api';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useRef } from 'react';

const TABS: readonly AdminSecurityTab[] = [
  'active-sessions',
  'login-security',
  'device-sessions',
  'failed-logins',
  'blocked-users',
  'events',
  'audit-trail',
];

export default function useAdminSecurityTabState() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const value = searchParams.get('view');
  const activeTab: AdminSecurityTab = TABS.includes(value as AdminSecurityTab) ? (value as AdminSecurityTab) : 'active-sessions';
  const setActiveTab = useCallback(
    (tab: AdminSecurityTab) => {
      const next = new URLSearchParams(searchParams.toString());
      next.set('view', tab);
      router.push(`${pathname}?${next.toString()}`, { scroll: false });
    },
    [pathname, router, searchParams],
  );
  return [activeTab, setActiveTab] as const;
}

export function useAdminSecurityPolicyState() {
  const queryClient = useQueryClient();
  const policyKeyRef = useRef<string | null>(null);
  const policyQuery = useQuery({
    queryKey: ADMIN_SETTINGS_SECURITY_QUERY_KEYS.policy(),
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<AdminSecurityPolicyRecord> => {
      const res = await fetchAdminSecurityPolicy();
      if (!res.success || !res.data) throw new Error(res.message || 'Failed to load security policy');
      return res.data;
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (vars: {
      body: { mfaRequired?: boolean; sessionTimeoutMinutes?: number; maxFailedAttempts?: number; ipAllowlist?: string[] };
      idempotencyKey: string;
    }) => {
      const res = await upsertAdminSecurityPolicy(vars.body, vars.idempotencyKey);
      if (!res.success || !res.data) throw new Error(res.message || 'Failed to update security policy');
      return res.data;
    },
    onSuccess: async (updated) => {
      policyKeyRef.current = null;
      queryClient.setQueryData(ADMIN_SETTINGS_SECURITY_QUERY_KEYS.policy(), updated);
      await queryClient.invalidateQueries({ queryKey: ADMIN_SETTINGS_SECURITY_QUERY_KEYS.policy() });
    },
  });

  const savePolicy = useCallback(
    async (body: { mfaRequired?: boolean; sessionTimeoutMinutes?: number; maxFailedAttempts?: number; ipAllowlist?: string[] }) => {
      const key = policyKeyRef.current ?? (policyKeyRef.current = createIdempotencyKey());
      return updateMutation.mutateAsync({ body, idempotencyKey: key });
    },
    [updateMutation],
  );

  return {
    policy: policyQuery.data ?? null,
    isLoading: policyQuery.isPending,
    isError: policyQuery.isError,
    error: policyQuery.error,
    reload: policyQuery.refetch,
    isSaving: updateMutation.isPending,
    savePolicy,
  };
}
