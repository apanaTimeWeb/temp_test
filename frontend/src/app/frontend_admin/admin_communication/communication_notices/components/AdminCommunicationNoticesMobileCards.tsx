'use client';

import type { Notice } from '@/app/frontend_admin/admin_communication/communication_notices/types/AdminCommunicationNoticesComponentTypes';
import { displayValue } from '@/lib/display_value';
import { AlertTriangle, ChevronLeft, ChevronRight, Edit2, Eye, Pin, Send, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface AdminCommunicationNoticesMobileCardsProps {
  notices: readonly Notice[];
  page?: number;
  pageSize?: number;
  onPageChange?: (page: number) => void;
  onEdit: (notice: Notice) => void;
  onBroadcast: (notice: Notice) => void;
  onDelete: (notice: Notice) => void;
}

const CHANNEL_BADGE_KEYS: Readonly<Record<string, string>> = {
  whatsapp: 'NOTICE_CHANNEL_WA_SHORT',
  email: 'NOTICE_CHANNEL_EMAIL_SHORT',
  sms: 'NOTICE_CHANNEL_SMS_SHORT',
  in_app: 'NOTICE_CHANNEL_APP_SHORT',
  push: 'NOTICE_CHANNEL_PUSH_SHORT',
};

export function AdminCommunicationNoticesMobileCards({
  notices,
  page = 0,
  pageSize = 10,
  onPageChange,
  onEdit,
  onBroadcast,
  onDelete,
}: AdminCommunicationNoticesMobileCardsProps) {
  const t = useTranslations('ADMIN_COMMUNICATION');
  const totalPages = Math.max(1, Math.ceil(notices.length / pageSize));
  const safePage = Math.min(Math.max(0, page), totalPages - 1);
  const visibleNotices = notices.slice(safePage * pageSize, (safePage + 1) * pageSize);

  return (
    <div className="space-y-3 md:hidden" data-testid="admin_communication-notices-mobile-list" aria-label={t('NOTICE_MOBILE_CARD_LIST_ARIA')}>
      {visibleNotices.map((notice) => {
        const isEmerg = notice.priority === 'EMERGENCY' || notice.isEmergency;
        const showReadCount = notice.readCount != null && notice.readCount > 0;
        return (
          <article key={notice.id} data-testid={`admin_communication-notice-mobile-card-${notice.id}`} className="rounded-xl border border-border bg-surface-highlight p-4 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  {notice.isPinned === true && (
                    <span data-testid={`admin_communication-notice-mobile-pinned-${notice.id}`} className="inline-flex items-center gap-1 rounded-full border border-primary bg-info-bg px-2 py-0.5 text-xs font-semibold text-primary-text">
                      <Pin size={12} aria-hidden="true" />
                      {t('NOTICE_PINNED_BADGE')}
                    </span>
                  )}
                  {isEmerg && (
                    <span data-testid={`admin_communication-notice-mobile-emergency-${notice.id}`} className="inline-flex items-center gap-1 rounded-full border border-danger bg-danger-bg px-2 py-0.5 text-xs font-bold text-danger-text">
                      <AlertTriangle size={12} aria-hidden="true" />
                      {t('NOTICE_BADGE_EMERGENCY')}
                    </span>
                  )}
                  <p className={`text-sm font-bold break-words ${isEmerg ? 'text-danger-text' : 'text-text-primary'}`}>
                    {notice.title}
                  </p>
                  {showReadCount && (
                    <span data-testid={`admin_communication-notice-mobile-read-count-${notice.id}`} className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2 py-0.5 text-xs font-medium text-text-secondary">
                      <Eye size={12} aria-hidden="true" />
                      {t('NOTICE_READ_COUNT_LABEL', { count: notice.readCount! })}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-text-secondary">
                  {displayValue(notice.targetBranch, t('NOTICE_ALL_BRANCHES'))} · {notice.validTill}
                </p>
                {(notice.postedBy || notice.postedDate) && (
                  <p className="mt-0.5 text-xs text-text-secondary">
                    {displayValue(notice.postedBy)} · {displayValue(notice.postedDate)}
                  </p>
                )}
              </div>
              <span
                className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                  notice.status === 'Active' ? 'border-success bg-success-bg text-success-text' : 'border-border bg-card text-text-secondary'
                }`}
              >
                {notice.status === 'Active' ? t('NOTICE_STATUS_ACTIVE') : t('NOTICE_STATUS_EXPIRED')}
              </span>
            </div>
            <p className="text-xs text-text-secondary line-clamp-2">{notice.message}</p>
            {notice.channels && notice.channels.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5" data-testid={`admin_communication-notice-mobile-channels-${notice.id}`}>
                {notice.channels.map((ch) => (
                  <span key={`${notice.id}-${ch}`} className="inline-flex items-center rounded-md border border-border bg-card px-2 py-0.5 text-xs font-semibold text-text-secondary">
                    {CHANNEL_BADGE_KEYS[ch] ? t(CHANNEL_BADGE_KEYS[ch]) : ch}
                  </span>
                ))}
              </div>
            )}
            <div className="flex items-center justify-end gap-1.5 border-t border-border pt-2">
              <button
                type="button"
                data-testid={`admin_communication-notice-mobile-edit-${notice.id}`}
                disabled={Boolean(notice.superadminNoticeId)}
                title={notice.superadminNoticeId ? t('NOTICE_PLATFORM_SYNCED_READONLY') : undefined}
                onClick={() => onEdit(notice)}
                aria-label={t('NOTICE_ROW_EDIT_ARIA', { title: notice.title })}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border bg-card text-primary-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Edit2 size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                data-testid={`admin_communication-notice-mobile-broadcast-${notice.id}`}
                onClick={() => onBroadcast(notice)}
                aria-label={t('NOTICE_ROW_BROADCAST_ARIA', { title: notice.title })}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-primary bg-info-bg text-primary-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <Send size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                data-testid={`admin_communication-notice-mobile-delete-${notice.id}`}
                disabled={Boolean(notice.superadminNoticeId)}
                title={notice.superadminNoticeId ? t('NOTICE_PLATFORM_SYNCED_READONLY') : undefined}
                onClick={() => onDelete(notice)}
                aria-label={t('NOTICE_ROW_DELETE_ARIA', { title: notice.title })}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-danger bg-danger-bg text-danger-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Trash2 size={16} aria-hidden="true" />
              </button>
            </div>
          </article>
        );
      })}
      {totalPages > 1 && onPageChange && (
        <div className="flex items-center justify-between gap-2 border-t border-border pt-3 text-xs text-text-secondary">
          <button
            type="button"
            disabled={safePage <= 0}
            onClick={() => onPageChange(Math.max(0, safePage - 1))}
            className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-border bg-card px-3 font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ChevronLeft size={14} aria-hidden="true" />
            <span>{t('NOTICE_PAGINATION_PREV')}</span>
          </button>
          <span className="font-medium">
            {safePage + 1} / {totalPages}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages - 1}
            onClick={() => onPageChange(Math.min(totalPages - 1, safePage + 1))}
            className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-border bg-card px-3 font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <span>{t('NOTICE_PAGINATION_NEXT')}</span>
            <ChevronRight size={14} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
