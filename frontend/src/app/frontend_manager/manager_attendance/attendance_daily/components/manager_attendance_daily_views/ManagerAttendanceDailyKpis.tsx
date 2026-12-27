'use client';
// RESPONSIBILITY: Daily attendance KPI strip covering roster, present, absent, late, and overstay counts.

import { MANAGER_ATTENDANCE_DAILY_LIMITS } from '@/app/frontend_manager/manager_attendance/attendance_daily/constants/ManagerAttendanceDailyConstants';
import type { Student } from '@/app/frontend_manager/manager_attendance/attendance_daily/types/ManagerAttendanceDailyComponentTypes';
import { AlertTriangle, Clock, UserCheck, Users, UserX } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ManagerAttendanceDailyKpisProps {
  filtered: Student[];
  dateLabel: string;
  shift: string;
  shiftLabel: (value: string) => string;
  present: number;
  absent: number;
  late: number;
  marked: number;
  isError?: boolean;
}

export function ManagerAttendanceDailyKpis({
  filtered,
  dateLabel,
  shift,
  shiftLabel,
  present,
  absent,
  late,
  marked,
  isError = false,
}: ManagerAttendanceDailyKpisProps) {
  const tUi = useTranslations('manager.manager_attendance.ui');
  const overstayCount = filtered.filter((s) => s.isOverstay).length;
  const needAlerts = filtered.filter(
    (s) => s.consecutiveAbsent >= MANAGER_ATTENDANCE_DAILY_LIMITS.CONSECUTIVE_ABSENT_ALERT,
  ).length;
  const attendedCount = present + late;
  const rate = filtered.length ? Math.round((attendedCount / filtered.length) * 100) : 0;
  const kpiVal = (n: number) => (isError ? '—' : n);

  const cards = [
    {
      id: 'total',
      surface: 'bg-info-bg border-primary',
      tone: 'border-primary bg-primary-subtle text-primary-text',
      badge: tUi('kpi_enrolled_badge'),
      title: tUi('total_students'),
      value: kpiVal(filtered.length),
      valueTone: 'text-text-primary',
      sub: tUi('kpi_total_sub', { shift: shiftLabel(shift), date: dateLabel }),
      Icon: Users,
    },
    {
      id: 'present',
      surface: 'bg-success-bg border-success',
      tone: 'border-success bg-success-bg text-success-text',
      badge: tUi('kpi_present_badge'),
      title: tUi('present'),
      value: kpiVal(present),
      valueTone: 'text-success-text',
      sub: isError ? '—' : tUi('kpi_present_sub', { rate }),
      Icon: UserCheck,
    },
    {
      id: 'absent',
      surface: 'bg-danger-bg border-danger',
      tone: 'border-danger bg-danger-bg text-danger-text',
      badge: tUi('kpi_absent_badge'),
      title: tUi('absent'),
      value: kpiVal(absent),
      valueTone: 'text-danger-text',
      sub: isError ? '—' : `${needAlerts} ${tUi('need_alerts')}`,
      Icon: UserX,
    },
    {
      id: 'late',
      surface: 'bg-warning-bg border-warning',
      tone: 'border-warning bg-warning-bg text-warning-text',
      badge: tUi('kpi_late_badge'),
      title: tUi('late'),
      value: kpiVal(late),
      valueTone: 'text-warning-text',
      sub: isError ? '—' : `${marked}/${filtered.length} ${tUi('marked')}`,
      Icon: Clock,
    },
    {
      id: 'overstay',
      surface: overstayCount > 0 ? 'bg-danger-bg border-danger' : 'bg-info-bg border-primary',
      tone: overstayCount > 0 ? 'border-danger bg-danger-bg text-danger-text' : 'border-primary bg-primary-subtle text-primary-text',
      badge: tUi('kpi_overstay_badge'),
      title: tUi('kpi_overstay_title'),
      value: kpiVal(overstayCount),
      valueTone: overstayCount > 0 ? 'text-danger-text' : 'text-primary-text',
      sub: isError ? '—' : (overstayCount > 0 ? tUi('kpi_overstay_active_sub') : tUi('kpi_overstay_clear_sub')),
      Icon: AlertTriangle,
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-4">
      {cards.map(({ id, surface, tone, badge, title, value, valueTone, sub, Icon }) => (
        <div key={id} className={`${surface} relative overflow-hidden p-4 rounded-2xl border shadow-card flex flex-col justify-between`}>
          <div className="flex justify-between items-start gap-2 mb-3">
            <div className={`p-2.5 rounded-xl border shadow-card ${tone}`}>
              <Icon size={18} strokeWidth={2} aria-hidden="true" />
            </div>
            <span className={`text-xs font-bold tracking-wider uppercase px-2 py-0.5 rounded-full border ${tone}`}>
              {badge}
            </span>
          </div>
          <div>
            <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">{title}</p>
            <h3 className={`text-2xl sm:text-3xl font-extrabold tracking-tight ${valueTone}`}>{value}</h3>
            <p className="mt-1 text-xs text-text-secondary">{sub}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
