'use client';
// RESPONSIBILITY: Administrative excused-leave approval form with DTO-aligned limits and localization.

import { MANAGER_ATTENDANCE_ABSENTEE_LIMITS } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/constants/ManagerAttendanceAbsenteeReportConstants';
import { FileText } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

const LEAVE_PRESET_KEYS = [
  'leave_preset_village',
  'leave_preset_medical',
  'leave_preset_exam',
  'leave_preset_family',
  'leave_preset_travel',
  'leave_preset_official',
] as const;

interface ManagerAttendanceAbsenteeLeaveSectionProps {
  smartId: string;
  excused?: boolean;
  leaveReason?: string;
  isUpdating?: boolean;
  onMarkExcused?: (smartId: string, reason: string, duration?: string) => void;
  onRevokeExcused?: (smartId: string) => void;
}

export function ManagerAttendanceAbsenteeLeaveSection({
  smartId,
  excused,
  leaveReason,
  isUpdating = false,
  onMarkExcused,
  onRevokeExcused,
}: ManagerAttendanceAbsenteeLeaveSectionProps) {
  const tUi = useTranslations('manager.manager_absentee_report.ui');
  const [selectedPresetKey, setSelectedPresetKey] = useState<(typeof LEAVE_PRESET_KEYS)[number]>(
    LEAVE_PRESET_KEYS[0],
  );
  const [leaveDays, setLeaveDays] = useState('');
  const [isAddingLeave, setIsAddingLeave] = useState(false);
  const [isConfirmingRevoke, setIsConfirmingRevoke] = useState(false);

  return (
    <div className="p-3.5 rounded-xl bg-surface-highlight border border-border space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-text-primary flex items-center gap-1.5">
          <FileText size={14} strokeWidth={2} className="text-text-primary" aria-hidden="true" />
          {tUi('leave_section_title')}
        </span>
        {excused ? (
          isConfirmingRevoke ? (
            <div role="alertdialog" aria-label="Confirm revoke excused leave" className="flex items-center gap-2">
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => setIsConfirmingRevoke(false)}
                className="min-h-11 px-2.5 rounded-lg border border-border bg-card text-xs font-semibold text-text-primary cursor-pointer disabled:opacity-50"
              >
                {tUi('cancel')}
              </button>
              <button
                type="button"
                disabled={isUpdating}
                data-testid="absentee-revoke-confirm-btn"
                onClick={() => { setIsConfirmingRevoke(false); onRevokeExcused?.(smartId); }}
                className="min-h-11 px-2.5 rounded-lg bg-danger text-on-danger text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {tUi('revoke_excused')}
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={isUpdating}
              data-testid="absentee-revoke-trigger-btn"
              onClick={() => setIsConfirmingRevoke(true)}
              className="min-h-11 px-2 text-xs font-semibold text-danger-text hover:underline cursor-pointer disabled:opacity-50"
            >
              {tUi('revoke_excused')}
            </button>
          )
        ) : (
          <button
            type="button"
            onClick={() => setIsAddingLeave((prev) => !prev)}
            className="min-h-11 px-2 text-xs font-semibold text-primary-text hover:underline cursor-pointer"
          >
            {isAddingLeave ? tUi('cancel') : tUi('mark_excused_toggle')}
          </button>
        )}
      </div>

      {excused ? (
        <p className="text-xs text-text-secondary">
          {tUi('excused_summary', { reason: leaveReason || tUi('approved') })}
        </p>
      ) : isAddingLeave ? (
        <div className="space-y-2.5 pt-1">
          <label htmlFor="leave-reason-select" className="text-xs text-text-secondary block">
            {tUi('leave_reason_label')}
          </label>
          <select
            id="leave-reason-select"
            name="leaveReasonPreset"
            value={selectedPresetKey}
            onChange={(e) => setSelectedPresetKey(e.target.value as (typeof LEAVE_PRESET_KEYS)[number])}
            className="w-full min-h-11 text-xs px-3 py-1.5 rounded-lg bg-card border border-border text-text-primary cursor-pointer outline-none focus:ring-2 focus:ring-border-focus"
          >
            {LEAVE_PRESET_KEYS.map((key) => (
              <option key={key} value={key}>
                {tUi(key)}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2">
            <label htmlFor="leave-days-input" className="text-xs text-text-secondary whitespace-nowrap">
              {tUi('leave_duration_label')}
            </label>
            <input
              maxLength={MANAGER_ATTENDANCE_ABSENTEE_LIMITS.LEAVE_DURATION_MAX}
              id="leave-days-input"
              name="leaveDuration"
              type="text"
              placeholder={tUi('leave_duration_placeholder')}
              value={leaveDays}
              onChange={(e) => setLeaveDays(e.target.value)}
              className="w-32 min-h-11 text-xs px-2.5 py-1 rounded-lg bg-card border border-border text-text-primary outline-none focus:ring-2 focus:ring-border-focus"
            />
          </div>

          <button
            type="button"
            disabled={isUpdating}
            onClick={() => {
              const baseReason = tUi(selectedPresetKey);
              const trimmedDur = leaveDays.trim();
              const rawReason = trimmedDur ? `${baseReason} (${trimmedDur})` : baseReason;
              const finalReason = rawReason.slice(0, MANAGER_ATTENDANCE_ABSENTEE_LIMITS.LEAVE_REASON_MAX);
              onMarkExcused?.(smartId, finalReason, trimmedDur || undefined);
              setIsAddingLeave(false);
            }}
            className="w-full min-h-11 text-xs py-2 rounded-lg bg-info hover:opacity-90 text-on-info font-semibold motion-safe:transition-opacity cursor-pointer disabled:opacity-50"
          >
            {tUi('approve_mark_excused')}
          </button>
        </div>
      ) : (
        <p className="text-xs text-text-secondary">{tUi('leave_policy_hint')}</p>
      )}
    </div>
  );
}
