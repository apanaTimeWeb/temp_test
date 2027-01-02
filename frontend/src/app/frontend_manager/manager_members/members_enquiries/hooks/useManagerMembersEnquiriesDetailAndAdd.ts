'use client';

import {
  createManagerEnquiriesEnquiry,
  createManagerEnquiriesEnquiryFollowUp,
  fetchManagerEnquiriesBranchInfo,
  fetchManagerEnquiriesEnquiryById,
  updateManagerEnquiriesEnquiryStatus,
  type ManagerEnquiriesBranchInfo,
} from '@/app/frontend_manager/manager_members/members_enquiries/api/manager_members_enquiries.api';
import { MANAGER_CRM_QUERY_KEYS } from '@/app/frontend_manager/manager_members/members_enquiries/api/manager_members_enquiries.query_keys';
import type {
  ManagerMembersEnquiriesEnquiryStatus,
  ManagerMembersEnquiriesTenantScope,
} from '@/app/frontend_manager/manager_members/members_enquiries/types/ManagerMembersEnquiriesTypes';
import {
  EnquiriesRequestError,
  nextEnquiriesIdempotencyKey,
  resolveSafeEnquiriesErrorMessage,
} from '@/app/frontend_manager/manager_members/members_enquiries/utils/ManagerMembersEnquiriesFormatting';
import { createIdempotencyKey } from '@/lib/api';
import { logger } from '@/lib/logger';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useRef } from 'react';
import { toast } from '@/lib/toast';

/** DATA FLOW: Enquiry Add/Detail forms -> TanStack Query v5 useMutation with retry-safe Idempotency-Key -> tenant-scoped invalidated cache. */

export function useManagerMembersEnquiriesBranchProfile(scope: ManagerMembersEnquiriesTenantScope = {}) {
  const tenantScope = useMemo(
    () => ({ tenantId: scope.tenantId ?? null, branchId: scope.branchId ?? null, userId: scope.userId ?? null }),
    [scope.tenantId, scope.branchId, scope.userId],
  );
  return useQuery({
    queryKey: [...MANAGER_CRM_QUERY_KEYS.all(tenantScope), 'branch_context'] as const,
    queryFn: async (): Promise<ManagerEnquiriesBranchInfo | null> => {
      const res = await fetchManagerEnquiriesBranchInfo();
      if (!res.success) {
        logger.warn('Failed to fetch enquiries branch context', { errorCode: res.errorCode, statusCode: res.statusCode, requestId: res.requestId });
        return null;
      }
      return res.data ?? null;
    },
    staleTime: 300_000,
  });
}

/** Handles server-authoritative branch resolution and idempotent enquiry creation for AddPage. */
export function useManagerMembersEnquiriesAdd(scope: ManagerMembersEnquiriesTenantScope = {}) {
  const tErrors = useTranslations('manager.manager_enquiries.errors');
  const queryClient = useQueryClient();
  const createKeyRef = useRef<{ fp: string; key: string } | null>(null);
  const tenantScope = useMemo(
    () => ({ tenantId: scope.tenantId ?? null, branchId: scope.branchId ?? null, userId: scope.userId ?? null }),
    [scope.tenantId, scope.branchId, scope.userId],
  );

  const createMutation = useMutation({
    mutationFn: async (input: {
      branchId: string; name: string; phone: string;
      preferredShift?: string; source?: string; handledBy?: string; notes?: string;
    }) => {
      const key = nextEnquiriesIdempotencyKey(createKeyRef, JSON.stringify(input), createIdempotencyKey);
      return createManagerEnquiriesEnquiry(input, key);
    },
    onSuccess: async () => {
      createKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: MANAGER_CRM_QUERY_KEYS.all(tenantScope) });
    },
  });

  const submitEnquiry = useCallback(
    async (input: {
      name: string; phone: string; preferredShift?: string; source?: string; handledBy?: string; notes?: string;
    }) => {
      const info = await fetchManagerEnquiriesBranchInfo();
      const branchId = info.success && info.data?.branchId ? String(info.data.branchId) : '';
      if (!branchId) {
        throw new EnquiriesRequestError(tErrors('BRANCH_REQUIRED'), 400, 'BRANCH_REQUIRED');
      }
      return createMutation.mutateAsync({ ...input, branchId });
    },
    [createMutation, tErrors],
  );

  return { submitEnquiry, isSubmitting: createMutation.isPending };
}

/** Handles tenant-scoped enquiry detail query, status updates, and non-swallowed follow-up creation for DetailPage. */
export function useManagerMembersEnquiriesDetail(id: string, scope: ManagerMembersEnquiriesTenantScope = {}) {
  const tErrors = useTranslations('manager.manager_enquiries.errors');
  const queryClient = useQueryClient();
  const followUpKeyRef = useRef<{ fp: string; key: string } | null>(null);
  const statusKeyRef = useRef<{ fp: string; key: string } | null>(null);
  const tenantScope = useMemo(
    () => ({ tenantId: scope.tenantId ?? null, branchId: scope.branchId ?? null, userId: scope.userId ?? null }),
    [scope.tenantId, scope.branchId, scope.userId],
  );

  const enquiryQuery = useQuery({
    queryKey: MANAGER_CRM_QUERY_KEYS.enquiry(id, tenantScope),
    queryFn: () => fetchManagerEnquiriesEnquiryById(id),
    staleTime: 15_000,
  });

  const followUpMutation = useMutation({
    mutationFn: async (data: { date: string; remark: string }) => {
      const key = nextEnquiriesIdempotencyKey(followUpKeyRef, JSON.stringify({ id, ...data }), createIdempotencyKey);
      return createManagerEnquiriesEnquiryFollowUp(id, { date: data.date, remark: data.remark, byStaffName: 'Manager (Desk)' }, key);
    },
    onSuccess: async () => {
      followUpKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: MANAGER_CRM_QUERY_KEYS.all(tenantScope) });
    },
    onError: (err) => {
      const msg = resolveSafeEnquiriesErrorMessage(err, tErrors, 'UPDATE_FAILED');
      logger.warn('Failed to save enquiry follow-up', { isErrorInstance: err instanceof Error });
      toast.error(msg, { id: 'enquiry-followup-error' });
    },
  });

  const statusMutation = useMutation({
    mutationFn: async ({ status, reason }: { status: ManagerMembersEnquiriesEnquiryStatus; reason?: string }) => {
      const key = nextEnquiriesIdempotencyKey(statusKeyRef, JSON.stringify({ id, status, reason }), createIdempotencyKey);
      return updateManagerEnquiriesEnquiryStatus(id, status, reason, key);
    },
    onSuccess: async () => {
      statusKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: MANAGER_CRM_QUERY_KEYS.all(tenantScope) });
    },
    onError: (err) => {
      const msg = resolveSafeEnquiriesErrorMessage(err, tErrors, 'UPDATE_FAILED');
      logger.warn('Failed to update enquiry status', { isErrorInstance: err instanceof Error });
      toast.error(msg, { id: 'enquiry-status-error' });
    },
  });

  const addFollowUp = useCallback(async (data: { date: string; remark: string }): Promise<boolean> => {
    return followUpMutation.mutateAsync(data).then(() => true).catch(() => false);
  }, [followUpMutation]);

  const changeStatus = useCallback(async (status: ManagerMembersEnquiriesEnquiryStatus, reason?: string): Promise<boolean> => {
    return statusMutation.mutateAsync({ status, reason }).then(() => true).catch(() => false);
  }, [statusMutation]);

  return { enquiryQuery, addFollowUp, changeStatus };
}
