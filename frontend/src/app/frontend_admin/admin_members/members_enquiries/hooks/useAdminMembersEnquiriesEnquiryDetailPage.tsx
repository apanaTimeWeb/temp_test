'use client';
// DATA FLOW: members_enquiries detail route -> this hook -> admin_members_enquiries_api -> backend.
import { ADMIN_MEMBERS_ENQUIRIES_QUERY_KEYS } from '@/app/frontend_admin/admin_members/members_enquiries/api/admin_members_enquiries.query_keys';
import {
  addAdminEnquiryFollowUp,
  fetchAdminEnquiryById,
  updateAdminEnquiryStatus,
} from '@/app/frontend_admin/admin_members/members_enquiries/api/admin_members_enquiries_api';
import { ADMIN_ENQUIRIES_ENQUIRY_STATUS_BADGE } from '@/app/frontend_admin/admin_members/members_enquiries/config/admin_members_enquiries.url_config';
import type { EnquiryStatus } from '@/app/frontend_admin/admin_members/members_enquiries/schemas/AdminMembersEnquiriesSchema';
import { useAdminBranch } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider';
import { createIdempotencyKey } from '@/lib/api';
import { ApiResponseError } from '@/lib/apiSchema';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { use, useRef } from 'react';
import { toast } from 'sonner';

/** @description Loads one Admin CRM enquiry and owns status/follow-up live mutations. */
export default function useAdminEnquiriesEnquiryDetailPage(params: Promise<{ id: string }>) {
  const { id } = use(params);
  const router = useRouter();
  const t = useTranslations('ADMIN_ENQUIRIES');
  const queryClient = useQueryClient();
  const { selectedBranchId } = useAdminBranch();
  const statusKeyRef = useRef<{ status: EnquiryStatus; key: string } | null>(null);
  const followUpKeyRef = useRef<{ sig: string; key: string } | null>(null);

  const detailQuery = useQuery({
    queryKey: ADMIN_MEMBERS_ENQUIRIES_QUERY_KEYS.detail({ branchId: selectedBranchId }, id),
    queryFn: () => fetchAdminEnquiryById(id),
    enabled: Boolean(id),
  });

  const statusMutation = useMutation({
    mutationFn: ({ nextStatus, idempotencyKey }: { nextStatus: EnquiryStatus; idempotencyKey: string }) =>
      updateAdminEnquiryStatus(id, nextStatus, idempotencyKey),
    onSuccess: async (_updated, vars) => {
      statusKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: ADMIN_MEMBERS_ENQUIRIES_QUERY_KEYS.all });
      toast.success(`Lifecycle stage updated to ${vars.nextStatus}.`, { id: 'admin-enquiry-status-updated' });
    },
    onError: (err) => {
      toast.error(err instanceof ApiResponseError ? err.message : 'Failed to update enquiry status', { id: 'admin-enquiry-status-error' });
    },
  });

  const followUpMutation = useMutation({
    mutationFn: ({ payload, idempotencyKey }: { payload: { followUpDate: string; remark: string; byStaff: string }; idempotencyKey: string }) =>
      addAdminEnquiryFollowUp(id, payload, idempotencyKey),
    onSuccess: async () => {
      followUpKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: ADMIN_MEMBERS_ENQUIRIES_QUERY_KEYS.all });
      toast.success('Follow-up note recorded.', { id: 'admin-enquiry-followup-added' });
    },
    onError: (err) => {
      toast.error(err instanceof ApiResponseError ? err.message : 'Failed to add follow-up', { id: 'admin-enquiry-followup-error' });
    },
  });

  const updateStatus = (nextStatus: EnquiryStatus) => {
    if (statusKeyRef.current?.status !== nextStatus) {
      statusKeyRef.current = { status: nextStatus, key: createIdempotencyKey() };
    }
    return statusMutation.mutateAsync({ nextStatus, idempotencyKey: statusKeyRef.current.key });
  };

  const addFollowUp = (payload: { followUpDate: string; remark: string; byStaff: string }) => {
    const sig = `${payload.followUpDate}:${payload.remark}`;
    if (followUpKeyRef.current?.sig !== sig) {
      followUpKeyRef.current = { sig, key: createIdempotencyKey() };
    }
    return followUpMutation.mutateAsync({ payload, idempotencyKey: followUpKeyRef.current.key });
  };

  const enquiry = detailQuery.data ?? null;
  const statusBadgeCls = enquiry ? ADMIN_ENQUIRIES_ENQUIRY_STATUS_BADGE[enquiry.status] : ADMIN_ENQUIRIES_ENQUIRY_STATUS_BADGE.New;
  const currentStatus: EnquiryStatus = enquiry?.status ?? 'New';
  const followUpDateClass = enquiry?.isOverdue ? 'font-medium text-danger-text' : enquiry?.isToday ? 'font-medium text-warning-text' : 'font-medium text-info-text';
  const followUpDateLabel = enquiry?.isOverdue ? t('FOLLOWUP_OVERDUE') : enquiry?.isToday ? t('FOLLOWUP_TODAY') : t('FOLLOWUP_UPCOMING');

  return {
    id,
    router,
    enquiry,
    loading: detailQuery.isLoading,
    isError: detailQuery.isError,
    error: detailQuery.error,
    refetch: detailQuery.refetch,
    currentStatus,
    statusBadgeCls,
    followUpDateClass,
    followUpDateLabel,
    updateStatus,
    isUpdatingStatus: statusMutation.isPending,
    addFollowUp,
    isAddingFollowUp: followUpMutation.isPending,
  } as const;
}
