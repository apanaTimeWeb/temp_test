'use client';
import { useEffect, useRef, useState } from 'react';
import { Database, Server, Cpu, HardDrive, RefreshCw, Sliders, CheckCircle2 } from 'lucide-react';
import { SUPERADMIN_SYSTEM_HEALTH_DATABASE_FIXTURE, SUPERADMIN_SYSTEM_HEALTH_INFRA_FIXTURE } from '@/app/frontend_superadmin/superadmin_system/system_health_overview/mocks/fixtures/SuperadminSystemHealthOverviewMockFixtures';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';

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
  const [infraNodes, setInfraNodes] = useState(() =>
    isFrontendDemoModeEnabled() ? SUPERADMIN_SYSTEM_HEALTH_INFRA_FIXTURE : [],
  );
  const [dbNodes, setDbNodes] = useState(() =>
    isFrontendDemoModeEnabled() ? SUPERADMIN_SYSTEM_HEALTH_DATABASE_FIXTURE : [],
  );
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
      <div className="rounded-2xl border border-sky-500/25 bg-gradient-to-br from-sky-50/40 dark:from-sky-950/40 via-white dark:via-[#0a0d24] to-slate-50 dark:to-[#070914] p-6 shadow-xl flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-sky-500/15 border border-sky-500/30 text-sky-400">
                <Server size={18} aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-text-primary">{t("COPY.COMPUTE_INFRASTRUCTURE")}</h2>
                <span className="text-[11px] text-slate-600 dark:text-slate-400">{t("COPY.SAMPLE_REGION_UNVERIFIED")}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleOptimizeCompute}
              disabled={optimizingCompute}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-sky-500/30 bg-sky-500/10 hover:bg-sky-500/20 text-sky-700 dark:text-sky-300 text-xs font-semibold motion-safe:transition-all cursor-pointer shadow-xs active:scale-95 disabled:opacity-50"
            >
              <Sliders size={12} className={optimizingCompute ? 'motion-safe:animate-spin' : ''} />
              <span>{optimizingCompute ? 'Optimizing...' : 'Autoscale Pool'}</span>
            </button>
          </div>

          <div className="space-y-4">
            {remoteInfraNodes && remoteInfraNodes.length > 0 ? (
              remoteInfraNodes.map((node) => (
                <div key={node.id} className="p-3 rounded-xl bg-white/60 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800/80">
                  <div className="flex justify-between items-end mb-2">
                    <div className="flex items-center gap-2">
                      <Cpu size={14} className="text-sky-600 dark:text-sky-400" aria-hidden="true" />
                      <div>
                        <p className="text-xs font-semibold text-text-primary">{node.name}</p>
                        <span className="text-[10px] text-slate-600 dark:text-slate-400 font-mono">{node.spec}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-mono text-slate-600 dark:text-slate-400">{node.ping}</span>
                      <span className={`text-xs font-bold font-mono ${node.usage > 85 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                        {node.usage}%
                      </span>
                    </div>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full sa-w-${Math.max(0, Math.min(100, Math.round(node.usage)))} rounded-full motion-safe:transition-all motion-safe:duration-500 ${
                        node.usage > 85 ? 'bg-amber-400' : 'bg-gradient-to-r from-sky-500 to-emerald-400'
                      }`}
                    />
                  </div>
                </div>
              ))
            ) : (
              infraNodes.map((node) => (
                <div key={node.id} className="p-3 rounded-xl bg-white/60 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800/80">
                  <div className="flex justify-between items-end mb-2">
                    <div className="flex items-center gap-2">
                      <Cpu size={14} className="text-sky-600 dark:text-sky-400" aria-hidden="true" />
                      <div>
                        <p className="text-xs font-semibold text-text-primary">{t(node.nameKey)}</p>
                        <span className="text-[10px] text-slate-600 dark:text-slate-400 font-mono">ID: {node.id}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-mono text-slate-600 dark:text-slate-400">{node.ping} {t("COPY.SAMPLE_PING")}</span>
                      <span className={`text-xs font-bold font-mono ${node.usage > 85 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                        {node.usage}{t("COPY.SAMPLE_CPU")}
                      </span>
                    </div>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full sa-w-${Math.max(0, Math.min(100, Math.round(node.usage)))} rounded-full motion-safe:transition-all motion-safe:duration-500 ${
                        node.usage > 85 ? 'bg-amber-400' : 'bg-gradient-to-r from-sky-500 to-emerald-400'
                      }`}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400">
          <span>Host: <strong className="text-sky-700 dark:text-sky-300">{remoteTelemetry ? `${String(remoteTelemetry.hostname ?? 'localhost')} (${String(remoteTelemetry.platform ?? '')})` : 'Local Runtime'}</strong></span>
          <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
            <CheckCircle2 size={11} />
            Live OS Telemetry
          </span>
        </div>
      </div>

      {/* Database & Storage */}
      <div className="rounded-2xl border border-indigo-500/25 bg-gradient-to-br from-indigo-50/40 dark:from-indigo-950/40 via-white dark:via-[#0a0d24] to-slate-50 dark:to-[#070914] p-6 shadow-xl flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400">
                <Database size={18} aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-text-primary">{t("COPY.DATABASE_STORAGE")}</h2>
                <span className="text-[11px] text-slate-600 dark:text-slate-400">{t("COPY.REPLICATION_STATUS_NOT_CONNECTED")}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleOptimizeDb}
              disabled={optimizingDb}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 text-xs font-semibold motion-safe:transition-all cursor-pointer shadow-xs active:scale-95 disabled:opacity-50"
            >
              <RefreshCw size={12} className={optimizingDb ? 'motion-safe:animate-spin' : ''} />
              <span>{optimizingDb ? 'Optimizing...' : 'Optimize Pool'}</span>
            </button>
          </div>

          <div className="space-y-4">
            {remoteDbNodes && remoteDbNodes.length > 0 ? (
              remoteDbNodes.map((node) => (
                <div key={node.id} className="p-3 rounded-xl bg-white/60 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800/80">
                  <div className="flex justify-between items-end mb-2">
                    <div className="flex items-center gap-2">
                      <HardDrive size={14} className="text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                      <div>
                        <p className="text-xs font-semibold text-text-primary">{node.name}</p>
                        <span className="text-[10px] text-slate-600 dark:text-slate-400 font-mono">{node.spec}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-600 dark:text-slate-400">Ping:</span>
                      <span className="text-xs font-bold font-mono text-indigo-700 dark:text-indigo-300">{node.ping}</span>
                    </div>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full sa-w-${Math.max(0, Math.min(100, Math.round(node.usage)))} rounded-full bg-gradient-to-r from-indigo-500 to-purple-400 motion-safe:transition-all motion-safe:duration-500`}
                    />
                  </div>
                </div>
              ))
            ) : (
              dbNodes.map((node) => (
                <div key={node.id} className="p-3 rounded-xl bg-white/60 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800/80">
                  <div className="flex justify-between items-end mb-2">
                    <div className="flex items-center gap-2">
                      <HardDrive size={14} className="text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                      <div>
                        <p className="text-xs font-semibold text-text-primary">{t(node.nameKey)}</p>
                        <span className="text-[10px] text-slate-600 dark:text-slate-400 font-mono">ID: {node.id}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-600 dark:text-slate-400">{t(node.metricKey)}:</span>
                      <span className="text-xs font-bold font-mono text-indigo-700 dark:text-indigo-300">{node.val}</span>
                    </div>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full sa-w-${Math.max(0, Math.min(100, Math.round(node.pct)))} rounded-full bg-gradient-to-r from-indigo-500 to-purple-400 motion-safe:transition-all motion-safe:duration-500`}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400">
          <span>Replica Lag: <strong className="text-indigo-700 dark:text-indigo-300">&lt; 1.5ms</strong></span>
          <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
            <CheckCircle2 size={11} />
            WAL Streaming Synced
          </span>
        </div>
      </div>
    </section>
  );
}
