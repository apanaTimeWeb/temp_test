'use client';
// RESPONSIBILITY: TanStack Query server-state hook for security_active_sessions (300ms search debounce, date range filter, scoped cache, idempotent revocations).
// FLOW: fetchActiveSessions / revokeActiveSession / revokeAllActiveSessions -> useSuperadminSecurityActiveSessions -> PageClient & OperationsPanels.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import {
  fetchActiveSessions,
  revokeActiveSession,
  revokeAllActiveSessions,
} from '@/app/frontend_superadmin/superadmin_security/security_active_sessions/api/superadmin_security_active_sessions.api';
import { SUPERADMIN_SECURITY_ACTIVE_SESSIONS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_security/security_active_sessions/api/superadmin_security_active_sessions.query_keys';
import { useSuperadminSecurityActiveSessionsConfirm } from '@/app/frontend_superadmin/superadmin_security/security_active_sessions/hooks/useSuperadminSecurityActiveSessionsConfirm';
import { deriveActiveSessionsView } from '@/app/frontend_superadmin/superadmin_security/security_active_sessions/utils/SuperadminSecurityActiveSessionsMapper';
import { readActiveSessionsCacheScope } from '@/app/frontend_superadmin/superadmin_security/security_active_sessions/utils/SuperadminSecurityActiveSessionsScope';

export type SuperadminSessionScope = 'all' | 'superadmin' | 'library_admin';
const DEFAULT_PAGE_LIMIT = 20;

export function useSuperadminSecurityActiveSessions() {
  const tCopy = useTranslations('SUPERADMIN_SECURITY');
  const queryClient = useQueryClient();
  const confirmAction = useSuperadminSecurityActiveSessionsConfirm();
  const cacheScope = useMemo(() => readActiveSessionsCacheScope(), []);
  const intentKeysRef = useRef<Map<string, string>>(new Map());

  const [isRevoking, setIsRevoking] = useState(false);
  const [revokingSessionId, setRevokingSessionId] = useState<string | null>(null);
  const [sessionScope, setSessionScopeState] = useState<SuperadminSessionScope>('all');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [dateFrom, setDateFromState] = useState('');
  const [dateTo, setDateToState] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(searchInput.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const setSessionScope = useCallback((next: SuperadminSessionScope) => { setSessionScopeState(next); setPage(1); }, []);
  const setSearchQuery = useCallback((value: string) => { setSearchInput(value); setPage(1); }, []);
  const setDateFrom = useCallback((value: string) => { setDateFromState(value); setPage(1); }, []);
  const setDateTo = useCallback((value: string) => { setDateToState(value); setPage(1); }, []);

  const queryFilters = useMemo(() => ({
    page, limit: DEFAULT_PAGE_LIMIT, scope: sessionScope, search: debouncedSearch || undefined,
    dateFrom: dateFrom || undefined, dateTo: dateTo || undefined,
  }), [page, sessionScope, debouncedSearch, dateFrom, dateTo]);

  const sessionsQuery = useQuery({
    queryKey: SUPERADMIN_SECURITY_ACTIVE_SESSIONS_QUERY_KEYS.scopedList(cacheScope, queryFilters),
    queryFn: () => fetchActiveSessions(queryFilters),
    placeholderData: keepPreviousData,
  });

  const { sessions, meta, scopeCounts } = useMemo(
    () => deriveActiveSessionsView(sessionsQuery.data, page, DEFAULT_PAGE_LIMIT),
    [sessionsQuery.data, page],
  );

  const invalidateSessions = useCallback(
    () => queryClient.invalidateQueries({ queryKey: SUPERADMIN_SECURITY_ACTIVE_SESSIONS_QUERY_KEYS.scopedLists(cacheScope) }),
    [cacheScope, queryClient],
  );

  const getIntentKey = (intent: string) => {
    const existing = intentKeysRef.current.get(intent);
    if (existing) return existing;
    const next = createIdempotencyKey();
    intentKeysRef.current.set(intent, next);
    return next;
  };

  const refetch = useCallback(() => { void sessionsQuery.refetch(); }, [sessionsQuery]);

  const handleForceLogout = useCallback((id: string | number) => {
    const targetId = String(id);
    const target = sessions.find((s) => String(s.id) === targetId);
    const label = target ? `${target.user} (${target.ip})` : targetId;
    void confirmAction(tCopy('COPY.SESSION_CONFIRM_REVOKE', { label }), { confirmLabel: tCopy('COPY.SESSION_CONFIRM_REVOKE_LABEL'), destructive: true })
      .then(async (confirmed) => {
        if (!confirmed) return;
        const intent = `revoke:${targetId}`;
        setRevokingSessionId(targetId);
        try {
          await revokeActiveSession(targetId, getIntentKey(intent));
          intentKeysRef.current.delete(intent);
          toast.success(tCopy('COPY.SESSION_REVOKE_SUCCESS', { id: targetId }), { id: `superadmin:security_active_sessions:revoke-success:${targetId}` });
          await invalidateSessions();
        } catch {
          toast.error(tCopy('COPY.SESSION_REVOKE_ERROR', { id: targetId }), { id: `superadmin:security_active_sessions:revoke-error:${targetId}` });
        } finally {
          setRevokingSessionId(null);
        }
      });
  }, [confirmAction, invalidateSessions, sessions, tCopy]);

  const handleRevokeAll = useCallback(() => {
    if (scopeCounts.all === 0) return;
    void confirmAction(tCopy('COPY.SESSION_CONFIRM_REVOKE_ALL', { count: scopeCounts.all }), { confirmLabel: tCopy('COPY.SESSION_CONFIRM_REVOKE_ALL_LABEL'), destructive: true })
      .then(async (confirmed) => {
        if (!confirmed) return;
        const intent = `revoke-all:${scopeCounts.all}`;
        setIsRevoking(true);
        try {
          const result = await revokeAllActiveSessions(getIntentKey(intent));
          intentKeysRef.current.delete(intent);
          toast.success(tCopy('COPY.SESSION_REVOKE_ALL_SUCCESS', { count: result.revokedCount }), { id: 'superadmin:security_active_sessions:revoke-all-success' });
          setPage(1);
          await invalidateSessions();
        } catch {
          toast.error(tCopy('COPY.SESSION_REVOKE_ALL_ERROR'), { id: 'superadmin:security_active_sessions:revoke-all-error' });
        } finally {
          setIsRevoking(false);
        }
      });
  }, [confirmAction, invalidateSessions, scopeCounts.all, tCopy]);

  return {
    tCopy, sessions, loading: sessionsQuery.isLoading, isRefreshing: sessionsQuery.isFetching && !sessionsQuery.isLoading,
    isRevoking, revokingSessionId, errorMessage: sessionsQuery.error ? 'SESSION_LOAD_ERROR' : null,
    sessionScope, setSessionScope, searchQuery: searchInput, setSearchQuery, dateFrom, setDateFrom, dateTo, setDateTo,
    page, setPage, meta, scopeCounts, totalSessions: scopeCounts.all,
    superadminCount: scopeCounts.superadmin, tenantAdminCount: scopeCounts.libraryAdmin,
    handleForceLogout, handleRevokeAll, refetch,
  };
}
