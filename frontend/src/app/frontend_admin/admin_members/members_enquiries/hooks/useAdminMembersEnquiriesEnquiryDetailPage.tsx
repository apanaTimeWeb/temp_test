'use client';
// DATA FLOW: members_enquiries detail route -> this hook -> admin_members_enquiries_api -> backend.
import { ADMIN_MEMBERS_ENQUIRIES_QUERY_KEYS } from '@/app/frontend_admin/admin_members/members_enquiries/api/admin_members_enquiries.query_keys';
import { fetchAdminEnquiryById } from '@/app/frontend_admin/admin_members/members_enquiries/api/admin_members_enquiries_api';
import { ADMIN_ENQUIRIES_ENQUIRY_STATUS_BADGE } from '@/app/frontend_admin/admin_members/members_enquiries/config/admin_members_enquiries.url_config';
import type { EnquiryStatus } from '@/app/frontend_admin/admin_members/members_enquiries/schemas/AdminMembersEnquiriesSchema';
import { useAdminBranch } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { use } from 'react';

/** @description Loads one Admin CRM enquiry and owns only the detail resource state needed by the view-only screen. */
export default function useAdminEnquiriesEnquiryDetailPage(params: Promise<{ id: string }>) {
  const { id } = use(params);
  const router = useRouter();
  const t = useTranslations('ADMIN_ENQUIRIES');
  const { selectedBranchId } = useAdminBranch();

  const detailQuery = useQuery({
    queryKey: ADMIN_MEMBERS_ENQUIRIES_QUERY_KEYS.detail({ branchId: selectedBranchId }, id),
    queryFn: () => fetchAdminEnquiryById(id),
    enabled: Boolean(id),
  });

  const enquiry = detailQuery.data ?? null;
  const statusBadgeCls = enquiry ? ADMIN_ENQUIRIES_ENQUIRY_STATUS_BADGE[enquiry.status] : ADMIN_ENQUIRIES_ENQUIRY_STATUS_BADGE.New;
  const currentStatus: EnquiryStatus = enquiry?.status ?? 'New';
  const followUpDateClass = enquiry?.isOverdue ? 'font-medium text-danger-text' : enquiry?.isToday ? 'font-medium text-warning-text' : 'font-medium text-info-text';
  const followUpDateLabel = enquiry?.isOverdue ? t('FOLLOWUP_OVERDUE') : enquiry?.isToday ? t('FOLLOWUP_TODAY') : t('FOLLOWUP_UPCOMING');
  const timelineDotClass = () => '';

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
    timelineDotClass,
  } as const;
}
