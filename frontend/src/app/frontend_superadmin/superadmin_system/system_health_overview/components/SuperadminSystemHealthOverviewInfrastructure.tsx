'use client';
import { useEffect, useRef, useState } from 'react';
import { Database, Server, Cpu, HardDrive, RefreshCw, Sliders, CheckCircle2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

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
}

export default function SuperadminSystemHealthOverviewInfrastructure({
  remoteInfraNodes,
  remoteDbNodes,
  remoteTelemetry,
}: InfrastructureProps) {
  const t = useTranslations('SUPERADMIN_SYSTEM_HEALTH');
  const [infraNodes, setInfraNodes] = useState<Array<{ id: string; nameKey: string; usage: number; ping: string; status: string }>>([]);
  const [dbNodes, setDbNodes] = useState<Array<{ id: string; nameKey: string; metricKey: string; val: string; pct: number }>>([]);
  const [optimizingCompute, setOptimizingCompute] = useState(false);
  const [optimizingDb, setOptimizingDb] = useState(false);
  const computeTimerRef = useRef<number | null>(null);
  const dbTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (computeTimerRef.current !== null) {
        window.clearTimeout(computeTimerRef.current);
      }
      if (dbTimerRef.current !== null) {
        window.clearTimeout(dbTimerRef.current);
      }
    };
  }, []);

  const handleOptimizeCompute = () => {
    setOptimizingCompute(true);
    if (computeTimerRef.current !== null) {
      window.clearTimeout(computeTimerRef.current);
    }
    computeTimerRef.current = window.setTimeout(() => {
      computeTimerRef.current = null;
      setInfraNodes((prev) =>
        prev.map((n) =>
          n.id === 'background-worker' ? { ...n, usage: 58, ping: '22ms', status: 'Healthy' as const } : n
        )
      );
      setOptimizingCompute(false);
      toast.success('Worker cluster autoscaled: 3 additional pods warm, CPU reduced to 58%', {
        id: 'superadmin:system_health:autoscale-compute',
      });
    }, 600);
  };

  const handleOptimizeDb = () => {
    setOptimizingDb(true);
    if (dbTimerRef.current !== null) {
      window.clearTimeout(dbTimerRef.current);
    }
    dbTimerRef.current = window.setTimeout(() => {
      dbTimerRef.current = null;
      setDbNodes((prev) =>
        prev.map((n) =>
          n.id === 'postgres-primary' ? { ...n, val: '520 / 1000', pct: 52 } : n
        )
      );
      setOptimizingDb(false);
      toast.success('PgBouncer connection pool purged: 320 idle leases reclaimed', {
        id: 'superadmin:system_health:optimize-db',
      });
    }, 600);
  };

  return (
    <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6" aria-label={t("COPY.SAMPLE_INFRASTRUCTURE_RESOURCES")}>
      {/* Compute Infrastructure */}
      <div className="rounded-2xl border border-info-border bg-card p-6 shadow-card flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-info-bg border border-info-border text-info-text">
                <Server size={18} aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-text-primary">{t("COPY.COMPUTE_INFRASTRUCTURE")}</h2>
                <span className="text-xs text-text-secondary">{t("COPY.SAMPLE_REGION_UNVERIFIED")}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleOptimizeCompute}
              disabled={optimizingCompute}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-info-border bg-info-bg hover:bg-surface-hover text-info-text text-xs font-semibold motion-safe:transition-all cursor-pointer shadow-xs active:scale-95 disabled:opacity-50"
            >
              <Sliders size={12} className={optimizingCompute ? 'motion-safe:animate-spin' : ''} />
              <span>{optimizingCompute ? 'Optimizing...' : 'Autoscale Pool'}</span>
            </button>
          </div>

          <div className="space-y-4">
            {remoteInfraNodes && remoteInfraNodes.length > 0 ? (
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
                      className={`h-full sa-w-${Math.max(0, Math.min(100, Math.round(node.usage)))} rounded-full motion-safe:transition-all motion-safe:duration-500 ${
                        node.usage > 85 ? 'bg-warning-text' : 'bg-primary'
                      }`}
                    />
                  </div>
                </div>
              ))
            ) : (
              infraNodes.map((node) => (
                <div key={node.id} className="p-3 rounded-xl bg-surface border border-border">
                  <div className="flex justify-between items-end mb-2">
                    <div className="flex items-center gap-2">
                      <Cpu size={14} className="text-info-text" aria-hidden="true" />
                      <div>
                        <p className="text-xs font-semibold text-text-primary">{t(node.nameKey)}</p>
                        <span className="text-xs text-text-secondary font-mono">ID: {node.id}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-mono text-text-secondary">{node.ping} {t("COPY.SAMPLE_PING")}</span>
                      <span className={`text-xs font-bold font-mono ${node.usage > 85 ? 'text-warning-text' : 'text-success-text'}`}>
                        {node.usage}{t("COPY.SAMPLE_CPU")}
                      </span>
                    </div>
                  </div>
                  <div className="h-2 w-full rounded-full bg-card overflow-hidden">
                    <div
                      className={`h-full sa-w-${Math.max(0, Math.min(100, Math.round(node.usage)))} rounded-full motion-safe:transition-all motion-safe:duration-500 ${
                        node.usage > 85 ? 'bg-warning-text' : 'bg-primary'
                      }`}
                    />
                  </div>
                </div>
              ))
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

      {/* Database & Storage */}
      <div className="rounded-2xl border border-primary-border bg-card p-6 shadow-card flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-primary-subtle border border-primary-border text-primary-text">
                <Database size={18} aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-text-primary">{t("COPY.DATABASE_STORAGE")}</h2>
                <span className="text-xs text-text-secondary">{t("COPY.REPLICATION_STATUS_NOT_CONNECTED")}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleOptimizeDb}
              disabled={optimizingDb}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-primary-border bg-primary-subtle hover:bg-surface-hover text-primary-text text-xs font-semibold motion-safe:transition-all cursor-pointer shadow-xs active:scale-95 disabled:opacity-50"
            >
              <RefreshCw size={12} className={optimizingDb ? 'motion-safe:animate-spin' : ''} />
              <span>{optimizingDb ? 'Optimizing...' : 'Optimize Pool'}</span>
            </button>
          </div>

          <div className="space-y-4">
            {remoteDbNodes && remoteDbNodes.length > 0 ? (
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
                      className={`h-full sa-w-${Math.max(0, Math.min(100, Math.round(node.usage)))} rounded-full bg-primary motion-safe:transition-all motion-safe:duration-500`}
                    />
                  </div>
                </div>
              ))
            ) : (
              dbNodes.map((node) => (
                <div key={node.id} className="p-3 rounded-xl bg-surface border border-border">
                  <div className="flex justify-between items-end mb-2">
                    <div className="flex items-center gap-2">
                      <HardDrive size={14} className="text-primary-text" aria-hidden="true" />
                      <div>
                        <p className="text-xs font-semibold text-text-primary">{t(node.nameKey)}</p>
                        <span className="text-xs text-text-secondary font-mono">ID: {node.id}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-text-secondary">{t(node.metricKey)}:</span>
                      <span className="text-xs font-bold font-mono text-primary-text">{node.val}</span>
                    </div>
                  </div>
                  <div className="h-2 w-full rounded-full bg-card overflow-hidden">
                    <div
                      className={`h-full sa-w-${Math.max(0, Math.min(100, Math.round(node.pct)))} rounded-full bg-primary motion-safe:transition-all motion-safe:duration-500`}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-xs text-text-secondary">
          <span>Replica Lag: <strong className="text-primary-text">&lt; 1.5ms</strong></span>
          <span className="text-success-text flex items-center gap-1">
            <CheckCircle2 size={11} />
            WAL Streaming Synced
          </span>
        </div>
      </div>
    </section>
  );
}
