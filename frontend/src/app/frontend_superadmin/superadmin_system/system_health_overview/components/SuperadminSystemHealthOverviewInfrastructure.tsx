'use client';
import { useState } from 'react';
import { Database, Server, Cpu, HardDrive, RefreshCw, Sliders, CheckCircle2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import type { SystemHealthActionType } from '@/app/frontend_superadmin/superadmin_system/system_health_overview/api/superadmin_system_health_overview.api';

interface RemoteInfraNode {
  id: string;
  name: string;
  spec: string;
  usage: number;
  ping: string;
  status: string;
}

interface InfrastructureProps {
  remoteInfraNodes?: RemoteInfraNode[];
  remoteDbNodes?: RemoteInfraNode[];
  remoteTelemetry?: Record<string, unknown>;
  onExecuteAction?: (payload: {
    actionType: SystemHealthActionType;
    targetId: string;
  }) => Promise<unknown>;
}

export default function SuperadminSystemHealthOverviewInfrastructure({
  remoteInfraNodes = [],
  remoteDbNodes = [],
  remoteTelemetry,
  onExecuteAction,
}: InfrastructureProps) {
  const t = useTranslations('SUPERADMIN_SYSTEM_HEALTH');
  const [optimizingCompute, setOptimizingCompute] = useState(false);
  const [optimizingDb, setOptimizingDb] = useState(false);

  const handleOptimizeCompute = async () => {
    if (!onExecuteAction) return;
    setOptimizingCompute(true);
    try {
      await onExecuteAction({ actionType: 'optimize_compute', targetId: 'host-compute' });
      toast.success('Compute telemetry & cluster metrics refreshed from backend.', {
        id: 'superadmin:system_health:autoscale-compute',
      });
    } catch {
      // Error surfaced by hook
    } finally {
      setOptimizingCompute(false);
    }
  };

  const handleOptimizeDb = async () => {
    if (!onExecuteAction) return;
    setOptimizingDb(true);
    try {
      await onExecuteAction({ actionType: 'optimize_db', targetId: 'pg-primary' });
      toast.success('PostgreSQL pool health check verified.', {
        id: 'superadmin:system_health:optimize-db',
      });
    } catch {
      // Error surfaced by hook
    } finally {
      setOptimizingDb(false);
    }
  };

  return (
    <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6" aria-label={t('COPY.COMPUTE_INFRASTRUCTURE')}>
      <div className="rounded-2xl border border-info bg-card p-6 shadow-sm flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-info-bg border border-info text-info-text">
                <Server size={18} aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-text-primary">{t('COPY.COMPUTE_INFRASTRUCTURE')}</h2>
                <span className="text-xs text-text-secondary">
                  {remoteTelemetry ? `${String(remoteTelemetry.hostname ?? 'localhost')} (${String(remoteTelemetry.platform ?? '')})` : 'Live Node Runtime'}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void handleOptimizeCompute()}
              disabled={optimizingCompute || !onExecuteAction}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-info bg-info-bg hover:bg-surface-hover text-info-text text-xs font-semibold motion-safe:transition-all cursor-pointer shadow-xs motion-safe:active:scale-95 disabled:opacity-50"
            >
              <Sliders size={12} className={optimizingCompute ? 'motion-safe:animate-spin' : ''} />
              <span>{optimizingCompute ? 'Refreshing...' : 'Autoscale Pool'}</span>
            </button>
          </div>

          <div className="space-y-4">
            {remoteInfraNodes.length > 0 ? (
              remoteInfraNodes.map((node) => (
                <div key={node.id} className="p-3 rounded-xl bg-surface border border-border">
                  <div className="flex justify-between items-end mb-2">
                    <div className="flex items-center gap-2">
                      <Cpu size={14} className="text-info-text" aria-hidden="true" />
                      <div>
                        <p className="text-xs font-semibold text-text-primary">{node.name}</p>
                        <span className="text-xs text-text-secondary font-mono">{node.spec}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-mono text-text-secondary">{node.ping}</span>
                      <span className={`text-xs font-bold font-mono ${node.usage > 85 ? 'text-warning-text' : 'text-success-text'}`}>
                        {node.usage}%
                      </span>
                    </div>
                  </div>
                  <div className="h-2 w-full rounded-full bg-card overflow-hidden">
                    <div
                      role="progressbar"
                      aria-valuenow={Math.max(0, Math.min(100, Math.round(node.usage)))}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      className={`h-full rounded-full motion-safe:transition-all motion-safe:duration-500 ${
                        node.usage > 85 ? 'bg-warning-text' : 'bg-primary'
                      }`}
                      style={{ width: `${Math.max(0, Math.min(100, Math.round(node.usage)))}%` }}
                    />
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-text-secondary py-6 text-center">No live compute nodes reported yet.</p>
            )}
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-xs text-text-secondary">
          <span>Host: <strong className="text-info-text">{remoteTelemetry ? `${String(remoteTelemetry.hostname ?? 'localhost')} (${String(remoteTelemetry.platform ?? '')})` : 'Local Runtime'}</strong></span>
          <span className="text-success-text flex items-center gap-1">
            <CheckCircle2 size={11} />
            Live OS Telemetry
          </span>
        </div>
      </div>

      <div className="rounded-2xl border border-primary bg-card p-6 shadow-sm flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-primary-subtle border border-primary text-primary-text">
                <Database size={18} aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-text-primary">{t('COPY.DATABASE_STORAGE')}</h2>
                <span className="text-xs text-text-secondary">PostgreSQL Connection Pool & Storage</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void handleOptimizeDb()}
              disabled={optimizingDb || !onExecuteAction}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-primary bg-primary-subtle hover:bg-surface-hover text-primary-text text-xs font-semibold motion-safe:transition-all cursor-pointer shadow-xs motion-safe:active:scale-95 disabled:opacity-50"
            >
              <RefreshCw size={12} className={optimizingDb ? 'motion-safe:animate-spin' : ''} />
              <span>{optimizingDb ? 'Checking...' : 'Optimize Pool'}</span>
            </button>
          </div>

          <div className="space-y-4">
            {remoteDbNodes.length > 0 ? (
              remoteDbNodes.map((node) => (
                <div key={node.id} className="p-3 rounded-xl bg-surface border border-border">
                  <div className="flex justify-between items-end mb-2">
                    <div className="flex items-center gap-2">
                      <HardDrive size={14} className="text-primary-text" aria-hidden="true" />
                      <div>
                        <p className="text-xs font-semibold text-text-primary">{node.name}</p>
                        <span className="text-xs text-text-secondary font-mono">{node.spec}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-text-secondary">Ping:</span>
                      <span className="text-xs font-bold font-mono text-primary-text">{node.ping}</span>
                    </div>
                  </div>
                  <div className="h-2 w-full rounded-full bg-card overflow-hidden">
                    <div
                      role="progressbar"
                      aria-valuenow={Math.max(0, Math.min(100, Math.round(node.usage)))}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      className="h-full rounded-full bg-primary motion-safe:transition-all motion-safe:duration-500"
                      style={{ width: `${Math.max(0, Math.min(100, Math.round(node.usage)))}%` }}
                    />
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-text-secondary py-6 text-center">No live database telemetry reported yet.</p>
            )}
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-xs text-text-secondary">
          <span>Active Connections: <strong className="text-primary-text">{String(remoteTelemetry?.dbConnections ?? 0)}</strong></span>
          <span className="text-success-text flex items-center gap-1">
            <CheckCircle2 size={11} />
            Live PostgreSQL Telemetry
          </span>
        </div>
      </div>
    </section>
  );
}
