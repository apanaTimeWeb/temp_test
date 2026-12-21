'use client';

import {
  createManagerEnquiriesEnquiry,
  createManagerEnquiriesEnquiryFollowUp,
  fetchManagerEnquiriesBranchInfo,
  fetchManagerEnquiriesEnquiryById,
  updateManagerEnquiriesEnquiryStatus,
} from '@/app/frontend_manager/manager_members/members_enquiries/api/manager_members_enquiries.api';
import { MANAGER_CRM_QUERY_KEYS } from '@/app/frontend_manager/manager_members/members_enquiries/api/manager_members_enquiries.query_keys';
import type { ManagerMembersEnquiriesEnquiryStatus } from '@/app/frontend_manager/manager_members/members_enquiries/types/ManagerMembersEnquiriesTypes';
import {
  EnquiriesRequestError,
  extractEnquiriesErrorMeta,
  nextEnquiriesIdempotencyKey,
  resolveEnquiriesErrorKey,
} from '@/app/frontend_manager/manager_members/members_enquiries/utils/ManagerMembersEnquiriesFormatting';
import { createIdempotencyKey } from '@/lib/api';
import { readBrowserStorageItem } from '@/lib/browserStorage';
import { logger } from '@/lib/logger';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useRef } from 'react';
import { toast } from 'sonner';

/** DATA FLOW: Enquiry Add/Detail forms -> TanStack Query v5 useMutation with retry-safe Idempotency-Key -> invalidated cache. */

/** Handles branch resolution and idempotent enquiry creation for AddPage. */
export function useManagerMembersEnquiriesAdd() {
  const tErrors = useTranslations('manager.manager_enquiries.errors');
  const queryClient = useQueryClient();
  const createKeyRef = useRef<{ fp: string; key: string } | null>(null);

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
      await queryClient.invalidateQueries({ queryKey: MANAGER_CRM_QUERY_KEYS.all() });
    },
  });

  const submitEnquiry = useCallback(
    async (input: {
      name: string; phone: string; preferredShift?: string; source?: string; handledBy?: string; notes?: string;
    }) => {
      const stored = readBrowserStorageItem('manager_selected_branch');
      let branchId = stored.available && stored.value ? stored.value : '';
      if (!branchId) {
        const info = await fetchManagerEnquiriesBranchInfo();
        if (info.success && info.data) branchId = String(info.data.branchId ?? '');
      }
      if (!branchId) {
        throw new EnquiriesRequestError(tErrors('BRANCH_REQUIRED'), 400, 'BRANCH_REQUIRED');
      }
      return createMutation.mutateAsync({ ...input, branchId });
    },
    [createMutation, tErrors],
  );

  return { submitEnquiry, isSubmitting: createMutation.isPending };
}

/** Handles enquiry detail query, status updates, and follow-up creation for DetailPage. */
export function useManagerMembersEnquiriesDetail(id: string) {
  const tErrors = useTranslations('manager.manager_enquiries.errors');
  const queryClient = useQueryClient();
  const followUpKeyRef = useRef<{ fp: string; key: string } | null>(null);
  const statusKeyRef = useRef<{ fp: string; key: string } | null>(null);

  const enquiryQuery = useQuery({
    queryKey: MANAGER_CRM_QUERY_KEYS.enquiry(id),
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
      await queryClient.invalidateQueries({ queryKey: MANAGER_CRM_QUERY_KEYS.enquiry(id) });
      await queryClient.invalidateQueries({ queryKey: MANAGER_CRM_QUERY_KEYS.enquiries() });
    },
    onError: (err) => {
      const meta = extractEnquiriesErrorMeta(err);
      logger.warn('Failed to save enquiry follow-up', { isErrorInstance: err instanceof Error, ...meta });
      toast.error(tErrors(resolveEnquiriesErrorKey(meta.statusCode, meta.errorCode, 'UPDATE_FAILED')), { id: 'enquiry-followup-error' });
    },
  });

  const statusMutation = useMutation({
    mutationFn: async ({ status, reason }: { status: ManagerMembersEnquiriesEnquiryStatus; reason?: string }) => {
      const key = nextEnquiriesIdempotencyKey(statusKeyRef, JSON.stringify({ id, status, reason }), createIdempotencyKey);
      return updateManagerEnquiriesEnquiryStatus(id, status, reason, key);
    },
    onSuccess: async () => {
      statusKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: MANAGER_CRM_QUERY_KEYS.enquiry(id) });
      await queryClient.invalidateQueries({ queryKey: MANAGER_CRM_QUERY_KEYS.enquiries() });
    },
    onError: (err) => {
      const meta = extractEnquiriesErrorMeta(err);
      logger.warn('Failed to update enquiry status', { isErrorInstance: err instanceof Error, ...meta });
      toast.error(tErrors(resolveEnquiriesErrorKey(meta.statusCode, meta.errorCode, 'UPDATE_FAILED')), { id: 'enquiry-status-error' });
    },
  });

  const addFollowUp = useCallback(async (data: { date: string; remark: string }) => {
    await followUpMutation.mutateAsync(data).catch(() => undefined);
  }, [followUpMutation]);

  const changeStatus = useCallback(async (status: ManagerMembersEnquiriesEnquiryStatus, reason?: string) => {
    return statusMutation.mutateAsync({ status, reason }).then(() => true).catch(() => false);
  }, [statusMutation]);

  return { enquiryQuery, addFollowUp, changeStatus };
}
