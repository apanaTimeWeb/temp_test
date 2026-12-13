'use client';

// DATA FLOW: fetchActiveSessions / revokeActiveSession -> useSuperadminSecurityActiveSessions -> PageClient & OperationsPanels.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import {
  fetchActiveSessions,
  revokeActiveSession,
} from '@/app/frontend_superadmin/superadmin_security/security_active_sessions/api/superadmin_security_active_sessions.api';
import type { SuperadminSecuritySession } from '@/app/frontend_superadmin/superadmin_security/security_active_sessions/types/SuperadminSecurityActiveSessionsOperationsPanelsComponentTypes';

export type SuperadminSessionScope = 'all' | 'superadmin' | 'library_admin';

export function useSuperadminSecurityActiveSessions() {
  const tCopy = useTranslations('SUPERADMIN_SECURITY');
  const [sessions, setSessions] = useState<SuperadminSecuritySession[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [sessionScope, setSessionScope] = useState<SuperadminSessionScope>('all');
  const [newIp, setNewIp] = useState('');

  const refetch = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const res = await fetchActiveSessions();
      if (!res.success) {
        throw new Error(res.message || 'Failed to load active sessions');
      }
      const items = extractSuperadminArray(res);
      setSessions((items as SuperadminSecuritySession[]) ?? []);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to load active sessions';
      setErrorMessage(msg);
      toast.error(msg, { id: 'superadmin:security_active_sessions:load-error' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refetch();
  }, [refetch]);

  const showToast = useCallback((msg: string) => {
    toast.message(msg, { id: 'superadmin:superadmin_security:SuperadminSecurityActiveSessionsPageClient:feedback' });
  }, []);

  const filteredSessions = useMemo(() => {
    if (sessionScope === 'superadmin') {
      return sessions.filter((s) => String(s.user ?? '').toLowerCase().includes('super'));
    }
    if (sessionScope === 'library_admin') {
      return sessions.filter((s) => !String(s.user ?? '').toLowerCase().includes('super'));
    }
    return sessions;
  }, [sessionScope, sessions]);

  const handleForceLogout = useCallback(
    (id: number) => {
      const removed = sessions.find((s) => s.id === id);
      setSessions((prev) => prev.filter((s) => s.id !== id));
      void revokeActiveSession(String(id), createIdempotencyKey())
        .then((res) => {
          if (res.success) {
            showToast(`Session #${id} revoked.`);
          } else {
            if (removed) setSessions((prev) => [removed, ...prev]);
            toast.error(res.message || tCopy('COPY.SESSION_TERMINATION_UNAVAILABLE', { id }), {
              id: `superadmin:security_active_sessions:revoke-error:${id}`,
            });
          }
        })
        .catch((err) => {
          if (removed) setSessions((prev) => [removed, ...prev]);
          toast.error(err instanceof Error ? err.message : tCopy('COPY.SESSION_TERMINATION_UNAVAILABLE', { id }), {
            id: `superadmin:security_active_sessions:revoke-error:${id}`,
          });
        });
    },
    [sessions, showToast, tCopy],
  );

  const handleAddIp = useCallback(() => {
    if (!newIp) return;
    showToast(tCopy('COPY.UNAVAILABLE_NO_FIREWALL_API_CONTRACT_IS_SUPPLIED_THE_IP_RULE_WAS_NOT_APPLIED'));
  }, [newIp, showToast, tCopy]);

  const totalSessions = sessions.length;
  const superadminCount = sessions.filter((s) => String(s.user ?? '').toLowerCase().includes('super')).length;
  const tenantAdminCount = totalSessions - superadminCount;

  return {
    tCopy,
    sessions,
    filteredSessions,
    loading,
    errorMessage,
    sessionScope,
    setSessionScope,
    newIp,
    setNewIp,
    totalSessions,
    superadminCount,
    tenantAdminCount,
    handleForceLogout,
    handleAddIp,
    showToast,
  };
}
