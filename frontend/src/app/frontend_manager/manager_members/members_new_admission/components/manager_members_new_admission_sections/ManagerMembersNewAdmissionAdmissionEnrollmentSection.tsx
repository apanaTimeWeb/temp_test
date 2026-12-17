'use client';
// RESPONSIBILITY: Render the members new admission admission enrollment section with multi-shift support.
import {
  MANAGER_ADMISSION_FLOOR_OPTIONS,
  MANAGER_ADMISSION_LOCKER_OPTIONS,
  MANAGER_ADMISSION_SEAT_OPTIONS,
} from '@/app/frontend_manager/manager_members/members_new_admission/config/manager_members_new_admission_options';
import type { ManagerMembersNewAdmissionAdmissionEnrollmentSectionProps } from '@/app/frontend_manager/manager_members/members_new_admission/types/ManagerMembersNewAdmissionComponentTypes';
import { formatAdmissionInr } from '@/app/frontend_manager/manager_members/members_new_admission/utils/ManagerMembersNewAdmissionStorageAndFormat';
import { SearchableCombobox } from '@/components/ui/combobox/SearchableCombobox';
import type { LibraryPricingConfig } from '@/app/frontend_manager/manager_members/members_new_admission/types/ManagerMembersNewAdmissionPricingTypes';
import { getLibraryPricingConfig } from '@/app/frontend_manager/manager_members/members_new_admission/utils/ManagerMembersNewAdmissionPricingStorage';
import { Check,Clock,FileText,IndianRupee } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect,useMemo,useState } from 'react';

export type { ManagerMembersNewAdmissionAdmissionEnrollmentSectionProps };

export function ManagerMembersNewAdmissionAdmissionEnrollmentSection({
  register,
  errors,
  setValue,
  watch,
  selectedShifts: propSelectedShifts,
  onToggleShift: propOnToggleShift,
  watchedShift: propWatchedShift,
  seatOptions,
  lockerOptions,
}: ManagerMembersNewAdmissionAdmissionEnrollmentSectionProps) {
  const tManagerUi = useTranslations('manager.manager_new_admission.ui');
  const watchedShift = propWatchedShift ?? (watch ? watch('shift') : '');
  const watchedFloor = watch ? watch('floor') : '';
  const watchedSeat = watch ? watch('seat') : '';
  const watchedLocker = watch ? watch('locker') : '';
  const [pricingConfig, setPricingConfig] = useState<LibraryPricingConfig>(() => getLibraryPricingConfig());

  useEffect(() => {
    const handleUpdate = () => setPricingConfig(getLibraryPricingConfig());
    window.addEventListener('library_pricing_updated', handleUpdate);
    return () => window.removeEventListener('library_pricing_updated', handleUpdate);
  }, []);

  // Derive selected shifts directly from react-hook-form watchedShift
  const internalSelectedShifts = useMemo(() => {
    if (!watchedShift) return [];
    if (watchedShift.includes('+')) {
      return watchedShift.split('+').map(s => s.trim().replace(/\(.*\)/, '').trim());
    }
    return [watchedShift.replace(/\(.*\)/, '').trim()].filter(Boolean);
  }, [watchedShift]);

  const selectedShifts = propSelectedShifts ?? internalSelectedShifts;

  const handleToggleShift = (shiftId: string) => {
    if (propOnToggleShift) {
      propOnToggleShift(shiftId);
      return;
    }
    let nextShifts: string[];

    if (shiftId === 'Full Day') {
      nextShifts = selectedShifts.includes('Full Day') ? [] : ['Full Day'];
    } else {
      const filtered = selectedShifts.filter(s => s !== 'Full Day');
      if (filtered.includes(shiftId)) {
        nextShifts = filtered.filter(s => s !== shiftId);
      } else {
        nextShifts = [...filtered, shiftId];
      }
    }

    let consolidated = '';
    if (nextShifts.length === 0) {
      consolidated = '';
    } else {
      consolidated = nextShifts.join(' + ');
    }

    if (setValue) {
      setValue('shift', consolidated, { shouldValidate: true, shouldDirty: true });
    }
  };

  const shiftsToRender = pricingConfig.shifts;
  const currentTotalMonthlyShiftRate = selectedShifts.includes('Full Day')
    ? (pricingConfig.shifts.find(s => s.id === 'Full Day')?.monthlyPrice ?? 1500)
    : selectedShifts.reduce((acc, shiftId) => {
      const found = pricingConfig.shifts.find(s => s.id === shiftId);
      return acc + (found?.monthlyPrice ?? 700);
    }, 0);

  return (
    <section className="mgr-card" aria-labelledby="manager-students-admission-enrollment">
      <div className="mgr-card-header">
        <div className="mgr-section-number">02</div>
        <h2 id="manager-students-admission-enrollment" className="mgr-section-title">{tManagerUi('seat_membership')}</h2>
      </div>
      <div className="mgr-card-body space-y-6">
        {/* Multi-Shift Selection Pills */}
        <div className="space-y-2">
          <label className="mgr-label mgr-label-required flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Clock size={16} className="text-primary" />
              <span>Shift Selection (Multiple Allowed)</span>
            </span>
            <span className="text-xs text-text-secondary font-normal">
              {selectedShifts.length > 1 ? `Multi-Shift (${selectedShifts.length} selected)` : 'Select one or more shifts'}
            </span>
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {shiftsToRender.map((shift) => {
              const isSelected = selectedShifts.includes(shift.id);
              return (
                <button
                  type="button"
                  key={shift.id}
                  onClick={() => handleToggleShift(shift.id)}
                  aria-pressed={isSelected}
                  className={`p-3 rounded-xl border text-left flex flex-col justify-between motion-safe:transition-all focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 outline-none cursor-pointer ${isSelected
                    ? 'border-primary bg-primary-subtle shadow-sm ring-1 ring-focus-ring'
                    : 'border-border bg-card hover:bg-floating'
                    }`}
                >
                  <div className="flex items-center justify-between w-full mb-1">
                    <span className={`text-sm font-bold ${isSelected ? 'text-primary' : 'text-primary'}`}>
                      {shift.name}
                    </span>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${isSelected ? 'bg-primary text-on-primary' : 'bg-floating text-text-secondary'
                      }`}>
                      {isSelected ? <Check size={12} className="inline mr-0.5" /> : null}
                      {`${formatAdmissionInr(shift.monthlyPrice)}/mo`}
                    </span>
                  </div>
                  <span className="text-xs text-text-secondary">{shift.hours}</span>
                </button>
              );
            })}
          </div>

          {selectedShifts.length > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs min-w-0 w-full">
              <span className="text-text-secondary font-medium min-w-0 break-words">
                Selected: <strong className="text-primary">{selectedShifts.join(' + ')}</strong>
                {selectedShifts.length > 1 && !selectedShifts.includes('Full Day') ? (
                  <span className="ml-1 text-success-text font-bold">({pricingConfig.multiShiftDiscountPercent}% Combo Discount Applies)</span>
                ) : null}
              </span>
              <span className="font-bold text-primary flex items-center gap-1 shrink-0 self-start sm:self-auto">
                <IndianRupee size={12} />
                <span>{`Base: ${formatAdmissionInr(currentTotalMonthlyShiftRate)} / mo`}</span>
              </span>
            </div>
          )}

          {/* Hidden or synced shift input for react-hook-form */}
          <input type="hidden" {...register('shift')} />
          {errors.shift && <p className="mgr-error text-danger text-xs mt-1" role="alert">{errors.shift.message}</p>}
        </div>

        <div className="mgr-form-grid">
          {/* Floor Selection */}
          <div className="mgr-form-field">
            <label className="mgr-label" htmlFor="admission-floor">Floor Allotment</label>
            <SearchableCombobox
              id="admission-floor"
              options={MANAGER_ADMISSION_FLOOR_OPTIONS}
              value={watchedFloor}
              onChange={(val) => setValue?.('floor', val, { shouldValidate: true, shouldDirty: true })}
              placeholder="Select Floor (Optional)..."
              searchPlaceholder="Search floor..."
            />
          </div>

          {/* Seat Number Selection */}
          <div className="mgr-form-field">
            <label className="mgr-label mgr-label-required" htmlFor="admission-seat">
              {tManagerUi('seat_number')}
            </label>
            <SearchableCombobox
              id="admission-seat"
              options={seatOptions ?? MANAGER_ADMISSION_SEAT_OPTIONS}
              value={watchedSeat}
              onChange={(val) => setValue?.('seat', val, { shouldValidate: true, shouldDirty: true })}
              placeholder="Search / Select Available Seat..."
              searchPlaceholder="Search seat (e.g. S-01, S-12)..."
            />
            {errors.seat && <p className="mgr-error text-danger text-xs mt-1" role="alert">{errors.seat.message}</p>}
          </div>

          {/* Locker Selection */}
          <div className="mgr-form-field">
            <label className="mgr-label" htmlFor="admission-locker">{tManagerUi('locker_optional')}</label>
            <SearchableCombobox
              id="admission-locker"
              options={lockerOptions ?? MANAGER_ADMISSION_LOCKER_OPTIONS}
              value={watchedLocker}
              onChange={(val) => setValue?.('locker', val, { shouldValidate: true, shouldDirty: true })}
              placeholder="Select Locker (Optional)..."
              searchPlaceholder="Search locker (e.g. L-01)..."
            />
          </div>

          {/* Direct Shift Selector Fallback / Confirmation */}
          <div className="mgr-form-field">
            <label className="mgr-label" htmlFor="admission-shift-summary">Consolidated Shift</label>
            <div className="mgr-input-icon-wrap">
              <FileText size={18} strokeWidth={2} className="mgr-input-icon" />
              <input maxLength={100}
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
