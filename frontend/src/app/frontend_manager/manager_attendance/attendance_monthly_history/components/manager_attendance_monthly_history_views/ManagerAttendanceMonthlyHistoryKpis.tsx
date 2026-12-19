'use client';
// RESPONSIBILITY: Render aggregate localized monthly attendance KPI summary cards.

import { useTranslations } from 'next-intl';

interface ManagerAttendanceMonthlyHistoryKpisProps {
  totalEnrolled: number;
  avgAttendance: number;
  highAttendanceCount: number;
  lowAttendanceCount: number;
  totalHoursLogged: number;
}

export function ManagerAttendanceMonthlyHistoryKpis({
  totalEnrolled,
  avgAttendance,
  highAttendanceCount,
  lowAttendanceCount,
  totalHoursLogged,
}: ManagerAttendanceMonthlyHistoryKpisProps) {
  const tUi = useTranslations('manager.manager_attendance_monthly_history.ui');

  const cards = [
    {
      key: 'enrolled',
      surface: 'mgr-att-surface--indigo border-primary',
      labelClass: 'text-text-secondary',
      valueClass: 'text-text-primary',
      label: tUi('kpi_enrolled_label'),
      value: String(totalEnrolled),
      hint: tUi('kpi_enrolled_hint'),
      extraClass: '',
    },
    {
      key: 'avg',
      surface: 'mgr-att-surface--emerald border-success',
      labelClass: 'text-success-text',
      valueClass: 'text-success-text',
      label: tUi('kpi_avg_label'),
      value: `${avgAttendance}%`,
      hint: tUi('kpi_avg_hint'),
      extraClass: '',
    },
    {
      key: 'high',
      surface: 'mgr-att-surface--sky border-info',
      labelClass: 'text-info-text',
      valueClass: 'text-info-text',
      label: tUi('kpi_high_label'),
      value: String(highAttendanceCount),
      hint: tUi('kpi_high_hint'),
      extraClass: '',
    },
    {
      key: 'risk',
      surface: 'mgr-att-surface--rose border-danger',
      labelClass: 'text-danger-text',
      valueClass: 'text-danger-text',
      label: tUi('kpi_risk_label'),
      value: String(lowAttendanceCount),
      hint: tUi('kpi_risk_hint'),
      extraClass: '',
    },
    {
      key: 'hours',
      surface: 'mgr-att-surface--amber border-warning',
      labelClass: 'text-warning-text',
      valueClass: 'text-warning-text',
      label: tUi('kpi_hours_label'),
      value: `${totalHoursLogged}h`,
      hint: tUi('kpi_hours_hint'),
      extraClass: 'col-span-2 sm:col-span-1',
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3.5">
      {cards.map((card) => (
        <div
          key={card.key}
          className={`${card.surface} ${card.extraClass} relative overflow-hidden p-4 rounded-2xl border shadow-card motion-safe:transition-colors flex flex-col justify-between`}
        >
          <span className={`text-xs font-semibold uppercase tracking-wider ${card.labelClass}`}>
            {card.label}
          </span>
          <div className={`mt-2 text-2xl sm:text-3xl font-extrabold font-mono ${card.valueClass}`}>
            {card.value}
          </div>
          <p className={`text-xs mt-0.5 ${card.labelClass}`}>{card.hint}</p>
        </div>
      ))}
    </div>
  );
}
