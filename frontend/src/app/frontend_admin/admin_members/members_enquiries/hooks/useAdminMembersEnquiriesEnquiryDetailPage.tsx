'use client';
// DATA FLOW: members_enquiries detail route -> this hook -> admin_members_enquiries_api -> backend.
import { ADMIN_MEMBERS_ENQUIRIES_QUERY_KEYS } from '@/app/frontend_admin/admin_members/members_enquiries/api/admin_members_enquiries.query_keys';
import {
  addAdminEnquiryFollowUp,
  fetchAdminEnquiryById,
  updateAdminEnquiryStatus,
} from '@/app/frontend_admin/admin_members/members_enquiries/api/admin_members_enquiries_api';
import { ADMIN_ENQUIRIES_ENQUIRY_STATUS_BADGE } from '@/app/frontend_admin/admin_members/members_enquiries/constants/admin_members_enquiries.constants';
import type { EnquiryStatus } from '@/app/frontend_admin/admin_members/members_enquiries/schemas/AdminMembersEnquiriesSchema';
import { resolveAdminMembersEnquiriesErrorMessage } from '@/app/frontend_admin/admin_members/members_enquiries/utils/resolveAdminMembersEnquiriesErrorMessage';
import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
import { createIdempotencyKey } from '@/lib/api';
import { getCurrentUser } from '@/lib/auth';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { use, useMemo, useRef } from 'react';
import { toast } from '@/lib/toast';

/** @description Loads one Admin CRM enquiry and owns status/follow-up live mutations. */
export default function useAdminEnquiriesEnquiryDetailPage(params: Promise<{ id: string }>) {
  const { id } = use(params);
  const router = useRouter();
  const t = useTranslations('ADMIN_ENQUIRIES');
  const queryClient = useQueryClient();
  const { selectedBranch, selectedBranchId } = useAdminBranch();
  const statusKeyRef = useRef<{ sig: string; key: string } | null>(null);
  const followUpKeyRef = useRef<{ sig: string; key: string } | null>(null);
  const currentUser = getCurrentUser('admin');
  const scope = useMemo(
    () => ({
      libraryId: currentUser?.libraryId ?? selectedBranch?.libraryId ?? null,
      branchId: selectedBranchId ?? 'all',
      userId: currentUser?.userId ?? 'anon',
      role: currentUser?.role ?? 'admin',
    }),
    [currentUser?.libraryId, currentUser?.role, currentUser?.userId, selectedBranch?.libraryId, selectedBranchId],
  );
  const resolveError = (err: unknown, fallbackKey: string) =>
    resolveAdminMembersEnquiriesErrorMessage(err, (k) => t(k), fallbackKey);

  const detailQuery = useQuery({
    queryKey: ADMIN_MEMBERS_ENQUIRIES_QUERY_KEYS.detail(scope, id),
    queryFn: () => fetchAdminEnquiryById(id),
    enabled: Boolean(id),
  });

  const statusMutation = useMutation({
    mutationFn: ({ nextStatus, idempotencyKey, extra }: { nextStatus: EnquiryStatus; idempotencyKey: string; extra?: { lostReason?: string; convertedMemberId?: string } }) =>
      updateAdminEnquiryStatus(id, nextStatus, idempotencyKey, extra),
    onSuccess: async (_updated, vars) => {
      statusKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: ADMIN_MEMBERS_ENQUIRIES_QUERY_KEYS.all });
      toast.success(t('STATUS_UPDATED_TOAST', { status: vars.nextStatus }), { id: 'admin-enquiry-status-updated' });
    },
    onError: (err) => {
      toast.error(resolveError(err, 'STATUS_UPDATE_FAILED'), { id: 'admin-enquiry-status-error' });
    },
  });

  const followUpMutation = useMutation({
    mutationFn: ({ payload, idempotencyKey }: { payload: { followUpDate: string; remark: string; byStaff: string }; idempotencyKey: string }) =>
      addAdminEnquiryFollowUp(id, payload, idempotencyKey),
    onSuccess: async () => {
      followUpKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: ADMIN_MEMBERS_ENQUIRIES_QUERY_KEYS.all });
      toast.success(t('FOLLOWUP_ADDED_TOAST'), { id: 'admin-enquiry-followup-added' });
    },
    onError: (err) => {
      toast.error(resolveError(err, 'FOLLOWUP_ADD_FAILED'), { id: 'admin-enquiry-followup-error' });
    },
  });

  const updateStatus = (nextStatus: EnquiryStatus, extra?: { lostReason?: string; convertedMemberId?: string }) => {
    const sig = JSON.stringify({ status: nextStatus, lostReason: extra?.lostReason?.trim() ?? '', convertedMemberId: extra?.convertedMemberId?.trim() ?? '' });
    if (statusKeyRef.current?.sig !== sig) {
      statusKeyRef.current = { sig, key: createIdempotencyKey() };
    }
    return statusMutation.mutateAsync({ nextStatus, idempotencyKey: statusKeyRef.current.key, extra });
  };

  const addFollowUp = (payload: { followUpDate: string; remark: string; byStaff: string }) => {
    const sig = JSON.stringify({ op: 'FOLLOW_UP', id, payload });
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
    id, router, enquiry, loading: detailQuery.isLoading, isError: detailQuery.isError,
    error: detailQuery.error, refetch: detailQuery.refetch, currentStatus, statusBadgeCls,
    followUpDateClass, followUpDateLabel, updateStatus, isUpdatingStatus: statusMutation.isPending,
    addFollowUp, isAddingFollowUp: followUpMutation.isPending,
  } as const;
}
