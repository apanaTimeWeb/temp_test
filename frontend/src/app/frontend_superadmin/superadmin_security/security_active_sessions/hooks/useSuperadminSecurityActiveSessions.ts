'use client';

// RESPONSIBILITY: TanStack Query server-state hook for security_active_sessions (300ms search debounce, scoped cache, intent-scoped idempotent revocations).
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
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(searchInput.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const setSessionScope = useCallback((nextScope: SuperadminSessionScope) => {
    setSessionScopeState(nextScope);
    setPage(1);
  }, []);

  const setSearchQuery = useCallback((value: string) => {
    setSearchInput(value);
    setPage(1);
  }, []);

  const queryFilters = useMemo(
    () => ({ page, limit: DEFAULT_PAGE_LIMIT, scope: sessionScope, search: debouncedSearch || undefined }),
    [page, sessionScope, debouncedSearch],
  );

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

  const refetch = useCallback(() => {
    void sessionsQuery.refetch();
  }, [sessionsQuery]);

  const handleForceLogout = useCallback(
    (id: string | number) => {
      const targetId = String(id);
      const target = sessions.find((s) => String(s.id) === targetId);
      const label = target ? `${target.user} (${target.ip})` : targetId;
      void confirmAction(`Terminate active session for ${label}?`, { confirmLabel: 'Force Logout', destructive: true }).then(
        async (confirmed) => {
          if (!confirmed) return;
          const intent = `revoke:${targetId}`;
          setRevokingSessionId(targetId);
          try {
            await revokeActiveSession(targetId, getIntentKey(intent));
            intentKeysRef.current.delete(intent);
            toast.success(`Session ${targetId} revoked.`, { id: `superadmin:security_active_sessions:revoke-success:${targetId}` });
            await invalidateSessions();
          } catch (err) {
            toast.error(tCopy('COPY.SESSION_TERMINATION_UNAVAILABLE', { id: targetId }), {
              id: `superadmin:security_active_sessions:revoke-error:${targetId}`,
            });
          } finally {
            setRevokingSessionId(null);
          }
        },
      );
    },
    [confirmAction, invalidateSessions, sessions, tCopy],
  );

  const handleRevokeAll = useCallback(() => {
    if (scopeCounts.all === 0) return;
    void confirmAction(
      `Terminate all ${scopeCounts.all} active sessions across the platform? Every signed-in administrator and staff session will require re-authentication.`,
      { confirmLabel: 'Terminate All Sessions', destructive: true },
    ).then(async (confirmed) => {
      if (!confirmed) return;
      const intent = `revoke-all:${scopeCounts.all}`;
      setIsRevoking(true);
      try {
        const result = await revokeAllActiveSessions(getIntentKey(intent));
        intentKeysRef.current.delete(intent);
        toast.success(`Revoked ${result.revokedCount} active sessions.`, { id: 'superadmin:security_active_sessions:revoke-all-success' });
        setPage(1);
        await invalidateSessions();
      } catch (err) {
        toast.error('Failed to terminate all active sessions.', {
          id: 'superadmin:security_active_sessions:revoke-all-error',
        });
      } finally {
        setIsRevoking(false);
      }
    });
  }, [confirmAction, invalidateSessions, scopeCounts.all]);

  const errorMessage = sessionsQuery.error instanceof Error ? sessionsQuery.error.message : sessionsQuery.error ? 'Failed to load active sessions' : null;

  return {
    tCopy, sessions, loading: sessionsQuery.isLoading, isRefreshing: sessionsQuery.isFetching && !sessionsQuery.isLoading,
    isRevoking, revokingSessionId, errorMessage, sessionScope, setSessionScope, searchQuery: searchInput,
    setSearchQuery, page, setPage, meta, scopeCounts, totalSessions: scopeCounts.all,
    superadminCount: scopeCounts.superadmin, tenantAdminCount: scopeCounts.libraryAdmin,
    handleForceLogout, handleRevokeAll, refetch,
  };
}
