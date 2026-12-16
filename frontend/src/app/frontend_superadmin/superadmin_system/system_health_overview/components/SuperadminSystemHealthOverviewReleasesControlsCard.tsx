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
  onExecuteAction?: (payload: {
    actionType: SystemHealthActionType;
    targetId: string;
    enabled?: boolean;
  }) => Promise<unknown>;
}

export function SuperadminSystemHealthOverviewReleasesControlsCard({
  remoteRuntimeControls,
  remoteDeployments,
  onExecuteAction,
}: ReleasesControlsCardProps) {
  const [deployments, setDeployments] = useState<DeploymentRecord[]>(() =>
    Array.isArray(remoteDeployments) && remoteDeployments.length > 0
      ? remoteDeployments
      : INITIAL_DEPLOYMENTS,
  );
  const [featureFlags, setFeatureFlags] = useState<SystemRuntimeControls>(() => ({
    ...INITIAL_FLAGS,
    ...(remoteRuntimeControls ?? {}),
  }));
  const [rollingBackSha, setRollingBackSha] = useState<string | null>(null);

  useEffect(() => {
    if (Array.isArray(remoteDeployments) && remoteDeployments.length > 0) {
      setDeployments(remoteDeployments);
    }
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
        await onExecuteAction({
          actionType: 'toggle_flag',
          targetId: String(key),
          enabled: nextState,
        });
      }
      if (nextState) {
        toast.success(`${label} is now active (nominal cluster state)`, {
          id: `superadmin:system_health:flag:${String(key)}`,
        });
      } else {
        toast.warning(`${label} killswitch engaged: Subsystem isolated cluster-wide`, {
          id: `superadmin:system_health:flag:${String(key)}`,
        });
      }
    } catch {
      setFeatureFlags((prev) => ({ ...prev, [key]: !nextState }));
    }
  };

  const handleRollback = async (record: DeploymentRecord) => {
    setRollingBackSha(record.commitSha);
    try {
      if (onExecuteAction) {
        await onExecuteAction({
          actionType: 'rollback_release',
          targetId: record.commitSha,
        });
      }
      setDeployments((prev) =>
        prev.map((d) =>
          d.commitSha === record.commitSha
            ? { ...d, status: 'Live' }
            : { ...d, status: 'Superseded' }
        )
      );
      toast.success(`Rollback succeeded: Cluster active build switched to ${record.version} (${record.commitSha})`, {
        id: `superadmin:system_health:rollback:${record.commitSha}`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Rollback request failed';
      toast.error(msg, { id: `superadmin:system_health:rollback-err:${record.commitSha}` });
    } finally {
      setRollingBackSha(null);
    }
  };

  const activeKillswitchCount = Object.values(featureFlags).filter((v) => v).length;

  return (
    <section
      aria-labelledby="releases-controls-heading"
      className="relative overflow-hidden rounded-3xl border border-border bg-card p-6 sm:p-7 shadow-card mb-8 flex flex-col gap-7"
    >
      {/* Hero Header */}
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
                v2.4.1-prod (8f7b32c)
              </span>
            </div>
            <p className="text-xs text-text-secondary max-w-2xl">
              Real-time CI/CD release provenance, verified zero-downtime rollback controls, and autonomous telemetry circuit-breakers.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto rounded-xl border border-success-border bg-success-bg px-3.5 py-2">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full motion-safe:animate-ping rounded-full bg-success-text opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-success-text" />
          </span>
          <span className="text-xs font-semibold text-success-text">Cluster Canary: 100% Traffic Nominal</span>
        </div>
      </div>

      <SuperadminSystemHealthDeploymentsGrid
        deployments={deployments}
        rollingBackSha={rollingBackSha}
        onRollback={handleRollback}
      />

      {/* Feature Release Controls & Emergency Killswitches */}
      <div className="relative z-10 flex flex-col gap-4 pt-4 border-t border-border">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-success-bg border border-success-border text-success-text">
              <Sliders size={16} />
            </div>
            <div>
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-text-primary">
                Feature Release Controls & Killswitches
              </h3>
              <p className="text-xs text-text-secondary">
                Autonomous cluster telemetry circuit-breakers & isolated subsystem cutoffs
              </p>
            </div>
          </div>

          <span className="self-start sm:self-auto inline-flex items-center gap-1.5 rounded-full border border-success-border bg-success-bg px-3 py-1 text-xs font-mono font-semibold text-success-text shadow-xs">
            <span className="text-success-text font-bold">⏻</span>
            Tactical Kill Switch Controls ({activeKillswitchCount}/6 Nominal)
          </span>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {KILLSWITCH_ITEMS.map(({ key, label, desc, category, icon: Icon, theme, activeMetric, disabledMetric }) => {
            const isEnabled = featureFlags[key];
            const isEmergencyKey = key === 'maintenanceGate';
            return (
              <div
                key={key}
                className={`group relative overflow-hidden rounded-2xl border ${theme.border} ${theme.bg} ${theme.shadow} p-5 motion-safe:transition-all motion-safe:duration-300 motion-safe:hover:-translate-y-0.5 flex flex-col justify-between`}
              >
                <div className={`pointer-events-none absolute -right-16 -top-16 h-36 w-36 rounded-full ${theme.glow} blur-2xl motion-safe:transition-all motion-safe:duration-300`} />

                <div className="relative z-10 flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${theme.iconBg} shadow-inner motion-safe:transition-transform group-hover:scale-105`}>
                      <Icon size={20} />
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
                      <h4 className="text-sm font-bold text-text-primary truncate">
                        {label}
                      </h4>
                      <p className="text-xs text-text-secondary leading-relaxed mt-1">
                        {desc}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1.5 shrink-0 pt-0.5">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={isEnabled}
                      aria-label={`Toggle ${label}`}
                      onClick={() => void toggleFlag(key, label)}
                      className={`relative inline-flex h-9 w-20 shrink-0 cursor-pointer rounded-full border-2 p-1 motion-safe:transition-colors motion-safe:duration-base ease-in-out focus:outline-none focus:ring-2 focus:ring-focus-ring shadow-inner ${
                        isEnabled
                          ? isEmergencyKey
                            ? 'border-danger-border bg-danger-bg'
                            : 'border-success-border bg-success-bg'
                          : 'border-border bg-surface'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-card shadow-md ring-0 motion-safe:transition motion-safe:duration-base ease-in-out ${
                          isEnabled ? 'translate-x-10' : 'translate-x-0'
                        }`}
                      />
                    </button>
                    <span
                      className={`text-xs font-mono font-bold uppercase tracking-wider ${
                        isEnabled
                          ? isEmergencyKey
                            ? 'text-danger-text'
                            : 'text-success-text'
                          : 'text-text-secondary'
                      }`}
                    >
                      {isEnabled ? (isEmergencyKey ? 'ACTIVE (503)' : 'ONLINE') : 'OFFLINE'}
                    </span>
                  </div>
                </div>

                <div className="relative z-10 flex items-center justify-between pt-3.5 mt-3.5 border-t border-border text-xs font-mono">
                  <span className="text-text-secondary">Telemetry Status:</span>
                  <span
                    className={`font-semibold flex items-center gap-1.5 ${
                      isEnabled
                        ? isEmergencyKey
                          ? 'text-danger-text'
                          : 'text-success-text'
                        : 'text-warning-text'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        isEnabled
                          ? isEmergencyKey
                            ? 'bg-danger-text motion-safe:animate-ping'
                            : 'bg-success-text'
                          : 'bg-warning-text'
                      }`}
                    />
                    {isEnabled ? activeMetric : disabledMetric}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
