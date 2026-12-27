'use client';
// RESPONSIBILITY: Accessible WhatsApp delivery log detail dialog with masked phone, scroll lock, and safe copy.

import { useManagerWhatsappLogsDialogFocus } from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/hooks/ManagerCommunicationWhatsappLogsDialogFocus';
import type { ManagerCommunicationWhatsappLogsWhatsappLogDetailsDialogProps } from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/types/ManagerCommunicationWhatsappLogsComponentTypes';
import { maskManagerWhatsappLogsPhone } from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/utils/ManagerCommunicationWhatsappLogsUtilities';
import { displayValue } from '@/lib/display_value';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { AlertCircle, Check, CheckCheck, Clock, Copy, Printer, Smartphone, X } from 'lucide-react';
import { useLocale } from 'next-intl';
import { useRef } from 'react';
import { toast } from '@/lib/toast';

function formatLogTimestamp(raw: string, locale: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '—';
  const parsed = new Date(trimmed.replace(/^(\d{4}-\d{2}-\d{2})\s+/, '$1T'));
  if (Number.isNaN(parsed.getTime())) return trimmed;
  const safeLocale = locale.toLowerCase().startsWith('hi') ? 'hi-IN' : 'en-US';
  return new Intl.DateTimeFormat(safeLocale, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(parsed);
}

export function ManagerCommunicationWhatsappLogsWhatsappLogDetailsDialog({
  log,
  typeLabel,
  statusLabel,
  typeClassName,
  statusClassName,
  onClose,
  labels,
}: ManagerCommunicationWhatsappLogsWhatsappLogDetailsDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const locale = useLocale();
  const open = Boolean(log);
  useModalScrollLock(open);
  useManagerWhatsappLogsDialogFocus(dialogRef, onClose, open);
  if (!log) return null;
  const formattedTime = formatLogTimestamp(log.dateTime, locale);

  const handleCopy = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(log.message);
        toast.success(labels.copiedToast, { id: 'manager-wa-logs-copy-msg' });
      } else {
        throw new Error('CLIPBOARD_UNAVAILABLE');
      }
    } catch {
      toast.error(labels.copyFailedToast, { id: 'manager-wa-logs-copy-err' });
    }
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-overlay p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-dialog space-y-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="manager-wa-log-title"
      >
        <div className="flex items-center justify-between pb-3.5 border-b border-border gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-success-bg text-success-text flex items-center justify-center border border-success shrink-0">
              <Smartphone size={18} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 id="manager-wa-log-title" className="text-base font-bold text-text-primary truncate">
                {labels.messageDetails}
              </h2>
              <p className="text-xs text-text-secondary mt-0.5 truncate">{labels.logRecordId}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg hover:bg-surface-hover text-text-secondary hover:text-text-primary motion-safe:transition-colors cursor-pointer shrink-0"
            aria-label={labels.close}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${typeClassName}`}>
            {typeLabel}
          </span>
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${statusClassName}`}>
            {statusLabel}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-surface border border-border">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary block">
              {labels.student}
            </span>
            <p className="text-xs sm:text-sm font-bold text-text-primary mt-0.5 truncate">
              {displayValue(log.student)}
            </p>
          </div>
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary block">
              {labels.to}
            </span>
            <p className="text-xs sm:text-sm font-mono font-medium text-text-primary mt-0.5">
              {maskManagerWhatsappLogsPhone(log.phone)}
            </p>
          </div>
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary block">
              {labels.sentAt}
            </span>
            <p className="text-xs font-medium text-text-secondary mt-0.5">{formattedTime}</p>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-text-primary uppercase tracking-wider block">
              {labels.messageContent}
            </span>
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex min-h-11 items-center gap-1 px-2 text-xs font-semibold text-text-secondary hover:text-text-primary motion-safe:transition-colors cursor-pointer"
              title={labels.copyTitle}
            >
              <Copy size={13} aria-hidden="true" />
              <span>{labels.copy}</span>
            </button>
          </div>
          <div className="rounded-xl border border-border bg-surface p-3.5 sm:p-4">
            <div className="max-w-md ml-auto bg-success-bg border-success text-text-primary p-3.5 rounded-2xl space-y-1.5 border">
              <p className="text-xs sm:text-sm whitespace-pre-wrap break-words leading-relaxed select-text font-normal">
                {displayValue(log.message)}
              </p>
              <div className="flex items-center justify-end gap-1 text-xs text-text-secondary pt-0.5">
                <span>{formattedTime}</span>
                {log.status === 'Read' || log.status === 'Delivered' ? (
                  <CheckCheck size={14} className="text-info-text" aria-hidden="true" />
                ) : log.status === 'Sent' ? (
                  <Check size={14} className="text-text-secondary" aria-hidden="true" />
                ) : (
                  <Clock size={12} className="text-warning-text" aria-hidden="true" />
                )}
              </div>
            </div>
          </div>
        </div>

        {log.error && (
          <div className="p-3 rounded-xl bg-danger-bg border border-danger flex items-start gap-2.5 text-xs text-danger-text">
            <AlertCircle size={15} className="shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <span className="font-bold">{labels.error}:</span> {log.error}
            </div>
          </div>
        )}

        <div className="pt-3 border-t border-border flex flex-col-reverse sm:flex-row items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-card text-xs sm:text-sm font-semibold text-text-primary hover:bg-surface-hover hover:border-border-focus motion-safe:transition-colors cursor-pointer w-full sm:w-auto"
            title={labels.printTitle}
          >
            <Printer size={14} className="text-text-secondary" aria-hidden="true" />
            <span>{labels.printMessage}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-11 items-center justify-center px-5 py-2 rounded-xl border border-primary bg-primary text-xs sm:text-sm font-semibold text-on-primary hover:opacity-95 motion-safe:transition-opacity cursor-pointer w-full sm:w-auto"
          >
            {labels.close}
          </button>
        </div>
      </div>
    </div>
  );
}
