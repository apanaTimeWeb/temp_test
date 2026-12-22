'use client';
// RESPONSIBILITY: Render localized status badge with icon + text (never color alone).

import type { ManagerCommunicationComplaintsComplaintStatus } from '@/app/frontend_manager/manager_communication/communication_complaints/types/ManagerCommunicationComplaintsTypes';
import { CheckCircle2, Clock } from 'lucide-react';
import { useTranslations } from 'next-intl';

export function ManagerCommunicationComplaintsStatusBadge({
  status,
}: {
  status: ManagerCommunicationComplaintsComplaintStatus;
}) {
  const tUi = useTranslations('manager.manager_complaints.ui');
  if (status === 'Open') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-danger-bg text-danger-text border border-danger">
        <span className="w-1.5 h-1.5 rounded-full bg-danger motion-safe:animate-pulse" aria-hidden="true" />
        <span>{tUi('open')}</span>
      </span>
    );
  }
  if (status === 'In-Progress') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-warning-bg text-warning-text border border-warning">
        <Clock size={11} aria-hidden="true" />
        <span>{tUi('in_progress')}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-success-bg text-success-text border border-success">
      <CheckCircle2 size={11} aria-hidden="true" />
      <span>{tUi('resolved')}</span>
    </span>
  );
}
