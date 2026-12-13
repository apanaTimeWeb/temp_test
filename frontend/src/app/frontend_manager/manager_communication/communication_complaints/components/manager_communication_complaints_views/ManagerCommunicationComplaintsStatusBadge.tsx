'use client';

import type { ManagerCommunicationComplaintsComplaintStatus } from '@/app/frontend_manager/manager_communication/communication_complaints/types/ManagerCommunicationComplaintsTypes';
import { CheckCircle2, Clock } from 'lucide-react';
import { useTranslations } from 'next-intl';

export function ManagerCommunicationComplaintsStatusBadge({
  status,
}: {
  status: ManagerCommunicationComplaintsComplaintStatus;
}) {
  const tManagerUi = useTranslations('manager.manager_complaints.ui');
  if (status === 'Open') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-danger/15 text-danger border border-danger/30">
        <span className="w-1.5 h-1.5 rounded-full bg-danger motion-safe:animate-pulse" />
        <span>{tManagerUi('open')}</span>
      </span>
    );
  }
  if (status === 'In-Progress') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-warning/15 text-warning border border-warning/30">
        <Clock size={11} className="text-warning" />
        <span>{tManagerUi('in_progress')}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-success/15 text-success border border-success/30">
      <CheckCircle2 size={11} className="text-success" />
      <span>{tManagerUi('resolved')}</span>
    </span>
  );
}
