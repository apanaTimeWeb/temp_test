'use client';

import { ApiResponseError } from '@/lib/apiSchema';
import { AdminMembersEnquiriesFollowUpTimeline } from '@/app/frontend_admin/admin_members/members_enquiries/components/AdminMembersEnquiriesFollowUpTimeline';
import { AdminMembersEnquiriesStageControl } from '@/app/frontend_admin/admin_members/members_enquiries/components/AdminMembersEnquiriesStageControl';
import { ADMIN_MEMBERS_ENQUIRIES_ROUTES } from '@/app/frontend_admin/admin_members/members_enquiries/config/admin_members_enquiries.url_config';
import useAdminEnquiriesEnquiryDetailPage from '@/app/frontend_admin/admin_members/members_enquiries/hooks/useAdminMembersEnquiriesEnquiryDetailPage';
import type { AdminEnquiriesEnquiryDetailPageViewProps } from '@/app/frontend_admin/admin_members/members_enquiries/types/AdminMembersEnquiriesComponentTypes';
import { formatAdminEnquiriesDate, getInitials, maskPhone } from '@/app/frontend_admin/admin_members/members_enquiries/utils/AdminMembersEnquiriesTextUtils';
import { AlertCircle, ArrowLeft, Building2, CalendarDays, CheckCircle2, Clock, ExternalLink, Loader2, MessageSquare, Pencil, Phone, ShieldCheck, Tag, UserCheck, UserPlus } from 'lucide-react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { getCurrentUser } from '@/lib/auth';
import { recordAdminManualWhatsappDispatch } from '@/lib/whatsapp-log';

export default function AdminEnquiriesEnquiryDetailPageView({ params }: AdminEnquiriesEnquiryDetailPageViewProps) {
  const t = useTranslations('ADMIN_ENQUIRIES');
  const tOr = (key: string, fallback: string, values?: Record<string, string | number>) =>
    typeof t.has === 'function' && t.has(key) ? t(key, values) : fallback;
  const locale = useLocale();
  const model = useAdminEnquiriesEnquiryDetailPage(params);
  const [showFollowUpForm, setShowFollowUpForm] = useState(false);
  const [followUpDate, setFollowUpDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  });
  const [followUpRemark, setFollowUpRemark] = useState('');

  const statusLabel = (status: string) => {
    const keys: Record<string, string> = { New: 'STATUS_NEW', Visited: 'STATUS_VISITED', Interested: 'STATUS_INTERESTED', Converted: 'STATUS_CONVERTED', Lost: 'STATUS_LOST' };
    return t(keys[status] ?? 'STATUS');
  };

  const { router, enquiry, loading, statusBadgeCls, currentStatus } = model;

  if (loading) {
    return (
      <div className="flex min-h-96 items-center justify-center rounded-2xl border border-border bg-card p-12 text-text-secondary" role="status">
        <div className="flex items-center gap-3">
          <div className="h-5 w-5 motion-safe:animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <span className="text-sm font-medium">{t('VIEW_LOADING')}</span>
        </div>
      </div>
    );
  }

  if (model.isError) {
    return (
      <div className="min-w-0 space-y-6">
        <div className="rounded-2xl border border-danger bg-danger-bg p-8 shadow-card" role="alert">
          <p className="text-sm font-semibold text-danger-text">{model.error instanceof ApiResponseError ? model.error.message : t('LOAD_FAILED')}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="button" className="inline-flex min-h-11 items-center justify-center rounded-xl border border-danger bg-card px-4 py-2 text-xs font-semibold text-danger-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" onClick={() => void model.refetch()}>
              {tOr('RETRY', 'Retry')}
            </button>
            <button type="button" className="inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" onClick={() => router.push(ADMIN_MEMBERS_ENQUIRIES_ROUTES.ROOT)}>
              {t('VIEW_BACK_TO_PIPELINE')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!enquiry) {
    return (
      <div className="min-w-0 space-y-6">
        <div className="rounded-2xl border border-border bg-card p-8 shadow-card" role="alert">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-danger bg-danger-bg text-danger-text">
            <AlertCircle size={24} aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-text-primary">{t('VIEW_NOT_FOUND')}</h1>
          <p className="mt-1 text-sm text-text-secondary">{t('VIEW_NOT_AVAILABLE')}</p>
          <button type="button" className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary shadow-card motion-safe:transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" onClick={() => router.push(ADMIN_MEMBERS_ENQUIRIES_ROUTES.ROOT)}>
            {t('VIEW_BACK_TO_PIPELINE')}
          </button>
        </div>
      </div>
    );
  }

  const cleanPhoneDigits = (enquiry.phone ?? '').replace(/\D/g, '');
  const waPhone = cleanPhoneDigits.length === 10
    ? `91${cleanPhoneDigits}`
    : cleanPhoneDigits.startsWith('00')
      ? cleanPhoneDigits.slice(2)
      : cleanPhoneDigits.length === 11 && cleanPhoneDigits.startsWith('0')
        ? `91${cleanPhoneDigits.slice(1)}`
        : cleanPhoneDigits;
  const sessionUser = getCurrentUser('admin');
  const enquiryOrgName = sessionUser?.libraryName?.trim() || sessionUser?.branchName?.trim() || 'Library';
  const whatsappMessage = `Hello ${enquiry.name}, greetings from ${enquiryOrgName}! We are following up regarding your enquiry.`;
  const whatsappUrl = waPhone.length >= 10 ? `https://wa.me/${waPhone}?text=${encodeURIComponent(whatsappMessage)}` : undefined;

  return (
    <div className="space-y-6">

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card p-5 shadow-card">
        <div className="flex items-center gap-3.5 min-w-0">
          <button type="button" data-testid="admin_enquiries-AdminEnquiriesEnquiryDetailPageView-control-001" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-surface-highlight text-text-secondary shadow-card motion-safe:transition-colors hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" onClick={() => router.push(ADMIN_MEMBERS_ENQUIRIES_ROUTES.ROOT)} title={t('VIEW_BACK_TO_PIPELINE')} aria-label={t('VIEW_BACK_TO_PIPELINE')}>
            <ArrowLeft size={18} strokeWidth={2} aria-hidden="true" />
          </button>
          <div className="min-w-0">
            <nav className="text-xs font-medium text-text-secondary" aria-label={t('BREADCRUMB_ARIA')}>
              {t('BREADCRUMB')} &rsaquo; <span className="text-text-primary">Enquiry Lead #{enquiry.id.slice(0, 6)}</span>
            </nav>
            <div className="flex flex-wrap items-center gap-2.5 mt-1">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary truncate">{enquiry.name}</h1>
              <span data-testid="admin_enquiries-AdminEnquiriesEnquiryDetailPageView-state-002" className={`inline-flex items-center rounded-full px-3 py-0.5 text-xs font-bold ${statusBadgeCls}`}>
                {statusLabel(enquiry.status)}
              </span>
              <span className="text-xs px-2.5 py-0.5 rounded-full border border-border-focus bg-primary-subtle text-primary-text font-semibold">
                Admin Supervisory Dossier
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(enquiry.status === 'Visited' || enquiry.status === 'Interested') && (
            <Link data-testid="admin_members_enquiries-detail_page-convert" href={ADMIN_MEMBERS_ENQUIRIES_ROUTES.CONVERT_TO_MEMBER(enquiry.name, enquiry.phone, enquiry.id, enquiry.branchId)} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border-focus bg-primary-subtle px-4 py-2.5 text-xs font-semibold text-primary-text shadow-card motion-safe:transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
              <UserPlus size={15} strokeWidth={2} aria-hidden="true" />
              {tOr('CONVERT_TO_MEMBER', 'Convert to Member')}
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
                  branchId: enquiry.branchId,
                });
              }
            }}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-success bg-success-bg px-4 py-2.5 text-xs font-semibold text-success-text shadow-card motion-safe:transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <MessageSquare size={15} strokeWidth={2} aria-hidden="true" />
            Quick WhatsApp
            <ExternalLink size={12} className="opacity-70" aria-hidden="true" />
          </a>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-2xl border border-border bg-card p-6 shadow-card">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 border-b border-border pb-5">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-border-focus bg-primary-subtle text-lg font-bold text-primary-text shadow-card">
                {getInitials(enquiry.name)}
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-lg font-bold text-text-primary">{enquiry.name}</h2>
                <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-text-secondary">
                  <span className="flex items-center gap-1 font-mono text-text-primary"><Phone size={13} className="text-text-secondary" aria-hidden="true" /> +91 {maskPhone(enquiry.phone)}</span>
                  <span>•</span>
                  <span className="flex items-center gap-1"><CalendarDays size={13} className="text-text-secondary" aria-hidden="true" /> Enquiry Date: {formatAdminEnquiriesDate(enquiry.enquiryDate || enquiry.addedDate, locale)}</span>
                </div>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-xl border border-border bg-surface-highlight p-4">
                <span className="text-xs font-medium uppercase tracking-wider text-text-secondary flex items-center gap-1.5"><Building2 size={14} className="text-success-text" aria-hidden="true" /> Allocated Branch</span>
                <p className="mt-1.5 text-sm font-semibold text-success-text">{enquiry.preferredBranch || '—'}</p>
                <p className="mt-0.5 text-xs text-text-secondary">Registered campus target</p>
              </div>
              <div className="rounded-xl border border-border bg-surface-highlight p-4">
                <span className="text-xs font-medium uppercase tracking-wider text-text-secondary flex items-center gap-1.5"><Clock size={14} className="text-info-text" aria-hidden="true" /> Preferred Shift</span>
                <p className="mt-1.5 text-sm font-semibold text-text-primary">{enquiry.shift || '—'}</p>
                <p className="mt-0.5 text-xs text-text-secondary">Candidate study schedule</p>
              </div>
              <div className="rounded-xl border border-border bg-surface-highlight p-4">
                <span className="text-xs font-medium uppercase tracking-wider text-text-secondary flex items-center gap-1.5"><Tag size={14} className="text-primary-text" aria-hidden="true" /> Lead Source</span>
                <p className="mt-1.5 text-sm font-semibold text-text-primary">{enquiry.source || '—'}</p>
                <p className="mt-0.5 text-xs text-text-secondary">Channel attribution</p>
              </div>
              <div className="rounded-xl border border-border bg-surface-highlight p-4">
                <span className="text-xs font-medium uppercase tracking-wider text-text-secondary flex items-center gap-1.5"><UserCheck size={14} className="text-warning-text" aria-hidden="true" /> Assigned Manager</span>
                <p className="mt-1.5 text-sm font-semibold text-warning-text">{enquiry.handledBy || t('UNASSIGNED')}</p>
                <p className="mt-0.5 text-xs text-text-secondary">Responsible branch staff</p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 border-t border-border pt-4 text-xs sm:grid-cols-3">
              <div className="rounded-xl border border-border bg-surface-highlight p-3 sm:col-span-3" data-testid="admin_enquiries-detail-notes">
                <span className="font-semibold uppercase tracking-wider text-text-secondary">{tOr('DETAIL_NOTES', 'Enquiry Notes')}</span>
                <p className="mt-1 whitespace-pre-wrap text-text-primary">{enquiry.notes?.trim() || '—'}</p>
              </div>
              <div className="rounded-xl border border-border bg-surface-highlight p-3 sm:col-span-2" data-testid="admin_enquiries-detail-lost-reason">
                <span className={`font-semibold uppercase tracking-wider ${enquiry.lostReason?.trim() ? 'text-danger-text' : 'text-text-secondary'}`}>{tOr('DETAIL_LOST_REASON', 'Lost Reason')}</span>
                <p className={`mt-1 ${enquiry.lostReason?.trim() ? 'text-danger-text' : 'text-text-secondary'}`}>{enquiry.lostReason?.trim() || '—'}</p>
              </div>
              <div className="rounded-xl border border-border bg-surface-highlight p-3" data-testid="admin_enquiries-detail-converted-member">
                <span className={`font-semibold uppercase tracking-wider ${enquiry.convertedMemberId?.trim() ? 'text-success-text' : 'text-text-secondary'}`}>{tOr('DETAIL_CONVERTED_MEMBER', 'Converted Member ID')}</span>
                <p className={`mt-1 break-all font-mono ${enquiry.convertedMemberId?.trim() ? 'text-success-text' : 'text-text-secondary'}`}>{enquiry.convertedMemberId?.trim() || '—'}</p>
              </div>
            </div>
          </div>

          <AdminMembersEnquiriesFollowUpTimeline followUps={enquiry.followUps} locale={locale} />
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border border-border bg-card p-6 shadow-card">
            <h3 className="text-sm font-bold uppercase tracking-wider text-text-primary flex items-center gap-2">
              <ShieldCheck size={16} className="text-primary-text" aria-hidden="true" />
              {tOr('DETAIL_SLA_GOVERNANCE', 'Manager SLA & Governance')}
            </h3>
            <p className="text-xs text-text-secondary mt-1">{tOr('DETAIL_SLA_SUBTITLE', 'Operational follow-ups and admissions are executed by Branch Managers.')}</p>

            <div className="mt-5 space-y-4">
              <AdminMembersEnquiriesStageControl
                currentStatus={currentStatus}
                statusBadgeCls={statusBadgeCls}
                isUpdatingStatus={model.isUpdatingStatus}
                statusLabel={statusLabel}
                onUpdateStatus={model.updateStatus}
              />

              <div className="rounded-xl border border-border bg-surface-highlight p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">{tOr('DETAIL_SLA_HEALTH', 'Follow-up SLA Health')}</span>
                  <button
                    type="button"
                    data-testid="admin_enquiries-AdminEnquiriesEnquiryDetailPageView-control-007"
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border-focus bg-primary-subtle px-3 py-1.5 text-xs font-semibold text-primary-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                    onClick={() => setShowFollowUpForm((v) => !v)}
                    aria-label={t('VIEW_EDIT_FOLLOWUP')}
                  >
                    <Pencil size={13} aria-hidden="true" />
                    <span>{showFollowUpForm ? tOr('DETAIL_CLOSE', 'Close') : tOr('DETAIL_ADD_FOLLOWUP', 'Add Follow-Up')}</span>
                  </button>
                </div>
                <div className="mt-1">
                  {enquiry.isOverdue ? (
                    <div className="flex items-start gap-2.5 p-3 rounded-lg border border-danger bg-danger-bg text-danger-text">
                      <AlertCircle size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
                      <div><p className="text-xs font-bold">{tOr('DETAIL_SLA_OVERDUE_TITLE', 'Overdue Follow-Up')}</p><p className="text-xs mt-0.5">{tOr('DETAIL_SLA_OVERDUE_DESC', 'Scheduled follow-up date has passed.')}</p></div>
                    </div>
                  ) : enquiry.isToday ? (
                    <div className="flex items-start gap-2.5 p-3 rounded-lg border border-warning bg-warning-bg text-warning-text">
                      <Clock size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
                      <div><p className="text-xs font-bold">{tOr('DETAIL_SLA_TODAY_TITLE', 'Due Today')}</p><p className="text-xs mt-0.5">{tOr('DETAIL_SLA_TODAY_DESC', 'Scheduled to contact this prospect today.')}</p></div>
                    </div>
                  ) : (
                    <div className="flex items-start gap-2.5 p-3 rounded-lg border border-success bg-success-bg text-success-text">
                      <CheckCircle2 size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
                      <div><p className="text-xs font-bold">{tOr('DETAIL_SLA_UPCOMING_TITLE', 'On Schedule')}</p><p className="text-xs mt-0.5">{tOr('DETAIL_SLA_UPCOMING_DESC', 'Follow-up scheduled in pipeline.')}</p></div>
                    </div>
                  )}
                </div>
                {showFollowUpForm && (
                  <form
                    className="space-y-2.5 border-t border-border pt-3"
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!followUpRemark.trim()) return;
                      try {
                        const rawByStaff = (enquiry.handledBy ?? '').trim();
                        const byStaff = rawByStaff && rawByStaff !== '—' && rawByStaff.length >= 2 ? rawByStaff : 'Admin';
                        await model.addFollowUp({
                          followUpDate,
                          remark: followUpRemark.trim(),
                          byStaff,
                        });
                        setFollowUpRemark('');
                        setShowFollowUpForm(false);
                      } catch {
                        // Error toast handled by mutation hook; keep form open for retry.
                      }
                    }}
                  >
                    <input id="admin-enq-followup-date" name="followUpDate" type="date" required value={followUpDate} onChange={(e) => setFollowUpDate(e.target.value)} className="w-full rounded-lg border border-border bg-input px-2.5 py-1.5 text-xs text-text-primary" aria-label={tOr('DETAIL_ADD_FOLLOWUP', 'Next follow-up date')} />
                    <textarea id="adm-members-enquiries-enquiry-detail-page-follow-up-remark" name="adm-members-enquiries-enquiry-detail-page-follow-up-remark" rows={2} minLength={3} maxLength={255} required aria-label={tOr('DETAIL_ADD_FOLLOWUP', 'Follow-up note')} placeholder={tOr('DETAIL_FOLLOWUP_PLACEHOLDER', 'Enter call / visit follow-up note (min 3 chars)...')} value={followUpRemark} onChange={(e) => setFollowUpRemark(e.target.value)} className="w-full rounded-lg border border-border bg-input px-2.5 py-1.5 text-xs text-text-primary placeholder:text-text-secondary" />
                    <button type="submit" disabled={model.isAddingFollowUp || followUpRemark.trim().length < 3} className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-on-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50">
                      {model.isAddingFollowUp && <Loader2 size={13} className="motion-safe:animate-spin" aria-hidden="true" />}
                      <span>{model.isAddingFollowUp ? tOr('DETAIL_STAGE_SAVING', 'Saving...') : tOr('DETAIL_SAVE_FOLLOWUP', 'Save Follow-Up Note')}</span>
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export type { AdminEnquiriesEnquiryDetailPageViewProps };
