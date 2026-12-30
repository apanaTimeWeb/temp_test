'use client';

// RESPONSIBILITY: Clickable Starter / Pro / Enterprise entitlement toggle pills for Grid View cards (Rule 75 extract from ModuleCard).
import React from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import type {
  ModuleDefinition,
  PlatformModuleState,
  PlanTier,
} from '@/app/frontend_superadmin/superadmin_features/features_overview/types/superadmin_features_overview.types';

interface SuperadminFeaturesModuleTierBarProps {
  module: ModuleDefinition;
  state: PlatformModuleState;
  isCore: boolean;
  onTogglePlanEntitlement?: (moduleId: string, tier: PlanTier) => void;
}

const TIERS: ReadonlyArray<{ tier: PlanTier; label: string; key: 'starterPlanAllowed' | 'professionalPlanAllowed' | 'enterprisePlanAllowed' | 'customPlanAllowed' }> = [
  { tier: 'Starter', label: 'Starter', key: 'starterPlanAllowed' },
  { tier: 'Professional', label: 'Pro', key: 'professionalPlanAllowed' },
  { tier: 'Enterprise', label: 'Enterprise', key: 'enterprisePlanAllowed' },
  { tier: 'Custom', label: 'Custom', key: 'customPlanAllowed' },
];

export default function SuperadminFeaturesModuleTierBar({
  module,
  state,
  isCore,
  onTogglePlanEntitlement,
}: SuperadminFeaturesModuleTierBarProps) {
  return (
    <div className="mt-3.5 pt-3 border-t border-border grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-xs">
      {TIERS.map(({ tier, label, key }) => {
        const enabled = key === 'customPlanAllowed' ? Boolean(state.customPlanAllowed ?? isCore) : state[key];
        if (!onTogglePlanEntitlement) {
          return (
            <div key={tier} className="flex items-center gap-1.5 min-h-11 px-1.5">
              {enabled ? (
                <CheckCircle2 size={14} className="text-success-text shrink-0" aria-hidden="true" />
              ) : (
                <XCircle size={14} className="text-text-secondary shrink-0" aria-hidden="true" />
              )}
              <span className={enabled ? 'text-text-primary font-medium' : 'text-text-secondary'}>{label}</span>
            </div>
          );
        }
        return (
          <button
            key={tier}
            type="button"
            disabled={isCore}
            aria-pressed={enabled}
            aria-label={`Toggle ${label} entitlement for ${module.name}`}
            title={isCore ? 'Core mandatory module — enabled on all plans' : `Toggle ${label} plan access for ${module.name}`}
            onClick={() => onTogglePlanEntitlement(module.id, tier)}
            className={`min-h-11 px-2 rounded-xl border flex items-center justify-center gap-1 motion-safe:transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
              enabled
                ? 'border-border bg-success-bg text-success-text font-semibold hover:opacity-90'
                : 'border-border bg-surface text-text-secondary hover:bg-surface-hover hover:text-text-primary'
            }`}
          >
            {enabled ? (
              <CheckCircle2 size={13} className="shrink-0" aria-hidden="true" />
            ) : (
              <XCircle size={13} className="shrink-0" aria-hidden="true" />
            )}
            <span className="truncate">{label}</span>
          </button>
        );
      })}
    </div>
  );
}
