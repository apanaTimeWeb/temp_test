'use client';

// RESPONSIBILITY: Searchable student picker dialog triggered by header "Renew Plan" so managers pick explicitly.

import type { SubscriptionListRecord } from '@/app/frontend_manager/manager_finance/finance_subscriptions/types/ManagerFinanceSubscriptionsComponentTypes';
import { RefreshCw, Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useId, useMemo, useRef, useState } from 'react';

interface ManagerFinanceSubscriptionsQuickRenewPickerProps {
  isOpen: boolean;
  subscriptions: SubscriptionListRecord[];
  onClose: () => void;
  onSelect: (sub: SubscriptionListRecord) => void;
}

export default function ManagerFinanceSubscriptionsQuickRenewPicker({
  isOpen,
  subscriptions,
  onClose,
  onSelect,
}: ManagerFinanceSubscriptionsQuickRenewPickerProps) {
  const t = useTranslations('manager.manager_subscriptions.ui');
  const titleId = useId();
  const searchId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    const prevFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialogRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (prevFocus?.isConnected) prevFocus.focus();
    };
  }, [isOpen, onClose]);

  const candidates = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...subscriptions]
      .filter((s) => s.status !== 'cancelled')
      .filter((s) => !q || s.studentName.toLowerCase().includes(q) || s.smartId.toLowerCase().includes(q) || s.plan.toLowerCase().includes(q))
      .sort((a, b) => a.daysLeft - b.daysLeft)
      .slice(0, 50);
  }, [subscriptions, query]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-page/80 p-4" role="dialog" aria-modal="true" aria-labelledby={titleId} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={dialogRef} tabIndex={-1} className="w-full max-w-md rounded-2xl border border-border bg-overlay p-5 shadow-dialog space-y-4">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <RefreshCw size={16} className="text-success-text" aria-hidden="true" />
            <h2 id={titleId} className="text-base font-bold text-text-primary">{t('renew_picker_title')}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label={t('renew_picker_close_aria')} className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg text-text-secondary hover:bg-surface-hover cursor-pointer">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" aria-hidden="true" />
          <input
            id={searchId}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('renew_picker_search_placeholder')}
            aria-label={t('renew_picker_search_aria')}
            className="mgr-input !pl-9 text-xs w-full"
          />
        </div>

        <div className="max-h-72 overflow-y-auto divide-y divide-border rounded-xl border border-border bg-card">
          {candidates.length === 0 ? (
            <p className="p-4 text-center text-xs text-text-secondary">{t('renew_picker_empty')}</p>
          ) : (
            candidates.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => { onSelect(s); onClose(); }}
                className="w-full min-h-11 flex items-center justify-between gap-2 px-3 py-2.5 text-left hover:bg-surface-hover cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-text-primary truncate">{s.studentName}</div>
                  <div className="text-xs text-text-secondary truncate">{s.smartId} · {s.plan} · {s.shift}</div>
                </div>
                <span className={`shrink-0 fin-badge ${s.daysLeft <= 7 ? 'fin-badge--danger' : s.daysLeft <= 15 ? 'fin-badge--warning' : 'fin-badge--success'}`}>
                  {s.daysLeft < 0 ? t('renew_picker_days_ago', { days: Math.abs(s.daysLeft) }) : t('renew_picker_days_left', { days: s.daysLeft })}
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
