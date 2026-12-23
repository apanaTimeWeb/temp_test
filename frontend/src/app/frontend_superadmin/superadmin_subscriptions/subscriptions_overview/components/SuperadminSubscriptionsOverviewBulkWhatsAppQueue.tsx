// RESPONSIBILITY: Render the WhatsApp recipient queue with live phone eligibility and currency symmetry inside BulkWhatsAppModal.
// FLOW: BulkWhatsAppModal -> SuperadminSubscriptionsOverviewBulkWhatsAppQueue -> handleOpenChat / handleOpenNextPending.
'use client';

import { ExternalLink, MessageSquare } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { SuperadminSubscriptionRecord } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/types/SuperadminSubscriptionsOverviewTypes';
import {
  resolveSubscriptionCurrency,
  sanitizeBulkWhatsAppPhone,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/utils/SuperadminSubscriptionsOverviewBulkWhatsAppUtils';
import { displayValue } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/utils/SuperadminSubscriptionsOverviewDisplayValue';
import { formatSuperadminSubscriptionsMajorPreviewCurrency } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/utils/SuperadminSubscriptionsOverviewFormatters';

export interface SuperadminSubscriptionsOverviewBulkWhatsAppQueueProps {
  subscribers: readonly SuperadminSubscriptionRecord[];
  openedIds: ReadonlySet<string>;
  openedInTargetCount: number;
  contactableCount: number;
  locale: string;
  onOpenChat: (sub: SuperadminSubscriptionRecord) => void;
  onOpenNextPending: () => void;
}

const GOOD_STATUSES = new Set(['Active', 'Paid']);
const WARN_STATUSES = new Set(['Due Soon', 'Trial', 'Grace Period', 'Past Due']);

export default function SuperadminSubscriptionsOverviewBulkWhatsAppQueue({
  subscribers,
  openedIds,
  openedInTargetCount,
  contactableCount,
  locale,
  onOpenChat,
  onOpenNextPending,
}: SuperadminSubscriptionsOverviewBulkWhatsAppQueueProps) {
  const t = useTranslations('SUPERADMIN_SUBSCRIPTIONS');

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
          {t('COPY.WA_QUEUE_HEADING', { count: subscribers.length })}
        </span>
        <button
          type="button"
          onClick={onOpenNextPending}
          disabled={contactableCount === 0 || openedInTargetCount >= contactableCount}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-success-border bg-success-bg px-3 py-1.5 text-xs font-semibold text-success-text hover:bg-surface-hover motion-safe:transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          <span>{t('COPY.WA_LAUNCH_NEXT')}</span>
          <ExternalLink size={12} aria-hidden="true" />
        </button>
      </div>

      {subscribers.length === 0 ? (
        <div className="rounded-xl border border-border bg-surface p-4 text-center text-xs text-text-secondary">
          {t('COPY.WA_QUEUE_EMPTY')}
        </div>
      ) : (
        <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
          {subscribers.map((sub) => {
            const isSent = openedIds.has(sub.id);
            const hasPhone = Boolean(sanitizeBulkWhatsAppPhone(sub.phone));
            const contactLabel = displayValue(sub.billingContact || sub.email || null);
            const formattedMrr = formatSuperadminSubscriptionsMajorPreviewCurrency(
              sub.mrr,
              resolveSubscriptionCurrency(sub.currency),
              locale,
            );
            const badgeTone = GOOD_STATUSES.has(sub.status)
              ? 'bg-success-bg text-success-text border-success-border'
              : WARN_STATUSES.has(sub.status)
                ? 'bg-warning-bg text-warning-text border-warning-border'
                : 'bg-danger-bg text-danger-text border-danger-border';

            return (
              <div
                key={sub.id}
                className={`flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl border motion-safe:transition-all ${
                  isSent
                    ? 'border-success-border bg-success-bg text-text-secondary'
                    : 'border-border bg-surface hover:border-border-focus text-text-primary'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-xs font-semibold truncate text-text-primary">{sub.tenant}</p>
                    <span className="text-xs px-1.5 py-0.5 rounded-md bg-primary-subtle text-primary-text border border-border font-medium">
                      {displayValue(sub.plan)}
                    </span>
                    <span className={`text-xs px-1.5 py-0.5 rounded-md font-semibold border ${badgeTone}`}>
                      {displayValue(sub.status)}
                    </span>
                  </div>
                  <p className="text-xs text-text-secondary truncate">
                    {t('COPY.WA_QUEUE_META', { contact: String(contactLabel), mrr: formattedMrr })}
                  </p>
                </div>

                {hasPhone ? (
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
                ) : (
                  <span className="shrink-0 inline-flex min-h-11 items-center rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-text-secondary">
                    {t('COPY.WA_NO_PHONE_BADGE')}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
