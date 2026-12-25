'use client';
// DATA FLOW: settings_security route/container -> this hook -> owning module components; state and query updates return through explicit typed callbacks.

import {
  ADMIN_SETTINGS_SECURITY_QUERY_KEYS,
  buildSettingsSecurityScopeKey,
  readAdminSecurityQueryScope,
} from '@/app/frontend_admin/admin_settings/settings_security/api/admin_settings_security.query_keys';
import {
  fetchAdminSecurityPolicy,
  upsertAdminSecurityPolicy,
} from '@/app/frontend_admin/admin_settings/settings_security/api/admin_settings_security.api';
import type {
  AdminSecurityPolicyRecord,
  AdminSecurityTab,
} from '@/app/frontend_admin/admin_settings/settings_security/types/AdminSettingsSecurityTypes';
import { toSecurityApiError } from '@/app/frontend_admin/admin_settings/settings_security/utils/resolveAdminSettingsSecurityErrorMessage';
import { createIdempotencyKey } from '@/lib/api';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useRef } from 'react';

const TABS: readonly AdminSecurityTab[] = [
  'active-sessions',
  'login-security',
  'failed-logins',
  'blocked-users',
  'events',
  'audit-trail',
];

export default function useAdminSecurityTabState() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const rawValue = searchParams.get('view');
  const value = rawValue === 'device-sessions' ? 'active-sessions' : rawValue;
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
  const scope = readAdminSecurityQueryScope();
  const scopeKey = buildSettingsSecurityScopeKey(scope);
  const prevScopeRef = useRef<string>(scopeKey);
  const canKeep = prevScopeRef.current === scopeKey;
  useEffect(() => { prevScopeRef.current = scopeKey; }, [scopeKey]);

  const queryClient = useQueryClient();
  const policyKeyRef = useRef<{ sig: string; key: string } | null>(null);
  const policyQueryKey = ADMIN_SETTINGS_SECURITY_QUERY_KEYS.policy(scope);
  const policyQuery = useQuery({
    queryKey: policyQueryKey,
    placeholderData: (prev) => (canKeep ? prev : undefined),
    queryFn: async (): Promise<AdminSecurityPolicyRecord> => {
      const res = await fetchAdminSecurityPolicy();
      if (!res.success || !res.data) throw toSecurityApiError(res, 'Failed to load security policy');
      return res.data;
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (vars: {
      body: { mfaRequired?: boolean; sessionTimeoutMinutes?: number; maxFailedAttempts?: number; ipAllowlist?: string[] };
      idempotencyKey: string;
    }) => {
      const res = await upsertAdminSecurityPolicy(vars.body, vars.idempotencyKey);
      if (!res.success || !res.data) throw toSecurityApiError(res, 'Failed to update security policy');
      return res.data;
    },
    onSuccess: async (updated) => {
      policyKeyRef.current = null;
      queryClient.setQueryData(policyQueryKey, updated);
      await queryClient.invalidateQueries({ queryKey: ADMIN_SETTINGS_SECURITY_QUERY_KEYS.policyRoot() });
    },
  });

  const savePolicy = useCallback(
    async (body: { mfaRequired?: boolean; sessionTimeoutMinutes?: number; maxFailedAttempts?: number; ipAllowlist?: string[] }) => {
      if (updateMutation.isPending) return undefined;
      const sig = JSON.stringify({ op: 'POLICY', body });
      if (policyKeyRef.current?.sig !== sig) policyKeyRef.current = { sig, key: createIdempotencyKey() };
      return updateMutation.mutateAsync({ body, idempotencyKey: policyKeyRef.current.key });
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
