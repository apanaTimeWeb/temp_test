'use client';
// RESPONSIBILITY: KPI summary cards showing gap seats, revenue loss, average vacancy days, and maintenance count.
import { AlertTriangle, Clock, IndianRupee, Wrench } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ManagerAccountsSeatGapReportKpisProps {
  visibleCount: number;
  totalLossFormatted: string;
  avgGapDays: number;
  maintenanceCount: number;
  isError?: boolean;
  labels: {
    totalGapSeats: string;
    revenueLoss: string;
    avgGapDays: string;
    underMaintenance: string;
  };
}

export function ManagerAccountsSeatGapReportKpis({
  visibleCount,
  totalLossFormatted,
  avgGapDays,
  maintenanceCount,
  isError = false,
  labels,
}: ManagerAccountsSeatGapReportKpisProps) {
  const tUi = useTranslations('manager.manager_seat_gap_report.ui');

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div className="p-5 rounded-2xl border border-danger bg-danger-bg shadow-card flex items-center justify-between gap-3 min-w-0 overflow-hidden">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-danger-text uppercase tracking-wider">{labels.totalGapSeats}</p>
          <p className="text-xl xl:text-2xl font-extrabold text-danger-text mt-1 break-words">{isError ? '—' : visibleCount}</p>
          <span className="text-xs text-text-secondary font-medium">{tUi('kpi_vacant_hint')}</span>
        </div>
        <div className="w-11 h-11 rounded-xl bg-danger-bg text-danger-text border border-danger flex items-center justify-center shrink-0">
          <AlertTriangle size={18} strokeWidth={2} aria-hidden="true" />
        </div>
      </div>

      <div className="p-5 rounded-2xl border border-warning bg-warning-bg shadow-card flex items-center justify-between gap-3 min-w-0 overflow-hidden">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-warning-text uppercase tracking-wider">{labels.revenueLoss}</p>
          <p className="text-xl xl:text-2xl font-extrabold text-warning-text font-mono mt-1 break-words">{isError ? '—' : totalLossFormatted}</p>
          <span className="text-xs text-text-secondary font-medium">{tUi('kpi_loss_hint')}</span>
        </div>
        <div className="w-11 h-11 rounded-xl bg-warning-bg text-warning-text border border-warning flex items-center justify-center shrink-0">
          <IndianRupee size={18} strokeWidth={2} aria-hidden="true" />
        </div>
      </div>

      <div className="p-5 rounded-2xl border border-info bg-info-bg shadow-card flex items-center justify-between gap-3 min-w-0 overflow-hidden">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-info-text uppercase tracking-wider">{labels.avgGapDays}</p>
          <p className="text-xl xl:text-2xl font-extrabold text-info-text mt-1 break-words">
            {isError ? '—' : tUi('days_count', { count: avgGapDays })}
          </p>
          <span className="text-xs text-info-text font-medium">{tUi('kpi_avg_hint')}</span>
        </div>
        <div className="w-11 h-11 rounded-xl bg-info-bg text-info-text border border-info flex items-center justify-center shrink-0">
          <Clock size={18} strokeWidth={2} aria-hidden="true" />
        </div>
      </div>

      <div className="p-5 rounded-2xl border border-purple-text bg-purple-bg shadow-card flex items-center justify-between gap-3 min-w-0 overflow-hidden">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-purple-text uppercase tracking-wider">{labels.underMaintenance}</p>
          <p className="text-xl xl:text-2xl font-extrabold text-purple-text mt-1 break-words">{isError ? '—' : maintenanceCount}</p>
          <span className="text-xs text-purple-text font-medium">{tUi('kpi_maintenance_hint')}</span>
        </div>
        <div className="w-11 h-11 rounded-xl bg-purple-bg text-purple-text border border-purple-text flex items-center justify-center shrink-0">
          <Wrench size={18} strokeWidth={2} aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}
