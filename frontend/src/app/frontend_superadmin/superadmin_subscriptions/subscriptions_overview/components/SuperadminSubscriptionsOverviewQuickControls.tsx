// RESPONSIBILITY: Render quick lifecycle action buttons (Activate, Pause, Cancel, Free Tier) for Action Modal.
'use client';

import { useTranslations } from 'next-intl';
import { Gift, PauseCircle, PlayCircle, XCircle } from 'lucide-react';

interface SuperadminSubscriptionsOverviewQuickControlsProps {
  onActivate: () => void;
  onPause: () => void;
  onCancel: () => void;
  onFreeTier: () => void;
}

export default function SuperadminSubscriptionsOverviewQuickControls({
  onActivate,
  onPause,
  onCancel,
  onFreeTier,
}: SuperadminSubscriptionsOverviewQuickControlsProps) {
  const t = useTranslations('SUPERADMIN_SUBSCRIPTIONS');
  return (
    <div className="p-2.5 rounded-xl border border-border bg-surface space-y-1.5">
      <span className="text-xs uppercase tracking-wider font-bold text-text-secondary block">
        {t('COPY.ACTION_QUICK_CONTROLS')}
      </span>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-xs">
        <button
          type="button"
          onClick={onActivate}
          className="inline-flex min-h-11 items-center justify-center gap-1 py-1.5 px-2 rounded-lg border border-success-border bg-success-bg text-success-text hover:bg-surface-hover font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
        >
          <PlayCircle size={12} aria-hidden="true" /> {t('COPY.QUICK_ACTIVATE')}
        </button>
        <button
          type="button"
          onClick={onPause}
          className="inline-flex min-h-11 items-center justify-center gap-1 py-1.5 px-2 rounded-lg border border-warning-border bg-warning-bg text-warning-text hover:bg-surface-hover font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
        >
          <PauseCircle size={12} aria-hidden="true" /> {t('COPY.QUICK_PAUSE')}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex min-h-11 items-center justify-center gap-1 py-1.5 px-2 rounded-lg border border-danger-border bg-danger-bg text-danger-text hover:bg-surface-hover font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
        >
          <XCircle size={12} aria-hidden="true" /> {t('COPY.QUICK_CANCEL')}
        </button>
        <button
          type="button"
          onClick={onFreeTier}
          className="inline-flex min-h-11 items-center justify-center gap-1 py-1.5 px-2 rounded-lg border border-border bg-purple-bg text-purple-text hover:bg-surface-hover font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
        >
          <Gift size={12} aria-hidden="true" /> {t('COPY.QUICK_FREE_TIER')}
        </button>
      </div>
    </div>
  );
}
