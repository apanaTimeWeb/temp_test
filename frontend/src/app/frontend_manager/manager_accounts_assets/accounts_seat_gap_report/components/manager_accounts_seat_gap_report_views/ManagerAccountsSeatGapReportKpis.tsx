'use client';
// RESPONSIBILITY: KPI summary cards showing gap seats, revenue loss, average vacancy days, and maintenance count.
import '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/components/manager_accounts_seat_gap_report_styles/ManagerAccountsSeatGapReportStyles.css';
import { AlertTriangle, Clock, IndianRupee, Wrench } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ManagerAccountsSeatGapReportKpisProps {
  visibleCount: number;
  totalLossFormatted: string;
  avgGapDays: number;
  maintenanceCount: number;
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
  labels,
}: ManagerAccountsSeatGapReportKpisProps) {
  const tUi = useTranslations('manager.manager_seat_gap_report.ui');

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div className="p-5 rounded-2xl border border-danger sgr-kpi-rose shadow-card flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-danger-text uppercase tracking-wider">{labels.totalGapSeats}</p>
          <p className="text-2xl sm:text-3xl font-extrabold text-danger-text mt-1">{visibleCount}</p>
          <span className="text-xs text-text-secondary font-medium">{tUi('kpi_vacant_hint')}</span>
        </div>
        <div className="w-11 h-11 rounded-xl bg-danger-bg text-danger-text border border-danger flex items-center justify-center shrink-0">
          <AlertTriangle size={18} strokeWidth={2} aria-hidden="true" />
        </div>
      </div>

      <div className="p-5 rounded-2xl border border-warning sgr-kpi-amber shadow-card flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-warning-text uppercase tracking-wider">{labels.revenueLoss}</p>
          <p className="text-2xl sm:text-3xl font-extrabold text-warning-text font-mono mt-1">{totalLossFormatted}</p>
          <span className="text-xs text-text-secondary font-medium">{tUi('kpi_loss_hint')}</span>
        </div>
        <div className="w-11 h-11 rounded-xl bg-warning-bg text-warning-text border border-warning flex items-center justify-center shrink-0">
          <IndianRupee size={18} strokeWidth={2} aria-hidden="true" />
        </div>
      </div>

      <div className="p-5 rounded-2xl border border-info sgr-kpi-cyan shadow-card flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-info-text uppercase tracking-wider">{labels.avgGapDays}</p>
          <p className="text-2xl sm:text-3xl font-extrabold text-info-text mt-1">
            {tUi('days_count', { count: avgGapDays })}
          </p>
          <span className="text-xs text-info-text font-medium">{tUi('kpi_avg_hint')}</span>
        </div>
        <div className="w-11 h-11 rounded-xl bg-info-bg text-info-text border border-info flex items-center justify-center shrink-0">
          <Clock size={18} strokeWidth={2} aria-hidden="true" />
        </div>
      </div>

      <div className="p-5 rounded-2xl border border-purple-text sgr-kpi-purple shadow-card flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-purple-text uppercase tracking-wider">{labels.underMaintenance}</p>
          <p className="text-2xl sm:text-3xl font-extrabold text-purple-text mt-1">{maintenanceCount}</p>
          <span className="text-xs text-purple-text font-medium">{tUi('kpi_maintenance_hint')}</span>
        </div>
        <div className="w-11 h-11 rounded-xl bg-purple-bg text-purple-text border border-purple-text flex items-center justify-center shrink-0">
          <Wrench size={18} strokeWidth={2} aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}
