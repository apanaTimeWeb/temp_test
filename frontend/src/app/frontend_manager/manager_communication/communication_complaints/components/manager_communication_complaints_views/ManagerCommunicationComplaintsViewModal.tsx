'use client';
// RESPONSIBILITY: Accessible complaint detail modal with masked phone, copy, print, resolve trigger, and safe WhatsApp dispatch.

import { fetchManagerComplaintContact } from '@/app/frontend_manager/manager_communication/communication_complaints/api/manager_communication_complaints.api';
import type {
  ManagerCommunicationComplaintsComplaint,
  ManagerCommunicationComplaintsComplaintStatus,
} from '@/app/frontend_manager/manager_communication/communication_complaints/types/ManagerCommunicationComplaintsTypes';
import {
  buildSafeComplaintWhatsAppUrl,
  maskComplaintPhone,
} from '@/app/frontend_manager/manager_communication/communication_complaints/utils/ManagerCommunicationComplaintsHelpers';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { recordManualWhatsappDispatch } from '@/lib/whatsapp-log';
import { Armchair, ArrowUpRight, Calendar, CheckCircle2, Copy, MessageSquare, Printer, RotateCcw, User, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type React from 'react';
import { toast } from '@/lib/toast';

interface ManagerCommunicationComplaintsViewModalProps {
  viewItem: ManagerCommunicationComplaintsComplaint;
  dialogRef: React.Ref<HTMLDivElement>;
  locale: string;
  onClose: () => void;
  formatKnownIsoCalendarDate: (value: string, locale: string) => string;
  statusBadge: (status: ManagerCommunicationComplaintsComplaintStatus) => React.ReactNode;
  onResolveClick?: (complaint: ManagerCommunicationComplaintsComplaint) => void;
  onStatusChange?: (id: string, newStatus: ManagerCommunicationComplaintsComplaintStatus) => void;
  onEscalateHq?: (complaint: ManagerCommunicationComplaintsComplaint) => void;
}

export function ManagerCommunicationComplaintsViewModal({
  viewItem,
  dialogRef,
  locale,
  onClose,
  formatKnownIsoCalendarDate,
  statusBadge,
  onResolveClick,
  onStatusChange,
  onEscalateHq,
}: ManagerCommunicationComplaintsViewModalProps) {
  const tUi = useTranslations('manager.manager_complaints.ui');
  useModalScrollLock(true);

  const locationTag = viewItem.seatTag || tUi('general_area');
  const studentName = viewItem.student || tUi('anonymous');
  const maskedPhone = maskComplaintPhone(viewItem.phone);

  const handleWhatsAppStudent = async () => {
    const rawPhone = await fetchManagerComplaintContact(viewItem.id);
    const text = tUi('whatsapp_status_message', {
      name: studentName,
      id: viewItem.id,
      title: viewItem.title,
      location: locationTag,
      status: viewItem.status,
      note: viewItem.resolvedNote ? `\n${tUi('resolution')} ${viewItem.resolvedNote}` : '',
    });
    const url = buildSafeComplaintWhatsAppUrl(rawPhone, text);
    if (!url) {
      toast.error(tUi('toast_no_phone'), { id: 'manager-complaints-view-no-phone' });
      return;
    }
    const popup = window.open(url, '_blank', 'noopener,noreferrer');
    if (popup) popup.opener = null;
    if (rawPhone) {
      recordManualWhatsappDispatch({
        recipientPhone: rawPhone,
        messageContent: text,
        messageType: 'complaint',
        status: 'SENT',
      });
    }
    toast.success(tUi('toast_wa_opened', { name: studentName, phone: maskedPhone || '—' }), {
      id: 'manager-complaints-view-wa-opened',
    });
  };

  const handleCopyDetails = async () => {
    const payload = `${tUi('ticket_number', { id: viewItem.id })}\n${tUi('title')}: ${viewItem.title}\n${tUi('view_seat_location')}: ${locationTag}\n${tUi('student')}: ${studentName}\n${tUi('status')}: ${viewItem.status}\n${tUi('date')}: ${viewItem.date}\n${tUi('description')}: ${viewItem.description}`;
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
      toast.error(tUi('toast_copy_failed'), { id: 'manager-complaints-view-copy-error' });
      return;
    }
    try {
      await navigator.clipboard.writeText(payload);
      toast.success(tUi('toast_summary_copied'), { id: 'manager-complaints-view-copy-success' });
    } catch {
      toast.error(tUi('toast_copy_failed'), { id: 'manager-complaints-view-copy-error' });
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="complaint-view-title"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-dialog space-y-4"
      >
        <div className="flex items-start justify-between pb-3 border-b border-border gap-2">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-primary-subtle text-text-primary border border-border font-mono">
                {tUi('ticket_number', { id: viewItem.id })}
              </span>
              {statusBadge(viewItem.status)}
              {viewItem.isEscalatedToHq && (
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-info-bg text-info-text border border-info">
                  {tUi('escalated_hq_badge')}
                </span>
              )}
              {viewItem.priority === 'Urgent' && (
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-danger-bg text-danger-text border border-danger">
                  {tUi('priority_urgent_badge')}
                </span>
              )}
            </div>
            <h3 id="complaint-view-title" className="text-lg font-bold text-text-primary break-words">
              {viewItem.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer shrink-0"
            aria-label={tUi('close_complaint')}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-3.5 text-xs sm:text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 p-3.5 rounded-xl bg-surface border border-border">
            <div className="flex items-center gap-2 min-w-0">
              <User size={14} className="text-text-secondary shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <span className="text-xs text-text-secondary font-semibold block">{tUi('student')}</span>
                <p className="font-bold text-text-primary truncate text-xs">{studentName}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 min-w-0">
              <Armchair size={14} className="text-warning-text shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <span className="text-xs text-warning-text font-semibold block">{tUi('view_seat_location')}</span>
                <p className="font-mono font-bold text-warning-text truncate text-xs">{locationTag}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 min-w-0">
              <Calendar size={14} className="text-text-secondary shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <span className="text-xs text-text-secondary font-semibold block">{tUi('view_date_lodged')}</span>
                <p className="font-mono text-text-secondary text-xs truncate">
                  {formatKnownIsoCalendarDate(viewItem.date, locale)}
                </p>
              </div>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-surface border border-border space-y-1.5">
            <span className="text-xs font-semibold text-text-secondary">{tUi('view_description_label')}</span>
            <p className="text-xs sm:text-sm text-text-primary leading-relaxed bg-card p-3 rounded-lg border border-border whitespace-pre-wrap">
              {viewItem.description}
            </p>
          </div>

          {viewItem.resolvedNote && (
            <div className="p-3.5 rounded-xl bg-success-bg border border-success space-y-1">
              <div className="flex items-center gap-1.5 text-success-text font-bold text-xs">
                <CheckCircle2 size={13} aria-hidden="true" />
                <span>{tUi('resolution')}</span>
              </div>
              <p className="text-xs text-success-text leading-relaxed">{viewItem.resolvedNote}</p>
              {viewItem.resolvedBy && (
                <span className="text-xs text-success-text block mt-1">
                  {tUi('view_resolved_by_meta', {
                    by: viewItem.resolvedBy,
                    date: viewItem.resolvedDate ? formatKnownIsoCalendarDate(viewItem.resolvedDate, locale) : '—',
                  })}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-border">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleCopyDetails()}
              className="inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold px-3 rounded-xl border border-border bg-card hover:bg-surface-hover text-text-secondary hover:text-text-primary cursor-pointer"
            >
              <Copy size={13} aria-hidden="true" />
              <span>{tUi('copy_btn')}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold px-3 rounded-xl border border-border bg-card hover:bg-surface-hover text-text-secondary hover:text-text-primary cursor-pointer"
            >
              <Printer size={13} aria-hidden="true" />
              <span>{tUi('print_slip')}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {viewItem.status !== 'Resolved' && onResolveClick && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onResolveClick(viewItem);
                }}
                className="inline-flex min-h-11 items-center gap-1.5 px-3 rounded-xl text-xs font-bold bg-warning-bg text-warning-text border border-warning cursor-pointer"
              >
                <CheckCircle2 size={13} aria-hidden="true" />
                <span>{tUi('resolve_ticket')}</span>
              </button>
            )}
            {viewItem.status !== 'Resolved' && !viewItem.isEscalatedToHq && onEscalateHq && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEscalateHq(viewItem);
                }}
                className="inline-flex min-h-11 items-center gap-1.5 px-3 rounded-xl text-xs font-bold bg-info-bg text-info-text border border-info cursor-pointer"
                aria-label={tUi('aria_escalate_hq', { id: viewItem.id.slice(0, 8).toUpperCase() })}
              >
                <ArrowUpRight size={13} aria-hidden="true" />
                <span>{tUi('action_escalate_hq')}</span>
              </button>
            )}
            {viewItem.status === 'Resolved' && !viewItem.isEscalatedToHq && onStatusChange && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onStatusChange(viewItem.id, 'Open');
                }}
                className="inline-flex min-h-11 items-center gap-1.5 px-3 rounded-xl text-xs font-bold bg-warning-bg text-warning-text border border-warning cursor-pointer"
                aria-label={tUi('aria_reopen', { id: viewItem.id.slice(0, 8).toUpperCase() })}
              >
                <RotateCcw size={13} aria-hidden="true" />
                <span>{tUi('action_reopen')}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleWhatsAppStudent()}
              className="inline-flex min-h-11 items-center gap-1.5 px-3.5 rounded-xl text-xs font-semibold bg-success text-on-primary cursor-pointer"
              title={tUi('action_whatsapp_student')}
            >
              <MessageSquare size={13} aria-hidden="true" />
              <span>{tUi('action_whatsapp_student')}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 px-3 rounded-xl border border-border text-xs font-semibold text-text-secondary hover:text-text-primary cursor-pointer"
            >
              {tUi('close')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
