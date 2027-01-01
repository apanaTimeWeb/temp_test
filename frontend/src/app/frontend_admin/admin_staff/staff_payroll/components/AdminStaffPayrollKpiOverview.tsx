'use client';

import { getDynamicPayrollMonths } from '@/app/frontend_admin/admin_staff/staff_payroll/constants/admin_staff_payroll.constants';
import type { AdminStaffPayrollModel } from '@/app/frontend_admin/admin_staff/staff_payroll/types/AdminStaffPayrollTypes';
import { formatAdminStaffPayrollCurrency } from '@/app/frontend_admin/admin_staff/staff_payroll/utils/formatAdminStaffPayrollCurrency';
import { Calendar, CheckCircle2, Clock, Search, TrendingDown, Users, Wallet } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useMemo } from 'react';

interface Props {
  model: AdminStaffPayrollModel;
}

export function AdminStaffPayrollKpiOverview({ model }: Props) {
  const t = useTranslations('ADMIN_STAFF_PAYROLL');
  const locale = useLocale();
  const intlLocale = locale === 'hi' ? 'hi-IN' : 'en-IN';
  const { filters, setSelectedMonth, setStatusFilter, setSearchQuery, kpis, availableMonths } = model;
  const monthOptions = useMemo(() => getDynamicPayrollMonths(availableMonths ?? [], intlLocale), [availableMonths, intlLocale]);
  const progressPercent = kpis.totalPayrollAmount > 0 ? Math.round((kpis.disbursedAmount / kpis.totalPayrollAmount) * 100) : 0;

  const cards = [
    { label: t('KPI_TOTAL_PAYROLL'), value: formatAdminStaffPayrollCurrency(kpis.totalPayrollAmount, 2, intlLocale), sub: t('KPI_SUB_TOTAL'), border: 'admin-kpi-surface--info', iconBg: 'border-info bg-info-bg text-info-text', valueColor: 'text-text-primary', Icon: Wallet },
    { label: t('KPI_DISBURSED_AMOUNT'), value: formatAdminStaffPayrollCurrency(kpis.disbursedAmount, 2, intlLocale), sub: t('KPI_SUB_DISBURSED'), border: 'admin-kpi-surface--success', iconBg: 'border-success bg-success-bg text-success-text', valueColor: 'text-success-text', Icon: CheckCircle2 },
    { label: t('KPI_PENDING_AMOUNT'), value: formatAdminStaffPayrollCurrency(kpis.pendingAmount, 2, intlLocale), sub: kpis.onHoldStaffCount > 0 ? `${t('KPI_SUB_PENDING')} · ${t('STATUS_ON_HOLD')}: ${kpis.onHoldStaffCount} (${formatAdminStaffPayrollCurrency(kpis.onHoldAmount, 2, intlLocale)})` : t('KPI_SUB_PENDING'), border: 'admin-kpi-surface--warning', iconBg: 'border-warning bg-warning-bg text-warning-text', valueColor: 'text-warning-text', Icon: Clock },
    { label: t('KPI_TOTAL_STAFF'), value: kpis.totalStaffCount, sub: t('KPI_SUB_STAFF'), border: 'admin-kpi-surface--primary', iconBg: 'border-primary bg-info-bg text-primary-text', valueColor: 'text-text-primary', Icon: Users },
    { label: t('KPI_TOTAL_DEDUCTIONS'), value: formatAdminStaffPayrollCurrency(kpis.totalDeductions, 2, intlLocale), sub: t('KPI_SUB_DEDUCTIONS'), border: 'admin-kpi-surface--danger', iconBg: 'border-danger bg-danger-bg text-danger-text', valueColor: 'text-danger-text', Icon: TrendingDown },
  ] as const;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {cards.map(({ label, value, sub, border, iconBg, valueColor, Icon }) => (
          <div key={label} className={`group relative overflow-hidden rounded-2xl border ${border} p-4 shadow-md motion-safe:transition-all motion-safe:duration-300 motion-safe:hover:scale-[1.01] hover:shadow-xl`}>
            <div className="relative z-10 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">{label}</span>
              <div className={`p-2 rounded-xl border ${iconBg}`}>
                <Icon size={15} strokeWidth={2.2} />
              </div>
            </div>
            <p className={`relative z-10 mt-2 text-xl sm:text-2xl font-black tracking-tight tabular-nums ${valueColor}`}>{value}</p>
            <span className="relative z-10 mt-2 block border-t border-border pt-1.5 text-xs font-medium text-text-secondary">{sub}</span>
          </div>
        ))}

        <div className="group relative overflow-hidden rounded-2xl border admin-kpi-surface--info p-4 shadow-md motion-safe:transition-all motion-safe:duration-300 motion-safe:hover:scale-[1.01] hover:shadow-xl">
          <div className="flex items-center justify-between text-xs text-text-secondary">
            <span className="font-semibold uppercase tracking-wider">{t('KPI_PAYOUT_PROGRESS')}</span>
            <span className="font-bold text-info-text">{progressPercent}%</span>
          </div>
          <div
            className="mt-3 h-2 w-full overflow-hidden rounded-full bg-surface"
            role="progressbar"
            aria-valuenow={progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={t('KPI_PAYOUT_PROGRESS')}
          >
            <svg viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" className="block h-full w-full">
              <rect
                x={0}
                y={0}
                width={Math.min(100, Math.max(0, Math.round(progressPercent)))}
                height={8}
                rx={4}
                className="fill-success"
              />
            </svg>
          </div>
          <span className="mt-2 block text-xs text-text-secondary">{t('KPI_COMPLETION_RATE')}</span>
        </div>
      </div>

      <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4 lg:flex-row lg:items-center lg:justify-between shadow-card">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary flex items-center gap-1.5 me-1">
            <Calendar size={14} />
            {t('FILTER_PERIOD')}
          </span>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedMonth('')}
              className={`min-h-11 rounded-lg px-3 py-2 text-xs font-medium motion-safe:transition-all ${
                filters.selectedMonth === '' ? 'bg-primary text-on-primary shadow-card' : 'bg-surface text-text-secondary hover:bg-card-hover'
              }`}
            >
              {t('ALL_MONTHS')}
            </button>
            {monthOptions.map((m) => {
              const isSelected = filters.selectedMonth === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedMonth(m.id)}
                  className={`min-h-11 rounded-lg px-3 py-2 text-xs font-medium motion-safe:transition-all ${
                    isSelected ? 'bg-primary text-on-primary shadow-card' : 'bg-surface text-text-secondary hover:bg-card-hover'
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full lg:w-auto">
          <select
            id="payroll-status-filter"
            name="status"
            aria-label={t('FILTER_STATUS')}
            value={filters.statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="min-h-11 rounded-lg border border-border bg-input px-3 py-2 text-xs font-medium text-text-primary focus:border-primary focus:outline-none focus:ring-1 focus:ring-focus-ring"
          >
            <option value="all">{t('ALL_STATUSES')}</option>
            <option value="PENDING">{t('STATUS_PENDING')}</option>
            <option value="DISBURSED">{t('STATUS_DISBURSED')}</option>
            <option value="ON_HOLD">{t('STATUS_ON_HOLD')}</option>
          </select>

          <div className="relative w-full sm:w-64">
            <Search size={14} className="absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary" />
            <input
              id="payroll-search-input"
              name="search"
              maxLength={100}
              type="text"
              placeholder={t('SEARCH_PLACEHOLDER')}
              value={filters.searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="min-h-11 w-full rounded-lg border border-border bg-input py-2 ps-8 pe-3 text-xs text-text-primary placeholder:text-text-secondary focus:border-primary focus:outline-none focus:ring-1 focus:ring-focus-ring"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
export default AdminStaffPayrollKpiOverview;
