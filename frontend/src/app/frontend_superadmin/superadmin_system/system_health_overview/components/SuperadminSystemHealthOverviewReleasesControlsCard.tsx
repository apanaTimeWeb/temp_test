'use client';

import { useEffect, useState } from 'react';
import { Rocket, Sliders } from 'lucide-react';
import { toast } from 'sonner';
import {
  type DeploymentRecord,
  INITIAL_DEPLOYMENTS,
  INITIAL_FLAGS,
  KILLSWITCH_ITEMS,
  type SystemRuntimeControls,
} from '@/app/frontend_superadmin/superadmin_system/system_health_overview/components/SuperadminSystemHealthKillswitchesConfig';
import SuperadminSystemHealthDeploymentsGrid from '@/app/frontend_superadmin/superadmin_system/system_health_overview/components/SuperadminSystemHealthDeploymentsGrid';
import type { SystemHealthActionType } from '@/app/frontend_superadmin/superadmin_system/system_health_overview/api/superadmin_system_health_overview.api';

interface ReleasesControlsCardProps {
  remoteRuntimeControls?: Partial<SystemRuntimeControls>;
  remoteDeployments?: DeploymentRecord[];
  remoteTelemetry?: Record<string, unknown>;
  onExecuteAction?: (payload: {
    actionType: SystemHealthActionType;
    targetId: string;
    enabled?: boolean;
  }) => Promise<unknown>;
}

export function SuperadminSystemHealthOverviewReleasesControlsCard({
  remoteRuntimeControls,
  remoteDeployments,
  remoteTelemetry,
  onExecuteAction,
}: ReleasesControlsCardProps) {
  const [deployments, setDeployments] = useState<DeploymentRecord[]>(() =>
    Array.isArray(remoteDeployments) && remoteDeployments.length > 0 ? remoteDeployments : INITIAL_DEPLOYMENTS,
  );
  const [featureFlags, setFeatureFlags] = useState<SystemRuntimeControls>(() => ({
    ...INITIAL_FLAGS,
    ...(remoteRuntimeControls ?? {}),
  }));
  const [rollingBackSha, setRollingBackSha] = useState<string | null>(null);

  useEffect(() => {
    if (Array.isArray(remoteDeployments) && remoteDeployments.length > 0) setDeployments(remoteDeployments);
  }, [remoteDeployments]);

  useEffect(() => {
    if (remoteRuntimeControls && Object.keys(remoteRuntimeControls).length > 0) {
      setFeatureFlags((prev) => ({ ...prev, ...remoteRuntimeControls }));
    }
  }, [remoteRuntimeControls]);

  const toggleFlag = async (key: keyof SystemRuntimeControls, label: string) => {
    const nextState = !featureFlags[key];
    setFeatureFlags((prev) => ({ ...prev, [key]: nextState }));
    try {
      if (onExecuteAction) {
        await onExecuteAction({ actionType: 'toggle_flag', targetId: String(key), enabled: nextState });
      }
      toast.info(`${label} policy flag saved as ${nextState ? 'ENABLED' : 'DISABLED'} (not auto-enforced at runtime)`, {
        id: `superadmin:system_health:flag:${String(key)}`,
      });
    } catch {
      setFeatureFlags((prev) => ({ ...prev, [key]: !nextState }));
    }
  };

  const handleRollback = async (record: DeploymentRecord) => {
    setRollingBackSha(record.commitSha);
    try {
      if (onExecuteAction) {
        await onExecuteAction({ actionType: 'rollback_release', targetId: record.commitSha });
      }
      setDeployments((prev) => prev.map((d) => ({ ...d, status: d.commitSha === record.commitSha ? 'Live' : 'Superseded' })));
      toast.info(`Release record ${record.version} (${record.commitSha}) marked Live in DB (does not redeploy code)`, {
        id: `superadmin:system_health:rollback:${record.commitSha}`,
      });
    } catch {
      toast.error('Release record update failed. Please retry.', { id: `superadmin:system_health:rollback-err:${record.commitSha}` });
    } finally {
      setRollingBackSha(null);
    }
  };

  const versionLabel = typeof remoteTelemetry?.appVersion === 'string' && remoteTelemetry.appVersion
    ? `${remoteTelemetry.appVersion}${typeof remoteTelemetry.gitCommitSha === 'string' && remoteTelemetry.gitCommitSha ? ` (${remoteTelemetry.gitCommitSha})` : ''}`
    : `${deployments[0]?.version ?? 'runtime-build'} (${deployments[0]?.commitSha ?? 'local'})`;

  const enabledCount = Object.values(featureFlags).filter((v) => v).length;

  return (
    <section
      aria-labelledby="releases-controls-heading"
      className="relative overflow-hidden rounded-3xl border border-border bg-card p-6 sm:p-7 shadow-card mb-8 flex flex-col gap-7"
    >
      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-5">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-info-border bg-info-bg shadow-inner">
            <Rocket size={22} className="text-info-text" aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <h2 id="releases-controls-heading" className="text-base sm:text-lg font-extrabold text-text-primary tracking-tight">
                Application Version, Deployments & Feature Controls
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full border border-info-border bg-info-bg px-2.5 py-0.5 text-xs font-mono font-bold text-info-text shadow-xs">
                {versionLabel}
              </span>
            </div>
            <p className="text-xs text-text-secondary max-w-2xl">
              Persisted release record tracking and telemetry policy flags (does not redeploy builds or enforce middleware lockouts automatically).
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto rounded-xl border border-warning-border bg-warning-bg px-3.5 py-2">
          <span className="text-xs font-semibold text-warning-text">Policy Flags Only (Not Auto-Enforced)</span>
        </div>
      </div>

      <SuperadminSystemHealthDeploymentsGrid
        deployments={deployments}
        rollingBackSha={rollingBackSha}
        onRollback={handleRollback}
      />

      <div className="relative z-10 flex flex-col gap-4 pt-4 border-t border-border">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-info-bg border border-info-border text-info-text">
              <Sliders size={16} aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-text-primary">
                Feature Release Controls & Killswitches
              </h3>
              <p className="text-xs text-text-secondary">
                Persisted PostgreSQL policy switches (not yet wired into live request/worker guards)
              </p>
            </div>
          </div>

          <span className="self-start sm:self-auto inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-xs font-mono font-semibold text-text-primary shadow-xs">
            {enabledCount}/6 Flags Enabled
          </span>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {KILLSWITCH_ITEMS.map(({ key, label, desc, category, icon: Icon, theme, activeMetric, disabledMetric }) => {
            const isEnabled = featureFlags[key];
            const isEmergencyKey = key === 'maintenanceGate';
            const stateBadge = isEmergencyKey
              ? (isEnabled ? 'FLAGGED (503)' : 'OPEN (STANDBY)')
              : (isEnabled ? 'ENABLED' : 'PAUSED');
            const statusTone = isEmergencyKey
              ? (isEnabled ? 'text-danger-text' : 'text-success-text')
              : (isEnabled ? 'text-success-text' : 'text-text-secondary');
            const metricTone = isEmergencyKey
              ? (isEnabled ? 'text-danger-text' : 'text-success-text')
              : (isEnabled ? 'text-info-text' : 'text-warning-text');

            return (
              <div
                key={key}
                className={`group relative overflow-hidden rounded-2xl border ${theme.border} ${theme.bg} ${theme.shadow} p-5 motion-safe:transition-all motion-safe:duration-300 flex flex-col justify-between`}
              >
                <div className={`pointer-events-none absolute -right-16 -top-16 h-36 w-36 rounded-full ${theme.glow} blur-2xl`} />
                <div className="relative z-10 flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${theme.iconBg} shadow-inner`}>
                      <Icon size={20} aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <span className="text-xs font-mono font-bold uppercase tracking-wider text-text-secondary bg-surface px-2 py-0.5 rounded border border-border">
                          {category}
                        </span>
                        {isEmergencyKey && (
                          <span className="text-xs font-bold uppercase tracking-wider text-danger-text bg-danger-bg px-1.5 py-0.5 rounded border border-danger-border">
                            High-Impact
                          </span>
                        )}
                      </div>
                      <h4 className="text-sm font-bold text-text-primary truncate">{label}</h4>
                      <p className="text-xs text-text-secondary leading-relaxed mt-1">{desc}</p>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1.5 shrink-0 pt-0.5">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={isEnabled}
                      aria-label={`Toggle ${label}`}
                      onClick={() => void toggleFlag(key, label)}
                      className={`relative inline-flex min-h-11 h-11 w-20 shrink-0 items-center cursor-pointer rounded-full border-2 p-1 motion-safe:transition-colors ease-in-out focus:outline-none focus:ring-2 focus:ring-focus-ring shadow-inner ${
                        isEnabled
                          ? isEmergencyKey ? 'border-danger-border bg-danger-bg' : 'border-success-border bg-success-bg'
                          : 'border-border bg-surface'
                      }`}
                    >
                      <span className={`pointer-events-none inline-block h-7 w-7 transform rounded-full bg-card shadow-md motion-safe:transition ease-in-out ${isEnabled ? 'translate-x-10' : 'translate-x-0'}`} />
                    </button>
                    <span className={`text-xs font-mono font-bold uppercase tracking-wider ${statusTone}`}>{stateBadge}</span>
                  </div>
                </div>

                <div className="relative z-10 flex items-center justify-between pt-3.5 mt-3.5 border-t border-border text-xs font-mono">
                  <span className="text-text-secondary">Flag Status:</span>
                  <span className={`font-semibold ${metricTone}`}>{isEnabled ? activeMetric : disabledMetric}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
