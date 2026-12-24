// components/SuperadminDataBackupOperationsEmptyState.tsx
// RESPONSIBILITY: Renders empty state when zero backup schedules exist. No API calls.
'use client';

import React from 'react';
import { CalendarClock, Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface SuperadminDataBackupOperationsEmptyStateProps {
  onCreateSchedule: () => void;
}

export function SuperadminDataBackupOperationsEmptyState({
  onCreateSchedule,
}: SuperadminDataBackupOperationsEmptyStateProps) {
  const t = useTranslations('SUPERADMIN_DATA_BACKUP_OPERATIONS_COPY');
  return (
    <div
      className="p-12 text-center rounded-xl border border-dashed border-border bg-card flex flex-col items-center justify-center space-y-4"
      data-testid="data_backup-empty-state"
    >
      <div className="p-4 rounded-full bg-primary-subtle text-primary-text">
        <CalendarClock size={32} aria-hidden="true" />
      </div>
      <div>
        <h3 className="text-base font-bold text-text-primary">{t('empty_title')}</h3>
        <p className="text-xs text-text-secondary mt-1 max-w-md">
          {t('empty_desc')}
        </p>
      </div>
      <button
        type="button"
        onClick={onCreateSchedule}
        className="min-h-11 inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold bg-primary hover:bg-primary-hover text-on-primary motion-safe:transition-colors cursor-pointer"
      >
        <Plus size={14} aria-hidden="true" />
        <span>{t('empty_cta')}</span>
      </button>
    </div>
  );
}
