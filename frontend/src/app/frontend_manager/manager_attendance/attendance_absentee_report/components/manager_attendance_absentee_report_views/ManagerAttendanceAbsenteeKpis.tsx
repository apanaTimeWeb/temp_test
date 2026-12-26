'use client';
// RESPONSIBILITY: KPI summary cards for absentee counts, risk breakdown, leave, and notified totals.

import { AlertTriangle, Clock, FileCheck, ShieldCheck, Users } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ManagerAttendanceAbsenteeKpisProps {
  totalFiltered: number;
  threshold: string;
  criticalCount: number;
  moderateCount: number;
  onLeaveCount: number;
  notifiedCount: number;
  isError?: boolean;
}

export function ManagerAttendanceAbsenteeKpis({
  totalFiltered,
  threshold,
  criticalCount,
  moderateCount,
  onLeaveCount,
  notifiedCount,
  isError = false,
}: ManagerAttendanceAbsenteeKpisProps) {
  const tUi = useTranslations('manager.manager_absentee_report.ui');
  const daysValue = threshold === 'all' ? '0' : threshold;
  const kpiVal = (v: number) => (isError ? '—' : v);

  const cards = [
    {
      id: 'total',
      surface: 'bg-info-bg border-primary',
      iconWrap: 'bg-primary-subtle text-primary-text border-primary',
      labelClass: 'text-text-secondary',
      valueClass: 'text-text-primary',
      label: tUi('total_absentees'),
      value: kpiVal(totalFiltered),
      sub: tUi('kpi_total_sub', { days: daysValue }),
      Icon: Users,
    },
    {
      id: 'critical',
      surface: 'bg-danger-bg border-danger',
      iconWrap: 'bg-danger-bg text-danger-text border-danger',
      labelClass: 'text-danger-text',
      valueClass: 'text-danger-text',
      label: tUi('kpi_critical'),
      value: kpiVal(criticalCount),
      sub: tUi('kpi_critical_sub'),
      Icon: AlertTriangle,
    },
    {
      id: 'moderate',
      surface: 'bg-warning-bg border-warning',
      iconWrap: 'bg-warning-bg text-warning-text border-warning',
      labelClass: 'text-warning-text',
      valueClass: 'text-warning-text',
      label: tUi('kpi_moderate'),
      value: kpiVal(moderateCount),
      sub: tUi('kpi_moderate_sub'),
      Icon: Clock,
    },
    {
      id: 'leave',
      surface: 'bg-info-bg border-info',
      iconWrap: 'bg-info-bg text-info-text border-info',
      labelClass: 'text-info-text',
      valueClass: 'text-info-text',
      label: tUi('kpi_on_leave'),
      value: kpiVal(onLeaveCount),
      sub: tUi('kpi_on_leave_sub'),
      Icon: FileCheck,
    },
    {
      id: 'notified',
      surface: 'bg-success-bg border-success',
      iconWrap: 'bg-success-bg text-success-text border-success',
      labelClass: 'text-success-text',
      valueClass: 'text-success-text',
      label: tUi('parents_notified'),
      value: kpiVal(notifiedCount),
      sub: isError ? '—' : tUi('kpi_notified_sub', { total: totalFiltered }),
      Icon: ShieldCheck,
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
      {cards.map(({ id, surface, iconWrap, labelClass, valueClass, label, value, sub, Icon }) => (
        <div
          key={id}
          className={`${surface} relative overflow-hidden rounded-2xl border p-4 shadow-card flex flex-col justify-between`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className={`text-xs font-semibold uppercase tracking-wider ${labelClass}`}>
              {label}
            </span>
            <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 shadow-card ${iconWrap}`}>
              <Icon size={18} strokeWidth={2} aria-hidden="true" />
            </div>
          </div>
          <div className="mt-3">
            <div className={`text-2xl sm:text-3xl font-extrabold tracking-tight font-mono ${valueClass}`}>
              {value}
            </div>
            <p className="mt-1 text-xs text-text-secondary">{sub}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
