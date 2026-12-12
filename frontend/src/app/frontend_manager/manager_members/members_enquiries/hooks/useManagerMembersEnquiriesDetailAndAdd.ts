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
import { useQuery } from '@tanstack/react-query';
import { useCallback } from 'react';
import { toast } from 'sonner';

/** Handles branch resolution and idempotent enquiry creation for AddPage. */
export function useManagerMembersEnquiriesAdd() {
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
      return createManagerEnquiriesEnquiry({ ...input, branchId }, createIdempotencyKey());
    },
    [],
  );

  return { submitEnquiry };
}

/** Handles enquiry detail query, status updates, and follow-up creation for DetailPage. */
export function useManagerMembersEnquiriesDetail(id: string) {
  const enquiryQuery = useQuery({
    queryKey: MANAGER_CRM_QUERY_KEYS.enquiry(id),
    queryFn: () => fetchManagerEnquiriesEnquiryById(id),
    staleTime: 15_000,
  });

  const addFollowUp = useCallback(
    async (data: { date: string; remark: string }) => {
      try {
        await createManagerEnquiriesEnquiryFollowUp(
          id,
          { date: data.date, remark: data.remark, byStaffName: 'Manager (Desk)' },
          createIdempotencyKey(),
        );
        void enquiryQuery.refetch();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to save follow-up', {
          id: 'enquiry-followup-error',
        });
      }
    },
    [enquiryQuery, id],
  );

  const changeStatus = useCallback(
    async (status: ManagerMembersEnquiriesEnquiryStatus, reason?: string) => {
      try {
        await updateManagerEnquiriesEnquiryStatus(id, status, reason, createIdempotencyKey());
        void enquiryQuery.refetch();
        return true;
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to update enquiry status', {
          id: 'enquiry-status-error',
        });
        return false;
      }
    },
    [enquiryQuery, id],
  );

  return {
    enquiryQuery,
    addFollowUp,
    changeStatus,
  };
}
