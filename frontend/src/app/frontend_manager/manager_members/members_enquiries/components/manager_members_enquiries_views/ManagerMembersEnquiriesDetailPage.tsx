'use client';
import { useLocale,useTranslations } from 'next-intl';

import { MANAGER_MEMBERS_ENQUIRIES_ROUTES } from '@/app/frontend_manager/manager_members/members_enquiries/config/manager_members_enquiries.url_config';

import { ArrowLeft, Loader2, XCircle } from 'lucide-react';
import { useManagerMembersEnquiriesBranchProfile, useManagerMembersEnquiriesDetail } from '@/app/frontend_manager/manager_members/members_enquiries/hooks/useManagerMembersEnquiriesDetailAndAdd';
import { toast } from '@/lib/toast';
import { ManagerMembersEnquiriesFollowUpFormPanel } from '@/app/frontend_manager/manager_members/members_enquiries/components/manager_members_enquiries_forms/ManagerMembersEnquiriesFollowUpFormPanel';
import { ManagerMembersEnquiriesActivityTimeline } from '@/app/frontend_manager/manager_members/members_enquiries/components/manager_members_enquiries_sections/ManagerMembersEnquiriesActivityTimeline';
import { ManagerMembersEnquiriesEnquiryProfileCard } from '@/app/frontend_manager/manager_members/members_enquiries/components/manager_members_enquiries_sections/ManagerMembersEnquiriesEnquiryProfileCard';
import { ManagerMembersEnquiriesEnquiryActionsPanel } from '@/app/frontend_manager/manager_members/members_enquiries/components/manager_members_enquiries_widgets/ManagerMembersEnquiriesEnquiryActionsPanel';
import { ManagerMembersEnquiriesLostReasonModal } from '@/app/frontend_manager/manager_members/members_enquiries/components/manager_members_enquiries_widgets/ManagerMembersEnquiriesLostReasonModal';
import { MANAGER_CRM_STATUS_OPTIONS } from '@/app/frontend_manager/manager_members/members_enquiries/constants/ManagerMembersEnquiriesConstants';
import { useManagerMembersEnquiriesConfirm } from '@/app/frontend_manager/manager_members/members_enquiries/hooks/useManagerMembersEnquiriesConfirm';
import { managerCrmFollowUpDraftSchema,type ManagerMembersEnquiriesFollowUpFormData } from '@/app/frontend_manager/manager_members/members_enquiries/schemas/ManagerMembersEnquiriesSchema';
import type { ManagerMembersEnquiriesDetailPageProps } from '@/app/frontend_manager/manager_members/members_enquiries/types/ManagerMembersEnquiriesComponentTypes';
import type { ManagerMembersEnquiriesEnquiryStatus } from '@/app/frontend_manager/manager_members/members_enquiries/types/ManagerMembersEnquiriesTypes';
import { formatEnquiriesLocalIsoDate } from '@/app/frontend_manager/manager_members/members_enquiries/utils/ManagerMembersEnquiriesFormatting';
import {
  cleanManagerEnquiriesWhatsAppPhone,
  getManagerEnquiriesDemoPassMessage,
  getManagerEnquiriesDemoPassWhatsAppUrl,
  getManagerEnquiriesLocalDateInputMinimum,
  getManagerEnquiriesLocationMessage,
  getManagerEnquiriesLocationWhatsAppUrl,
} from '@/app/frontend_manager/manager_members/members_enquiries/utils/ManagerMembersEnquiriesUtilities';
import { recordManualWhatsappDispatch } from '@/lib/whatsapp-log';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
export type { ManagerMembersEnquiriesDetailPageProps };



export default function ManagerMembersEnquiriesDetailPage({ id }: ManagerMembersEnquiriesDetailPageProps) {
  const tManagerUi = useTranslations('manager.manager_enquiries.ui');
  const locale = useLocale();
  const statusLabels = { New: tManagerUi('new'), Visited: tManagerUi('visited'), Interested: tManagerUi('interested'), Converted: tManagerUi('converted'), Lost: tManagerUi('lost') };
  const shiftLabels: Record<string, string> = { Morning: tManagerUi('shift_morning'), Afternoon: tManagerUi('shift_afternoon'), Evening: tManagerUi('shift_evening'), Night: tManagerUi('shift_night'), 'Full Day': tManagerUi('shift_full_day'), 'Not specified': tManagerUi('not_specified') };
  const sourceLabels: Record<string, string> = { 'Walk-in': tManagerUi('source_walk_in'), WhatsApp: tManagerUi('source_whatsapp'), Referral: tManagerUi('source_referral'), 'Social Media': tManagerUi('source_social_media'), 'Phone Call': tManagerUi('source_phone_call'), 'Google Ads': tManagerUi('source_google_ads'), Instagram: tManagerUi('source_instagram'), Facebook: tManagerUi('source_facebook'), Other: tManagerUi('source_other'), 'Not specified': tManagerUi('not_specified') };
  const router = useRouter();
  const { confirm, dialog: unsavedConfirmDialog } = useManagerMembersEnquiriesConfirm();
  const [followUpDirty, setFollowUpDirty] = useState(false);
  const [isLostModalOpen, setIsLostModalOpen] = useState(false);
  const [currentStatus, setCurrentStatus] = useState<ManagerMembersEnquiriesEnquiryStatus | null>(null);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [lostInfo, setLostInfo] = useState<{ reason: string; date: string } | null>(null);
  const navigateWithUnsavedChanges = (href: string) => {
    if (!followUpDirty) { router.push(href); return; }
    void confirm(tManagerUi('confirm_leave_with_unsaved_changes'), tManagerUi('cancel'), tManagerUi('continue')).then((confirmed) => {
      if (confirmed) router.push(href);
    });
  };
  const tenantScope = useMemo(() => {
    const user = getCurrentUser('manager');
    return { tenantId: user?.tenantId ?? null, branchId: user?.branchId ?? null, userId: user?.id ?? null };
  }, []);
  const { enquiryQuery, addFollowUp, changeStatus } = useManagerMembersEnquiriesDetail(id, tenantScope);
  const branchProfileQuery = useManagerMembersEnquiriesBranchProfile(tenantScope);
  const branchProfile = branchProfileQuery.data ?? null;
  const enquiry = enquiryQuery.data;
  const followUpForm = useForm<ManagerMembersEnquiriesFollowUpFormData>({ resolver: zodResolver(managerCrmFollowUpDraftSchema), defaultValues: { date: '', remark: '' } });

  const handleAddFollowUp = async (data: { date: string; remark: string }): Promise<boolean> => {
    return addFollowUp(data);
  };

  if (enquiryQuery.isPending) {
    return (
      <div className="crm-page crm-empty-state flex items-center justify-center p-16" role="status">
        <Loader2 size={28} className="text-primary-text motion-safe:animate-spin" aria-hidden="true" />
      </div>
    );
  }
  if (enquiryQuery.isError) return <div className="crm-page crm-empty-state crm-not-found" role="alert"><XCircle size={40} className="crm-empty-icon" /><p className="crm-empty-title">{tManagerUi('unable_to_load_enquiry')}</p><p className="crm-empty-sub">{tManagerUi('the_enquiry_could_not_be_loaded_for_id')}{id}.</p><button type="button" className="crm-btn-primary crm-mt-12 inline-flex items-center gap-1.5" onClick={() => { void enquiryQuery.refetch(); }} disabled={enquiryQuery.isFetching}>{enquiryQuery.isFetching ? <Loader2 size={14} className="motion-safe:animate-spin" aria-hidden="true" /> : null}<span>{enquiryQuery.isFetching ? tManagerUi('retrying') : tManagerUi('try_again')}</span></button><button type="button" className="crm-btn-ghost crm-mt-12" onClick={() => navigateWithUnsavedChanges(MANAGER_MEMBERS_ENQUIRIES_ROUTES.LIST)}><ArrowLeft size={15} />{tManagerUi('back_to_pipeline')}</button></div>;
  if (!enquiry) return <div className="crm-page crm-empty-state crm-not-found"><XCircle size={40} className="crm-empty-icon" /><p className="crm-empty-title">{tManagerUi('enquiry_not_found')}</p><p className="crm-empty-sub">{tManagerUi('the_enquiry_could_not_be_loaded_for_id')}{id}.</p><button type="button" className="crm-btn-ghost crm-mt-12" onClick={() => navigateWithUnsavedChanges(MANAGER_MEMBERS_ENQUIRIES_ROUTES.LIST)}><ArrowLeft size={15} />{tManagerUi('back_to_pipeline')}</button></div>;

  const effectiveStatus = currentStatus ?? enquiry.status;
  const displayEnquiry = {
    ...enquiry,
    status: effectiveStatus,
    lostReason: lostInfo?.reason ?? enquiry.lostReason,
    lostDate: lostInfo?.date ?? enquiry.lostDate,
  };

  const handleConvert = () => {
    navigateWithUnsavedChanges(MANAGER_MEMBERS_ENQUIRIES_ROUTES.ADMISSION_CONVERSION(enquiry.id));
  };

  const handleConfirmLost = async (reason: string, notes?: string) => {
    const todayStr = formatEnquiriesLocalIsoDate();
    const combinedReason = notes ? `${reason} (${notes})` : reason;
    const remarkText = notes
      ? `Marked as Lost | Reason: ${reason} | Note: ${notes}`
      : `Marked as Lost | Reason: ${reason}`;
    const ok = await changeStatus('Lost', combinedReason);
    if (ok) {
      setCurrentStatus('Lost');
      setLostInfo({ reason: combinedReason, date: todayStr });
      toast.success(remarkText, { id: `enquiry-lost-${enquiry.id}` });
    }
  };

  const handleSendDemoPass = () => {
    const url = getManagerEnquiriesDemoPassWhatsAppUrl(enquiry, branchProfile);
    const phone = cleanManagerEnquiriesWhatsAppPhone(enquiry.phone);
    if (!url || !phone) {
      toast.error(`Valid phone number missing for ${enquiry.name}.`, { id: `enquiry-wa-invalid-${enquiry.id}` });
      return;
    }
    const win = window.open(url, '_blank', 'noopener,noreferrer');
    if (win) win.opener = null;
    recordManualWhatsappDispatch({
      recipientPhone: phone,
      messageContent: getManagerEnquiriesDemoPassMessage(enquiry, branchProfile),
      messageType: 'enquiry_demo_pass',
      branchId: branchProfile?.branchId ?? tenantScope.branchId ?? undefined,
    });
  };

  const handleSendLocation = () => {
    const url = getManagerEnquiriesLocationWhatsAppUrl(enquiry, branchProfile);
    const phone = cleanManagerEnquiriesWhatsAppPhone(enquiry.phone);
    if (!url || !phone) {
      toast.error(`Valid phone number missing for ${enquiry.name}.`, { id: `enquiry-wa-invalid-${enquiry.id}` });
      return;
    }
    const win = window.open(url, '_blank', 'noopener,noreferrer');
    if (win) win.opener = null;
    recordManualWhatsappDispatch({
      recipientPhone: phone,
      messageContent: getManagerEnquiriesLocationMessage(enquiry, branchProfile),
      messageType: 'enquiry_location',
      branchId: branchProfile?.branchId ?? tenantScope.branchId ?? undefined,
    });
  };
  const nextFollowUpLabel = enquiry.isOverdue ? tManagerUi('overdue') : enquiry.isToday ? tManagerUi('today') : enquiry.isUpcoming ? tManagerUi('upcoming') : tManagerUi('not_scheduled');
  const nextFollowUpClass = enquiry.isOverdue ? 'crm-followup-date-overdue' : enquiry.isToday ? 'crm-followup-date-today' : 'crm-followup-date-upcoming';

  return <>
    {unsavedConfirmDialog}
<div className="crm-page">
      <div className="crm-detail-topbar"><button type="button" className="crm-btn-icon crm-btn-icon-back" onClick={() => navigateWithUnsavedChanges(MANAGER_MEMBERS_ENQUIRIES_ROUTES.LIST)} title={tManagerUi('back_to_pipeline')} aria-label={tManagerUi('back_to_pipeline_dfdf61')}><ArrowLeft size={18} /></button><nav className="crm-breadcrumb">{tManagerUi('crm_enquiries')} <span className="crm-breadcrumb-current">{enquiry.name}</span></nav></div>
      <div className="crm-detail-grid">
        <div className="crm-detail-left">
          <ManagerMembersEnquiriesEnquiryProfileCard
            enquiry={displayEnquiry}
            locale={locale}
            statusLabel={statusLabels[effectiveStatus]}
            sourceFieldLabel={tManagerUi('source')}
            sourceLabel={sourceLabels[enquiry.source] ?? enquiry.source}
            shiftFieldLabel={tManagerUi('preferred_shift')}
            shiftLabel={enquiry.shift.split(/[,+]/).map((s) => s.trim()).filter(Boolean).map((s) => shiftLabels[s] ?? s).join(', ') || shiftLabels['Not specified']}
            handledByFieldLabel={tManagerUi('handled_by')}
            handledByLabel={enquiry.handledBy === 'Unassigned' ? tManagerUi('unassigned') : enquiry.handledBy}
            branchFieldLabel={tManagerUi('branch_preference')}
            branchLabel={enquiry.preferredBranch === 'Not specified' ? tManagerUi('not_specified') : enquiry.preferredBranch}
            enquiryDateLabel={tManagerUi('enquiry_date')}
            phoneMaskedLabel={tManagerUi('phone_masked')}
            todayLabel={tManagerUi('today')}
            yesterdayLabel={tManagerUi('yesterday')}
          />
          <ManagerMembersEnquiriesActivityTimeline
            followUps={enquiry.followUps || []}
            locale={locale}
            title={tManagerUi('activity_timeline')}
            emptyLabel={tManagerUi('no_follow_ups_recorded_yet')}
            byLabel={tManagerUi('by')}
            todayLabel={tManagerUi('today')}
            yesterdayLabel={tManagerUi('yesterday')}
          />
        </div>
        <div className="crm-detail-right">
          <ManagerMembersEnquiriesEnquiryActionsPanel
            status={effectiveStatus}
            statusOptions={MANAGER_CRM_STATUS_OPTIONS}
            statusLabels={statusLabels}
            currentStatusLabel={tManagerUi('current_status')}
            updateLabel={tManagerUi('update')}
            onChangeStatus={async (nextStatus) => {
              if (nextStatus === 'Lost') {
                setIsLostModalOpen(true);
                return;
              }
              setIsUpdatingStatus(true);
              try {
                const ok = await changeStatus(nextStatus);
                if (ok) setCurrentStatus(nextStatus);
              } finally {
                setIsUpdatingStatus(false);
              }
            }}
            isUpdatingStatus={isUpdatingStatus}
            actionsLabel={tManagerUi('actions')}
            onConvert={handleConvert}
            alreadyConvertedLabel={tManagerUi('already_converted')}
            convertLabel={tManagerUi('convert_to_admission')}
            alreadyLostLabel={tManagerUi('already_marked_lost')}
            markLostUnavailableLabel={tManagerUi('mark_as_lost_028c11')}
            onMarkLost={() => setIsLostModalOpen(true)}
            onSendDemoPass={handleSendDemoPass}
            onSendLocation={handleSendLocation}
          />
          <ManagerMembersEnquiriesFollowUpFormPanel
            onDirtyChange={setFollowUpDirty}
            onAddFollowUp={handleAddFollowUp}
            form={followUpForm}
            minimumDate={getManagerEnquiriesLocalDateInputMinimum()}
            title={tManagerUi('add_follow_up')}
            dateLabel={tManagerUi('follow_up_date')}
            remarkLabel={tManagerUi('remark')}
            submitLabel={tManagerUi('add_follow_up')}
            nextFollowUpLabel={tManagerUi('next_follow_up')}
            nextFollowUpStatus={nextFollowUpLabel}
            nextFollowUpStatusClassName={nextFollowUpClass}
            editFollowUpLabel={tManagerUi('edit_follow_up_date')}
          />

        </div>
      </div>
    </div>
    <ManagerMembersEnquiriesLostReasonModal
      isOpen={isLostModalOpen}
      onClose={() => setIsLostModalOpen(false)}
      enquiry={displayEnquiry}
      onConfirm={handleConfirmLost}
    />
  </>;
}
