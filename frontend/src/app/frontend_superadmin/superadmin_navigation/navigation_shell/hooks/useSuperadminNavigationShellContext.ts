// RESPONSIBILITY: Own TanStack Query v5 server state (context/alerts) and density preference persistence for navigation_shell.
// FLOW: useSuperadminNavigationShellState -> useSuperadminNavigationShellContext -> QueryClient -> superadmin_navigation_shell.api.ts
'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createIdempotencyKey } from '@/lib/api';
import { getAuthToken } from '@/lib/auth';
import { SUPERADMIN_NAVIGATION_SHELL_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_navigation/navigation_shell/api/superadmin_navigation_shell.query_keys';
import {
  readSuperadminNavigationDensity,
  writeSuperadminNavigationDensity,
  type SuperadminNavigationDensity,
} from '@/app/frontend_superadmin/superadmin_navigation/navigation_shell/utils/SuperadminNavigationShellDensityStorage';
import { readNavigationShellCacheScope } from '@/app/frontend_superadmin/superadmin_navigation/navigation_shell/utils/SuperadminNavigationShellScope';
import {
  fetchNavigationShellAlerts,
  fetchNavigationShellContext,
  markAllNavigationShellAlertsRead,
  markNavigationShellAlertRead,
  updateNavigationShellPreferences,
} from '@/app/frontend_superadmin/superadmin_navigation/navigation_shell/api/superadmin_navigation_shell.api';

const hasAuthSessionToken = (): boolean => Boolean(getAuthToken('superadmin')?.trim());

export function useSuperadminNavigationShellContext() {
  const queryClient = useQueryClient();
  const [density, setDensityState] = useState<SuperadminNavigationDensity>('comfortable');
  const [densityHydrated, setDensityHydrated] = useState(false);
  const [fallbackUserName, setFallbackUserName] = useState('Super Admin');
  const [fallbackUserEmail, setFallbackUserEmail] = useState('');
  const [actionError, setActionError] = useState('');
  const prefIntentRef = useRef<{ density: SuperadminNavigationDensity; key: string } | null>(null);
  const readAllIntentRef = useRef<string | null>(null);
  const readOneKeysRef = useRef<Map<string, string>>(new Map());
  const cacheScope = useMemo(() => readNavigationShellCacheScope(), []);
  const contextKey = useMemo(() => SUPERADMIN_NAVIGATION_SHELL_QUERY_KEYS.scopedContext(cacheScope), [cacheScope]);
  const alertsKey = useMemo(() => SUPERADMIN_NAVIGATION_SHELL_QUERY_KEYS.scopedAlerts(cacheScope, 1, 20), [cacheScope]);
  const scopedAllKey = useMemo(() => SUPERADMIN_NAVIGATION_SHELL_QUERY_KEYS.scopedAll(cacheScope), [cacheScope]);

  useEffect(() => {
    setDensityState(readSuperadminNavigationDensity());
    setDensityHydrated(true);
  }, []);
  useEffect(() => {
    if (densityHydrated) writeSuperadminNavigationDensity(density);
  }, [density, densityHydrated]);

  const contextQuery = useQuery({ queryKey: contextKey, queryFn: fetchNavigationShellContext, enabled: hasAuthSessionToken(), staleTime: 30_000 });
  const alertsQuery = useQuery({ queryKey: alertsKey, queryFn: () => fetchNavigationShellAlerts(1, 20), enabled: false });
  const { refetch: refetchContext } = contextQuery;
  const { refetch: refetchAlerts } = alertsQuery;

  useEffect(() => {
    if (contextQuery.data?.density) setDensityState(contextQuery.data.density);
  }, [contextQuery.data?.density]);

  const prefsMutation = useMutation({
    mutationFn: async ({ nextDensity }: { nextDensity: SuperadminNavigationDensity; prevDensity: SuperadminNavigationDensity }) => {
      const key = prefIntentRef.current?.density === nextDensity ? prefIntentRef.current.key : createIdempotencyKey();
      prefIntentRef.current = { density: nextDensity, key };
      const result = await updateNavigationShellPreferences(nextDensity, key);
      prefIntentRef.current = null;
      return result;
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: contextKey }),
    onError: (_err, vars) => { setDensityState(vars.prevDensity); writeSuperadminNavigationDensity(vars.prevDensity); setActionError('Failed to save display density preference.'); },
  });
  const markReadMutation = useMutation({
    mutationFn: async (alertId: string) => {
      const key = readOneKeysRef.current.get(alertId) ?? createIdempotencyKey();
      readOneKeysRef.current.set(alertId, key);
      const result = await markNavigationShellAlertRead(alertId, key);
      readOneKeysRef.current.delete(alertId);
      return result;
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: scopedAllKey }),
    onError: () => setActionError('Failed to mark notification read.'),
  });
  const markAllMutation = useMutation({
    mutationFn: async () => {
      const key = readAllIntentRef.current ?? createIdempotencyKey();
      readAllIntentRef.current = key;
      const result = await markAllNavigationShellAlertsRead(key);
      readAllIntentRef.current = null;
      return result;
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: scopedAllKey }),
    onError: () => setActionError('Failed to mark all notifications read.'),
  });
  const { mutate: mutatePrefs } = prefsMutation;
  const { mutateAsync: mutateMarkReadAsync } = markReadMutation;
  const { mutateAsync: mutateMarkAllAsync } = markAllMutation;
  const setDensity = useCallback((nextDensity: SuperadminNavigationDensity) => {
    const prevDensity = density; setActionError(''); setDensityState(nextDensity); writeSuperadminNavigationDensity(nextDensity);
    if (hasAuthSessionToken()) mutatePrefs({ nextDensity, prevDensity });
  }, [density, mutatePrefs]);
  const refreshShellContext = useCallback(async () => { if (!hasAuthSessionToken()) return; setActionError(''); await refetchContext(); }, [refetchContext]);
  const refreshAlerts = useCallback(async () => { if (!hasAuthSessionToken()) return; setActionError(''); await refetchAlerts(); }, [refetchAlerts]);
  const handleMarkAlertRead = useCallback(async (alertId: string) => { if (!hasAuthSessionToken()) return; setActionError(''); await mutateMarkReadAsync(alertId).catch(() => undefined); }, [mutateMarkReadAsync]);
  const handleMarkAllAlertsRead = useCallback(async (): Promise<boolean> => { if (!hasAuthSessionToken()) return true; setActionError(''); try { await mutateMarkAllAsync(); return true; } catch { return false; } }, [mutateMarkAllAsync]);
  const alertsError = actionError || (alertsQuery.isError ? 'Failed to load notifications.' : contextQuery.isError ? 'Failed to load shell context.' : '');
  return {
    density, setDensity, userName: contextQuery.data?.name || fallbackUserName, setUserName: setFallbackUserName,
    userEmail: contextQuery.data?.email || fallbackUserEmail, setUserEmail: setFallbackUserEmail,
    userRole: contextQuery.data?.role || 'SUPERADMIN', userStatus: contextQuery.data?.status || 'ACTIVE',
    alerts: alertsQuery.data?.items ?? contextQuery.data?.alerts ?? [],
    unreadAlertsCount: alertsQuery.data?.unreadCount ?? contextQuery.data?.unreadAlertsCount ?? 0,
    isLoadingAlerts: contextQuery.isFetching || alertsQuery.isFetching, alertsError,
    refreshShellContext, refreshAlerts, handleMarkAlertRead, handleMarkAllAlertsRead,
  };
}
