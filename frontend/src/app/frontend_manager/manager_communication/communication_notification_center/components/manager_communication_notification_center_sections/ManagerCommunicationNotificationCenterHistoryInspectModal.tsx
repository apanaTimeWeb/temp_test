'use client';
// RESPONSIBILITY: Accessible modal displaying verified notification log details with safe copy, print, and resend.

import { useManagerNotificationCenterDialogFocus } from '@/app/frontend_manager/manager_communication/communication_notification_center/hooks/useManagerCommunicationNotificationCenterDialogFocus';
import type { ManagerCommunicationNotificationCenterNotificationHistoryRow } from '@/app/frontend_manager/manager_communication/communication_notification_center/types/ManagerCommunicationNotificationCenterComponentTypes';
import { displayValue } from '@/lib/display_value';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { Copy, Mail, MessageSquare, Printer, Send, Smartphone, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRef } from 'react';
import { toast } from '@/lib/toast';

interface ManagerCommunicationNotificationCenterHistoryInspectModalProps {
  row: ManagerCommunicationNotificationCenterNotificationHistoryRow;
  onClose: () => void;
  onResend: (row: ManagerCommunicationNotificationCenterNotificationHistoryRow) => void;
}

export function ManagerCommunicationNotificationCenterHistoryInspectModal({
  row,
  onClose,
  onResend,
}: ManagerCommunicationNotificationCenterHistoryInspectModalProps) {
  const tUi = useTranslations('manager.manager_notification_center.ui');
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useModalScrollLock(true);
  useManagerNotificationCenterDialogFocus(dialogRef, onClose, true);

  const handleCopy = async () => {
    const text = [
      `${tUi('recipient')}: ${row.recipient}`,
      `${tUi('message_type')}: ${row.type}`,
      `${tUi('channel')}: ${row.channel}`,
      `${tUi('date')}: ${row.date}`,
      `${tUi('status')}: ${row.status}`,
      row.message ? `${tUi('message')}: ${row.message}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        throw new Error('CLIPBOARD_UNAVAILABLE');
      }
      toast.success(tUi('toast_summary_copied'), { id: 'manager-notif-history-copy' });
    } catch {
      toast.error(tUi('toast_copy_failed'), { id: 'manager-notif-history-copy-error' });
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="notif-history-inspect-title"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-dialog space-y-5"
      >
        <div className="flex items-start justify-between pb-3 border-b border-border gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-surface text-text-primary border border-border">
                {tUi('dispatch_log_id', { id: row.id })}
              </span>
              <span
                className={`text-xs font-bold px-2 py-0.5 rounded-full border ${
                  row.status === 'Delivered'
                    ? 'bg-success-bg text-success-text border-success'
                    : row.status === 'Queued'
                      ? 'bg-warning-bg text-warning-text border-warning'
                      : row.status === 'Not Configured'
                        ? 'bg-surface text-text-secondary border-border'
                        : 'bg-danger-bg text-danger-text border-danger'
                }`}
              >
                {row.status === 'Delivered'
                  ? tUi('delivered')
                  : row.status === 'Queued'
                    ? tUi('status_queued')
                    : row.status === 'Not Configured'
                      ? tUi('status_not_configured')
                      : tUi('failed')}
              </span>
            </div>
            <h3 id="notif-history-inspect-title" className="text-lg font-bold text-text-primary">
              {tUi('inspect_modal_title')}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer motion-safe:transition-colors shrink-0"
            aria-label={tUi('close')}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-3.5 text-xs sm:text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-surface border border-border">
            <div>
              <span className="text-xs text-text-secondary font-semibold">{tUi('recipient')}</span>
              <p className="font-bold text-text-primary mt-0.5">{displayValue(row.recipient)}</p>
            </div>
            <div>
              <span className="text-xs text-text-secondary font-semibold">{tUi('channel')}</span>
              <p className="font-bold text-text-primary mt-0.5 flex items-center gap-1.5">
                {row.channel === 'WhatsApp' && <Smartphone size={13} className="text-success-text" aria-hidden="true" />}
                {row.channel === 'SMS' && <MessageSquare size={13} className="text-warning-text" aria-hidden="true" />}
                {row.channel === 'Email' && <Mail size={13} className="text-info-text" aria-hidden="true" />}
                <span>{row.channel}</span>
              </p>
            </div>
            <div>
              <span className="text-xs text-text-secondary font-semibold">{tUi('message_type')}</span>
              <p className="font-medium text-text-secondary mt-0.5">{displayValue(row.type)}</p>
            </div>
            <div>
              <span className="text-xs text-text-secondary font-semibold">{tUi('date_time')}</span>
              <p className="font-mono text-text-secondary mt-0.5">{displayValue(row.date)}</p>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-surface border border-border space-y-1.5">
            <span className="text-xs font-semibold text-text-secondary">{tUi('dispatched_message_body')}</span>
            <p className="text-xs sm:text-sm text-text-primary leading-relaxed bg-card p-3 rounded-lg border border-border font-mono whitespace-pre-wrap break-words">
              {displayValue(row.message)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-border">
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => void handleCopy()} className="inline-flex items-center justify-center gap-2 min-h-11 px-3.5 py-2 rounded-xl font-semibold text-text-primary bg-card border border-border hover:bg-surface-hover hover:border-border-focus cursor-pointer text-xs">
              <Copy size={13} aria-hidden="true" />
              <span>{tUi('copy_btn')}</span>
            </button>
            <button type="button" onClick={() => window.print()} className="inline-flex items-center justify-center gap-2 min-h-11 px-3.5 py-2 rounded-xl font-semibold text-text-primary bg-card border border-border hover:bg-surface-hover hover:border-border-focus cursor-pointer text-xs">
              <Printer size={13} aria-hidden="true" />
              <span>{tUi('print_slip_btn')}</span>
            </button>
          </div>

          <button type="button" onClick={() => onResend(row)} className="inline-flex items-center justify-center gap-2 min-h-11 py-2.5 rounded-xl font-semibold text-on-primary bg-primary border border-primary hover:opacity-90 cursor-pointer text-xs px-4">
            <Send size={13} aria-hidden="true" />
            <span>{tUi('resend_now_btn')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
