'use client';

// RESPONSIBILITY: Accessible z-30 offer popup showing active plans (all or filtered by clicked shift) for Manager pitching.
// FLOW: AdmissionForm -> ManagerMembersNewAdmissionPlanOfferModal -> onSelectPlan | onContinueManual

import { isShiftBoundAdmissionPlan } from '@/app/frontend_manager/manager_members/members_new_admission/constants/ManagerMembersNewAdmissionManualMode';
import type { LiveAdmissionOptionsState } from '@/app/frontend_manager/manager_members/members_new_admission/hooks/useManagerMembersNewAdmissionLiveData';
import { formatAdmissionInr } from '@/app/frontend_manager/manager_members/members_new_admission/utils/ManagerMembersNewAdmissionStorageAndFormat';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { CheckCircle2, Clock, Layers, Sparkles, Tag, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

type AdmissionPlanOption = LiveAdmissionOptionsState['plans'][number];
type AdmissionShiftOption = LiveAdmissionOptionsState['shifts'][number];

interface ManagerMembersNewAdmissionPlanOfferModalProps {
  isOpen: boolean;
  plans: AdmissionPlanOption[];
  shifts: AdmissionShiftOption[];
  filterShiftId: string | null;
  filterShiftName: string | null;
  activePlanName: string;
  onSelectPlan: (plan: AdmissionPlanOption) => void;
  onContinueManual: () => void;
  onClose: () => void;
}

export function ManagerMembersNewAdmissionPlanOfferModal({
  isOpen,
  plans,
  shifts,
  filterShiftId,
  filterShiftName,
  activePlanName,
  onSelectPlan,
  onContinueManual,
  onClose,
}: ManagerMembersNewAdmissionPlanOfferModalProps) {
  const [mounted, setMounted] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const prevFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => { setMounted(true); }, []);
  useEffect(() => { if (isOpen) setShowAll(false); }, [isOpen, filterShiftId]);
  useModalScrollLock(isOpen);

  useEffect(() => {
    if (!isOpen) return;
    prevFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialogRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (prevFocusRef.current?.isConnected) prevFocusRef.current.focus();
    };
  }, [isOpen, onClose]);

  const shiftNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of shifts) map.set(s.id.toLowerCase(), s.name);
    return map;
  }, [shifts]);

  const visiblePlans = useMemo(() => {
    if (!filterShiftId || showAll) return plans;
    const target = filterShiftId.toLowerCase();
    return plans.filter((p) => {
      if (!isShiftBoundAdmissionPlan(p)) return true;
      return (p.applicableShiftIds ?? []).some((id) => id.toLowerCase() === target);
    });
  }, [plans, filterShiftId, showAll]);

  if (!mounted || !isOpen) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop backdrop-blur-sm p-3 sm:p-4 overflow-y-auto motion-safe:animate-in fade-in motion-safe:duration-200"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="admission-plan-offers-title"
        data-testid="manager_members_new_admission-offers-modal"
        className="w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden rounded-2xl border border-border bg-overlay text-text-primary shadow-dialog focus-visible:outline-none"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border bg-card px-5 py-4">
          <div className="flex items-start gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border-focus bg-primary-subtle text-primary-text">
              <Sparkles size={18} strokeWidth={2} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 id="admission-plan-offers-title" className="text-base font-bold text-text-primary">
                {filterShiftName && !showAll ? `Active Plans for ${filterShiftName}` : 'Available Membership Plans & Offers'}
              </h2>
              <p className="mt-0.5 text-xs text-text-secondary">
                Share these active offers with the student before admission. Selecting a plan auto-locks its shifts and validity days.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close offers modal"
            className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg text-text-secondary hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {filterShiftId && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface-highlight px-3 py-2 text-xs">
              <span className="text-text-secondary">
                {showAll
                  ? 'Showing all active library plans.'
                  : `Filtered by shift: ${filterShiftName ?? 'Selected Shift'} (${visiblePlans.length} matching)`}
              </span>
              <button
                type="button"
                onClick={() => setShowAll((prev) => !prev)}
                className="min-h-11 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-primary-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
              >
                {showAll ? `Filter by ${filterShiftName ?? 'Shift'}` : `Show All Plans (${plans.length})`}
              </button>
            </div>
          )}

          {visiblePlans.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-card p-6 text-center text-xs text-text-secondary">
              No active plans match this shift right now. You can continue with Manual / Without Plan pricing.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {visiblePlans.map((plan) => {
                const priceMajor = Number(plan.priceMinor || 0) / 100;
                const compareMajor = plan.comparePriceMinor && plan.comparePriceMinor > plan.priceMinor ? Number(plan.comparePriceMinor) / 100 : null;
                const savingsMajor = compareMajor !== null ? compareMajor - priceMajor : 0;
                const shiftBound = isShiftBoundAdmissionPlan(plan);
                const boundNames = (plan.applicableShiftIds ?? [])
                  .map((id) => shiftNameById.get(id.toLowerCase()))
                  .filter((name): name is string => Boolean(name));
                const isSelected = activePlanName === plan.name || activePlanName === plan.id;
                const ruleLabel = !shiftBound
                  ? 'All Shifts'
                  : plan.shiftSelectionMode === 'ALL_COMBO'
                    ? 'Combo Bundle'
                    : plan.shiftSelectionMode === 'ANY_ONE'
                      ? 'Any 1 Shift'
                      : 'Flexible (1+)';

                return (
                  <div
                    key={plan.id}
                    className={`flex flex-col justify-between rounded-2xl border p-4 motion-safe:transition-colors ${
                      isSelected ? 'border-border-focus bg-primary-subtle' : 'border-border bg-card hover:border-border-focus'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-bold text-text-primary leading-snug">{plan.name}</h3>
                        <span className="shrink-0 rounded-full border border-border bg-surface-highlight px-2 py-0.5 text-xs font-semibold text-text-secondary">
                          {ruleLabel}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="text-xl font-extrabold text-text-primary">{formatAdmissionInr(priceMajor)}</span>
                        {compareMajor !== null && (
                          <span className="text-xs text-text-secondary line-through">{formatAdmissionInr(compareMajor)}</span>
                        )}
                        {savingsMajor > 0 && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-success bg-success-bg px-2 py-0.5 text-xs font-bold text-success-text">
                            <Tag size={11} aria-hidden="true" /> Save {formatAdmissionInr(savingsMajor)}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-text-secondary">
                        <span className="inline-flex items-center gap-1 rounded-md bg-surface-highlight px-2 py-0.5 font-medium text-text-primary">
                          <Clock size={12} className="text-primary-text" aria-hidden="true" />
                          {plan.durationDays} days
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-md bg-surface-highlight px-2 py-0.5">
                          <Layers size={12} className="text-info-text" aria-hidden="true" />
                          {boundNames.length > 0 ? boundNames.join(plan.shiftSelectionMode === 'ALL_COMBO' ? ' + ' : ' / ') : 'Any active shift'}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectPlan(plan)}
                      data-testid={`manager_members_new_admission-offers-apply-${plan.id}`}
                      className={`mt-4 inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer ${
                        isSelected
                          ? 'border border-success bg-success-bg text-success-text'
                          : 'bg-primary text-on-primary hover:bg-primary-hover'
                      }`}
                    >
                      <CheckCircle2 size={14} aria-hidden="true" />
                      <span>{isSelected ? 'Currently Selected' : 'Apply This Plan'}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border bg-card px-5 py-3.5">
          <button
            type="button"
            onClick={onContinueManual}
            data-testid="manager_members_new_admission-offers-manual-btn"
            className="min-h-11 rounded-xl border border-border bg-surface px-4 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            Continue Manual / Without Plan
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
