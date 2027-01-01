'use client';
// RESPONSIBILITY: Structured WCAG-compliant inputs for branch Working Hours (time pickers / 24x7) & Weekly Holidays (weekday toggles).
// FLOW: CreateModalFields / EditModalFields -> SuperadminBranchesOverviewScheduleFields -> parent string state.

import { useMemo } from 'react';
import { Clock, Calendar } from 'lucide-react';
import {
  BRANCH_WEEKDAYS,
  formatWeeklyHolidays,
  formatWorkingHoursRange,
  isValidBranchWorkingHours,
  parseWeeklyHolidays,
  parseWorkingHours,
  type BranchWeekday,
} from '@/app/frontend_superadmin/superadmin_branches/branches_overview/utils/superadmin_branches_overview_schedule_utils';

interface SuperadminBranchesOverviewScheduleFieldsProps {
  idPrefix: 'create' | 'edit';
  workingHours: string;
  setWorkingHours: (val: string) => void;
  weeklyHolidays: string;
  setWeeklyHolidays: (val: string) => void;
}

export default function SuperadminBranchesOverviewScheduleFields({
  idPrefix,
  workingHours,
  setWorkingHours,
  weeklyHolidays,
  setWeeklyHolidays,
}: SuperadminBranchesOverviewScheduleFieldsProps) {
  const parsedHours = useMemo(() => parseWorkingHours(workingHours), [workingHours]);
  const selectedDays = useMemo(() => parseWeeklyHolidays(weeklyHolidays), [weeklyHolidays]);
  const hoursValid = isValidBranchWorkingHours(workingHours);

  const handleToggle24x7 = (checked: boolean) => {
    setWorkingHours(checked ? '24x7' : formatWorkingHoursRange(parsedHours.start, parsedHours.end, false));
  };

  const handleStartChange = (nextStart: string) => {
    if (!nextStart) return;
    setWorkingHours(formatWorkingHoursRange(nextStart, parsedHours.end, false));
  };

  const handleEndChange = (nextEnd: string) => {
    if (!nextEnd) return;
    setWorkingHours(formatWorkingHoursRange(parsedHours.start, nextEnd, false));
  };

  const handleToggleDay = (day: BranchWeekday) => {
    const exists = selectedDays.includes(day);
    if (!exists && selectedDays.length >= 6) return;
    const next = exists ? selectedDays.filter((d) => d !== day) : [...selectedDays, day];
    setWeeklyHolidays(formatWeeklyHolidays(next));
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
      {/* Working Hours */}
      <div className="p-3 rounded-xl border border-border bg-card space-y-2.5 min-w-0">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <label
            htmlFor={`${idPrefix}-working-hours-start`}
            className="text-xs font-semibold text-text-secondary flex items-center gap-1.5"
          >
            <Clock size={14} className="text-primary-text shrink-0" aria-hidden="true" />
            <span>Working Hours *</span>
          </label>
          <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-primary cursor-pointer select-none">
            <input id="sup-branches-overview-schedule-fields-checkbox" name="sup-branches-overview-schedule-fields-checkbox"
              type="checkbox"
              checked={parsedHours.is24x7}
              onChange={(e) => handleToggle24x7(e.target.checked)}
              data-testid={`superadmin_branches_overview-schedule-${idPrefix}-24x7`}
              className="rounded border-border accent-primary cursor-pointer"
            />
            <span>Open 24×7</span>
          </label>
        </div>

        {parsedHours.is24x7 ? (
          <div className="rounded-xl border border-border bg-surface px-3 py-2 text-xs font-medium text-success-text">
            Open 24 hours, 7 days a week (stored as 24x7)
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label
                htmlFor={`${idPrefix}-working-hours-start`}
                className="block text-[11px] font-medium text-text-secondary mb-1"
              >
                Opening Time
              </label>
              <input
                id={`${idPrefix}-working-hours-start`}
                type="time"
                required
                value={parsedHours.start}
                onChange={(e) => handleStartChange(e.target.value)}
                aria-invalid={!hoursValid}
                data-testid={`superadmin_branches_overview-schedule-${idPrefix}-start`}
                className="w-full min-h-10 rounded-xl border border-border bg-input px-2.5 py-2 text-xs text-text-primary font-mono focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
            </div>
            <div>
              <label
                htmlFor={`${idPrefix}-working-hours-end`}
                className="block text-[11px] font-medium text-text-secondary mb-1"
              >
                Closing Time
              </label>
              <input
                id={`${idPrefix}-working-hours-end`}
                type="time"
                required
                value={parsedHours.end}
                onChange={(e) => handleEndChange(e.target.value)}
                aria-invalid={!hoursValid}
                data-testid={`superadmin_branches_overview-schedule-${idPrefix}-end`}
                className="w-full min-h-10 rounded-xl border border-border bg-input px-2.5 py-2 text-xs text-text-primary font-mono focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
            </div>
          </div>
        )}

        <p className={`text-[11px] ${hoursValid ? 'text-text-secondary' : 'text-danger-text font-semibold'}`} role={hoursValid ? undefined : 'alert'}>
          {hoursValid
            ? `Saved as: ${workingHours}`
            : 'Opening and closing times cannot be identical.'}
        </p>
      </div>

      {/* Weekly Holidays */}
      <div className="p-3 rounded-xl border border-border bg-card space-y-2.5 min-w-0">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="text-xs font-semibold text-text-secondary flex items-center gap-1.5">
            <Calendar size={14} className="text-warning-text shrink-0" aria-hidden="true" />
            <span>Weekly Holidays</span>
          </span>
          <button
            type="button"
            onClick={() => setWeeklyHolidays('None')}
            aria-pressed={selectedDays.length === 0}
            data-testid={`superadmin_branches_overview-schedule-${idPrefix}-holiday-none`}
            className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold motion-safe:transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
              selectedDays.length === 0
                ? 'border-primary bg-primary-subtle text-primary-text'
                : 'border-border bg-surface text-text-secondary hover:bg-surface-hover'
            }`}
          >
            None (Open All Days)
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Select weekly holiday days">
          {BRANCH_WEEKDAYS.map((day) => {
            const active = selectedDays.includes(day);
            const atMax = !active && selectedDays.length >= 6;
            return (
              <button
                key={day}
                type="button"
                aria-pressed={active}
                disabled={atMax}
                onClick={() => handleToggleDay(day)}
                data-testid={`superadmin_branches_overview-schedule-${idPrefix}-holiday-${day.toLowerCase().slice(0, 3)}`}
                className={`min-h-8 px-2.5 py-1 rounded-lg border text-xs font-semibold motion-safe:transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                  active
                    ? 'border-warning-border bg-warning-bg text-warning-text'
                    : 'border-border bg-surface text-text-secondary hover:bg-surface-hover'
                }`}
              >
                {day.slice(0, 3)}
              </button>
            );
          })}
        </div>

        <p className="text-[11px] text-text-secondary">
          Saved as: <span className="font-medium text-text-primary">{weeklyHolidays || 'None'}</span> (max 6 days)
        </p>
      </div>
    </div>
  );
}
