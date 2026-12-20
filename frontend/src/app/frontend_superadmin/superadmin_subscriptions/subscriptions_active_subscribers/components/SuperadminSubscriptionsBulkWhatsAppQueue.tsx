// RESPONSIBILITY: Render the WhatsApp recipient queue and next-pending launch button inside BulkWhatsAppModal.
// FLOW: BulkWhatsAppModal -> SuperadminSubscriptionsBulkWhatsAppQueue -> handleOpenChat / handleOpenNextPending.
'use client';

import { ExternalLink, MessageSquare } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { SuperadminSubscriptionRecord } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/types/SuperadminSubscriptionsActiveSubscribersTypes';
import { displayValue } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/utils/SuperadminSubscriptionsActiveSubscribersDisplayValue';
import { formatSuperadminSubscriptionsMajorPreviewCurrency } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/utils/SuperadminSubscriptionsActiveSubscribersFormatters';

export interface SuperadminSubscriptionsBulkWhatsAppQueueProps {
  subscribers: readonly SuperadminSubscriptionRecord[];
  openedIds: ReadonlySet<string>;
  locale: string;
  onOpenChat: (sub: SuperadminSubscriptionRecord) => void;
  onOpenNextPending: () => void;
}

export default function SuperadminSubscriptionsBulkWhatsAppQueue({
  subscribers,
  openedIds,
  locale,
  onOpenChat,
  onOpenNextPending,
}: SuperadminSubscriptionsBulkWhatsAppQueueProps) {
  const t = useTranslations('SUPERADMIN_SUBSCRIPTIONS');

  const formatStatusLabel = (status: string): string => {
    if (status === 'Paid') return t('COPY.STATUS_PAID');
    if (status === 'Due Soon') return t('COPY.STATUS_DUE_SOON');
    if (status === 'Overdue') return t('COPY.STATUS_OVERDUE');
    return status;
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
          {t('COPY.WA_QUEUE_HEADING', { count: subscribers.length })}
        </span>
        <button
          type="button"
          onClick={onOpenNextPending}
          disabled={openedIds.size >= subscribers.length}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-success-border bg-success-bg px-3 py-1.5 text-xs font-semibold text-success-text hover:bg-surface-hover motion-safe:transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          <span>{t('COPY.WA_LAUNCH_NEXT')}</span>
          <ExternalLink size={12} aria-hidden="true" />
        </button>
      </div>

      <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
        {subscribers.map((sub) => {
          const isSent = openedIds.has(sub.id);
          const contactLabel = displayValue(sub.billingContact || sub.email || null);
          const formattedMrr = formatSuperadminSubscriptionsMajorPreviewCurrency(sub.mrr, 'INR', locale);
          return (
            <div
              key={sub.id}
              className={`flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl border motion-safe:transition-all ${
                isSent
                  ? 'border-success-border bg-success-bg text-text-secondary'
                  : 'border-border bg-surface hover:border-border-focus text-text-primary'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-xs font-semibold truncate text-text-primary">{sub.tenant}</p>
                    <span className="text-xs px-1.5 py-0.5 rounded-md bg-primary-subtle text-primary-text border border-border font-medium">
                      {displayValue(sub.plan)}
                    </span>
                    <span
                      className={`text-xs px-1.5 py-0.5 rounded-md font-semibold border ${
                        sub.status === 'Paid'
                          ? 'bg-success-bg text-success-text border-success-border'
                          : sub.status === 'Due Soon'
                            ? 'bg-warning-bg text-warning-text border-warning-border'
                            : 'bg-danger-bg text-danger-text border-danger-border'
                      }`}
                    >
                      {formatStatusLabel(sub.status)}
                    </span>
                  </div>
                  <p className="text-xs text-text-secondary truncate">
                    {t('COPY.WA_QUEUE_META', { contact: String(contactLabel), mrr: formattedMrr })}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onOpenChat(sub)}
                className={`shrink-0 inline-flex min-h-11 items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold motion-safe:transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer ${
                  isSent
                    ? 'bg-success-bg text-success-text border border-success-border'
                    : 'bg-card hover:bg-success hover:text-on-primary text-text-primary border border-border'
                }`}
              >
                <MessageSquare size={12} aria-hidden="true" />
                <span>{isSent ? t('COPY.WA_REOPEN') : t('COPY.WA_OPEN_CHAT')}</span>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
