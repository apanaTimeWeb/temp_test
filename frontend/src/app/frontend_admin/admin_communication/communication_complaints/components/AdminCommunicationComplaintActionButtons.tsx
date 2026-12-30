'use client';

import { ADMIN_COMMUNICATION_COMPLAINT_STATUS } from '@/app/frontend_admin/admin_communication/communication_complaints/constants/admin_communication_complaints.constants';
import type { Complaint } from '@/app/frontend_admin/admin_communication/communication_complaints/types/AdminCommunicationComplaintsComponentTypes';
import { getCurrentUser } from '@/lib/auth';
import { recordAdminManualWhatsappDispatch } from '@/lib/whatsapp-log';
import { CheckCircle2, Clock, Eye, MessageCircle, RotateCcw, ShieldAlert } from 'lucide-react';

function formatComplaintRef(id: string): string {
  return /^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(id) ? `CMP-${id.slice(0, 8).toUpperCase()}` : id;
}

function buildComplaintWhatsappMessage(c: Complaint): string {
  const ref = formatComplaintRef(c.id);
  const user = getCurrentUser('admin');
  const org = user?.libraryName?.trim() || user?.branchName?.trim() || 'Library Administration';
  return c.status === ADMIN_COMMUNICATION_COMPLAINT_STATUS.RESOLVED
    ? `Hello ${c.student}, your ${org} grievance (${ref}: "${c.title}") has been marked RESOLVED by ${c.resolvedBy || org}. Note: ${c.resolvedNote || 'Issue has been addressed'}.`
    : `Hello ${c.student}, regarding your ${org} grievance (${ref}: "${c.title}"): our team is actively addressing this issue.`;
}

function buildComplaintWhatsappHref(c: Complaint): string {
  const cleanDigits = (c.studentPhone ?? '').replace(/\D/g, '');
  const phone = cleanDigits.length === 10 ? `91${cleanDigits}` : cleanDigits;
  const waMsg = buildComplaintWhatsappMessage(c);
  return phone ? `https://wa.me/${phone}?text=${encodeURIComponent(waMsg)}` : `https://wa.me/?text=${encodeURIComponent(waMsg)}`;
}

export interface AdminCommunicationComplaintActionButtonsProps {
  complaint: Complaint;
  isMutating?: boolean;
  onView: (item: Complaint) => void;
  onMarkInProgress: (id: string) => void;
  onResolve: (item: Complaint) => void;
  onReopen?: (complaint: Complaint) => void;
  onEscalate?: (complaint: Complaint) => void;
  t: (key: string, vars?: Record<string, string>) => string;
  includeWhatsApp?: boolean;
  isMobile?: boolean;
}

export function AdminCommunicationComplaintActionButtons({
  complaint,
  isMutating = false,
  onView,
  onMarkInProgress,
  onResolve,
  onReopen,
  onEscalate,
  t,
  includeWhatsApp,
  isMobile = false,
}: AdminCommunicationComplaintActionButtonsProps) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-1.5">
      {includeWhatsApp && complaint.studentPhone && (
        <a
          href={buildComplaintWhatsappHref(complaint)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => {
            if (complaint.studentPhone) {
              recordAdminManualWhatsappDispatch({
                recipientPhone: complaint.studentPhone,
                messageContent: buildComplaintWhatsappMessage(complaint),
                messageType: 'complaint',
                branchId: complaint.branchId,
              });
            }
          }}
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-success bg-success-bg text-success-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-opacity shadow-card"
          title={t('COMPLAINT_WHATSAPP_TITLE', { student: complaint.student, phone: complaint.studentPhone })}
          aria-label={t('COMPLAINT_WHATSAPP_ARIA', { student: complaint.student })}
        >
          <MessageCircle size={16} aria-hidden="true" />
        </a>
      )}
      <button
        type="button"
        data-testid={!isMobile && includeWhatsApp ? `admin_communication-page-control-010-${complaint.id}` : undefined}
        onClick={() => onView(complaint)}
        className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-text-primary hover:border-border-focus hover:bg-primary-subtle hover:text-primary-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors shadow-card"
        title={t('VIEW_DETAILS')}
      >
        <Eye size={14} className="text-primary-text" aria-hidden="true" />
        <span>{t('BUTTON_VIEW')}</span>
      </button>
      {complaint.status === ADMIN_COMMUNICATION_COMPLAINT_STATUS.OPEN && (
        <button
          type="button"
          disabled={isMutating}
          onClick={() => onMarkInProgress(complaint.id)}
          aria-label={t('COMPLAINT_MARK_IN_PROGRESS_ARIA', { title: complaint.title })}
          title={t('COMPLAINT_STATUS_IN_PROGRESS')}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-warning bg-warning-bg px-3 text-xs font-semibold text-warning-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-50 motion-safe:transition-opacity shadow-card"
        >
          <Clock size={14} aria-hidden="true" />
          <span>{t('COMPLAINT_STATUS_IN_PROGRESS')}</span>
        </button>
      )}
      {complaint.status !== ADMIN_COMMUNICATION_COMPLAINT_STATUS.RESOLVED && (
        <button
          type="button"
          disabled={isMutating}
          onClick={() => onResolve(complaint)}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-success bg-success-bg px-3 text-xs font-semibold text-success-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-50 motion-safe:transition-opacity shadow-card"
          title={t('BUTTON_MARK_RESOLVED')}
        >
          <CheckCircle2 size={14} aria-hidden="true" />
          <span>{t('BUTTON_RESOLVE')}</span>
        </button>
      )}
      {complaint.status !== ADMIN_COMMUNICATION_COMPLAINT_STATUS.RESOLVED && !complaint.isEscalatedToHq && onEscalate && (
        <button
          type="button"
          disabled={isMutating}
          data-testid={`admin_communication-complaint-escalate-${complaint.id}`}
          aria-label={t('COMPLAINT_ESCALATE_ARIA', { title: complaint.title })}
          title={t('BUTTON_ESCALATE_HQ')}
          onClick={() => onEscalate(complaint)}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-danger bg-danger-bg px-3 text-xs font-semibold text-danger-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-50 motion-safe:transition-opacity shadow-card"
        >
          <ShieldAlert size={14} aria-hidden="true" />
          <span>{t('BUTTON_ESCALATE_HQ')}</span>
        </button>
      )}
      {complaint.status === ADMIN_COMMUNICATION_COMPLAINT_STATUS.RESOLVED && onReopen && (
        <button
          type="button"
          disabled={isMutating}
          data-testid={`admin_communication-complaint-reopen-${complaint.id}`}
          aria-label={t('COMPLAINT_REOPEN_ARIA', { title: complaint.title })}
          title={t('BUTTON_REOPEN')}
          onClick={() => onReopen(complaint)}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-warning bg-warning-bg px-3 text-xs font-semibold text-warning-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-50 motion-safe:transition-opacity shadow-card"
        >
          <RotateCcw size={14} aria-hidden="true" />
          <span>{t('BUTTON_REOPEN')}</span>
        </button>
      )}
    </div>
  );
}
