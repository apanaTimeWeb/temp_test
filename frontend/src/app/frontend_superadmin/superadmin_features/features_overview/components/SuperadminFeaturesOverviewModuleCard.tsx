// RESPONSIBILITY: Individual module card with 3-tier status controls, iOS-style toggle switches, override and API Guard actions.
import React from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  Settings2,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Layers,
  BookOpen,
  Users,
  ArrowLeftRight,
  Wallet,
  Calculator,
  BellRing,
  UserCheck,
  FileText,
  FileSpreadsheet,
  Zap,
  MessageSquare,
  Send,
  QrCode,
  LayoutDashboard,
  KeyRound,
  Box,
  Fingerprint,
  Lock,
} from 'lucide-react';
import type {
  ModuleDefinition,
  PlatformModuleState,
  EffectiveAccessResult,
} from '@/app/frontend_superadmin/superadmin_features/features_overview/types/superadmin_features_overview.types';
import { SuperadminFeaturesToggleSwitch } from '@/app/frontend_superadmin/superadmin_features/features_overview/components/SuperadminFeaturesToggleSwitch';

interface ModuleCardProps {
  module: ModuleDefinition;
  state: PlatformModuleState;
  effective: EffectiveAccessResult;
  isGlobalScope: boolean;
  onTogglePlatformDefault: (id: string) => void;
  onToggleLibraryModule?: (id: string) => void;
  onResetLibraryModule?: (id: string) => void;
  onOpenOverride: (mod: ModuleDefinition) => void;
}

const ICON_MAP: Record<string, React.ElementType> = {
  LayoutDashboard,
  BookOpen,
  Users,
  Layers,
  ArrowLeftRight,
  Wallet,
  Calculator,
  BellRing,
  UserCheck,
  FileText,
  FileSpreadsheet,
  Zap,
  MessageSquare,
  Send,
  QrCode,
  KeyRound,
  Box,
  Fingerprint,
};

export default function SuperadminFeaturesOverviewModuleCard({
  module,
  state,
  effective,
  isGlobalScope,
  onTogglePlatformDefault,
  onToggleLibraryModule,
  onResetLibraryModule,
  onOpenOverride,
}: ModuleCardProps) {
  const Icon = ICON_MAP[module.iconName] || Layers;
  const isGlobalAllowed = state.platformDefault;
  const isEffectiveAllowed = effective.effectiveAllowed;
  const isCore = Boolean(module.isCore);

  return (
    <div
      className={`p-5 rounded-2xl border motion-safe:transition-all motion-safe:duration-200 flex flex-col justify-between shadow-card ${
        isEffectiveAllowed
          ? 'border-border bg-card hover:border-border-focus'
          : 'border-border bg-surface'
      }`}
    >
      <div>
        {/* Card Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span
              className={`p-2.5 rounded-xl shrink-0 border border-border ${
                isEffectiveAllowed
                  ? 'bg-info-bg text-info-text'
                  : 'bg-surface text-text-secondary'
              }`}
            >
              <Icon size={20} />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-bold text-text-primary text-sm leading-tight truncate">{module.name}</h3>
                <span className="text-xs uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-surface text-text-secondary border border-border">
                  {module.minPlanTier}
                </span>
                {module.portalScope && module.portalScope !== 'BOTH' && (
                  <span className="text-xs uppercase font-bold px-2 py-0.5 rounded-full bg-info-bg text-info-text border border-border">
                    {module.portalScope}
                  </span>
                )}
                {isCore && (
                  <span
                    data-testid={`superadmin_features-core-badge-${module.id}`}
                    className="inline-flex items-center gap-1 text-xs uppercase font-bold px-2 py-0.5 rounded-full bg-surface text-text-secondary border border-border"
                  >
                    <Lock size={11} strokeWidth={2} aria-hidden="true" />
                    CORE LOCKED
                  </span>
                )}
              </div>
              <span className="text-xs text-text-secondary font-mono mt-0.5 block truncate">key: {module.key}</span>
            </div>
          </div>

          {/* Scope Primary Toggle Switch */}
          <div className="flex flex-col items-end gap-1 shrink-0">
            {isGlobalScope ? (
              <>
                <SuperadminFeaturesToggleSwitch
                  checked={isGlobalAllowed}
                  disabled={isCore}
                  onChange={() => onTogglePlatformDefault(module.id)}
                  size="md"
                  title={isCore ? 'Core mandatory module — cannot be disabled' : `Platform Default: ${isGlobalAllowed ? 'Enabled' : 'Disabled'}`}
                  ariaLabel={`Platform default toggle for ${module.name}`}
                />
                <span className={`text-xs uppercase tracking-wider font-bold ${isGlobalAllowed ? 'text-success-text' : 'text-danger-text'}`}>
                  {isCore ? 'CORE: LOCKED' : isGlobalAllowed ? 'PLATFORM: ON' : 'KILLSWITCH: OFF'}
                </span>
              </>
            ) : (
              <>
                <SuperadminFeaturesToggleSwitch
                  checked={isGlobalAllowed}
                  disabled={isCore}
                  onChange={() => onTogglePlatformDefault(module.id)}
                  size="sm"
                  title={isCore ? 'Core mandatory module — cannot be disabled' : `L1 Platform Master Killswitch for ${module.name}`}
                  ariaLabel={`L1 Master Killswitch for ${module.name}`}
                />
                <span className={`text-xs uppercase tracking-wider font-bold ${isGlobalAllowed ? 'text-success-text' : 'text-danger-text'}`}>
                  {isGlobalAllowed ? 'L1: ARMED' : 'L1: BLOCKED'}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Description */}
        <p className="text-xs text-text-secondary mt-3 line-clamp-2 leading-relaxed">
          {module.description}
        </p>

        {/* Endpoints Tags */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {module.apiEndpoints.map((ep) => (
            <span
              key={ep}
              className="text-xs font-mono px-2 py-0.5 rounded-md bg-surface border border-border text-text-secondary"
            >
              {ep}
            </span>
          ))}
        </div>

        {/* Tier Entitlements Matrix mini-bar */}
        <div className="mt-3.5 pt-3 border-t border-border grid grid-cols-3 gap-2 text-xs">
          <div className="flex items-center gap-1.5">
            {state.starterPlanAllowed ? (
              <CheckCircle2 size={13} className="text-success-text shrink-0" />
            ) : (
              <XCircle size={13} className="text-text-secondary shrink-0" />
            )}
            <span className={state.starterPlanAllowed ? 'text-text-primary font-medium' : 'text-text-secondary'}>
              Starter
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            {state.professionalPlanAllowed ? (
              <CheckCircle2 size={13} className="text-success-text shrink-0" />
            ) : (
              <XCircle size={13} className="text-text-secondary shrink-0" />
            )}
            <span className={state.professionalPlanAllowed ? 'text-text-primary font-medium' : 'text-text-secondary'}>
              Pro
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            {state.enterprisePlanAllowed ? (
              <CheckCircle2 size={13} className="text-success-text shrink-0" />
            ) : (
              <XCircle size={13} className="text-text-secondary shrink-0" />
            )}
            <span className={state.enterprisePlanAllowed ? 'text-text-primary font-medium' : 'text-text-secondary'}>
              Enterprise
            </span>
          </div>
        </div>

        {/* SuperAdmin Control for Selected Library (Tenant Scope) */}
        {!isGlobalScope && onToggleLibraryModule && (
          <div className="mt-3.5 p-3 rounded-xl border border-border bg-surface flex items-center justify-between gap-3">
            <div>
              <span className="text-xs font-bold text-text-primary block">
                Library Access Control:
              </span>
              <span className="text-xs text-text-secondary">
                {!isGlobalAllowed
                  ? 'Globally Blocked by Platform Killswitch'
                  : effective.override
                  ? `Override: ${effective.override.overrideStatus}`
                  : 'Inherited from Library Plan'}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <SuperadminFeaturesToggleSwitch
                checked={isEffectiveAllowed}
                onChange={() => onToggleLibraryModule(module.id)}
                size="md"
                disabled={isCore || !isGlobalAllowed}
                title={isCore ? 'Core mandatory module — cannot be disabled' : !isGlobalAllowed ? 'Blocked by Platform Killswitch' : `Toggle ${module.name} for current library`}
                ariaLabel={`Toggle ${module.name} for current library`}
              />

              {effective.override && onResetLibraryModule && (
                <button
                  type="button"
                  onClick={() => onResetLibraryModule(module.id)}
                  title="Reset to plan default"
                  aria-label={`Reset ${module.name} to plan default`}
                  className="p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
                >
                  <RotateCcw size={13} />
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Footer & Actions */}
      <div className="mt-4 pt-3.5 border-t border-border flex flex-col gap-2.5">
        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center gap-1.5">
            {isEffectiveAllowed ? (
              <span className="font-bold text-success-text flex items-center gap-1.5">
                <ShieldCheck size={14} /> Effective: Active
              </span>
            ) : (
              <span className="font-bold text-danger-text flex items-center gap-1.5">
                <ShieldAlert size={14} /> Effective: Denied
              </span>
            )}
          </div>
          {effective.override && (
            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-warning-bg text-warning-text border border-border">
              L3 Override
            </span>
          )}
        </div>

        <p className="text-xs text-text-secondary truncate" title={effective.reason}>
          {effective.reason}
        </p>

        <div className="mt-1">
          <button
            type="button"
            disabled={isCore}
            data-testid={`superadmin_features-override-btn-${module.id}`}
            title={isCore ? 'Core — Always On (custom override disabled)' : 'Manage Custom Override'}
            onClick={() => onOpenOverride(module)}
            className="w-full px-3 py-2 rounded-xl border border-border bg-surface hover:bg-surface-hover text-text-primary text-xs font-semibold flex items-center justify-center gap-1.5 motion-safe:transition-colors shadow-card cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring min-h-11"
          >
            {isCore ? <Lock size={14} strokeWidth={2} /> : <Settings2 size={14} strokeWidth={2} />}
            <span>{isCore ? 'Core — Always On' : 'Manage Custom Override'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
