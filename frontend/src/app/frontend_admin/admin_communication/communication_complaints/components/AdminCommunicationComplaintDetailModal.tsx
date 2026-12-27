'use client';

import { ADMIN_COMMUNICATION_COMPLAINT_STATUS } from '@/app/frontend_admin/admin_communication/communication_complaints/constants/admin_communication_complaints.constants';
import type { Complaint } from '@/app/frontend_admin/admin_communication/communication_complaints/types/AdminCommunicationComplaintsComponentTypes';
import { printComplaintsReport } from '@/app/frontend_admin/admin_communication/communication_complaints/utils/adminCommunicationComplaintsFiles';
import { resolveComplaintCategory, resolvePriority } from '@/app/frontend_admin/admin_communication/communication_complaints/utils/adminCommunicationComplaintsPresentation';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { displayValue } from '@/lib/display_value';
import { recordAdminManualWhatsappDispatch } from '@/lib/whatsapp-log';
import { Building2, Calendar, Check, CheckCircle2, Clock, Copy, Loader2, MapPin, MessageSquare, Printer, Share2, ShieldAlert, User, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';

export interface AdminCommunicationComplaintDetailModalProps {
  viewItem: Complaint | null;
  resolveItem: Complaint | null;
  resolveNote: string;
  isDemoMode: boolean;
  isMutating?: boolean;
  onCloseView: () => void;
  onCloseResolve: () => void;
  onChangeResolveNote: (note: string) => void;
  onConfirmResolve: () => void;
  statusBadge: (status: Complaint['status']) => ReactNode;
  formatComplaintDate: (date: string) => string;
}

export function AdminCommunicationComplaintDetailModal({
  viewItem,
  resolveItem,
  resolveNote,
  isMutating = false,
  onCloseView,
  onCloseResolve,
  onChangeResolveNote,
  onConfirmResolve,
  statusBadge,
  formatComplaintDate,
}: AdminCommunicationComplaintDetailModalProps) {
  const t = useTranslations('ADMIN_COMMUNICATION');
  const [copied, setCopied] = useState(false);
  const [noteTouched, setNoteTouched] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shortTicketId = (id: string) => (/^[0-9a-f]{8}-/i.test(id) ? id.slice(0, 8).toUpperCase() : id);

  useEffect(() => { setNoteTouched(false); }, [resolveItem?.id]);

  useEffect(() => () => { if (copyTimerRef.current) clearTimeout(copyTimerRef.current); }, []);

  const category = viewItem ? resolveComplaintCategory(viewItem) : null;
  const priority = viewItem ? resolvePriority(viewItem) : null;
  const CategoryIcon = category ? category.icon : MessageSquare;

  const handleCopyTicket = () => {
    if (!viewItem) return;
    const text = `Library Grievance Ticket #${shortTicketId(viewItem.id)}\nBranch: ${displayValue(viewItem.branchName)}\nStudent: ${viewItem.student}\nSubject: ${viewItem.title}\nStatus: ${viewItem.status}\nDetails: ${viewItem.description}`;
    const copy = navigator.clipboard?.writeText(text);
    if (copy) {
      void copy.then(() => {
        setCopied(true);
        if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
        copyTimerRef.current = setTimeout(() => { copyTimerRef.current = null; setCopied(false); }, 2000);
      }).catch(() => undefined);
    }
  };

  const handleShareWhatsApp = () => {
    const digits = (viewItem?.studentPhone ?? '').replace(/\D/g, '');
    if (!viewItem || !digits) return;
    const phoneParam = digits.length === 10 ? `91${digits}` : digits;
    const msg = `*Library Grievance Update - Ticket #${shortTicketId(viewItem.id)}*\nHello ${viewItem.student}, regarding your ticket: "${viewItem.title}".\nCurrent Status: ${viewItem.status}\nBranch: ${displayValue(viewItem.branchName)}\n${viewItem.resolvedNote ? `Resolution: ${viewItem.resolvedNote}` : 'Our facility engineering team is actively investigating.'}`;
    const popup = window.open(`https://api.whatsapp.com/send?phone=${encodeURIComponent(phoneParam)}&text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
    if (popup) popup.opener = null;
    recordAdminManualWhatsappDispatch({ recipientPhone: phoneParam, messageContent: msg, messageType: 'complaint', branchId: viewItem.branchId });
  };

  return (
    <>
      {viewItem && (
        <Dialog open onOpenChange={(nextOpen) => { if (!nextOpen) onCloseView(); }}>
          <DialogContent className="print-target relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-border bg-overlay p-6 text-text-primary shadow-dialog space-y-5">
            <div className="flex items-start justify-between border-b border-border pb-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span title={viewItem.id} className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-md border border-border-focus bg-primary-subtle text-primary-text">
                    {t('COMPLAINT_TICKET_PREFIX', { id: shortTicketId(viewItem.id) })}
                  </span>
                  {category && (
                    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold border ${category.badgeClass}`}>
                      <CategoryIcon size={12} className="shrink-0" aria-hidden="true" />
                      <span>{category.label}</span>
                    </span>
                  )}
                  {priority && (
                    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs border ${priority.badgeClass}`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${priority.dotClass}`} />
                      <span>{priority.label}</span>
                    </span>
                  )}
                  {viewItem.isEscalatedToHq && (
                    <span className="inline-flex items-center gap-1 rounded-md border border-danger bg-danger-bg px-2 py-0.5 text-xs font-bold text-danger-text">
                      <ShieldAlert size={12} className="shrink-0 text-danger-text" aria-hidden="true" />
                      {t('COMPLAINT_HQ_ESCALATED_BADGE')}
                    </span>
                  )}
                </div>
                <DialogTitle className="text-lg font-bold text-text-primary">{viewItem.title}</DialogTitle>
                <p className="text-xs text-text-secondary flex items-center gap-1.5">
                  <span>{t('COMPLAINT_LOGGED_BY')}</span>
                  <strong className="text-text-primary">{viewItem.student}</strong>
                  <span>{t('LABEL_ON')}</span>
                  <span className="font-mono">{formatComplaintDate(viewItem.date)}</span>
                </p>
              </div>
              <button
                type="button"
                aria-label={t('COMPLAINT_DIALOG_CLOSE_LABEL')}
                data-testid="admin_communication-page-control-007"
                onClick={onCloseView}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl p-2 text-text-secondary hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors"
              >
                <X size={18} strokeWidth={2} aria-hidden="true" />
              </button>
            </div>

            <DialogDescription className="sr-only">{t('COMPLAINT_DIALOG_DESCRIPTION')}</DialogDescription>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
              <div className="rounded-xl border border-border bg-card p-3 space-y-1">
                <span className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1">
                  <User size={12} className="text-primary-text" aria-hidden="true" />
                  {t('COMPLAINT_DETAIL_COMPLAINANT')}
                </span>
                <p className="text-xs font-bold text-text-primary truncate">{viewItem.student}</p>
                <p className="text-xs text-text-secondary font-mono">{viewItem.seatNumber ? t('COMPLAINT_SEAT_PREFIX', { seat: viewItem.seatNumber }) : t('COMPLAINT_ACTIVE_MEMBER')}</p>
              </div>
              <div className="min-w-0 rounded-xl border border-border bg-card p-3 space-y-1">
                <span className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1">
                  <Building2 size={12} className="text-success-text" aria-hidden="true" />
                  {t('COMPLAINT_DETAIL_BRANCH')}
                </span>
                <p className="min-w-0 break-words text-xs font-bold text-text-primary">{displayValue(viewItem.branchName)}</p>
                <p className="text-xs text-text-secondary flex items-center gap-0.5"><MapPin size={10} aria-hidden="true" /> {t('COMPLAINT_PHYSICAL_FACILITY')}</p>
              </div>
              <div className="rounded-xl border border-border bg-card p-3 space-y-1">
                <span className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1">
                  <Clock size={12} className="text-warning-text" aria-hidden="true" />
                  {t('COMPLAINT_DETAIL_CURRENT_STATUS')}
                </span>
                <div className="mt-0.5">{statusBadge(viewItem.status)}</div>
              </div>
              <div className="rounded-xl border border-border bg-card p-3 space-y-1">
                <span className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1">
                  <Calendar size={12} className="text-info-text" aria-hidden="true" />
                  {t('COMPLAINT_DETAIL_REGISTERED')}
                </span>
                <p className="text-xs font-mono font-bold text-text-primary">{formatComplaintDate(viewItem.date)}</p>
                <p className="text-xs text-text-secondary">{t('COMPLAINT_DESK_PORTAL')}</p>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-surface-highlight p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
                  <MessageSquare size={13} className="text-primary-text" aria-hidden="true" />
                  {t('COMPLAINT_DETAILED_STATEMENT')}
                </span>
                <button
                  type="button"
                  onClick={handleCopyTicket}
                  className="inline-flex min-h-11 items-center gap-1 px-2.5 py-1 rounded text-xs font-medium text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors"
                >
                  {copied ? <Check size={12} className="text-success-text" aria-hidden="true" /> : <Copy size={12} aria-hidden="true" />}
                  <span>{copied ? t('COMPLAINT_COPIED') : t('COMPLAINT_COPY_TEXT')}</span>
                </button>
              </div>
              <p className="text-xs text-text-primary leading-relaxed whitespace-pre-wrap rounded-lg bg-card p-3 border border-border">
                {viewItem.description}
              </p>
            </div>

            {viewItem.status === ADMIN_COMMUNICATION_COMPLAINT_STATUS.RESOLVED && viewItem.resolvedNote ? (
              <div className="rounded-xl border border-success bg-success-bg p-4 space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-success-text">
                    <CheckCircle2 size={15} aria-hidden="true" />
                    <span>{t('COMPLAINT_RESOLUTION_SUMMARY_TITLE')}</span>
                  </div>
                  {viewItem.resolvedDate && viewItem.resolvedDate !== '—' && (
                    <span className="text-xs font-mono text-success-text">{t('COMPLAINT_RESOLVED_PREFIX', { date: formatComplaintDate(viewItem.resolvedDate) })}</span>
                  )}
                </div>
                <p className="text-xs text-text-primary leading-relaxed whitespace-pre-wrap bg-card p-2.5 rounded-lg border border-success">
                  {viewItem.resolvedNote}
                </p>
                <p className="text-xs text-text-secondary font-mono">
                  {t('COMPLAINT_CLOSED_BY_PREFIX')} <span className="text-text-primary font-semibold">{/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(viewItem.resolvedBy) ? t('COMPLAINT_STAFF_MEMBER') : displayValue(viewItem.resolvedBy)}</span>
                </p>
              </div>
            ) : (
              <div className="rounded-xl border border-warning bg-warning-bg p-3.5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock size={16} className="text-warning-text shrink-0" aria-hidden="true" />
                  <span className="text-xs font-medium text-warning-text">{t('COMPLAINT_UNRESOLVED_NOTICE')}</span>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!viewItem.studentPhone?.replace(/\D/g, '')}
                  onClick={handleShareWhatsApp}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-success bg-success-bg px-3 py-1.5 text-xs font-semibold text-success-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-40 disabled:cursor-not-allowed motion-safe:transition-opacity shadow-card"
                >
                  <Share2 size={13} aria-hidden="true" />
                  <span>{t('COMPLAINT_NOTIFY_WHATSAPP')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => printComplaintsReport([viewItem], viewItem.branchName ?? t('ALL_BRANCHES_LABEL'))}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors shadow-card"
                >
                  <Printer size={13} aria-hidden="true" />
                  <span>{t('COMPLAINT_PRINT_SLIP')}</span>
                </button>
              </div>
              <button
                type="button"
                onClick={onCloseView}
                className="min-h-11 rounded-lg border border-border bg-card px-4 py-2 text-xs font-semibold text-text-secondary hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors"
              >
                {t('COMPLAINT_CLOSE_DOSSIER')}
              </button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {resolveItem && (
        <Dialog open onOpenChange={(nextOpen) => { if (!nextOpen) onCloseResolve(); }}>
          <DialogContent className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-overlay p-6 text-text-primary shadow-dialog space-y-4">
            <div className="flex items-start justify-between border-b border-border pb-3">
              <div>
                <DialogTitle className="text-lg font-bold text-text-primary flex items-center gap-2">
                  <CheckCircle2 size={18} className="text-success-text" aria-hidden="true" />
                  {t('COMPLAINT_RESOLVE_DIALOG_TITLE')}
                </DialogTitle>
                <p className="text-xs text-text-secondary mt-0.5">
                  {t('COMPLAINT_RESOLVE_CONFIRM_PREFIX')} <strong className="text-text-primary">{resolveItem.title}</strong>
                </p>
              </div>
              <button
                type="button"
                aria-label={t('COMPLAINT_RESOLVE_CLOSE_ARIA')}
                onClick={onCloseResolve}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl p-2 text-text-secondary hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <DialogDescription className="sr-only">{t('COMPLAINT_RESOLVE_SR_DESC')}</DialogDescription>
            <div>
              <label htmlFor="resolve-complaint-note" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary mb-1.5">{t('COMPLAINT_RESOLVE_NOTES_LABEL')}</label>
              <textarea id="resolve-complaint-note" maxLength={1000} value={resolveNote} onBlur={() => setNoteTouched(true)} onChange={(e) => { setNoteTouched(true); onChangeResolveNote(e.target.value); }} aria-invalid={noteTouched && !resolveNote.trim()} aria-describedby={noteTouched && !resolveNote.trim() ? 'resolve-complaint-note-error' : undefined} placeholder={t('COMPLAINT_RESOLVE_NOTES_PLACEHOLDER')} rows={3} className="w-full rounded-xl border border-border bg-input px-3.5 py-2.5 text-xs text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" />
              {noteTouched && !resolveNote.trim() && <p id="resolve-complaint-note-error" role="alert" className="mt-1.5 text-xs text-danger-text">{t('COMPLAINT_RESOLVE_NOTES_REQUIRED')}</p>}
            </div>
            <div className="flex items-center justify-end gap-2.5 border-t border-border pt-3">
              <button type="button" onClick={onCloseResolve} className="min-h-11 rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-text-secondary hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">{t('BUTTON_CANCEL')}</button>
              <button type="button" onClick={onConfirmResolve} disabled={isMutating || !resolveNote.trim()} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-success px-4 py-2 text-xs font-semibold text-on-success hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-opacity disabled:opacity-40">
                {isMutating ? <Loader2 size={14} className="motion-safe:animate-spin" aria-hidden="true" /> : <CheckCircle2 size={14} aria-hidden="true" />}
                {isMutating ? t('COMPLAINT_SAVING') : t('COMPLAINT_CONFIRM_RESOLVED')}
              </button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}

export default AdminCommunicationComplaintDetailModal;
