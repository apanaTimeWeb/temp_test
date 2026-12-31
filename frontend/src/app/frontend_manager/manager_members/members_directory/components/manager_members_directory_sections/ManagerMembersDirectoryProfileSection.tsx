'use client';

import { ManagerMembersDirectoryAvatar } from '@/app/frontend_manager/manager_members/members_directory/components/manager_members_directory_sections/ManagerMembersDirectoryAvatar';
import { ManagerMembersDirectoryDocLightbox } from '@/app/frontend_manager/manager_members/members_directory/components/manager_members_directory_sections/ManagerMembersDirectoryDocLightbox';
import { ManagerMembersDirectoryEditModal } from '@/app/frontend_manager/manager_members/members_directory/components/manager_members_directory_sections/ManagerMembersDirectoryEditModal';
import { ManagerMembersDirectoryExtendedCards } from '@/app/frontend_manager/manager_members/members_directory/components/manager_members_directory_sections/ManagerMembersDirectoryExtendedCards';
import { ManagerMembersDirectoryFreezeModal } from '@/app/frontend_manager/manager_members/members_directory/components/manager_members_directory_sections/ManagerMembersDirectoryFreezeModal';
import {
  ManagerMembersDirectoryGraduateAlumniModal,
  type ManagerGraduateAlumniDetails,
} from '@/app/frontend_manager/manager_members/members_directory/components/manager_members_directory_sections/ManagerMembersDirectoryGraduateAlumniModal';
import { ManagerMembersDirectoryProfileFrozenBanner } from '@/app/frontend_manager/manager_members/members_directory/components/manager_members_directory_sections/ManagerMembersDirectoryProfileFrozenBanner';
import {
  ManagerMembersDirectoryProfileContactGrid,
  ManagerMembersDirectoryProfileKycAndRewards,
} from '@/app/frontend_manager/manager_members/members_directory/components/manager_members_directory_sections/ManagerMembersDirectoryProfileKycAndRewards';
import '@/app/frontend_manager/manager_members/members_directory/components/manager_members_directory_styles/ManagerMembersDirectoryStyles.css';
import { MANAGER_MEMBERS_DIRECTORY_ROUTES } from '@/app/frontend_manager/manager_members/members_directory/config/manager_members_directory.url_config';
import type { ManagerMembersDirectoryProfileSectionProps } from '@/app/frontend_manager/manager_members/members_directory/types/ManagerMembersDirectoryComponentTypes';
import type { ManagerMembersDirectoryLeaveDetails, ManagerMembersDirectoryRecord } from '@/app/frontend_manager/manager_members/members_directory/types/ManagerMembersDirectoryTypes';
import { addIsoCalendarDays, DirectoryRequestError } from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryDateFormatting';
import { normalizeDirectoryWhatsAppPhone, parseDirectoryRupeesToMinor } from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryMoneyAndPhone';
import { graduateMemberToAlumni } from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryGraduateAlumni';
import { recordManualWhatsappDispatch } from '@/lib/whatsapp-log';
import { AlertTriangle, ArrowLeft, CheckCircle, Clock, GraduationCap, IndianRupee, MessageCircle, PauseCircle, Pencil, PlayCircle, Search, Users, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from '@/lib/toast';

export function ManagerMembersDirectoryProfileSection({
  searchValue,
  onSearchChange,
  member,
  tenantScope,
  onUpdateMember,
  onUpdateStatus,
  onGraduateMember,
  initialEdit,
  onBack,
}: ManagerMembersDirectoryProfileSectionProps) {
  const tManagerUi = useTranslations('manager.manager_member_directory.ui');
  const tErrors = useTranslations('manager.manager_member_directory.errors');
  const locale = useLocale();
  const router = useRouter();
  const [isEditModalOpen, setIsEditModalOpen] = useState(Boolean(initialEdit));
  const [isGraduateModalOpen, setIsGraduateModalOpen] = useState(false);
  const [isFreezeModalOpen, setIsFreezeModalOpen] = useState(false);
  const [selectedDocPreview, setSelectedDocPreview] = useState<string | null>(null);
  const [isZoomed, setIsZoomed] = useState(false);

  const isFrozen = Boolean(member?.isFrozen || member?.status === 'On Leave');

  const handleCollectFee = () => {
    if (!member) return;
    const params = new URLSearchParams({
      studentId: member.id,
      name: member.name,
      phone: member.phone,
      seat: member.seat || '',
      shift: member.shift || '',
      plan: member.type || '',
    });
    router.push(`${MANAGER_MEMBERS_DIRECTORY_ROUTES.collectFee}?${params.toString()}`);
  };

  const handleConfirmFreeze = async (details: ManagerMembersDirectoryLeaveDetails) => {
    if (!member) return;
    let newExpiry = member.expiryDate;
    if (details.extendExpiry && member.expiryDate) {
      newExpiry = addIsoCalendarDays(member.expiryDate, details.days) ?? member.expiryDate;
    }
    try {
      if (onUpdateStatus) {
        await onUpdateStatus(member.id, 'ON_LEAVE', { expiryDate: newExpiry !== member.expiryDate ? newExpiry : undefined, releaseSeat: details.releaseSeatBuffer });
      } else {
        await onUpdateMember?.({ ...member, status: 'On Leave', isFrozen: true, leaveDetails: details, expiryDate: newExpiry });
      }
      toast.success(tManagerUi('member_frozen'), { id: `manager-members-freeze-${member.id}` });
    } catch { /* mutation hook already reports localized error toast */ }
  };

  const handleResumeMember = async () => {
    if (!member) return;
    try {
      if (onUpdateStatus) await onUpdateStatus(member.id, 'ACTIVE');
      else await onUpdateMember?.({ ...member, status: 'Active', isFrozen: false });
      toast.success(tManagerUi('member_resumed'), { id: `manager-members-resume-${member.id}` });
    } catch { /* mutation hook already reports localized error toast */ }
  };

  const handleSaveMember = async (updated: ManagerMembersDirectoryRecord) => {
    try {
      await onUpdateMember?.(updated);
      setIsEditModalOpen(false);
      toast.success(tManagerUi('profile_updated'), { id: `manager-members-save-${updated.id}` });
    } catch (err) {
      const msg = err instanceof DirectoryRequestError && err.message ? err.message : tErrors('UPDATE_FAILED');
      toast.error(msg, { id: `manager-members-save-error-${updated.id}` });
    }
  };

  const handleGraduateMember = async (targetMember: ManagerMembersDirectoryRecord, details: ManagerGraduateAlumniDetails) => {
    try {
      if (onGraduateMember) {
        await onGraduateMember(targetMember.id, {
          leftDate: details.leftDate, duration: details.duration || '12 Months', exam: details.exam, currentStatus: details.currentStatus,
          ...(details.designation ? { designation: details.designation } : {}), ...(details.testimonial ? { testimonial: details.testimonial } : {}),
          releaseSeat: details.releaseSeat, depositSettlementStatus: details.depositSettlementStatus,
          ...(typeof details.depositAmount === 'number' && details.depositAmount > 0 ? { depositAmountMinor: parseDirectoryRupeesToMinor(details.depositAmount) } : {}),
        });
        toast.success(`${targetMember.name} graduated to Alumni! ${details.releaseSeat && targetMember.seat ? `Seat ${targetMember.seat} released.` : ''}`, { id: `manager-members-graduate-${targetMember.id}` });
      } else {
        graduateMemberToAlumni(targetMember, details, onUpdateMember);
      }
      setIsGraduateModalOpen(false);
    } catch { /* mutation hook already reports localized error toast */ }
  };

  const handleWhatsAppMember = () => {
    if (!member) return;
    const targetPhone = normalizeDirectoryWhatsAppPhone(member.phone);
    if (!targetPhone) {
      toast.error(`Valid phone number missing for ${member.name}.`, { id: `manager-members-wa-invalid-${member.id}` });
      return;
    }
    const displayId = member.smartId?.trim() || member.id;
    const rawMessage =
      `Hello ${member.name},\nThis is our library management team regarding your membership (${displayId} • ${member.type} Plan).\n` +
        `Assigned Seat: ${member.seat || 'General Study'} • Shift: ${member.shift || '—'}.\n\nHow may we assist you today?`;
    const text = encodeURIComponent(rawMessage);
    const popup = window.open(`https://wa.me/${targetPhone}?text=${text}`, '_blank', 'noopener,noreferrer');
    if (popup) popup.opener = null;
    recordManualWhatsappDispatch({
      recipientPhone: targetPhone,
      messageContent: rawMessage,
      messageType: 'notice',
      memberId: member.id,
    });
    toast.success(`WhatsApp opened for ${member.name} (+${targetPhone})`, { id: `manager-members-wa-${member.id}` });
  };

  const membershipTypeLabels: Record<string, string> = { Basic: tManagerUi('basic'), Pro: tManagerUi('pro'), Enterprise: tManagerUi('enterprise') };
  const memberStatusLabels: Record<string, string> = {
    Active: tManagerUi('member_status_active'),
    Expired: tManagerUi('member_status_expired'),
    Suspended: tManagerUi('member_status_suspended'),
    Blocked: tManagerUi('member_status_blocked'),
    'On Leave': tManagerUi('member_status_on_leave'),
    Pending: tManagerUi('member_status_pending'),
  };
  const membershipTypeLabel = member ? (membershipTypeLabels[member.type] ?? member.type) : '';
  const memberStatusLabel = member ? (memberStatusLabels[member.status] ?? member.status) : '';
  const statusConfig = member
    ? {
        Active: { container: 'bg-success-bg border-success text-success-text', icon: <CheckCircle size={13} aria-hidden="true" /> },
        Expired: { container: 'bg-danger-bg border-danger text-danger-text', icon: <Clock size={13} aria-hidden="true" /> },
        Suspended: { container: 'bg-warning-bg border-warning text-warning-text', icon: <AlertTriangle size={13} aria-hidden="true" /> },
        Blocked: { container: 'bg-danger-bg border-danger text-danger-text', icon: <AlertTriangle size={13} aria-hidden="true" /> },
        'On Leave': { container: 'bg-info-bg border-info text-info-text', icon: <PauseCircle size={13} aria-hidden="true" /> },
        Pending: { container: 'bg-warning-bg border-warning text-warning-text', icon: <Clock size={13} aria-hidden="true" /> },
      }[member.status] ?? { container: 'bg-card border-border text-primary-text', icon: <CheckCircle size={13} aria-hidden="true" /> }
    : { container: 'bg-card border-border text-primary-text', icon: <CheckCircle size={13} aria-hidden="true" /> };

  return (
    <section className="motion-safe:transition-all motion-safe:duration-base w-full max-w-full min-w-0" aria-labelledby="manager-members-profile-title">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 border-b border-border pb-4">
        <h2 id="manager-members-profile-title" className="text-xl font-bold text-primary-text">{tManagerUi('search_view_profile')}</h2>
        {onBack && (
          <button type="button" onClick={onBack} className="inline-flex min-h-11 items-center gap-2 px-3 py-1.5 rounded-xl border border-primary bg-primary-subtle text-primary-text hover:text-on-primary hover:bg-primary motion-safe:transition-all cursor-pointer font-semibold text-xs shadow-sm self-start sm:self-auto">
            <ArrowLeft size={18} strokeWidth={2} aria-hidden="true" /><span>{tManagerUi('back_to_all_members')}</span>
          </button>
        )}
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-8">
        <label className="sr-only" htmlFor="manager-members-profile-search">{tManagerUi('member_id_or_name')}</label>
        <div className="relative flex-1 min-w-0">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary-text pointer-events-none z-10" />
          <input maxLength={100} id="manager-members-profile-search" name="profileSearch" type="search" className="mgr-input !pl-10 !pr-11 text-xs sm:text-sm w-full" placeholder={tManagerUi('enter_member_id_or_name_e_g_lib_001')} value={searchValue} onChange={(e) => onSearchChange(e.target.value)} />
          {searchValue && (
            <button type="button" onClick={() => onSearchChange('')} aria-label="Clear search" className="absolute right-0.5 top-1/2 -translate-y-1/2 inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-text-secondary hover:text-primary-text motion-safe:transition-colors cursor-pointer" title="Clear search">
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>
        <button type="button" className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs font-bold shadow-md motion-safe:transition-all cursor-pointer shrink-0" onClick={() => onSearchChange(searchValue.trim())} aria-label={tManagerUi('search_member_profile')}>
          <Search size={15} /><span>{tManagerUi('search')}</span>
        </button>
      </div>

      {!member ? (
        <div className="mgr-empty-state"><p className="mgr-empty-title">{tManagerUi('no_matching_member')}</p><p className="mgr-empty-sub">{tManagerUi('try_a_member_id_or_name_from_the_directory')}</p></div>
      ) : (
        <div className="space-y-6 w-full max-w-full min-w-0">
          <div className="p-5 sm:p-6 rounded-2xl bg-floating border border-border space-y-6 w-full max-w-full min-w-0 shadow-lg">
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-5 min-w-0">
              <div className="flex items-start sm:items-center gap-4 min-w-0">
                <button
                  type="button"
                  onClick={() => setIsZoomed(true)}
                  title="Click to view enlarged photo"
                  aria-label="View enlarged member photo"
                  className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-primary-subtle border-2 border-primary overflow-hidden flex items-center justify-center shrink-0 cursor-pointer hover:border-primary hover:scale-105 motion-safe:transition-all shadow-md group relative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                >
                  <ManagerMembersDirectoryAvatar
                    photoUrl={member.photoUrl}
                    name={member.name}
                    sizePx={96}
                    fallback={<Users size={38} className="text-primary-text group-hover:scale-110 motion-safe:transition-transform" />}
                  />
                </button>
                <div className="min-w-0 flex-1">
                  <h3 className="text-xl sm:text-2xl font-black text-primary-text tracking-tight truncate" title={member.name}>{member.name}</h3>
                  <div className="flex items-center gap-2 flex-wrap mt-1.5">
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-md bg-primary-subtle text-primary-text border border-primary" title={member.id}>
                      {member.smartId?.trim() || member.id}
                    </span>
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-primary-subtle text-primary-text border border-primary">{membershipTypeLabel} {tManagerUi('plan')}</span>
                    <span className={`inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-md border ${statusConfig.container}`}>{statusConfig.icon}<span>{memberStatusLabel}</span></span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap shrink-0">
                <button type="button" onClick={handleCollectFee} className="inline-flex min-h-11 items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-xs font-bold bg-success hover:opacity-90 text-on-success shadow-md motion-safe:transition-all cursor-pointer motion-safe:hover:scale-105">
                  <IndianRupee size={18} strokeWidth={2} aria-hidden="true" /><span>{tManagerUi('action_collect_fee')}</span>
                </button>
                {isFrozen ? (
                  <button type="button" onClick={handleResumeMember} className="inline-flex min-h-11 items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-xs font-bold bg-info-bg text-info border border-info hover:opacity-90 shadow-sm motion-safe:transition-all cursor-pointer">
                    <PlayCircle size={18} strokeWidth={2} aria-hidden="true" /><span>{tManagerUi('action_resume_membership')}</span>
                  </button>
                ) : (
                  <button type="button" onClick={() => setIsFreezeModalOpen(true)} className="inline-flex min-h-11 items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-xs font-bold bg-warning-bg text-warning border border-warning hover:opacity-90 shadow-sm motion-safe:transition-all cursor-pointer">
                    <PauseCircle size={18} strokeWidth={2} aria-hidden="true" /><span>{tManagerUi('action_freeze_leave')}</span>
                  </button>
                )}
                <button type="button" onClick={handleWhatsAppMember} className="inline-flex min-h-11 items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-xs font-bold bg-success-bg text-success border border-success hover:opacity-90 shadow-sm motion-safe:transition-all cursor-pointer">
                  <MessageCircle size={18} strokeWidth={2} aria-hidden="true" /><span>{tManagerUi('action_whatsapp')}</span>
                </button>
                <button type="button" onClick={() => setIsEditModalOpen(true)} className="inline-flex min-h-11 items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-xs font-bold bg-info-bg text-info border border-info hover:opacity-90 shadow-sm motion-safe:transition-all cursor-pointer">
                  <Pencil size={18} strokeWidth={2} aria-hidden="true" /><span>{tManagerUi('action_edit_profile')}</span>
                </button>
                <button type="button" onClick={() => setIsGraduateModalOpen(true)} className="inline-flex min-h-11 items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-xs font-bold bg-primary-subtle text-primary-text border border-primary hover:opacity-90 shadow-sm motion-safe:transition-all cursor-pointer">
                  <GraduationCap size={18} strokeWidth={2} aria-hidden="true" /><span>{tManagerUi('action_convert_alumni')}</span>
                </button>
              </div>
            </div>

            {isFrozen && (
              <ManagerMembersDirectoryProfileFrozenBanner leaveDetails={member.leaveDetails} onResumeMember={handleResumeMember} />
            )}

            <ManagerMembersDirectoryProfileContactGrid member={member} locale={locale} tManagerUi={tManagerUi} />
          </div>

          <ManagerMembersDirectoryExtendedCards member={member} onEdit={() => setIsEditModalOpen(true)} />
          <ManagerMembersDirectoryProfileKycAndRewards
            referralPoints={member.referralPoints ?? 0}
            referredBy={member.referredBy || tManagerUi('direct_walkin')}
            displayDocuments={member.documents ?? []}
            onSelectDocPreview={setSelectedDocPreview}
            tManagerUi={tManagerUi}
          />
        </div>
      )}

      {member && (
        <>
          <ManagerMembersDirectoryEditModal member={member} isOpen={isEditModalOpen} tenantScope={tenantScope} onClose={() => setIsEditModalOpen(false)} onSave={handleSaveMember} />
          <ManagerMembersDirectoryGraduateAlumniModal isOpen={isGraduateModalOpen} onClose={() => setIsGraduateModalOpen(false)} member={member} onGraduate={handleGraduateMember} />
          <ManagerMembersDirectoryFreezeModal isOpen={isFreezeModalOpen} onClose={() => setIsFreezeModalOpen(false)} member={member} onConfirmFreeze={handleConfirmFreeze} />
          <ManagerMembersDirectoryDocLightbox isZoomed={isZoomed} setIsZoomed={setIsZoomed} selectedDocPreview={selectedDocPreview} setSelectedDocPreview={setSelectedDocPreview} photoUrl={member.photoUrl ?? undefined} memberName={member.name} memberId={member.smartId?.trim() || member.id} memberJoinDate={member.joinDate} />
        </>
      )}
    </section>
  );
}
