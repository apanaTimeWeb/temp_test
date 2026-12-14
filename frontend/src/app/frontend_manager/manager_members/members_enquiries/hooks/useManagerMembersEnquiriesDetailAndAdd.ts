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
import { createIdempotencyKey } from '@/lib/api';
import { readBrowserStorageItem } from '@/lib/browserStorage';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useRef } from 'react';
import { toast } from 'sonner';

/** DATA FLOW: Enquiry Add/Detail forms -> TanStack Query v5 useMutation with useRef Idempotency-Key -> invalidated cache. */

/** Handles branch resolution and idempotent enquiry creation for AddPage. */
export function useManagerMembersEnquiriesAdd() {
  const queryClient = useQueryClient();
  const createKeyRef = useRef<string | null>(null);

  const createMutation = useMutation({
    mutationFn: async (input: {
      branchId: string;
      name: string;
      phone: string;
      preferredShift?: string;
      source?: string;
      handledBy?: string;
      notes?: string;
    }) => {
      const key = createKeyRef.current ?? createIdempotencyKey();
      createKeyRef.current = key;
      return createManagerEnquiriesEnquiry(input, key);
    },
    onSuccess: async () => {
      createKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: MANAGER_CRM_QUERY_KEYS.all() });
    },
  });

  const submitEnquiry = useCallback(
    async (input: {
      name: string;
      phone: string;
      preferredShift?: string;
      source?: string;
      handledBy?: string;
      notes?: string;
    }) => {
      const stored = readBrowserStorageItem('manager_selected_branch');
      let branchId = stored.available && stored.value ? stored.value : '';
      if (!branchId) {
        const info = await fetchManagerEnquiriesBranchInfo();
        if (info.success && info.data) {
          branchId = String(info.data.branchId ?? '');
        }
      }
      if (!branchId) {
        throw new Error('Select an active branch before creating an enquiry.');
      }
      createKeyRef.current = createIdempotencyKey();
      return createMutation.mutateAsync({ ...input, branchId });
    },
    [createMutation],
  );

  return { submitEnquiry, isSubmitting: createMutation.isPending };
}

/** Handles enquiry detail query, status updates, and follow-up creation for DetailPage. */
export function useManagerMembersEnquiriesDetail(id: string) {
  const queryClient = useQueryClient();
  const followUpKeyRef = useRef<string | null>(null);
  const statusKeyRef = useRef<string | null>(null);

  const enquiryQuery = useQuery({
    queryKey: MANAGER_CRM_QUERY_KEYS.enquiry(id),
    queryFn: () => fetchManagerEnquiriesEnquiryById(id),
    staleTime: 15_000,
  });

  const followUpMutation = useMutation({
    mutationFn: async (data: { date: string; remark: string }) => {
      const key = followUpKeyRef.current ?? createIdempotencyKey();
      followUpKeyRef.current = key;
      return createManagerEnquiriesEnquiryFollowUp(id, { date: data.date, remark: data.remark, byStaffName: 'Manager (Desk)' }, key);
    },
    onSuccess: async () => {
      followUpKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: MANAGER_CRM_QUERY_KEYS.enquiry(id) });
      await queryClient.invalidateQueries({ queryKey: MANAGER_CRM_QUERY_KEYS.enquiries() });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to save follow-up', { id: 'enquiry-followup-error' });
    },
  });

  const statusMutation = useMutation({
    mutationFn: async ({ status, reason }: { status: ManagerMembersEnquiriesEnquiryStatus; reason?: string }) => {
      const key = statusKeyRef.current ?? createIdempotencyKey();
      statusKeyRef.current = key;
      return updateManagerEnquiriesEnquiryStatus(id, status, reason, key);
    },
    onSuccess: async () => {
      statusKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: MANAGER_CRM_QUERY_KEYS.enquiry(id) });
      await queryClient.invalidateQueries({ queryKey: MANAGER_CRM_QUERY_KEYS.enquiries() });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to update enquiry status', { id: 'enquiry-status-error' });
    },
  });

  const addFollowUp = useCallback(async (data: { date: string; remark: string }) => {
    followUpKeyRef.current = createIdempotencyKey();
    await followUpMutation.mutateAsync(data).catch(() => undefined);
  }, [followUpMutation]);

  const changeStatus = useCallback(async (status: ManagerMembersEnquiriesEnquiryStatus, reason?: string) => {
    statusKeyRef.current = createIdempotencyKey();
    return statusMutation.mutateAsync({ status, reason }).then(() => true).catch(() => false);
  }, [statusMutation]);

  return { enquiryQuery, addFollowUp, changeStatus };
}
