'use client';
// RESPONSIBILITY: AdminMembersEnquiriesDetailModal provides executive quick-view oversight of enquiry leads for admins.

import { ADMIN_MEMBERS_ENQUIRIES_QUERY_KEYS } from '@/app/frontend_admin/admin_members/members_enquiries/api/admin_members_enquiries.query_keys';
import { fetchAdminEnquiryById } from '@/app/frontend_admin/admin_members/members_enquiries/api/admin_members_enquiries_api';
import { ADMIN_MEMBERS_ENQUIRIES_ROUTES } from '@/app/frontend_admin/admin_members/members_enquiries/config/admin_members_enquiries.url_config';
import { ADMIN_ENQUIRIES_ENQUIRY_STATUS_BADGE } from '@/app/frontend_admin/admin_members/members_enquiries/constants/admin_members_enquiries.constants';
import type { Enquiry, FollowUp } from '@/app/frontend_admin/admin_members/members_enquiries/schemas/AdminMembersEnquiriesSchema';
import { formatAdminEnquiriesDate, getInitials, maskPhone } from '@/app/frontend_admin/admin_members/members_enquiries/utils/AdminMembersEnquiriesTextUtils';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle, Building2, CalendarDays, CheckCircle2, Clock, ExternalLink, FileText, MessageSquare, Phone, ShieldCheck, Tag, UserCheck, UserPlus, X } from 'lucide-react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { getCurrentUser } from '@/lib/auth';
import { recordAdminManualWhatsappDispatch } from '@/lib/whatsapp-log';

export interface AdminMembersEnquiriesDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  enquiry: Enquiry | null;
  onNavigateFullPage?: (id: string) => void;
}

export default function AdminMembersEnquiriesDetailModal({
  isOpen,
  onClose,
  enquiry,
  onNavigateFullPage,
}: AdminMembersEnquiriesDetailModalProps) {
  const t = useTranslations('ADMIN_ENQUIRIES');
  const tOr = (key: string, fallback: string, values?: Record<string, string | number>) =>
    typeof t.has === 'function' && t.has(key) ? t(key, values) : fallback;
  const locale = useLocale();
  const enquiryId = enquiry?.id ?? '';
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(enquiryId);

  const detailQuery = useQuery({
    queryKey: ADMIN_MEMBERS_ENQUIRIES_QUERY_KEYS.detail({ branchId: enquiry?.branchId }, enquiryId),
    queryFn: () => fetchAdminEnquiryById(enquiryId),
    enabled: Boolean(isOpen && isUuid),
    retry: false,
  });

  const resolvedEnquiry = detailQuery.data ?? enquiry;
  if (!resolvedEnquiry) return null;

  const statusLabel = (status: string) => {
    const keys: Record<string, string> = {
      New: 'STATUS_NEW',
      Visited: 'STATUS_VISITED',
      Interested: 'STATUS_INTERESTED',
      Converted: 'STATUS_CONVERTED',
      Lost: 'STATUS_LOST',
    };
    return t(keys[status] ?? 'STATUS');
  };

  const statusBadgeCls = ADMIN_ENQUIRIES_ENQUIRY_STATUS_BADGE[resolvedEnquiry.status] || ADMIN_ENQUIRIES_ENQUIRY_STATUS_BADGE.New;
  const cleanPhoneDigits = (resolvedEnquiry.phone ?? '').replace(/\D/g, '');
  const waPhone = cleanPhoneDigits.length === 10
    ? `91${cleanPhoneDigits}`
    : cleanPhoneDigits.startsWith('00')
      ? cleanPhoneDigits.slice(2)
      : cleanPhoneDigits.length === 11 && cleanPhoneDigits.startsWith('0')
        ? `91${cleanPhoneDigits.slice(1)}`
        : cleanPhoneDigits;
  const sessionUser = getCurrentUser('admin');
  const enquiryOrgName = sessionUser?.libraryName?.trim() || sessionUser?.branchName?.trim() || 'Library';
  const whatsappMessage = `Hello ${resolvedEnquiry.name}, greetings from ${enquiryOrgName}! We are reaching out regarding your enquiry.`;
  const whatsappUrl = waPhone.length >= 10 ? `https://wa.me/${waPhone}?text=${encodeURIComponent(whatsappMessage)}` : undefined;
  const followUps = resolvedEnquiry.followUps || [];

  return (
    <Dialog open={isOpen} onOpenChange={(nextOpen) => { if (!nextOpen) onClose(); }}>
      <DialogContent className="relative flex flex-col w-full max-w-3xl max-h-[92vh] overflow-hidden rounded-2xl border border-border bg-overlay shadow-dialog text-text-primary p-0">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-card p-5 sm:p-6">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-border-focus bg-primary-subtle text-base font-bold text-primary-text shadow-card">
              {getInitials(resolvedEnquiry.name)}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <DialogTitle className="text-lg sm:text-xl font-bold text-text-primary truncate">
                  {resolvedEnquiry.name}
                </DialogTitle>
                <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusBadgeCls}`}>
                  {statusLabel(resolvedEnquiry.status)}
                </span>
              </div>
              <p className="text-xs text-text-secondary mt-0.5 flex flex-wrap items-center gap-2">
                <span>{tOr('DETAIL_ENQUIRY_ID', `Enquiry ID: #${resolvedEnquiry.id.slice(0, 6)}`, { id: resolvedEnquiry.id.slice(0, 6) })}</span>
                <span>•</span>
                <span className="flex items-center gap-1 font-mono text-text-primary">
                  <Phone size={12} className="text-text-secondary" aria-hidden="true" />
                  +91 {maskPhone(resolvedEnquiry.phone)}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1 text-text-secondary">
                  <CalendarDays size={12} aria-hidden="true" />
                  {formatAdminEnquiriesDate(resolvedEnquiry.addedDate || resolvedEnquiry.enquiryDate, locale)}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(resolvedEnquiry.status === 'Visited' || resolvedEnquiry.status === 'Interested') && (
              <Link
                data-testid="admin_members_enquiries-detail_modal-convert"
                href={ADMIN_MEMBERS_ENQUIRIES_ROUTES.CONVERT_TO_MEMBER(resolvedEnquiry.name, resolvedEnquiry.phone, resolvedEnquiry.id, resolvedEnquiry.branchId)}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border-focus bg-primary-subtle px-3 py-2 text-xs font-semibold text-primary-text hover:opacity-90 motion-safe:transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                title={tOr('CONVERT_TO_MEMBER', 'Convert to Member')}
              >
                <UserPlus size={14} aria-hidden="true" />
                <span>{tOr('CONVERT_TO_MEMBER', 'Convert to Member')}</span>
              </Link>
            )}
            {whatsappUrl && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                if (waPhone) {
                  recordAdminManualWhatsappDispatch({
                    recipientPhone: waPhone,
                    messageContent: whatsappMessage,
                    messageType: 'enquiry_followup',
                    branchId: resolvedEnquiry.branchId,
                  });
                }
              }}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-success bg-success-bg px-3 py-2 text-xs font-semibold text-success-text hover:opacity-90 motion-safe:transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              title={tOr('CHAT_ON_WHATSAPP', 'Chat on WhatsApp')}
            >
              <MessageSquare size={14} aria-hidden="true" />
              <span className="hidden sm:inline">{tOr('WHATSAPP_LABEL', 'WhatsApp')}</span>
            </a>
            )}
            {onNavigateFullPage && (
              <button type="button" onClick={() => onNavigateFullPage(resolvedEnquiry.id)} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-surface-highlight px-3 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" title={tOr('DETAIL_FULL_PAGE_TITLE', 'Open full page view')}>
                <ExternalLink size={14} aria-hidden="true" />
                <span className="hidden sm:inline">{tOr('DETAIL_FULL_PAGE', 'Full Page')}</span>
              </button>
            )}
            <button type="button" onClick={onClose} className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-surface-highlight text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" aria-label={tOr('DETAIL_CLOSE_ARIA', 'Close dialog')}>
              <X size={18} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="min-w-0 rounded-xl border border-border bg-surface-highlight p-3">
              <span className="text-xs font-medium uppercase tracking-wider text-text-secondary flex items-center gap-1.5"><Building2 size={13} className="text-success-text" aria-hidden="true" /> {tOr('DETAIL_BRANCH', 'Branch')}</span>
              <p className="mt-1 min-w-0 break-words text-sm font-semibold text-success-text">{resolvedEnquiry.preferredBranch || '—'}</p>
            </div>
            <div className="rounded-xl border border-border bg-surface-highlight p-3">
              <span className="text-xs font-medium uppercase tracking-wider text-text-secondary flex items-center gap-1.5"><Clock size={13} className="text-info-text" aria-hidden="true" /> {tOr('DETAIL_SHIFT', 'Shift')}</span>
              <p className="mt-1 text-sm font-semibold text-text-primary truncate">{resolvedEnquiry.shift || '—'}</p>
            </div>
            <div className="rounded-xl border border-border bg-surface-highlight p-3">
              <span className="text-xs font-medium uppercase tracking-wider text-text-secondary flex items-center gap-1.5"><Tag size={13} className="text-primary-text" aria-hidden="true" /> {tOr('DETAIL_SOURCE', 'Lead Source')}</span>
              <p className="mt-1 text-sm font-semibold text-text-primary truncate">{resolvedEnquiry.source || '—'}</p>
            </div>
            <div className="rounded-xl border border-border bg-surface-highlight p-3">
              <span className="text-xs font-medium uppercase tracking-wider text-text-secondary flex items-center gap-1.5"><UserCheck size={13} className="text-warning-text" aria-hidden="true" /> {tOr('DETAIL_HANDLED_BY', 'Handled By')}</span>
              <p className="mt-1 text-sm font-semibold text-warning-text truncate">{resolvedEnquiry.handledBy || '—'}</p>
            </div>
          </div>

          {resolvedEnquiry.isOverdue ? (
            <div className="flex items-center gap-3 rounded-xl border border-danger bg-danger-bg p-3 text-danger-text">
              <AlertCircle size={18} className="shrink-0" aria-hidden="true" />
              <div className="text-xs"><span className="font-bold">{tOr('DETAIL_SLA_OVERDUE_TITLE', 'Follow-Up SLA Missed:')}</span> {tOr('DETAIL_SLA_OVERDUE_DESC', 'Branch manager has an overdue follow-up on this prospect.')}</div>
            </div>
          ) : resolvedEnquiry.isToday ? (
            <div className="flex items-center gap-3 rounded-xl border border-warning bg-warning-bg p-3 text-warning-text">
              <Clock size={18} className="shrink-0" aria-hidden="true" />
              <div className="text-xs"><span className="font-bold">{tOr('DETAIL_SLA_TODAY_TITLE', 'Follow-Up Scheduled Today:')}</span> {tOr('DETAIL_SLA_TODAY_DESC', 'Assigned manager is scheduled to contact the candidate today.')}</div>
            </div>
          ) : resolvedEnquiry.isUpcoming ? (
            <div className="flex items-center gap-3 rounded-xl border border-success bg-success-bg p-3 text-success-text">
              <CheckCircle2 size={18} className="shrink-0" aria-hidden="true" />
              <div className="text-xs"><span className="font-bold">{tOr('DETAIL_SLA_UPCOMING_TITLE', 'On Schedule:')}</span> {tOr('DETAIL_SLA_UPCOMING_DESC', 'Upcoming manager follow-up is scheduled.')}</div>
            </div>
          ) : null}

          {resolvedEnquiry.notes || resolvedEnquiry.lostReason || resolvedEnquiry.convertedMemberId ? (
            <div className="rounded-xl border border-border bg-surface-highlight p-4 space-y-2 text-xs">
              {resolvedEnquiry.notes ? (
                <div>
                  <span className="font-semibold uppercase tracking-wider text-text-secondary">{tOr('DETAIL_NOTES', 'Enquiry Notes')}</span>
                  <p className="mt-1 text-text-primary whitespace-pre-wrap">{resolvedEnquiry.notes}</p>
                </div>
              ) : null}
              {resolvedEnquiry.lostReason ? (
                <div>
                  <span className="font-semibold uppercase tracking-wider text-danger-text">{tOr('DETAIL_LOST_REASON', 'Lost Reason')}</span>
                  <p className="mt-1 text-danger-text">{resolvedEnquiry.lostReason}</p>
                </div>
              ) : null}
              {resolvedEnquiry.convertedMemberId ? (
                <div>
                  <span className="font-semibold uppercase tracking-wider text-success-text">{tOr('DETAIL_CONVERTED_MEMBER', 'Converted Member ID')}</span>
                  <p className="mt-1 font-mono text-success-text">{resolvedEnquiry.convertedMemberId}</p>
                </div>
              ) : null}
            </div>
          ) : null}

          <div className="rounded-xl border border-border bg-surface-highlight p-4 sm:p-5">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <FileText size={16} className="text-primary-text" aria-hidden="true" />
                <h3 className="text-sm font-bold text-text-primary">{tOr('TIMELINE_TITLE', 'Manager Follow-Up Trail & Call Notes')}</h3>
              </div>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full border border-border bg-card text-text-secondary">
                {followUps.length === 1 ? tOr('TIMELINE_RECORD_ONE', `${followUps.length} Record`, { count: followUps.length }) : tOr('TIMELINE_RECORD_OTHER', `${followUps.length} Records`, { count: followUps.length })}
              </span>
            </div>

            <div className="mt-4">
              {followUps.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <Clock size={28} className="text-text-disabled mb-2" strokeWidth={1.5} aria-hidden="true" />
                  <p className="text-xs font-medium text-text-secondary">{t('VIEW_NO_FOLLOWUPS')}</p>
                  <p className="text-xs text-text-secondary mt-0.5">{tOr('DETAIL_NO_NOTES_HINT', 'Call remarks and progress updates will appear here once recorded.')}</p>
                </div>
              ) : (
                <div className="relative ps-5 space-y-3.5 before:absolute before:bottom-2 before:start-1.5 before:top-2 before:w-0.5 before:bg-border">
                  {followUps.map((fu: FollowUp) => (
                    <div key={fu.id} className="relative group">
                      <div className="absolute -start-5 top-1.5 h-3 w-3 rounded-full border-2 border-card bg-primary shadow-card" />
                      <div className="rounded-lg border border-border bg-card p-3.5 motion-safe:transition-colors hover:border-border-focus">
                        <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-border pb-1.5">
                          <span className="text-xs font-semibold text-text-primary">
                            {formatAdminEnquiriesDate(fu.date, locale)}
                            {fu.time && <span className="text-text-secondary font-normal ms-1.5">({fu.time})</span>}
                          </span>
                          <span className="text-xs font-medium text-primary-text bg-primary-subtle px-2 py-0.5 rounded border border-border-focus">
                            {tOr('TIMELINE_LOGGED_BY', `Logged by: ${fu.by}`, { by: fu.by })}
                          </span>
                        </div>
                        <p className="mt-2 text-xs text-text-secondary leading-relaxed whitespace-pre-wrap">{fu.remark}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-card p-4 px-6 text-xs text-text-secondary">
          <div className="flex items-center gap-1.5 text-xs text-text-secondary">
            <ShieldCheck size={14} className="text-primary-text shrink-0" aria-hidden="true" />
            <span>{tOr('DETAIL_SUPERVISORY_FOOTER', 'Admin Supervisory View • Student enquiries and admissions are managed at branch manager desks.')}</span>
          </div>
          <button type="button" onClick={onClose} className="min-h-11 rounded-xl border border-border bg-surface-highlight px-4 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
            {tOr('DETAIL_CLOSE', 'Close')}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
