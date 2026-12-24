// components/SuperadminDataBackupOperationsFullSnapshotCard.tsx
// RESPONSIBILITY: Renders the full platform recovery trigger banner card with RPO/RTO indicators. No direct API calls.
'use client';

import React from 'react';
import { ShieldCheck, Play, Server, Cloud, Lock } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface SuperadminDataBackupOperationsFullSnapshotCardProps {
  onTriggerFullBackup: () => void;
}

export function SuperadminDataBackupOperationsFullSnapshotCard({
  onTriggerFullBackup,
}: SuperadminDataBackupOperationsFullSnapshotCardProps) {
  const t = useTranslations('SUPERADMIN_DATA_BACKUP_OPERATIONS_COPY');
  return (
    <div
      className="p-5 rounded-xl border border-border bg-card shadow-card flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
      data-testid="data_backup-full-snapshot-banner"
    >
      <div className="space-y-1.5 max-w-2xl">
        <div className="flex flex-wrap items-center gap-2 text-text-primary font-bold text-sm">
          <span className="p-1 rounded-md bg-primary-subtle text-primary-text">
            <ShieldCheck size={16} aria-hidden="true" />
          </span>
          <span>{t('snapshot_title')}</span>
          <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-success-bg text-success-text border border-border">
            {t('snapshot_badge')}
          </span>
        </div>
        <p className="text-xs text-text-secondary leading-relaxed">
          {t('snapshot_desc')}
        </p>
        <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-text-secondary">
          <span className="inline-flex items-center gap-1">
            <Cloud size={12} className="text-primary-text" aria-hidden="true" /> {t('feature_dual_sync')}
          </span>
          <span className="inline-flex items-center gap-1">
            <Lock size={12} className="text-success-text" aria-hidden="true" /> {t('feature_encrypted')}
          </span>
          <span className="inline-flex items-center gap-1">
            <Server size={12} className="text-info-text" aria-hidden="true" /> {t('feature_zero_bleed')}
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={onTriggerFullBackup}
        className="min-h-11 group inline-flex items-center gap-2.5 px-5 py-3 rounded-xl text-xs font-extrabold bg-primary hover:bg-primary-hover text-on-primary motion-safe:transition-all motion-safe:duration-300 shadow-sm motion-safe:hover:scale-[1.02] motion-safe:active:scale-[0.97] shrink-0 cursor-pointer"
        data-testid="data_backup-trigger-full-btn"
      >
        <span className="p-1 rounded-md bg-surface text-primary-text border border-border motion-safe:group-hover:scale-110 motion-safe:transition-transform">
          <Play size={13} className="fill-current" aria-hidden="true" />
        </span>
        <span>{t('trigger_full_backup')}</span>
      </button>
    </div>
  );
}
