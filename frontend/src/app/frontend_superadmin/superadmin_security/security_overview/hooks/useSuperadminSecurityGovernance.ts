'use client';
// RESPONSIBILITY: TanStack Query orchestration for audited SuperAdmin governance impersonation.
// DATA FLOW: superadmin_security_overview.api.ts -> useSuperadminSecurityGovernance -> SuperadminSecurityOverviewGovernanceCard

import { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { createIdempotencyKey } from '@/lib/api';
import { extractSecurityOverviewArray } from '@/app/frontend_superadmin/superadmin_security/security_overview/utils/SuperadminSecurityOverviewEnvelope';
import { readSecurityOverviewCacheScope } from '@/app/frontend_superadmin/superadmin_security/security_overview/utils/SuperadminSecurityOverviewScope';
import {
  fetchSecurityOverviewAdmins,
  startSecurityImpersonation,
  type SecurityGovernanceAdminOption,
  type SecurityImpersonationResult,
} from '@/app/frontend_superadmin/superadmin_security/security_overview/api/superadmin_security_overview.api';
import { SUPERADMIN_SECURITY_OVERVIEW_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_security/security_overview/api/superadmin_security_overview.query_keys';

export function useSuperadminSecurityGovernance() {
  const queryClient = useQueryClient();
  const [impersonateTarget, setImpersonateTarget] = useState('');
  const cacheScope = useMemo(() => readSecurityOverviewCacheScope(), []);
  const idempotencyIntentRef = useRef<{ sig: string; key: string } | null>(null);

  const adminsQuery = useQuery({
    queryKey: SUPERADMIN_SECURITY_OVERVIEW_QUERY_KEYS.scopedAdmins(cacheScope),
    queryFn: async (): Promise<SecurityGovernanceAdminOption[]> => {
      const res = await fetchSecurityOverviewAdmins();
      if (!res.success) {
        throw new Error('Failed to load admin accounts');
      }
      const rawItems = extractSecurityOverviewArray(res) ?? [];
      return rawItems
        .map((raw) => {
          const item = (raw ?? {}) as Record<string, unknown>;
          const email = String(item.email ?? '').trim();
          if (!email) return null;
          return {
            id: String(item.id ?? email),
            email,
            name: String(item.name ?? email),
            role: String(item.role ?? 'Admin'),
            branch: String(item.branch ?? 'Platform'),
          };
        })
        .filter((x): x is SecurityGovernanceAdminOption => x !== null);
    },
    staleTime: 60 * 1000,
  });

  const admins = useMemo(() => adminsQuery.data ?? [], [adminsQuery.data]);

  useEffect(() => {
    if (admins.length > 0 && !impersonateTarget) {
      setImpersonateTarget(admins[0].email);
    }
  }, [admins, impersonateTarget]);

  const impersonationMutation = useMutation({
    mutationFn: async (params: {
      targetEmail: string;
      durationMinutes: number;
      readOnly: boolean;
      reason: string;
    }): Promise<SecurityImpersonationResult> => {
      const sig = JSON.stringify(params);
      if (!idempotencyIntentRef.current || idempotencyIntentRef.current.sig !== sig) {
        idempotencyIntentRef.current = { sig, key: createIdempotencyKey() };
      }
      const res = await startSecurityImpersonation(params, idempotencyIntentRef.current.key);
      if (!res.success || !res.data) {
        throw new Error('Failed to start audited impersonation session');
      }
      return res.data;
    },
    onSuccess: (session) => {
      idempotencyIntentRef.current = null;
      void queryClient.invalidateQueries({ queryKey: SUPERADMIN_SECURITY_OVERVIEW_QUERY_KEYS.all });
      toast.success(
        `Audited Impersonation Started for ${session.targetEmail} (${session.durationMinutes}m, ${session.readOnly ? 'Read-Only' : 'Read-Write'}). Audit ID: ${session.sessionId}`,
        { id: 'impersonate-started' },
      );
    },
    onError: (err: Error) => {
      toast.error('Failed to start impersonation session', {
        id: 'superadmin:security_overview:impersonate-api-error',
      });
    },
  });

  const startSession = async (params: {
    durationMinutes: number;
    readOnly: boolean;
    reason: string;
  }) => {
    if (!impersonateTarget) return null;
    return impersonationMutation.mutateAsync({
      targetEmail: impersonateTarget,
      durationMinutes: params.durationMinutes,
      readOnly: params.readOnly,
      reason: params.reason,
    });
  };

  return {
    admins,
    isLoadingAdmins: adminsQuery.isPending,
    adminsError: adminsQuery.error ? 'Failed to load admin accounts' : null,
    impersonateTarget,
    setImpersonateTarget,
    startSession,
    isStartingSession: impersonationMutation.isPending,
  };
}
