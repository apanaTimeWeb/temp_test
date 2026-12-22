'use client';

import {
  ADMIN_COMMUNICATION_COMPLAINTS_SKELETON_KPIS,
  ADMIN_COMMUNICATION_COMPLAINTS_SKELETON_ROWS,
} from '@/app/frontend_admin/admin_communication/communication_complaints/constants/admin_communication_complaints.constants';
import { useTranslations } from 'next-intl';

export default function Loading() {
  const t = useTranslations('ADMIN_COMMUNICATION');
  return (
    <div role="status" aria-busy="true" className="min-h-screen bg-page p-6 md:p-8 space-y-6">
      <span className="sr-only">{t('COMPLAINT_LOADING')}</span>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <div className="h-6 w-40 rounded-full bg-skeleton-base motion-safe:animate-pulse" />
          <div className="h-8 w-64 rounded-lg bg-skeleton-base motion-safe:animate-pulse" />
          <div className="h-4 w-80 max-w-full rounded bg-skeleton-base motion-safe:animate-pulse" />
        </div>
        <div className="h-11 w-44 rounded-xl bg-skeleton-base motion-safe:animate-pulse" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {ADMIN_COMMUNICATION_COMPLAINTS_SKELETON_KPIS.map((id) => (
          <div key={id} className="h-28 rounded-2xl border border-border bg-card p-5">
            <div className="h-4 w-28 rounded bg-skeleton-base motion-safe:animate-pulse" />
            <div className="mt-4 h-7 w-20 rounded bg-skeleton-base motion-safe:animate-pulse" />
          </div>
        ))}
      </div>
      <div className="space-y-3 rounded-xl border border-border bg-card p-5">
        {ADMIN_COMMUNICATION_COMPLAINTS_SKELETON_ROWS.map((id) => (
          <div key={id} className="h-11 w-full rounded-lg bg-skeleton-base motion-safe:animate-pulse" />
        ))}
      </div>
    </div>
  );
}
