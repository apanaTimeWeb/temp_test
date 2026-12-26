'use client';

import { AlertTriangle, Loader2, Send } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface AdminCommunicationNoticesEmergencyBannerProps {
  title: string;
  message: string;
  targetBranch?: string;
  isMutating?: boolean;
  onRebroadcast: () => void;
}

export function AdminCommunicationNoticesEmergencyBanner({
  title,
  message,
  targetBranch,
  isMutating = false,
  onRebroadcast,
}: AdminCommunicationNoticesEmergencyBannerProps) {
  const t = useTranslations('ADMIN_COMMUNICATION');
  return (
    <div className="mb-6 rounded-2xl border border-danger bg-danger-bg p-4 sm:p-5 shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
      <div className="flex items-start gap-3.5">
        <div className="p-2.5 rounded-xl bg-card text-danger-text border border-danger shrink-0 mt-0.5 motion-safe:animate-pulse">
          <AlertTriangle size={20} />
        </div>
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="rounded-full bg-danger text-on-danger px-2.5 py-0.5 text-xs font-extrabold uppercase tracking-wider">
              {t('NOTICE_EMERGENCY_BANNER_BADGE')}
            </span>
            <span className="text-xs text-text-secondary font-mono">{t('NOTICE_EMERGENCY_BANNER_SCOPE', { scope: targetBranch || t('NOTICE_ALL_BRANCHES') })}</span>
          </div>
          <h3 className="text-base font-bold text-text-primary mt-1">{title}</h3>
          <p className="text-xs text-text-secondary line-clamp-2 mt-0.5">{message}</p>
        </div>
      </div>
      <button
        type="button"
        disabled={isMutating}
        aria-busy={isMutating}
        onClick={onRebroadcast}
        className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-danger bg-card px-3.5 py-2 text-xs font-semibold text-danger-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-50 motion-safe:transition-all shadow-sm shrink-0 self-end sm:self-center"
      >
        {isMutating ? (
          <Loader2 size={14} className="text-danger-text motion-safe:animate-spin" aria-hidden="true" />
        ) : (
          <Send size={14} className="text-danger-text" aria-hidden="true" />
        )}
        <span>{isMutating ? t('NOTICE_EMERGENCY_BROADCASTING') : t('NOTICE_EMERGENCY_REBROADCAST')}</span>
      </button>
    </div>
  );
}
export default AdminCommunicationNoticesEmergencyBanner;
