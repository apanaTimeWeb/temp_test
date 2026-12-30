// RESPONSIBILITY: Matrix comparison table view across all 16 modules and 3 governance tiers with iOS-style toggles.
import React from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  Settings2,
  Check,
  Lock,
  X,
  RotateCcw,
} from 'lucide-react';
import type {
  ModuleDefinition,
  PlatformModuleState,
  EffectiveAccessResult,
} from '@/app/frontend_superadmin/superadmin_features/features_overview/types/superadmin_features_overview.types';
import { SuperadminFeaturesToggleSwitch } from '@/app/frontend_superadmin/superadmin_features/features_overview/components/SuperadminFeaturesToggleSwitch';

interface MatrixTableProps {
  items: Array<{
    module: ModuleDefinition;
    state: PlatformModuleState;
    effective: EffectiveAccessResult;
  }>;
  isGlobalScope?: boolean;
  onTogglePlatformDefault: (id: string) => void;
  onTogglePlanEntitlement: (id: string, tier: 'Starter' | 'Professional' | 'Enterprise' | 'Custom') => void;
  onToggleLibraryModule?: (id: string) => void;
  onResetLibraryModule?: (id: string) => void;
  onOpenOverride: (mod: ModuleDefinition) => void;
}

export default function SuperadminFeaturesOverviewMatrixTable({
  items,
  isGlobalScope = false,
  onTogglePlatformDefault,
  onTogglePlanEntitlement,
  onToggleLibraryModule,
  onResetLibraryModule,
  onOpenOverride,
}: MatrixTableProps) {
  return (
    <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-card">
      <div className="w-full overflow-x-auto">
        <table className="w-full min-w-[1050px] text-left text-xs">
          <thead className="bg-surface border-b border-border text-text-secondary font-bold uppercase tracking-wider whitespace-nowrap">
            <tr>
              <th scope="col" className="py-3.5 px-4">Library Module</th>
              <th scope="col" className="py-3.5 px-3 text-center">Category</th>
              <th scope="col" className="py-3.5 px-3 text-center">SuperAdmin Control</th>
              <th scope="col" className="py-3.5 px-3 text-center">L1: Platform Default</th>
              <th scope="col" className="py-3.5 px-3 text-center">Starter</th>
              <th scope="col" className="py-3.5 px-3 text-center">Pro</th>
              <th scope="col" className="py-3.5 px-3 text-center">Enterprise</th>
              <th scope="col" className="py-3.5 px-3 text-center">Custom</th>
              <th scope="col" className="py-3.5 px-4 text-center">Effective Access</th>
              <th scope="col" className="py-3.5 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {items.map(({ module: mod, state, effective }) => {
              const isEffectiveAllowed = effective.effectiveAllowed;
              const isPlatformOn = state.platformDefault;
              const isCore = Boolean(mod.isCore);

              return (
                <tr
                  key={mod.id}
                  className="hover:bg-surface-hover motion-safe:transition-colors"
                >
                  {/* Module Name & Key */}
                  <td className="py-3.5 px-4 font-medium text-text-primary">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-bold text-text-primary text-xs">{mod.name}</span>
                      {isCore && (
                        <span className="inline-flex items-center gap-0.5 rounded-full border border-border bg-surface px-1.5 py-0.5 text-xs font-bold text-text-secondary">
                          <Lock size={10} aria-hidden="true" /> CORE
                        </span>
                      )}
                      {mod.unwired && (
                        <span className="rounded-full border border-border bg-warning-bg px-1.5 py-0.5 text-xs font-bold text-warning-text">
                          Plan Flag Only
                        </span>
                      )}
                      {!isCore && mod.hasCoreChildren && (
                        <span className="rounded-full border border-border bg-info-bg px-1.5 py-0.5 text-xs font-semibold text-info-text">
                          Core Children Stay ON
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-mono text-text-secondary mt-0.5">{mod.key}</div>
                  </td>

                  {/* Category Pill */}
                  <td className="py-3.5 px-3 text-center">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase bg-surface text-text-primary border border-border">
                      {mod.category}
                    </span>
                  </td>

                  {/* SuperAdmin Control for Library Account (iOS Switch) */}
                  <td className="py-3.5 px-3 text-center">
                    <div className="flex items-center justify-center gap-2">
                      {onToggleLibraryModule ? (
                        <>
                          <SuperadminFeaturesToggleSwitch
                            size="sm"
                            checked={isEffectiveAllowed}
                            disabled={isCore || (!isPlatformOn && !isGlobalScope)}
                            onChange={() => onToggleLibraryModule(mod.id)}
                            title={isCore ? 'Core mandatory module — cannot be disabled' : !isPlatformOn && !isGlobalScope ? 'Blocked by Platform Killswitch' : `Toggle ${mod.name} for current scope`}
                            ariaLabel={`Toggle ${mod.name}`}
                          />

                          {effective.override && onResetLibraryModule && (
                            <button
                              type="button"
                              onClick={() => onResetLibraryModule(mod.id)}
                              title="Reset to plan default"
                              aria-label={`Reset ${mod.name} to plan default`}
                              className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
                            >
                              <RotateCcw size={14} aria-hidden="true" />
                            </button>
                          )}
                        </>
                      ) : (
                        <span className="text-text-secondary text-xs">—</span>
                      )}
                    </div>
                  </td>

                  {/* L1: Platform Default Switch (iOS Switch) */}
                  <td className="py-3.5 px-3 text-center">
                    <div className="flex items-center justify-center">
                      <SuperadminFeaturesToggleSwitch
                        size="sm"
                        checked={state.platformDefault}
                        disabled={isCore}
                        onChange={() => onTogglePlatformDefault(mod.id)}
                        title={isCore ? 'Core mandatory module — cannot be disabled' : `L1 Platform Switch for ${mod.name}`}
                        ariaLabel={`Platform default switch for ${mod.name}`}
                      />
                    </div>
                  </td>

                  {/* Starter Tier Entitlement */}
                  <td className="py-3.5 px-3 text-center">
                    <button
                      type="button"
                      disabled={isCore}
                      onClick={() => onTogglePlanEntitlement(mod.id, 'Starter')}
                      aria-label={`Toggle Starter entitlement for ${mod.name}`}
                      className={`min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg motion-safe:transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                        state.starterPlanAllowed
                          ? 'text-success-text hover:bg-success-bg'
                          : 'text-text-secondary hover:bg-surface-hover'
                      }`}
                      title="Toggle Starter entitlement"
                    >
                      {state.starterPlanAllowed ? <Check size={15} /> : <X size={15} />}
                    </button>
                  </td>

                  {/* Pro Tier Entitlement */}
                  <td className="py-3.5 px-3 text-center">
                    <button
                      type="button"
                      disabled={isCore}
                      onClick={() => onTogglePlanEntitlement(mod.id, 'Professional')}
                      aria-label={`Toggle Pro entitlement for ${mod.name}`}
                      className={`min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg motion-safe:transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                        state.professionalPlanAllowed
                          ? 'text-success-text hover:bg-success-bg'
                          : 'text-text-secondary hover:bg-surface-hover'
                      }`}
                      title="Toggle Pro entitlement"
                    >
                      {state.professionalPlanAllowed ? <Check size={15} /> : <X size={15} />}
                    </button>
                  </td>

                  {/* Enterprise Tier Entitlement */}
                  <td className="py-3.5 px-3 text-center">
                    <button
                      type="button"
                      disabled={isCore}
                      onClick={() => onTogglePlanEntitlement(mod.id, 'Enterprise')}
                      aria-label={`Toggle Enterprise entitlement for ${mod.name}`}
                      className={`min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg motion-safe:transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                        state.enterprisePlanAllowed
                          ? 'text-success-text hover:bg-success-bg'
                          : 'text-text-secondary hover:bg-surface-hover'
                      }`}
                      title="Toggle Enterprise entitlement"
                    >
                      {state.enterprisePlanAllowed ? <Check size={15} /> : <X size={15} />}
                    </button>
                  </td>

                  {/* Custom Tier Entitlement */}
                  <td className="py-3.5 px-3 text-center">
                    <button
                      type="button"
                      disabled={isCore}
                      onClick={() => onTogglePlanEntitlement(mod.id, 'Custom')}
                      aria-label={`Toggle Custom entitlement for ${mod.name}`}
                      className={`min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg motion-safe:transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                        Boolean(state.customPlanAllowed ?? isCore)
                          ? 'text-success-text hover:bg-success-bg'
                          : 'text-text-secondary hover:bg-surface-hover'
                      }`}
                      title="Toggle Custom entitlement"
                    >
                      {Boolean(state.customPlanAllowed ?? isCore) ? <Check size={15} /> : <X size={15} />}
                    </button>
                  </td>

                  {/* Effective Access Badge */}
                  <td className="py-3.5 px-4 text-center">
                    {isEffectiveAllowed ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-success-bg text-success-text border border-border text-xs font-bold">
                        <ShieldCheck size={12} /> Active
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-danger-bg text-danger-text border border-border text-xs font-bold">
                        <ShieldAlert size={12} /> Denied
                      </span>
                    )}
                  </td>

                  {/* Actions Buttons */}
                  <td className="py-3.5 px-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        disabled={isCore}
                        data-testid={`superadmin_features-matrix-override-btn-${mod.id}`}
                        onClick={() => onOpenOverride(mod)}
                        title={isCore ? 'Core — Always On (override disabled)' : 'Manage Custom Override'}
                        aria-label={isCore ? `${mod.name} is Core — Always On` : `Manage custom override for ${mod.name}`}
                        className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg border border-border bg-surface hover:bg-surface-hover text-text-secondary hover:text-text-primary motion-safe:transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-surface"
                      >
                        {isCore ? <Lock size={14} strokeWidth={2} /> : <Settings2 size={14} strokeWidth={2} />}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}