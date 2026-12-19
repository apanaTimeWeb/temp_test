'use client';
// DATA FLOW: staff_directory audit views -> useAdminStaffDirectoryAudit hooks -> admin_staff_directory.api -> live backend.

import {
  fetchAdminStaffActivity,
  fetchAdminStaffLoginHistory,
  fetchAdminStaffSessions,
  revokeAdminStaffSession,
} from '@/app/frontend_admin/admin_staff/staff_directory/api/admin_staff_directory.api';
import { ADMIN_STAFF_DIRECTORY_QUERY_KEYS } from '@/app/frontend_admin/admin_staff/staff_directory/api/admin_staff_directory.query_keys';
import { useAdminBranch } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider';
import { createIdempotencyKey } from '@/lib/api';
import { ApiResponseError } from '@/lib/apiSchema';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import { toast } from 'sonner';

export function useAdminStaffSessions(staffId?: string) {
  const { selectedBranchId } = useAdminBranch();
  const queryClient = useQueryClient();
  const revokeKeyRef = useRef<string | null>(null);

  const query = useQuery({
    queryKey: ADMIN_STAFF_DIRECTORY_QUERY_KEYS.sessions({ branchId: selectedBranchId }, staffId),
    queryFn: () => fetchAdminStaffSessions(selectedBranchId, staffId),
    placeholderData: keepPreviousData,
  });

  const revokeMutation = useMutation({
    mutationFn: (vars: { sessionId: string; idempotencyKey: string }) =>
      revokeAdminStaffSession(vars.sessionId, vars.idempotencyKey),
    onSuccess: async () => {
      revokeKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: ADMIN_STAFF_DIRECTORY_QUERY_KEYS.all });
      toast.success('Staff session revoked.', { id: 'admin-staff-directory-session-revoked' });
    },
    onError: (err) => {
      toast.error(err instanceof ApiResponseError ? err.message : 'Failed to revoke session', {
        id: 'admin-staff-directory-session-revoke-error',
      });
    },
  });

  const revokeSession = (sessionId: string) => {
    const idempotencyKey = revokeKeyRef.current ?? (revokeKeyRef.current = createIdempotencyKey());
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
  const { selectedBranchId } = useAdminBranch();
  const query = useQuery({
    queryKey: ADMIN_STAFF_DIRECTORY_QUERY_KEYS.history({ branchId: selectedBranchId }, staffId),
    queryFn: () => fetchAdminStaffLoginHistory(selectedBranchId, staffId),
    placeholderData: keepPreviousData,
  });

  return {
    history: query.data ?? [],
    isLoading: query.isPending,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}

export function useAdminStaffActivity(staffId?: string) {
  const { selectedBranchId } = useAdminBranch();
  const query = useQuery({
    queryKey: ADMIN_STAFF_DIRECTORY_QUERY_KEYS.activity({ branchId: selectedBranchId }, staffId),
    queryFn: () => fetchAdminStaffActivity(selectedBranchId, staffId),
    placeholderData: keepPreviousData,
  });

  return {
    activity: query.data ?? [],
    isLoading: query.isPending,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}
