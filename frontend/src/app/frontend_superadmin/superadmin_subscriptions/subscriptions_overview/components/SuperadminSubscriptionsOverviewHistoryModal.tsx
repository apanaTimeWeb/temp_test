// RESPONSIBILITY: Render live subscription history & audit trail modal with safe error recovery (zero cross-module imports).
// DATA FLOW: HistoryModal -> fetchSubscriptionHistory -> leaf-local envelope unwrap -> timeline UI.
'use client';

import { useCallback, useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { AlertTriangle, Calendar, History, ShieldCheck, User, X } from 'lucide-react';
import { fetchSubscriptionHistory } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/api/superadmin_subscriptions_overview.api';
import { SubscriptionOverviewHistoryItemSchema } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/schemas/SuperadminSubscriptionsOverviewResponseSchema';
import type { SuperadminSubscriptionRecord } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/types/SuperadminSubscriptionsOverviewTypes';
import { displayValue } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/utils/SuperadminSubscriptionsOverviewDisplayValue';
import { unwrapSubscriptionArray } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/utils/SuperadminSubscriptionsOverviewEnvelope';
import { ModalPortal } from '@/components/ui/ModalPortal';

interface HistoryEntry {
  id: string;
  date: string;
  action: string;
  note: string;
  actor: string;
}

interface SuperadminSubscriptionsOverviewHistoryModalProps {
  subscription: SuperadminSubscriptionRecord | null;
  isOpen: boolean;
  onClose: () => void;
}

export default function SuperadminSubscriptionsOverviewHistoryModal({
  subscription,
  isOpen,
  onClose,
}: SuperadminSubscriptionsOverviewHistoryModalProps) {
  const t = useTranslations('SUPERADMIN_SUBSCRIPTIONS');
  const [remoteHistory, setRemoteHistory] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadHistory = useCallback(async (subscriptionId: string) => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const res = await fetchSubscriptionHistory(subscriptionId);
      if (res && typeof res === 'object' && 'success' in res && res.success === false) {
        setRemoteHistory([]);
        setErrorMessage(t('COPY.HISTORY_LOAD_ERROR'));
        return;
      }
      const items = unwrapSubscriptionArray(res) ?? [];
      setRemoteHistory(
        items.map((raw, idx) => {
          const parsed = SubscriptionOverviewHistoryItemSchema.safeParse(raw);
          const rec = parsed.success ? parsed.data : ((raw ?? {}) as Record<string, unknown>);
          return {
            id: String(rec.id || `${subscriptionId}-event-${idx}`),
            date: String(rec.date ?? rec.createdAt ?? rec.occurredAt ?? ''),
            action: String(rec.action ?? rec.operation ?? rec.eventType ?? ''),
            note: String(rec.note ?? rec.reason ?? rec.summary ?? ''),
            actor: String(rec.actor ?? rec.actorId ?? ''),
          };
        }),
      );
    } catch {
      const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine;
      setRemoteHistory([]);
      setErrorMessage(isOnline ? t('COPY.HISTORY_LOAD_ERROR') : t('COPY.ERROR_NETWORK'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  // Effect contract: fetch authoritative history whenever modal opens for a subscription ID.
  useEffect(() => {
    if (!isOpen || !subscription?.id) return;
    void loadHistory(subscription.id);
  }, [isOpen, subscription?.id, loadHistory]);

  // Effect contract: allow Escape key dismissal while open.
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !subscription) return null;

  return (
    <ModalPortal><div
      className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop backdrop-blur-sm p-3 sm:p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-border bg-overlay p-5 sm:p-6 shadow-dialog space-y-4 max-h-[90vh] overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-labelledby="history-sub-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-border gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <History size={20} className="text-primary-text shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <h2 id="history-sub-modal-title" className="text-base sm:text-lg font-bold text-text-primary truncate">
                {t('COPY.HISTORY_MODAL_TITLE')}
              </h2>
              <p className="text-xs text-primary-text font-medium truncate">{subscription.tenant}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('COPY.MODAL_CLOSE')}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
          {loading && (
            <div role="status" aria-busy="true" className="space-y-2 py-2">
              <div className="h-16 rounded-xl bg-skeleton-base motion-safe:animate-pulse" />
              <div className="h-16 rounded-xl bg-skeleton-base motion-safe:animate-pulse" />
            </div>
          )}
          {errorMessage && (
            <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-danger bg-danger-bg p-3 text-xs text-danger-text">
              <span className="flex items-center gap-1.5 min-w-0">
                <AlertTriangle size={14} aria-hidden="true" className="shrink-0" />
                <span>{errorMessage}</span>
              </span>
              <button
                type="button"
                onClick={() => void loadHistory(subscription.id)}
                className="min-h-11 rounded-lg border border-danger bg-card px-3 py-1.5 text-xs font-semibold text-danger-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
              >
                {t('COPY.RETRY_MODULE_ROUTE')}
              </button>
            </div>
          )}
          {!loading && !errorMessage && remoteHistory.length === 0 && (
            <p className="text-xs text-text-secondary py-6 text-center">{t('COPY.HISTORY_EMPTY')}</p>
          )}
          {!loading && !errorMessage && remoteHistory.map((entry) => (
            <div key={entry.id} className="relative pl-6 pb-4 border-l border-border last:border-0 last:pb-0">
              <span className="absolute -left-1.5 top-0.5 h-3 w-3 rounded-full bg-primary ring-4 ring-overlay" aria-hidden="true" />
              <div className="rounded-xl border border-border bg-surface p-3 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
                  <span className="font-bold text-text-primary">{displayValue(entry.action)}</span>
                  <span className="flex items-center gap-1 text-xs text-text-secondary">
                    <Calendar size={12} aria-hidden="true" /> {displayValue(entry.date)}
                  </span>
                </div>
                <p className="text-xs text-text-primary">{displayValue(entry.note)}</p>
                <div className="flex items-center gap-1 text-xs text-primary-text pt-1">
                  <User size={12} aria-hidden="true" /> {t('COPY.HISTORY_ACTOR_LABEL', { actor: String(displayValue(entry.actor)) })}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-border">
          <span className="text-xs text-success-text flex items-center gap-1">
            <ShieldCheck size={14} aria-hidden="true" /> {t('COPY.HISTORY_TAMPER_EVIDENT')}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 rounded-xl border border-border bg-primary-subtle px-4 py-2 text-xs font-semibold text-primary-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            {t('COPY.HISTORY_CLOSE')}
          </button>
        </div>
      </div>
    </div></ModalPortal>
  );
}
