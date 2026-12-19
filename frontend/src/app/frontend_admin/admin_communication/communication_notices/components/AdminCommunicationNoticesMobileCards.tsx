'use client';

import type { Notice } from '@/app/frontend_admin/admin_communication/communication_notices/types/AdminCommunicationNoticesComponentTypes';
import { displayValue } from '@/lib/display_value';
import { Edit2, Send, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface AdminCommunicationNoticesMobileCardsProps {
  notices: readonly Notice[];
  onEdit: (notice: Notice) => void;
  onBroadcast: (notice: Notice) => void;
  onDelete: (notice: Notice) => void;
}

export function AdminCommunicationNoticesMobileCards({
  notices,
  onEdit,
  onBroadcast,
  onDelete,
}: AdminCommunicationNoticesMobileCardsProps) {
  const t = useTranslations('ADMIN_COMMUNICATION');

  return (
    <div className="space-y-3 md:hidden" aria-label={t('NOTICE_MOBILE_CARD_LIST_ARIA')}>
      {notices.map((notice) => {
        const isEmerg = notice.priority === 'EMERGENCY' || notice.isEmergency;
        return (
          <article key={notice.id} className="rounded-xl border border-border bg-surface-highlight p-4 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className={`text-sm font-bold break-words ${isEmerg ? 'text-danger-text' : 'text-text-primary'}`}>
                  {notice.title}
                </p>
                <p className="mt-0.5 text-xs text-text-secondary">
                  {displayValue(notice.targetBranch, t('NOTICE_ALL_BRANCHES'))} · {notice.validTill}
                </p>
              </div>
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                  notice.status === 'Active' ? 'border-success bg-success-bg text-success-text' : 'border-border bg-card text-text-secondary'
                }`}
              >
                {notice.status === 'Active' ? t('NOTICE_STATUS_ACTIVE') : t('NOTICE_STATUS_EXPIRED')}
              </span>
            </div>
            <p className="text-xs text-text-secondary line-clamp-2">{notice.message}</p>
            <div className="flex items-center justify-end gap-1.5 border-t border-border pt-2">
              <button
                type="button"
                onClick={() => onEdit(notice)}
                aria-label={t('NOTICE_ROW_EDIT_ARIA', { title: notice.title })}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border bg-card text-primary-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              >
                <Edit2 size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onBroadcast(notice)}
                aria-label={t('NOTICE_ROW_BROADCAST_ARIA', { title: notice.title })}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-primary bg-info-bg text-primary-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              >
                <Send size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onDelete(notice)}
                aria-label={t('NOTICE_ROW_DELETE_ARIA', { title: notice.title })}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-danger bg-danger-bg text-danger-text hover:opacity-90"
              >
                <Trash2 size={16} aria-hidden="true" />
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );
}
