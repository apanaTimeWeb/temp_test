'use client';

// DATA FLOW: fetchActiveSessions / revokeActiveSession / revokeAllActiveSessions -> useSuperadminSecurityActiveSessions -> PageClient & OperationsPanels.
import { useCallback, useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import {
  fetchActiveSessions,
  revokeActiveSession,
  revokeAllActiveSessions,
} from '@/app/frontend_superadmin/superadmin_security/security_active_sessions/api/superadmin_security_active_sessions.api';
import { useSuperadminSecurityActiveSessionsConfirm } from '@/app/frontend_superadmin/superadmin_security/security_active_sessions/hooks/useSuperadminSecurityActiveSessionsConfirm';
import type {
  ActiveSessionRecordDto,
  ActiveSessionsPaginationMetaDto,
  ActiveSessionsScopeCountsDto,
} from '@/app/frontend_superadmin/superadmin_security/security_active_sessions/schemas/SuperadminSecurityActiveSessionsPolicySchema';
import type { SuperadminSecuritySession } from '@/app/frontend_superadmin/superadmin_security/security_active_sessions/types/SuperadminSecurityActiveSessionsOperationsPanelsComponentTypes';

export type SuperadminSessionScope = 'all' | 'superadmin' | 'library_admin';

const DEFAULT_PAGE_LIMIT = 20;

function mapSessionRecord(rec: ActiveSessionRecordDto): SuperadminSecuritySession {
  return {
    id: rec.sessionId,
    user: rec.user?.trim() || rec.actorId || 'Unknown',
    ip: rec.ipAddress || '0.0.0.0',
    device: rec.userAgent || 'Unknown Device',
    location: rec.location?.trim() || 'Unknown',
    time: rec.createdAt || '',
    role: rec.role,
    status: rec.status,
  };
}

export function useSuperadminSecurityActiveSessions() {
  const tCopy = useTranslations('SUPERADMIN_SECURITY');
  const confirmAction = useSuperadminSecurityActiveSessionsConfirm();
  const [sessions, setSessions] = useState<SuperadminSecuritySession[]>([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isRevoking, setIsRevoking] = useState(false);
  const [revokingSessionId, setRevokingSessionId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [sessionScope, setSessionScopeState] = useState<SuperadminSessionScope>('all');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState<ActiveSessionsPaginationMetaDto>({
    total: 0,
    page: 1,
    limit: DEFAULT_PAGE_LIMIT,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [scopeCounts, setScopeCounts] = useState<ActiveSessionsScopeCountsDto>({
    all: 0,
    superadmin: 0,
    libraryAdmin: 0,
  });

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 250);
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

  const loadSessions = useCallback(
    async (backgroundRefresh = false) => {
      if (backgroundRefresh) {
        setIsRefreshing(true);
      } else {
        setLoading(true);
      }
      setErrorMessage(null);
      try {
        const payload = await fetchActiveSessions({
          page,
          limit: DEFAULT_PAGE_LIMIT,
          scope: sessionScope,
          search: debouncedSearch || undefined,
        });

        const normalized = payload.items
          .filter((rec) => rec.status !== 'REVOKED')
          .map(mapSessionRecord);

        setSessions(normalized);

        if (payload.meta) {
          setMeta(payload.meta);
        } else {
          const total = payload.total ?? normalized.length;
          setMeta({
            total,
            page,
            limit: DEFAULT_PAGE_LIMIT,
            totalPages: Math.max(1, Math.ceil(total / DEFAULT_PAGE_LIMIT)),
            hasNextPage: page * DEFAULT_PAGE_LIMIT < total,
            hasPrevPage: page > 1,
          });
        }

        if (payload.scopeCounts) {
          setScopeCounts(payload.scopeCounts);
        } else {
          const superadmin = normalized.filter((s) =>
            `${s.role ?? ''} ${s.user}`.toLowerCase().includes('super'),
          ).length;
          const all = normalized.length;
          setScopeCounts({
            all,
            superadmin,
            libraryAdmin: Math.max(0, all - superadmin),
          });
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to load active sessions';
        setErrorMessage(msg);
        toast.error(msg, { id: 'superadmin:security_active_sessions:load-error' });
      } finally {
        setLoading(false);
        setIsRefreshing(false);
      }
    },
    [debouncedSearch, page, sessionScope],
  );

  useEffect(() => {
    void loadSessions(false);
  }, [loadSessions]);

  const refetch = useCallback(() => {
    void loadSessions(true);
  }, [loadSessions]);

  const handleForceLogout = useCallback(
    (id: string | number) => {
      const targetId = String(id);
      const target = sessions.find((s) => String(s.id) === targetId);
      const label = target ? `${target.user} (${target.ip})` : targetId;

      void confirmAction(`Terminate active session for ${label}?`, {
        confirmLabel: 'Force Logout',
        destructive: true,
      }).then(async (confirmed) => {
        if (!confirmed) return;
        setRevokingSessionId(targetId);
        try {
          await revokeActiveSession(targetId, createIdempotencyKey());
          toast.success(`Session ${targetId} revoked.`, {
            id: `superadmin:security_active_sessions:revoke-success:${targetId}`,
          });
          await loadSessions(true);
        } catch (err) {
          toast.error(
            err instanceof Error ? err.message : tCopy('COPY.SESSION_TERMINATION_UNAVAILABLE', { id: targetId }),
            { id: `superadmin:security_active_sessions:revoke-error:${targetId}` },
          );
        } finally {
          setRevokingSessionId(null);
        }
      });
    },
    [confirmAction, loadSessions, sessions, tCopy],
  );

  const handleRevokeAll = useCallback(() => {
    if (scopeCounts.all === 0) return;

    void confirmAction(
      `Terminate all ${scopeCounts.all} active sessions across the platform? Every signed-in administrator and staff session will require re-authentication.`,
      {
        confirmLabel: 'Terminate All Sessions',
        destructive: true,
      },
    ).then(async (confirmed) => {
      if (!confirmed) return;
      setIsRevoking(true);
      try {
        const result = await revokeAllActiveSessions(createIdempotencyKey());
        toast.success(`Revoked ${result.revokedCount} active sessions.`, {
          id: 'superadmin:security_active_sessions:revoke-all-success',
        });
        setPage(1);
        await loadSessions(true);
      } catch (err) {
        toast.error(
          err instanceof Error ? err.message : 'Failed to terminate all active sessions.',
          { id: 'superadmin:security_active_sessions:revoke-all-error' },
        );
      } finally {
        setIsRevoking(false);
      }
    });
  }, [confirmAction, loadSessions, scopeCounts.all]);

  return {
    tCopy,
    sessions,
    loading,
    isRefreshing,
    isRevoking,
    revokingSessionId,
    errorMessage,
    sessionScope,
    setSessionScope,
    searchQuery: searchInput,
    setSearchQuery,
    page,
    setPage,
    meta,
    scopeCounts,
    totalSessions: scopeCounts.all,
    superadminCount: scopeCounts.superadmin,
    tenantAdminCount: scopeCounts.libraryAdmin,
    handleForceLogout,
    handleRevokeAll,
    refetch,
  };
}
