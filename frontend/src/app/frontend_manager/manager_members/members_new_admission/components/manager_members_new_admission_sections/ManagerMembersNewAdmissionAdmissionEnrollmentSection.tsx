'use client';
// RESPONSIBILITY: Render the members new admission admission enrollment section with live branch shifts, zones, seats, and lockers.
import type { ManagerMembersNewAdmissionAdmissionEnrollmentSectionProps } from '@/app/frontend_manager/manager_members/members_new_admission/types/ManagerMembersNewAdmissionComponentTypes';
import { formatAdmissionInr } from '@/app/frontend_manager/manager_members/members_new_admission/utils/ManagerMembersNewAdmissionStorageAndFormat';
import { SearchableCombobox } from '@/components/ui/combobox/SearchableCombobox';
import { Check, Clock, FileText, IndianRupee, Lock } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';

export type { ManagerMembersNewAdmissionAdmissionEnrollmentSectionProps };

export function ManagerMembersNewAdmissionAdmissionEnrollmentSection({
  register,
  errors,
  setValue,
  watch,
  selectedShifts: propSelectedShifts,
  onToggleShift: propOnToggleShift,
  watchedShift: propWatchedShift,
  liveShifts,
  effectiveMonthlyRate,
  floorOptions,
  seatOptions,
  lockerOptions,
  eligibleShiftIds,
  shiftsLockedByPlan = false,
}: ManagerMembersNewAdmissionAdmissionEnrollmentSectionProps) {
  const tManagerUi = useTranslations('manager.manager_new_admission.ui');
  const watchedShift = propWatchedShift ?? (watch ? watch('shift') : '');
  const watchedFloor = watch ? watch('floor') : '';
  const watchedSeat = watch ? watch('seat') : '';
  const watchedLocker = watch ? watch('locker') : '';

  const internalSelectedShifts = useMemo(() => {
    if (!watchedShift) return [];
    if (watchedShift.includes('+')) {
      return watchedShift.split('+').map((s) => s.trim().replace(/\(.*\)/, '').trim());
    }
    return [watchedShift.replace(/\(.*\)/, '').trim()].filter(Boolean);
  }, [watchedShift]);

  const selectedShifts = propSelectedShifts ?? internalSelectedShifts;
  const shiftsToRender = liveShifts ?? [];

  const handleToggleShift = (shiftId: string) => {
    if (propOnToggleShift) {
      propOnToggleShift(shiftId);
      return;
    }
    const nextShifts = selectedShifts.includes(shiftId)
      ? selectedShifts.filter((s) => s !== shiftId)
      : [...selectedShifts, shiftId];
    setValue?.('shift', nextShifts.join(' + '), { shouldValidate: true, shouldDirty: true });
  };

  const currentTotalMonthlyShiftRate =
    effectiveMonthlyRate ??
    selectedShifts.reduce((acc, shiftId) => {
      const found = shiftsToRender.find((s) => s.id === shiftId || s.name === shiftId);
      return acc + (found?.monthlyPrice ?? 0);
    }, 0);

  return (
    <section className="mgr-card" aria-labelledby="manager-students-admission-enrollment">
      <div className="mgr-card-header">
        <div className="mgr-section-number">02</div>
        <h2 id="manager-students-admission-enrollment" className="mgr-section-title">{tManagerUi('seat_membership')}</h2>
      </div>
      <div className="mgr-card-body space-y-6">
        <div className="space-y-2">
          <label className="mgr-label mgr-label-required flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Clock size={16} className="text-primary-text" />
              <span>Shift Selection (Multiple Allowed)</span>
            </span>
            {shiftsLockedByPlan ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-surface-highlight px-2 py-0.5 text-xs font-semibold text-text-secondary">
                <Lock size={11} aria-hidden="true" /> Locked by Plan
              </span>
            ) : (
              <span className="text-xs text-text-secondary font-normal">
                {eligibleShiftIds && eligibleShiftIds.length > 0
                  ? 'Only plan-eligible shifts selectable'
                  : selectedShifts.length > 1
                    ? `Multi-Shift (${selectedShifts.length} selected)`
                    : 'Select one or more shifts'}
              </span>
            )}
          </label>

          {shiftsToRender.length === 0 ? (
            <p className="rounded-lg border border-border bg-surface px-3 py-2 text-xs text-text-secondary">
              No active branch shifts loaded. Create active shifts in Shifts Management first.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {shiftsToRender.map((shift) => {
                const isSelected = selectedShifts.includes(shift.id);
                const isAllowed = !eligibleShiftIds || eligibleShiftIds.length === 0 || eligibleShiftIds.includes(shift.id) || eligibleShiftIds.includes(shift.name);
                const isDisabled = shiftsLockedByPlan || !isAllowed;
                return (
                  <button
                    type="button"
                    key={shift.id}
                    disabled={isDisabled}
                    onClick={() => { if (!isDisabled) handleToggleShift(shift.id); }}
                    aria-pressed={isSelected}
                    className={`p-3 rounded-xl border text-start flex flex-col justify-between motion-safe:transition-all focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 outline-none ${
                      isDisabled
                        ? isSelected
                          ? 'border-border-focus bg-primary-subtle opacity-90 cursor-not-allowed'
                          : 'border-border bg-surface opacity-45 cursor-not-allowed'
                        : isSelected
                          ? 'border-primary bg-primary-subtle shadow-sm ring-1 ring-focus-ring cursor-pointer'
                          : 'border-border bg-card hover:bg-floating cursor-pointer'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full mb-1">
                      <span className="text-sm font-bold text-primary-text">{shift.name}</span>
                      {shift.monthlyPrice > 0 ? (
                        <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${isSelected ? 'bg-primary text-on-primary' : 'bg-floating text-text-secondary'}`}>
                          {isSelected ? <Check size={12} className="inline mr-0.5" /> : null}
                          {`${formatAdmissionInr(shift.monthlyPrice)}/mo`}
                        </span>
                      ) : isSelected ? (
                        <Check size={14} className="text-primary-text shrink-0" />
                      ) : null}
                    </div>
                    <span className="text-xs text-text-secondary">{shift.hours}</span>
                  </button>
                );
              })}
            </div>
          )}

          {selectedShifts.length > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs min-w-0 w-full">
              <span className="text-text-secondary font-medium min-w-0 break-words">
                Selected: <strong className="text-primary-text">{selectedShifts.join(' + ')}</strong>
              </span>
              {currentTotalMonthlyShiftRate > 0 ? (
                <span className="font-bold text-primary-text flex items-center gap-1 shrink-0 self-start sm:self-auto">
                  <IndianRupee size={12} />
                  <span>{`Base: ${formatAdmissionInr(currentTotalMonthlyShiftRate)} / mo`}</span>
                </span>
              ) : null}
            </div>
          )}

          <input type="hidden" {...register('shift')} />
          {errors.shift && <p id="admission-shift-error" className="mgr-error text-danger text-xs mt-1" role="alert">{errors.shift.message}</p>}
        </div>

        <div className="mgr-form-grid">
          <div className="mgr-form-field">
            <label className="mgr-label" htmlFor="admission-floor">Floor / Zone Filter</label>
            <SearchableCombobox
              id="admission-floor"
              options={floorOptions ?? []}
              value={watchedFloor}
              onChange={(val) => setValue?.('floor', val, { shouldValidate: true, shouldDirty: true })}
              placeholder="All Floors / Zones..."
              searchPlaceholder="Search floor or zone..."
            />
          </div>

          <div className="mgr-form-field">
            <label className="mgr-label mgr-label-required" htmlFor="admission-seat">
              {tManagerUi('seat_number')}
            </label>
            <SearchableCombobox
              id="admission-seat"
              options={seatOptions ?? []}
              value={watchedSeat}
              onChange={(val) => setValue?.('seat', val, { shouldValidate: true, shouldDirty: true })}
              placeholder="Search / Select Available Seat..."
              searchPlaceholder="Search seat (e.g. S-01, S-12)..."
              aria-invalid={Boolean(errors.seat)}
              aria-describedby={errors.seat ? 'admission-seat-error' : undefined}
            />
            {errors.seat && <p id="admission-seat-error" className="mgr-error text-danger text-xs mt-1" role="alert">{errors.seat.message}</p>}
          </div>

          <div className="mgr-form-field">
            <label className="mgr-label" htmlFor="admission-locker">{tManagerUi('locker_optional')}</label>
            <div className="flex items-center gap-2">
              <div className="flex-1 min-w-0">
                <SearchableCombobox
                  id="admission-locker"
                  options={lockerOptions ?? []}
                  value={watchedLocker}
                  onChange={(val) => setValue?.('locker', val, { shouldValidate: true, shouldDirty: true })}
                  placeholder="Select Locker (Optional)..."
                  searchPlaceholder="Search locker (e.g. L-01)..."
                />
              </div>
              {watchedLocker && (
                <input id="man-members-new-admission-admission-enroll-selected-locker-monthly-pric" name="man-members-new-admission-admission-enroll-selected-locker-monthly-pric"
                  type="text"
                  readOnly
                  aria-label="Selected locker monthly price"
                  data-testid="admission-locker-price-readonly"
                  value={
                    (lockerOptions ?? []).find((o) => o.value === watchedLocker)?.badge ?? '—'
                  }
                  className="mgr-input w-28 shrink-0 text-center bg-floating cursor-not-allowed text-xs font-bold text-primary-text font-mono"
                />
              )}
            </div>
          </div>

          <div className="mgr-form-field">
            <label className="mgr-label" htmlFor="admission-shift-summary">Consolidated Shift</label>
            <div className="mgr-input-icon-wrap">
              <FileText size={18} strokeWidth={2} className="mgr-input-icon" />
              <input name="admission_shift_summary" maxLength={100}
                id="admission-shift-summary"
                type="text"
                readOnly
                value={watchedShift || 'No shift selected'}
                className="mgr-input mgr-input-with-icon bg-floating cursor-not-allowed text-xs font-semibold"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
