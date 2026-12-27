'use client';

import type { AdminCommunicationWhatsappLog } from '@/app/frontend_admin/admin_communication/communication_whatsapp_logs/types/AdminCommunicationWhatsappLogsTypes';
import { AlertCircle, CheckCheck, Clock, MessageSquare } from 'lucide-react';
import { useTranslations } from 'next-intl';

export interface AdminCommunicationWhatsappLogsSummary {
  total: number;
  delivered: number;
  inTransit: number;
  failed: number;
}

export interface AdminCommunicationWhatsappLogsKpisProps {
  visibleLogs: readonly AdminCommunicationWhatsappLog[];
  summary?: AdminCommunicationWhatsappLogsSummary | null;
}

export function AdminCommunicationWhatsappLogsKpis({ visibleLogs, summary }: AdminCommunicationWhatsappLogsKpisProps) {
  const t = useTranslations('ADMIN_COMMUNICATION');
  const totalCount = summary ? summary.total : visibleLogs.length;
  const deliveredCount = summary ? summary.delivered : visibleLogs.filter((l) => l.status === 'Delivered' || l.status === 'Read').length;
  const inTransitCount = summary ? summary.inTransit : visibleLogs.filter((l) => l.status === 'Sent' || l.status === 'Pending').length;
  const failedCount = summary ? summary.failed : visibleLogs.filter((l) => l.status === 'Failed').length;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" data-testid="admin_communication-whatsapp-logs-kpis">
      <div data-testid="admin_communication-whatsapp-logs-kpi-total" className="group relative overflow-hidden rounded-2xl border border-info bg-card p-5 shadow-md motion-safe:transition-all motion-safe:duration-300 motion-safe:hover:scale-[1.01]">
        <div className="relative flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">{t('WHATSAPP_KPI_TOTAL_TITLE')}</span>
          <div className="p-2.5 rounded-xl border shrink-0 bg-info-bg border-info text-info-text">
            <MessageSquare size={18} strokeWidth={2.2} aria-hidden="true" />
          </div>
        </div>
        <p className="mt-3 text-2xl sm:text-3xl font-extrabold text-text-primary tabular-nums">{totalCount}</p>
        <p className="mt-1 text-xs text-text-secondary">{t('WHATSAPP_KPI_TOTAL_DESC')}</p>
      </div>

      <div data-testid="admin_communication-whatsapp-logs-kpi-delivered" className="group relative overflow-hidden rounded-2xl border border-success bg-card p-5 shadow-md motion-safe:transition-all motion-safe:duration-300 motion-safe:hover:scale-[1.01]">
        <div className="relative flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">{t('WHATSAPP_KPI_DELIVERED_TITLE')}</span>
          <div className="p-2.5 rounded-xl border shrink-0 bg-success-bg border-success text-success-text">
            <CheckCheck size={18} strokeWidth={2.2} aria-hidden="true" />
          </div>
        </div>
        <p className="mt-3 text-2xl sm:text-3xl font-extrabold text-success-text tabular-nums">{deliveredCount}</p>
        <p className="mt-1 text-xs text-text-secondary">{t('WHATSAPP_KPI_DELIVERED_DESC')}</p>
      </div>

      <div data-testid="admin_communication-whatsapp-logs-kpi-transit" className="group relative overflow-hidden rounded-2xl border border-warning bg-card p-5 shadow-md motion-safe:transition-all motion-safe:duration-300 motion-safe:hover:scale-[1.01]">
        <div className="relative flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">{t('WHATSAPP_KPI_TRANSIT_TITLE')}</span>
          <div className="p-2.5 rounded-xl border shrink-0 bg-warning-bg border-warning text-warning-text">
            <Clock size={18} strokeWidth={2.2} aria-hidden="true" />
          </div>
        </div>
        <p className="mt-3 text-2xl sm:text-3xl font-extrabold text-warning-text tabular-nums">{inTransitCount}</p>
        <p className="mt-1 text-xs text-text-secondary">{t('WHATSAPP_KPI_TRANSIT_DESC')}</p>
      </div>

      <div data-testid="admin_communication-whatsapp-logs-kpi-failed" className="group relative overflow-hidden rounded-2xl border border-danger bg-card p-5 shadow-md motion-safe:transition-all motion-safe:duration-300 motion-safe:hover:scale-[1.01]">
        <div className="relative flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">{t('WHATSAPP_KPI_FAILED_TITLE')}</span>
          <div className="p-2.5 rounded-xl border shrink-0 bg-danger-bg border-danger text-danger-text">
            <AlertCircle size={18} strokeWidth={2.2} aria-hidden="true" />
          </div>
        </div>
        <p className="mt-3 text-2xl sm:text-3xl font-extrabold text-danger-text tabular-nums">{failedCount}</p>
        <p className="mt-1 text-xs text-text-secondary">{t('WHATSAPP_KPI_FAILED_DESC')}</p>
      </div>
    </div>
  );
}
export default AdminCommunicationWhatsappLogsKpis;
