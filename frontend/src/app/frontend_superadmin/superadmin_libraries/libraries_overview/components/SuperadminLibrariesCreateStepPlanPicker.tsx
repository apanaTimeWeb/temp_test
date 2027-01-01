'use client';
// RESPONSIBILITY: Step C of Library Creation Wizard; live PostgreSQL SaaS plan picker with quotas (incl. seats/lockers) and read-only Admin/Manager module preview.
// FLOW: SuperadminLibrariesCreateAccountModal -> SuperadminLibrariesCreateStepPlanPicker -> useSuperadminLibrariesOverviewPlanOptions
import { CheckCircle2, Info, Layers, Lock, RefreshCw } from 'lucide-react';
import SuperadminLibrariesCreatePromoInput from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/components/SuperadminLibrariesCreatePromoInput';
import { useSuperadminLibrariesOverviewPlanOptions } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/hooks/useSuperadminLibrariesOverviewPlanOptions';
import type {
  LibraryCreateBillingCycle,
  LibraryPlanModuleItem,
  LibraryPlanOption,
  LibraryPlanSelectionState,
} from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/types/SuperadminLibrariesCreateAccountTypes';

interface StepPlanPickerProps {
  selection: LibraryPlanSelectionState;
  onChange: (next: LibraryPlanSelectionState, selectedPlan: LibraryPlanOption | null) => void;
}

function formatMinorPrice(minorStr: string | null, currency: string): string {
  if (minorStr === null || minorStr === undefined) return '—';
  const amount = Number(minorStr) / 100;
  if (!Number.isFinite(amount)) return '—';
  try {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: currency || 'INR', maximumFractionDigits: 0 }).format(amount);
  } catch {
    return `${currency} ${amount}`;
  }
}

function formatQuota(value: number | null): string {
  return value === null ? 'Unlimited' : String(value);
}

function getCyclePrice(plan: LibraryPlanOption, cycle: LibraryCreateBillingCycle): string {
  if (cycle === 'YEARLY') return formatMinorPrice(plan.yearlyMinor ?? String(BigInt(plan.monthlyMinor) * 12n), plan.currency);
  if (cycle === 'HALF_YEARLY') return formatMinorPrice(plan.halfYearlyMinor ?? String(BigInt(plan.monthlyMinor) * 6n), plan.currency);
  return formatMinorPrice(plan.monthlyMinor, plan.currency);
}

function PortalModuleList({
  title,
  enabled,
  locked,
}: {
  title: string;
  enabled: readonly LibraryPlanModuleItem[];
  locked: readonly LibraryPlanModuleItem[];
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-3.5 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-text-primary">{title}</span>
        <span className="text-xs font-mono text-text-secondary">
          {enabled.length} ON / {locked.length} Locked
        </span>
      </div>
      <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto scrollbar-thin">
        {enabled.map((m) => (
          <span
            key={m.moduleId}
            className="inline-flex items-center gap-1 rounded-lg border border-border bg-success-bg px-2 py-0.5 text-xs font-medium text-success-text"
          >
            <CheckCircle2 size={14} strokeWidth={2} className="shrink-0" />
            <span>{m.name}</span>
          </span>
        ))}
        {locked.map((m) => (
          <span
            key={m.moduleId}
            className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2 py-0.5 text-xs font-medium text-text-secondary"
          >
            <Lock size={14} strokeWidth={2} className="shrink-0" />
            <span>{m.name}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

export default function SuperadminLibrariesCreateStepPlanPicker({ selection, onChange }: StepPlanPickerProps) {
  const { plans, isLoading, isError, refetch } = useSuperadminLibrariesOverviewPlanOptions(true);
  const selectedPlan = plans.find((p) => p.id === selection.planId) ?? null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-border">
        <div className="flex items-center gap-2">
          <Layers size={18} strokeWidth={2} className="text-info-text" />
          <h3 className="text-sm font-bold text-text-primary">Section C: SaaS Plan & Module Entitlements</h3>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <label htmlFor="create-plan-cycle" className="text-text-secondary font-semibold">Cycle:</label>
          <select
            id="create-plan-cycle"
            data-testid="superadmin_libraries_overview-create-billing-cycle"
            value={selection.billingCycle}
            onChange={(e) => onChange({ ...selection, billingCycle: e.target.value as LibraryCreateBillingCycle, appliedPromoCode: undefined, appliedDiscountSummary: undefined, finalPriceMinor: undefined }, selectedPlan)}
            className="rounded-xl border border-border bg-input px-2.5 py-1.5 text-xs text-text-primary focus:border-border-focus focus:ring-2 focus:ring-focus-ring cursor-pointer"
          >
            <option value="MONTHLY">Monthly</option>
            <option value="HALF_YEARLY">Half-Yearly</option>
            <option value="YEARLY">Yearly</option>
          </select>
        </div>
      </div>

      {isLoading && (
        <div className="min-h-60 grid grid-cols-1 md:grid-cols-2 gap-3" aria-busy="true">
          {[0, 1, 2, 3].map((idx) => (
            <div key={idx} className="h-28 rounded-xl border border-border bg-surface motion-safe:animate-pulse" />
          ))}
        </div>
      )}

      {isError && (
        <div role="alert" className="rounded-xl border border-danger bg-danger-bg p-4 text-xs text-danger-text flex items-center justify-between gap-3">
          <span>Active SaaS plans load nahi ho sake. Retry karke dobara koshish karein.</span>
          <button
            type="button"
            onClick={() => void refetch()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-card text-text-primary font-bold cursor-pointer min-h-9"
          >
            <RefreshCw size={18} strokeWidth={2} />
            <span>Retry</span>
          </button>
        </div>
      )}

      {!isLoading && !isError && plans.length === 0 && (
        <div className="rounded-xl border border-border bg-surface p-6 text-center text-xs text-text-secondary">
          No active SaaS plans found in catalog. Create and activate a plan under Plans Pricing Catalog first.
        </div>
      )}

      {!isLoading && !isError && plans.length > 0 && (
        <div
          id="create-plan-picker-list"
          className="grid grid-cols-1 md:grid-cols-2 gap-3"
          role="radiogroup"
          aria-label="Select SaaS Plan"
        >
          {plans.map((plan) => {
            const isSelected = plan.id === selection.planId;
            return (
              <button
                key={plan.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                data-testid={`superadmin_libraries_overview-create-plan-card-${plan.id}`}
                onClick={() => onChange({ ...selection, planId: plan.id, appliedPromoCode: undefined, appliedDiscountSummary: undefined, finalPriceMinor: undefined }, plan)}
                className={`text-start rounded-xl border p-4 motion-safe:transition-colors cursor-pointer space-y-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                  isSelected
                    ? 'border-border-focus bg-primary-subtle shadow-card'
                    : 'border-border bg-surface hover:bg-surface-hover'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-text-primary truncate">{plan.name}</span>
                      <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-card border border-border text-text-secondary">
                        {plan.normalizedTier}
                      </span>
                    </div>
                  </div>
                  <span className="text-sm font-extrabold text-primary-text shrink-0">
                    {getCyclePrice(plan, selection.billingCycle)}
                  </span>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5 text-xs text-text-secondary pt-1 border-t border-border">
                  <span>Branches: <strong className="text-text-primary">{formatQuota(plan.branchLimit)}</strong></span>
                  <span>Members: <strong className="text-text-primary">{formatQuota(plan.memberLimit)}</strong></span>
                  <span>Staff: <strong className="text-text-primary">{formatQuota(plan.staffLimit)}</strong></span>
                  <span>Seats: <strong className="text-text-primary">{formatQuota(plan.seatLimit)}</strong></span>
                  <span>Lockers: <strong className="text-text-primary">{formatQuota(plan.lockerLimit)}</strong></span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {selectedPlan && (
        <div className="space-y-3 pt-2 border-t border-border">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-text-primary cursor-pointer min-h-11">
              <input id="sup-libraries-create-step-plan-picker-checkbox" name="sup-libraries-create-step-plan-picker-checkbox"
                type="checkbox"
                checked={selection.isTrial}
                onChange={(e) => onChange({ ...selection, isTrial: e.target.checked, ...(e.target.checked ? { appliedPromoCode: undefined, appliedDiscountSummary: undefined, finalPriceMinor: undefined } : {}) }, selectedPlan)}
                className="rounded border-border text-primary-text focus:ring-focus-ring w-4 h-4 cursor-pointer"
              />
              <span>
                Start as Free Trial
                {selectedPlan.trialDays ? ` (${selectedPlan.trialDays} days)` : ' (14 days default)'}
              </span>
            </label>
            <span className="text-xs font-semibold text-info-text">
              Read-only module preview for {selectedPlan.name}
            </span>
          </div>
          {!selection.isTrial && (
            <SuperadminLibrariesCreatePromoInput
              selection={selection}
              planId={selectedPlan.id}
              billingCycle={selection.billingCycle}
              onChange={(patch) => onChange({ ...selection, ...patch }, selectedPlan)}
            />
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <PortalModuleList
              title="Admin Portal Modules"
              enabled={selectedPlan.adminModules.enabled}
              locked={selectedPlan.adminModules.locked}
            />
            <PortalModuleList
              title="Manager Portal Modules"
              enabled={selectedPlan.managerModules.enabled}
              locked={selectedPlan.managerModules.locked}
            />
          </div>
        </div>
      )}

      <div className="flex items-start gap-2.5 rounded-xl border border-border bg-info-bg p-3 text-xs text-info-text">
        <Info size={18} strokeWidth={2} className="shrink-0 mt-0.5" />
        <p>
          Branches ab duplicate form se nahi banti — library create hone ke baad seedha <strong>Branches Overview</strong> se timings, shifts, seats aur lockers ke saath real branch add karein.
        </p>
      </div>
    </div>
  );
}
