'use client';
// RESPONSIBILITY: Render localized 4-card complaint summary KPI strip.

import { AlertCircle, CheckCircle2, Clock, Layers } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ManagerCommunicationComplaintsKpisProps {
  stats: {
    total: number;
    openCount: number;
    inProgressCount: number;
    resolvedCount: number;
    resolutionRate: number;
  };
  isPending?: boolean;
  isError?: boolean;
}

export function ManagerCommunicationComplaintsKpis({ stats, isPending = false, isError = false }: ManagerCommunicationComplaintsKpisProps) {
  const tUi = useTranslations('manager.manager_complaints.ui');

  const cards = [
    {
      key: 'total',
      surface: 'bg-primary-subtle border-primary',
      iconWrap: 'bg-card text-primary-text border-primary',
      textClass: 'text-text-secondary',
      valClass: 'text-text-primary',
      label: tUi('kpi_total_lodged'),
      value: stats.total,
      Icon: Layers,
      pulse: false,
    },
    {
      key: 'open',
      surface: 'bg-danger-bg border-danger',
      iconWrap: 'bg-card text-danger-text border-danger',
      textClass: 'text-danger-text',
      valClass: 'text-danger-text',
      label: tUi('kpi_pending_open'),
      value: stats.openCount,
      Icon: AlertCircle,
      pulse: stats.openCount > 0,
    },
    {
      key: 'in_progress',
      surface: 'bg-warning-bg border-warning',
      iconWrap: 'bg-card text-warning-text border-warning',
      textClass: 'text-warning-text',
      valClass: 'text-warning-text',
      label: tUi('in_progress'),
      value: stats.inProgressCount,
      Icon: Clock,
      pulse: false,
    },
    {
      key: 'resolved',
      surface: 'bg-success-bg border-success',
      iconWrap: 'bg-card text-success-text border-success',
      textClass: 'text-success-text',
      valClass: 'text-success-text',
      label: tUi('kpi_resolved_rate', { rate: stats.resolutionRate }),
      value: stats.resolvedCount,
      Icon: CheckCircle2,
      pulse: false,
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      {cards.map(({ key, surface, iconWrap, textClass, valClass, label, value, Icon, pulse }) => (
        <div
          key={key}
          className={`${surface} relative overflow-hidden p-4 rounded-2xl border shadow-card flex items-center gap-3.5 select-none`}
        >
          <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 shadow-sm ${iconWrap}`}>
            <Icon size={20} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <span className={`text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 ${textClass}`}>
              <span className="truncate">{label}</span>
              {pulse && <span className="w-2 h-2 rounded-full bg-danger motion-safe:animate-pulse shrink-0" aria-hidden="true" />}
            </span>
            <span className={`text-xl sm:text-2xl font-extrabold tracking-tight font-mono ${valClass}`}>
              {isError ? '—' : isPending ? '…' : value}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
