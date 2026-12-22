// RESPONSIBILITY: Responsive mobile card-stack view for WhatsApp delivery logs.
'use client';

import type { AdminCommunicationWhatsappLog } from '@/app/frontend_admin/admin_communication/communication_whatsapp_logs/types/AdminCommunicationWhatsappLogsTypes';
import { displayValue } from '@/lib/display_value';
import { Eye, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface AdminCommunicationWhatsappLogsMobileCardsProps {
  logs: readonly AdminCommunicationWhatsappLog[];
  onView: (log: AdminCommunicationWhatsappLog) => void;
  onRetry: (id: string) => void;
}

const STATUS_BADGE_MAP: Record<AdminCommunicationWhatsappLog['status'], string> = {
  Delivered: 'border-success bg-success-bg text-success-text',
  Failed: 'border-danger bg-danger-bg text-danger-text',
  Pending: 'border-warning bg-warning-bg text-warning-text',
  Sent: 'border-info bg-info-bg text-info-text',
};

export function AdminCommunicationWhatsappLogsMobileCards({
  logs,
  onView,
  onRetry,
}: AdminCommunicationWhatsappLogsMobileCardsProps) {
  const t = useTranslations('ADMIN_COMMUNICATION');

  return (
    <div className="space-y-3 md:hidden" aria-label={t('WHATSAPP_MOBILE_CARD_LIST_ARIA')}>
      {logs.map((log) => (
        <article key={log.id} className="rounded-xl border border-border bg-surface-highlight p-4 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-sm font-bold text-text-primary truncate">{displayValue(log.student)}</p>
              <p className="text-xs font-mono text-success-text">{displayValue(log.phone)}</p>
            </div>
            <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STATUS_BADGE_MAP[log.status] ?? STATUS_BADGE_MAP.Sent}`}>
              {log.status}
            </span>
          </div>
          <p className="text-xs text-text-secondary line-clamp-2">{displayValue(log.message)}</p>
          <div className="flex items-center justify-between gap-2 border-t border-border pt-2 text-xs">
            <span className="font-mono text-text-secondary">{displayValue(log.dateTime)}</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onView(log)}
                className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              >
                <Eye size={14} aria-hidden="true" />
                <span>{t('WHATSAPP_VIEW_SHORT')}</span>
              </button>
              {log.status === 'Failed' && (
                <button
                  type="button"
                  onClick={() => onRetry(log.id)}
                  className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-warning bg-warning-bg px-3 text-xs font-semibold text-warning-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                >
                  <RotateCcw size={14} aria-hidden="true" />
                  <span>{t('WHATSAPP_RETRY_BTN')}</span>
                </button>
              )}
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}

export default AdminCommunicationWhatsappLogsMobileCards;
