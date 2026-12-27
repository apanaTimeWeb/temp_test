'use client';

// RESPONSIBILITY: Top-of-form Plan selector (with Manual / Without Plan option), offers button, locked-plan banner, and Manual durationDays input.
// FLOW: AdmissionForm -> ManagerMembersNewAdmissionPlanSelectorSection -> updates form plan / durationDays

import {
  MANUAL_DURATION_DEFAULT_DAYS,
  MANUAL_DURATION_QUICK_PRESETS,
  MANUAL_PLAN_VALUE,
  isShiftBoundAdmissionPlan,
  parseAdmissionDurationDays,
} from '@/app/frontend_manager/manager_members/members_new_admission/constants/ManagerMembersNewAdmissionManualMode';
import type { LiveAdmissionOptionsState } from '@/app/frontend_manager/manager_members/members_new_admission/hooks/useManagerMembersNewAdmissionLiveData';
import type { ManagerMembersNewAdmissionAdmissionFormValues } from '@/app/frontend_manager/manager_members/members_new_admission/schemas/ManagerMembersNewAdmissionAdmissionSchema';
import { formatAdmissionInr } from '@/app/frontend_manager/manager_members/members_new_admission/utils/ManagerMembersNewAdmissionStorageAndFormat';
import { SearchableCombobox } from '@/components/ui/combobox/SearchableCombobox';
import { Calendar, Lock, Sparkles, Tag } from 'lucide-react';
import { useMemo } from 'react';
import type { FieldErrors, UseFormRegister, UseFormSetValue } from 'react-hook-form';

type AdmissionPlanOption = LiveAdmissionOptionsState['plans'][number];
type AdmissionShiftOption = LiveAdmissionOptionsState['shifts'][number];

interface ManagerMembersNewAdmissionPlanSelectorSectionProps {
  register: UseFormRegister<ManagerMembersNewAdmissionAdmissionFormValues>;
  errors: FieldErrors<ManagerMembersNewAdmissionAdmissionFormValues>;
  setValue: UseFormSetValue<ManagerMembersNewAdmissionAdmissionFormValues>;
  plans: AdmissionPlanOption[];
  shifts: AdmissionShiftOption[];
  watchedPlan: string;
  watchedDurationDays: string;
  selectedPlan: AdmissionPlanOption | null;
  onPlanChoiceChange: (value: string) => void;
  onOpenOffersModal: () => void;
}

export function ManagerMembersNewAdmissionPlanSelectorSection({
  register,
  errors,
  setValue,
  plans,
  shifts,
  watchedPlan,
  watchedDurationDays,
  selectedPlan,
  onPlanChoiceChange,
  onOpenOffersModal,
}: ManagerMembersNewAdmissionPlanSelectorSectionProps) {
  const isManualMode = !selectedPlan;
  const activeDurationDays = selectedPlan
    ? selectedPlan.durationDays
    : parseAdmissionDurationDays(watchedDurationDays, MANUAL_DURATION_DEFAULT_DAYS);

  const comboboxOptions = useMemo(
    () => [
      {
        value: MANUAL_PLAN_VALUE,
        label: 'Manual / Without Plan (Custom Days & Shifts)',
        badge: 'Custom',
      },
      ...plans.map((p) => {
        const priceMajor = Number(p.priceMinor || 0) / 100;
        const save = p.comparePriceMinor && p.comparePriceMinor > p.priceMinor
          ? `Save ${formatAdmissionInr((p.comparePriceMinor - p.priceMinor) / 100)}`
          : undefined;
        return {
          value: p.name,
          label: `${p.name} — ${formatAdmissionInr(priceMajor)} (${p.durationDays}d)`,
          badge: save || (isShiftBoundAdmissionPlan(p) ? 'Offer' : `${p.durationDays}d`),
        };
      }),
    ],
    [plans],
  );

  const boundShiftNames = useMemo(() => {
    if (!selectedPlan || !isShiftBoundAdmissionPlan(selectedPlan)) return [];
    const ids = new Set((selectedPlan.applicableShiftIds ?? []).map((id) => id.toLowerCase()));
    return shifts.filter((s) => ids.has(s.id.toLowerCase())).map((s) => s.name);
  }, [selectedPlan, shifts]);

  const savingsMajor = selectedPlan && selectedPlan.comparePriceMinor && selectedPlan.comparePriceMinor > selectedPlan.priceMinor
    ? (selectedPlan.comparePriceMinor - selectedPlan.priceMinor) / 100
    : 0;

  return (
    <section className="mgr-card" aria-labelledby="manager-admission-plan-mode-title">
      <div className="mgr-card-header flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className="mgr-section-number">00</div>
          <div>
            <h2 id="manager-admission-plan-mode-title" className="mgr-section-title">Plan &amp; Duration Selection</h2>
            <p className="text-xs text-text-secondary">Choose a library offer plan to auto-lock shifts &amp; validity, or pick Manual for custom days.</p>
          </div>
        </div>
        {plans.length > 0 && (
          <button
            type="button"
            onClick={onOpenOffersModal}
            data-testid="manager_members_new_admission-plan-view-offers-btn"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border-focus bg-primary-subtle px-3.5 py-2 text-xs font-bold text-primary-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            <Sparkles size={14} aria-hidden="true" />
            <span>View Plans &amp; Offers ({plans.length})</span>
          </button>
        )}
      </div>

      <div className="mgr-card-body space-y-4">
        <div className="mgr-form-grid">
          <div className="mgr-form-field">
            <label className="mgr-label" htmlFor="admission-plan">Membership Plan</label>
            <SearchableCombobox
              id="admission-plan"
              options={comboboxOptions}
              value={watchedPlan || MANUAL_PLAN_VALUE}
              onChange={onPlanChoiceChange}
              placeholder="Select a Plan or Manual..."
              searchPlaceholder="Search active plans..."
            />
          </div>

          <div className="mgr-form-field">
            <label className="mgr-label flex items-center justify-between" htmlFor="admission-duration-days">
              <span className="flex items-center gap-1.5">
                <Calendar size={14} className="text-primary-text" aria-hidden="true" />
                <span>Duration (Days)</span>
              </span>
              {selectedPlan ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-surface-highlight px-2 py-0.5 text-xs font-semibold text-text-secondary">
                  <Lock size={11} aria-hidden="true" /> Locked by Plan
                </span>
              ) : (
                <span className="text-xs font-normal text-text-secondary">Default: 30 days (min 1d)</span>
              )}
            </label>
            {selectedPlan ? (
              <input
                key="admission-duration-days-locked"
                id="admission-duration-days"
                type="number"
                readOnly
                value={activeDurationDays}
                aria-readonly="true"
                className="mgr-input bg-floating cursor-not-allowed font-mono font-semibold text-text-primary"
              />
            ) : (
              <input
                key="admission-duration-days-manual"
                id="admission-duration-days"
                type="number"
                min={1}
                max={730}
                step={1}
                onKeyDown={(e) => { if (['-', '+', 'e', 'E', '.'].includes(e.key)) e.preventDefault(); }}
                {...register('durationDays')}
                placeholder={String(MANUAL_DURATION_DEFAULT_DAYS)}
                aria-invalid={Boolean(errors.durationDays)}
                className="mgr-input font-mono font-semibold"
              />
            )}
            {errors.durationDays && (
              <p id="admission-duration-days-error" className="mgr-error text-danger text-xs mt-1" role="alert">
                {errors.durationDays.message}
              </p>
            )}
          </div>
        </div>

        {isManualMode ? (
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-surface-highlight px-3 py-2.5">
            <span className="text-xs font-semibold text-text-secondary me-1">Quick days:</span>
            {MANUAL_DURATION_QUICK_PRESETS.map((preset) => {
              const isActive = activeDurationDays === preset.days;
              return (
                <button
                  key={preset.days}
                  type="button"
                  onClick={() => setValue('durationDays', String(preset.days), { shouldValidate: true, shouldDirty: true })}
                  aria-pressed={isActive}
                  className={`min-h-11 rounded-lg border px-3 text-xs font-semibold motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer ${
                    isActive
                      ? 'border-border-focus bg-primary-subtle text-primary-text'
                      : 'border-border bg-card text-text-secondary hover:bg-surface-hover hover:text-text-primary'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-border-focus bg-primary-subtle px-4 py-3 text-xs">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <Lock size={14} className="text-primary-text shrink-0" aria-hidden="true" />
              <span className="font-bold text-primary-text">{selectedPlan.name}</span>
              <span className="text-text-primary">
                {formatAdmissionInr(Number(selectedPlan.priceMinor || 0) / 100)} / {selectedPlan.durationDays} days
              </span>
              {savingsMajor > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full border border-success bg-success-bg px-2 py-0.5 font-bold text-success-text">
                  <Tag size={11} aria-hidden="true" /> Save {formatAdmissionInr(savingsMajor)}
                </span>
              )}
              {boundShiftNames.length > 0 && (
                <span className="text-text-secondary">
                  ({selectedPlan.shiftSelectionMode === 'ALL_COMBO' ? 'Locked combo' : 'Eligible'}: {boundShiftNames.join(selectedPlan.shiftSelectionMode === 'ALL_COMBO' ? ' + ' : ' / ')})
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => onPlanChoiceChange(MANUAL_PLAN_VALUE)}
              data-testid="manager_members_new_admission-plan-switch-manual-btn"
              className="min-h-11 shrink-0 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer self-start sm:self-auto"
            >
              Switch to Manual
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
