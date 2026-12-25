'use client';

import { ADMIN_STAFF_SHIFTS } from '@/app/frontend_admin/admin_staff/staff_attendance/constants/admin_staff_attendance.constants';
import type {
StaffRosterSlot,
} from '@/app/frontend_admin/admin_staff/staff_attendance/schemas/AdminStaffAttendanceSchema';
import {
Building2,
Calendar,
Moon,
Sun,
Sunset,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { AdminStaffAttendanceLeavesSection } from '@/app/frontend_admin/admin_staff/staff_attendance/components/AdminStaffAttendanceLeavesSection';

export { AdminStaffAttendanceLeavesSection };

interface Props {
  slots: StaffRosterSlot[];
}

export function AdminStaffAttendanceRosterSection({ slots }: Props) {
  const t = useTranslations('ADMIN_STAFF_ATTENDANCE');
  const tOr = (key: string, fallback: string, values?: Record<string, string | number>) =>
    typeof t.has === 'function' && t.has(key) ? t(key, values) : fallback;

  if (slots.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card p-12 text-center">
        <Calendar className="h-10 w-10 text-text-disabled" />
        <h3 className="mt-3 text-base font-semibold text-text-primary">{t('ROSTER_EMPTY_TITLE')}</h3>
        <p className="mt-1 text-sm text-text-secondary">{t('ROSTER_EMPTY_DESC')}</p>
      </div>
    );
  }

  const shiftIcons = {
    MORNING: Sun,
    EVENING: Sunset,
    NIGHT: Moon,
  };

  const knownCodes = new Set<string>(ADMIN_STAFF_SHIFTS.map((sd) => sd.code));
  const otherSlots = slots.filter((s) => !knownCodes.has(s.shiftType));

  return (
    <div className="grid gap-6 md:grid-cols-3">
      {ADMIN_STAFF_SHIFTS.map((shiftDef) => {
        const matchingSlots = slots.filter((s) => s.shiftType === shiftDef.code);
        const Icon = shiftIcons[shiftDef.code] || Sun;

        return (
          <section key={shiftDef.id} aria-label={tOr(`SHIFT_${shiftDef.code}`, shiftDef.name)} className="flex flex-col rounded-xl border border-border bg-card shadow-sm min-w-0">
            {/* Shift Card Header */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface px-4 py-3">
              <div className="flex items-center gap-2 min-w-0">
                <Icon size={18} className="text-primary-text shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-text-primary truncate">{tOr(`SHIFT_${shiftDef.code}`, shiftDef.name)}</h3>
                  <span className="text-xs text-text-secondary">{shiftDef.timing}</span>
                </div>
              </div>
              <span className="shrink-0 rounded-full bg-primary-subtle px-2.5 py-0.5 text-xs font-semibold text-primary-text">
                {tOr('ROSTER_STAFF_COUNT', `${matchingSlots.length} Staff`, { count: matchingSlots.length })}
              </span>
            </div>

            {/* Shift Staff List */}
            <div className="divide-y divide-border p-3 flex-1">
              {matchingSlots.length === 0 ? (
                <p className="py-6 text-center text-xs text-text-secondary">{tOr('ROSTER_NO_STAFF', 'No staff assigned to this shift')}</p>
              ) : (
                matchingSlots.map((slot) => (
                  <article key={slot.id} className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 py-2.5 first:pt-0 last:pb-0 min-w-0">
                    <div className="min-w-0">
                      <h4 className="text-sm font-medium text-text-primary break-words">{slot.staffName}</h4>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2">
                        <span className="rounded border border-border bg-surface px-1.5 py-0.5 text-xs font-medium text-text-secondary">
                          {slot.role}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs text-text-secondary">
                          <Building2 size={11} aria-hidden="true" />
                          {slot.branchName}
                        </span>
                      </div>
                    </div>

                    {/* Active Days Pills */}
                    <div className="flex flex-wrap sm:justify-end gap-1 sm:max-w-36" aria-label={`${slot.staffName} active days`}>
                      {slot.daysActive.map((d) => (
                        <span
                          key={d}
                          className="rounded border border-border bg-card px-1.5 py-0.5 text-xs font-semibold text-text-primary"
                        >
                          {d}
                        </span>
                      ))}
                    </div>
                  </article>
                ))
              )}
            </div>
          </section>
        );
      })}
      {otherSlots.length > 0 && (
        <section aria-label={tOr('ROSTER_OTHER_SHIFTS', 'Other / Custom Shifts')} className="flex flex-col rounded-xl border border-border bg-card shadow-sm md:col-span-3 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface px-4 py-3">
            <div className="flex items-center gap-2"><Calendar size={18} className="text-primary-text shrink-0" aria-hidden="true" /><h3 className="text-sm font-semibold text-text-primary">{tOr('ROSTER_OTHER_SHIFTS', 'Other / Custom Shifts')}</h3></div>
            <span className="rounded-full bg-primary-subtle px-2.5 py-0.5 text-xs font-semibold text-primary-text">{tOr('ROSTER_STAFF_COUNT', `${otherSlots.length} Staff`, { count: otherSlots.length })}</span>
          </div>
          <div className="divide-y divide-border p-3">
            {otherSlots.map((slot) => (
              <article key={slot.id} className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 py-2.5 first:pt-0 last:pb-0 min-w-0">
                <div className="min-w-0"><h4 className="text-sm font-medium text-text-primary break-words">{slot.staffName}</h4><div className="mt-0.5 flex flex-wrap items-center gap-2"><span className="rounded border border-border bg-surface px-1.5 py-0.5 text-xs font-medium text-text-secondary">{slot.shiftType}</span><span className="text-xs text-text-secondary">{slot.timing}</span></div></div>
                <div className="flex flex-wrap sm:justify-end gap-1 sm:max-w-36" aria-label={`${slot.staffName} active days`}>{slot.daysActive.map((d) => <span key={d} className="rounded border border-border bg-card px-1.5 py-0.5 text-xs font-semibold text-text-primary">{d}</span>)}</div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default AdminStaffAttendanceRosterSection;
