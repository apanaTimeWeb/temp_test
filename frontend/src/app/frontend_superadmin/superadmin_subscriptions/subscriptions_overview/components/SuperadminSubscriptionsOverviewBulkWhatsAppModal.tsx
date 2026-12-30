// RESPONSIBILITY: Render localized bulk WhatsApp follow-up & metadata batch logging modal inside subscriptions_overview (honest wa.me mode).
// FLOW: Modals -> SuperadminSubscriptionsOverviewBulkWhatsAppModal -> Hook + Queue.
'use client';

import { Info, MessageSquare, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import SuperadminSubscriptionsOverviewBulkWhatsAppQueue from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/components/SuperadminSubscriptionsOverviewBulkWhatsAppQueue';
import { useSuperadminSubscriptionsOverviewBulkWhatsApp } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/hooks/useSuperadminSubscriptionsOverviewBulkWhatsApp';
import type {
  BulkWhatsappDispatchRequestDto,
  BulkWhatsappDispatchResponseDto,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/schemas/SuperadminSubscriptionsOverviewResponseSchema';
import type { SuperadminSubscriptionRecord } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/types/SuperadminSubscriptionsOverviewTypes';
import { ModalPortal } from '@/components/ui/ModalPortal';

export interface SuperadminSubscriptionsOverviewBulkWhatsAppModalProps {
  isOpen: boolean;
  onClose: () => void;
  subscribers: readonly SuperadminSubscriptionRecord[];
  onDispatchBatch?: (payload: BulkWhatsappDispatchRequestDto) => Promise<BulkWhatsappDispatchResponseDto>;
  isDispatching?: boolean;
}

export default function SuperadminSubscriptionsOverviewBulkWhatsAppModal({
  isOpen,
  onClose,
  subscribers,
  onDispatchBatch,
  isDispatching = false,
}: SuperadminSubscriptionsOverviewBulkWhatsAppModalProps) {
  const t = useTranslations('SUPERADMIN_SUBSCRIPTIONS');
  const wa = useSuperadminSubscriptionsOverviewBulkWhatsApp({ isOpen, onClose, subscribers, onDispatchBatch });

  if (!isOpen) return null;

  return (
    <ModalPortal><div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-overlay-backdrop backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="superadmin-subscriptions-overview-bulk-whatsapp-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl border border-border bg-overlay shadow-dialog overflow-hidden">
        <div className="flex items-center justify-between gap-2 border-b border-border px-5 sm:px-6 py-4 bg-surface">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-success-bg text-success-text border border-success">
              <MessageSquare size={18} strokeWidth={2} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 id="superadmin-subscriptions-overview-bulk-whatsapp-title" className="text-base font-bold text-text-primary truncate">
                {t('COPY.WA_MODAL_TITLE')}
              </h2>
              <p className="text-xs text-text-secondary">
                {t('COPY.WA_MODAL_SUBTITLE_EXACT', {
                  total: wa.targetSubscribers.length,
                  contactable: wa.contactableCount,
                  missing: wa.missingPhoneCount,
                })}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            aria-label={t('COPY.WA_CLOSE_ARIA')}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 text-xs sm:text-sm">
          <div className="flex items-start gap-2.5 rounded-xl border border-info-border bg-info-bg p-3 text-xs text-info-text">
            <Info size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
            <p className="leading-relaxed">{t('COPY.WA_MANUAL_LINK_NOTICE')}</p>
          </div>

          <div>
            <span className="block text-xs font-semibold text-text-secondary mb-2 uppercase tracking-wider">
              {t('COPY.WA_SELECT_TEMPLATE')}
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {wa.presetTemplates.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => wa.selectTemplate(tpl.id, tpl.text)}
                  className={`min-h-11 rounded-xl border p-2.5 text-left motion-safe:transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer ${
                    wa.selectedTemplateId === tpl.id
                      ? 'border-success bg-success-bg text-success-text font-semibold shadow-sm'
                      : 'border-border bg-surface text-text-secondary hover:text-text-primary hover:border-border-focus'
                  }`}
                >
                  <p className="text-xs font-semibold truncate">{tpl.title}</p>
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <label htmlFor="superadmin-overview-msg-editor" className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
                {t('COPY.WA_MESSAGE_LABEL')}
              </label>
              <span className="text-xs text-text-secondary">{t('COPY.WA_VARIABLES_HINT')}</span>
            </div>
            <textarea
              {...wa.form.register('message')}
              maxLength={1000}
              id="superadmin-overview-msg-editor"
              rows={4}
              aria-invalid={Boolean(wa.messageError)}
              aria-describedby={wa.messageError ? 'superadmin-overview-msg-error' : undefined}
              className="w-full rounded-xl border border-border bg-input p-3 text-xs text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors"
              placeholder={t('COPY.WA_MESSAGE_PLACEHOLDER')}
            />
            {wa.messageError && (
              <p id="superadmin-overview-msg-error" role="alert" className="mt-1 text-xs font-medium text-danger-text">
                {wa.messageError}
              </p>
            )}
          </div>

          <div className="rounded-xl border border-border bg-surface p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs font-medium">
              <span className="text-text-secondary">{t('COPY.WA_PROGRESS_LABEL')}</span>
              <span className="text-success-text font-bold">
                {t('COPY.WA_PROGRESS_SUMMARY', { opened: wa.openedInTargetCount, total: wa.contactableCount, percent: wa.progressPercent })}
              </span>
            </div>
            <progress
              max={100}
              value={Math.max(0, Math.min(100, wa.progressPercent))}
              aria-label={t('COPY.WA_PROGRESS_LABEL')}
              className="w-full h-2 overflow-hidden rounded-full accent-success"
            />
          </div>

          <SuperadminSubscriptionsOverviewBulkWhatsAppQueue
            subscribers={wa.targetSubscribers}
            openedIds={wa.openedIds}
            openedInTargetCount={wa.openedInTargetCount}
            contactableCount={wa.contactableCount}
            locale={wa.locale}
            onOpenChat={(sub) => void wa.handleOpenChat(sub)}
            onOpenNextPending={wa.handleOpenNextPending}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-5 sm:px-6 py-3.5 bg-surface">
          <div className="flex flex-col gap-1">
            <label className="inline-flex min-h-11 items-center gap-2 text-xs text-text-secondary cursor-pointer">
              <input
                type="checkbox"
                {...wa.form.register('includeOverdueOnly')}
                className="h-4 w-4 rounded border-border accent-primary"
              />
              <span>{t('COPY.WA_OVERDUE_ONLY_LABEL')}</span>
            </label>
            {wa.lastBatch && (
              <span className="text-xs font-semibold text-success-text">
                {t('COPY.WA_LAST_BATCH_LOGGED', {
                  batchId: wa.lastBatch.batchId.slice(0, 8),
                  dispatched: wa.lastBatch.dispatchedCount,
                  skipped: wa.lastBatch.skippedCount,
                })}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {onDispatchBatch && wa.contactableCount > 0 && (
              <button
                type="button"
                disabled={isDispatching}
                onClick={() => void wa.handleDispatchBatch()}
                className="min-h-11 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-primary-hover motion-safe:transition-colors motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 cursor-pointer"
                data-testid="superadmin-subscriptions-overview-whatsapp-dispatch-btn"
              >
                {isDispatching ? t('COPY.WA_RECORDING_BATCH') : t('COPY.WA_RECORD_BATCH')}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              {t('COPY.WA_DONE')}
            </button>
          </div>
        </div>
      </div>
    </div></ModalPortal>
  );
}
