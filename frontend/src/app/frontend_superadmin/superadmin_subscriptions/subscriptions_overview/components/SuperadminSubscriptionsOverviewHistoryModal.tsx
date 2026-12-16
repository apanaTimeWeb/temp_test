'use client';

import { useCallback, useEffect, useState } from 'react';
import { History, X, Calendar, User, ShieldCheck, AlertTriangle } from 'lucide-react';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import { fetchSubscriptionHistory } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/api/superadmin_subscriptions_overview.api';
import { SubscriptionOverviewHistoryItemSchema } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/schemas/SuperadminSubscriptionsOverviewResponseSchema';
import type { SuperadminSubscriptionRecord } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/types/SuperadminSubscriptionsOverviewTypes';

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
  const [remoteHistory, setRemoteHistory] = useState<HistoryEntry[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadHistory = useCallback(async (subscriptionId: string) => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const res = await fetchSubscriptionHistory(subscriptionId);
      const items = extractSuperadminArray(res);
      if (items) {
        setRemoteHistory(
          items.map((raw, idx) => {
            const parsed = SubscriptionOverviewHistoryItemSchema.safeParse(raw);
            const rec = parsed.success ? parsed.data : ((raw ?? {}) as Record<string, unknown>);
            return {
              id: String(rec.id || `hist-${idx}`),
              date: String(rec.date ?? rec.createdAt ?? rec.occurredAt ?? ''),
              action: String(rec.action ?? rec.operation ?? rec.eventType ?? 'Lifecycle Event'),
              note: String(rec.note ?? rec.reason ?? rec.summary ?? ''),
              actor: String(rec.actor ?? rec.actorId ?? 'SuperAdmin'),
            };
          }),
        );
      } else {
        setRemoteHistory([]);
      }
    } catch (err) {
      setRemoteHistory(null);
      setErrorMessage(err instanceof Error ? err.message : 'Unable to load history audit logs.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen || !subscription?.id) return;
    void loadHistory(subscription.id);
  }, [isOpen, subscription?.id, loadHistory]);

  if (!isOpen || !subscription) return null;

  const history: HistoryEntry[] = remoteHistory ?? subscription.history ?? [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-overlay-backdrop backdrop-blur-sm p-4 overflow-y-auto" onClick={onClose}>
      <div
        className="w-full max-w-lg rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-dialog space-y-4"
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-border">
          <div className="flex items-center gap-2">
            <History size={20} className="text-primary-text" />
            <div>
              <h2 className="text-base sm:text-lg font-bold text-text-primary">Subscription History & Audit</h2>
              <p className="text-xs text-primary-text font-medium">{subscription.tenant}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="text-text-secondary hover:text-text-primary p-1">
            <X size={18} />
          </button>
        </div>

        <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
          {loading && (
            <p className="text-xs text-text-secondary py-4 text-center">Loading audit history...</p>
          )}
          {errorMessage && (
            <div role="alert" className="flex items-center justify-between gap-2 rounded-xl border border-danger bg-danger-bg p-3 text-xs text-danger-text">
              <span className="flex items-center gap-1.5">
                <AlertTriangle size={14} />
                <span>{errorMessage}</span>
              </span>
              <button
                type="button"
                onClick={() => void loadHistory(subscription.id)}
                className="rounded-lg border border-danger bg-card px-2.5 py-1 text-xs font-semibold cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}
          {!loading && !errorMessage && history.length === 0 && (
            <p className="text-xs text-text-secondary py-4 text-center">No lifecycle events recorded yet.</p>
          )}
          {history.map((entry, idx) => (
            <div key={entry.id || idx} className="relative pl-6 pb-4 border-l border-border last:border-0 last:pb-0">
              <span className="absolute -left-1.5 top-0.5 h-3 w-3 rounded-full bg-primary ring-4 ring-card" />
              <div className="rounded-xl border border-border bg-surface p-3 space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-text-primary">{entry.action}</span>
                  <span className="flex items-center gap-1 text-xs text-text-secondary">
                    <Calendar size={11} /> {entry.date}
                  </span>
                </div>
                <p className="text-xs text-text-primary">{entry.note}</p>
                <div className="flex items-center gap-1 text-xs text-primary-text pt-1">
                  <User size={10} /> Authorized by: {entry.actor}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-border">
          <span className="text-xs text-success-text flex items-center gap-1">
            <ShieldCheck size={12} /> Tamper-evident ledger log
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-border bg-primary-subtle px-4 py-1.5 text-xs font-semibold text-primary-text hover:bg-surface-hover"
          >
            Close Audit
          </button>
        </div>
      </div>
    </div>
  );
}
