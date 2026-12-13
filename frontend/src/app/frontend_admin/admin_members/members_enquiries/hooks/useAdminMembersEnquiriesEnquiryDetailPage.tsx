'use client';
// DATA FLOW: members_enquiries detail route -> this hook -> admin_members_enquiries_api -> backend.
import { fetchAdminEnquiryById } from '@/app/frontend_admin/admin_members/members_enquiries/api/admin_members_enquiries_api';
import { ADMIN_ENQUIRIES_ENQUIRY_STATUS_BADGE } from '@/app/frontend_admin/admin_members/members_enquiries/config/admin_members_enquiries.url_config';
import type { AdminEnquiriesEnquiryDetail, EnquiryStatus } from '@/app/frontend_admin/admin_members/members_enquiries/schemas/AdminMembersEnquiriesSchema';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { use, useEffect, useState } from 'react';

/** @description Loads one Admin CRM enquiry and owns only the detail resource state needed by the view-only screen. */
export default function useAdminEnquiriesEnquiryDetailPage(params: Promise<{ id: string }>) {
  const { id } = use(params);
  const router = useRouter();
  const t = useTranslations('ADMIN_ENQUIRIES');
  const [enquiry, setEnquiry] = useState<AdminEnquiriesEnquiryDetail | null>(null);
  const [loading, setLoading] = useState(true);

  // Effect contract: fetch live enquiry detail by id; cleanup prevents stale state updates.
  useEffect(() => {
    let active = true;
    void fetchAdminEnquiryById(id)
      .then((record) => {
        if (!active) return;
        setEnquiry(record);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setEnquiry(null);
        setLoading(false);
      });
    return () => { active = false; };
  }, [id]);

  const statusBadgeCls = enquiry ? ADMIN_ENQUIRIES_ENQUIRY_STATUS_BADGE[enquiry.status] : ADMIN_ENQUIRIES_ENQUIRY_STATUS_BADGE.New;
  const currentStatus: EnquiryStatus = enquiry?.status ?? 'New';
  const followUpDateClass = enquiry?.isOverdue ? 'font-medium text-danger-text' : enquiry?.isToday ? 'font-medium text-warning-text' : 'font-medium text-info-text';
  const followUpDateLabel = enquiry?.isOverdue ? t('FOLLOWUP_OVERDUE') : enquiry?.isToday ? t('FOLLOWUP_TODAY') : t('FOLLOWUP_UPCOMING');
  const timelineDotClass = () => '';
  return { id, router, enquiry, setEnquiry, loading, setLoading, currentStatus, statusBadgeCls, followUpDateClass, followUpDateLabel, timelineDotClass } as const;
}
