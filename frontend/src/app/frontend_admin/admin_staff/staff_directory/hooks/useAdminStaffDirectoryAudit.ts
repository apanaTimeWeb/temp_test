'use client';
// DATA FLOW: staff_directory audit views -> useAdminStaffDirectoryAudit hooks -> admin_staff_directory.api -> live backend.

import {
  fetchAdminStaffActivity,
  fetchAdminStaffLoginHistory,
  fetchAdminStaffSessions,
  revokeAdminStaffSession,
} from '@/app/frontend_admin/admin_staff/staff_directory/api/admin_staff_directory.api';
import {
  ADMIN_STAFF_DIRECTORY_QUERY_KEYS,
  buildStaffDirectoryScopeKey,
} from '@/app/frontend_admin/admin_staff/staff_directory/api/admin_staff_directory.query_keys';
import { resolveAdminStaffDirectoryErrorMessage } from '@/app/frontend_admin/admin_staff/staff_directory/utils/resolveAdminStaffDirectoryErrorMessage';
import { useAdminBranch } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider';
import { createIdempotencyKey } from '@/lib/api';
import { getCurrentUser } from '@/lib/auth';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useRef } from 'react';
import { toast } from '@/lib/toast';

function useAuditScope() {
  const { selectedBranch, selectedBranchId } = useAdminBranch();
  const currentUser = getCurrentUser('admin');
  const currentUserTenantId = typeof currentUser?.tenantId === 'string' ? currentUser.tenantId : null;
  const currentUserId = typeof currentUser?.id === 'string' ? currentUser.id : typeof currentUser?.userId === 'string' ? currentUser.userId : null;
  const libraryId = (selectedBranch as { libraryId?: string } | null)?.libraryId ?? currentUserTenantId ?? null;
  const scope = useMemo(
    () => ({
      role: currentUser?.role ?? 'admin',
      libraryId,
      branchId: selectedBranchId ?? 'all',
      userId: currentUserId,
    }),
    [currentUser?.role, currentUserId, libraryId, selectedBranchId],
  );
  const scopeKey = buildStaffDirectoryScopeKey(scope);
  const prevScopeRef = useRef<string>(scopeKey);
  useEffect(() => {
    prevScopeRef.current = scopeKey;
  }, [scopeKey]);
  return { selectedBranchId, scope, scopeKey, prevScopeRef };
}

export function useAdminStaffSessions(staffId?: string) {
  const t = useTranslations('ADMIN_STAFF_DIRECTORY');
  const { selectedBranchId, scope, scopeKey, prevScopeRef } = useAuditScope();
  const queryClient = useQueryClient();
  const revokeKeyRef = useRef<{ sig: string; key: string } | null>(null);

  const query = useQuery({
    queryKey: ADMIN_STAFF_DIRECTORY_QUERY_KEYS.sessions(scope, staffId),
    queryFn: () => fetchAdminStaffSessions(selectedBranchId, staffId),
    placeholderData: (prev) => (prevScopeRef.current === scopeKey ? prev : undefined),
  });

  const revokeMutation = useMutation({
    mutationFn: (vars: { sessionId: string; idempotencyKey: string }) =>
      revokeAdminStaffSession(vars.sessionId, vars.idempotencyKey),
    onSuccess: async () => {
      revokeKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: ADMIN_STAFF_DIRECTORY_QUERY_KEYS.all });
      toast.success(t('SESSION_REVOKED_SUCCESS'), { id: 'admin-staff-directory-session-revoked' });
    },
    onError: (err) => {
      toast.error(
        resolveAdminStaffDirectoryErrorMessage(err, {
          network: t('ERROR_NETWORK'),
          timeout: t('ERROR_TIMEOUT'),
          generic: t('SESSION_REVOKE_ERROR'),
        }),
        { id: 'admin-staff-directory-session-revoke-error' },
      );
    },
  });

  const revokeSession = (sessionId: string) => {
    if (revokeMutation.isPending) return Promise.resolve();
    const idempotencyKey =
      revokeKeyRef.current && revokeKeyRef.current.sig === sessionId
        ? revokeKeyRef.current.key
        : (revokeKeyRef.current = { sig: sessionId, key: createIdempotencyKey() }).key;
    return revokeMutation.mutateAsync({ sessionId, idempotencyKey });
  };

  return {
    sessions: query.data ?? [],
    isLoading: query.isPending,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    revokeSession,
    isRevoking: revokeMutation.isPending,
  };
}

export function useAdminStaffLoginHistory(staffId?: string) {
  const { selectedBranchId, scope, scopeKey, prevScopeRef } = useAuditScope();
  const query = useQuery({
    queryKey: ADMIN_STAFF_DIRECTORY_QUERY_KEYS.history(scope, staffId),
    queryFn: () => fetchAdminStaffLoginHistory(selectedBranchId, staffId),
    placeholderData: (prev) => (prevScopeRef.current === scopeKey ? prev : undefined),
  });
  return { history: query.data ?? [], isLoading: query.isPending, isError: query.isError, error: query.error, refetch: query.refetch };
}

export function useAdminStaffActivity(staffId?: string) {
  const { selectedBranchId, scope, scopeKey, prevScopeRef } = useAuditScope();
  const query = useQuery({
    queryKey: ADMIN_STAFF_DIRECTORY_QUERY_KEYS.activity(scope, staffId),
    queryFn: () => fetchAdminStaffActivity(selectedBranchId, staffId),
    placeholderData: (prev) => (prevScopeRef.current === scopeKey ? prev : undefined),
  });
  return { activity: query.data ?? [], isLoading: query.isPending, isError: query.isError, error: query.error, refetch: query.refetch };
}
