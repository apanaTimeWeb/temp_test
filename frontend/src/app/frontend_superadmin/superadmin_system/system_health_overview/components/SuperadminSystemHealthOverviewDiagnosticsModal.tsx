'use client';
import { useState, useEffect, useCallback } from 'react';
import { format } from 'date-fns';
import { X, Activity, CheckCircle2, Terminal, Download, RefreshCw, ShieldCheck, Database, Server, Wifi, Cpu, Layers } from 'lucide-react';
import { toast } from 'sonner';
import type { SystemHealthDiagnosticStepResult } from '@/app/frontend_superadmin/superadmin_system/system_health_overview/api/superadmin_system_health_overview.api';

interface DiagnosticsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRunDiagnostics?: () => Promise<{
    steps: SystemHealthDiagnosticStepResult[];
    completedAt: string;
    totalDurationMs: number;
  }>;
}

interface DiagnosticStep {
  id: string;
  name: string;
  category: string;
  icon: typeof Database;
  status: 'pending' | 'running' | 'passed' | 'warning';
  latency: string;
  details: string;
}

interface DiagnosticLogLine {
  id: string;
  text: string;
}

const INITIAL_STEPS: DiagnosticStep[] = [
  { id: 'step-1', name: 'DNS & Global Edge Handshake', category: 'Network', icon: Wifi, status: 'pending', latency: '—', details: 'Resolving active node telemetry handshake...' },
  { id: 'step-2', name: 'Primary DB Pool & Replication', category: 'Database', icon: Database, status: 'pending', latency: '—', details: 'Checking PostgreSQL read/write latency and connection leases...' },
  { id: 'step-3', name: 'Redis Sentinel Quorum & Cache', category: 'Cache', icon: Layers, status: 'pending', latency: '—', details: 'Checking cache responsiveness...' },
  { id: 'step-4', name: 'Auth Token Gateway & JWT Keystore', category: 'Security', icon: ShieldCheck, status: 'pending', latency: '—', details: 'Verifying keystore and active session validation...' },
  { id: 'step-5', name: 'Worker Cluster & Queue Latency', category: 'Compute', icon: Cpu, status: 'pending', latency: '—', details: 'Measuring runtime CPU and event-loop responsiveness...' },
  { id: 'step-6', name: 'Cloud Storage & CDN Read/Write', category: 'Storage', icon: Server, status: 'pending', latency: '—', details: 'Checking storage probe & volume availability...' },
];

export default function SuperadminSystemHealthOverviewDiagnosticsModal({
  isOpen,
  onClose,
  onRunDiagnostics,
}: DiagnosticsModalProps) {
  const [isRunning, setIsRunning] = useState(false);
  const [completedCount, setCompletedCount] = useState(0);
  const [steps, setSteps] = useState<DiagnosticStep[]>(INITIAL_STEPS);
  const [logs, setLogs] = useState<DiagnosticLogLine[]>([]);

  const executeScan = useCallback(async () => {
    if (!onRunDiagnostics) return;
    const startTs = format(new Date(), 'HH:mm:ss');
    setIsRunning(true);
    setCompletedCount(0);
    setSteps(INITIAL_STEPS.map((s) => ({ ...s, status: 'running', latency: '—' })));
    setLogs([{ id: 'start', text: `[${startTs}] Requesting live full-stack diagnostic sweep from backend...` }]);

    try {
      const result = await onRunDiagnostics();
      const completedTs = format(new Date(result.completedAt), 'HH:mm:ss');
      const resultById = new Map(result.steps.map((s) => [s.id, s]));

      setSteps(
        INITIAL_STEPS.map((base, idx) => {
          const matched = resultById.get(base.id) ?? result.steps[idx];
          if (!matched) return { ...base, status: 'passed' };
          return {
            ...base,
            name: matched.name || base.name,
            category: matched.category || base.category,
            status: matched.status === 'warning' ? 'warning' : 'passed',
            latency: matched.latency,
            details: matched.details,
          };
        }),
      );
      setCompletedCount(INITIAL_STEPS.length);
      setLogs([
        { id: 'start', text: `[${startTs}] Requesting live full-stack diagnostic sweep from backend...` },
        ...result.steps.map((step) => ({
          id: `step-${step.id}`,
          text: `[${completedTs}] ${step.status === 'passed' ? 'SUCCESS' : 'WARN'}: ${step.name} (${step.latency}) - ${step.details}`,
        })),
        {
          id: 'complete',
          text: `[${completedTs}] COMPLETE: Diagnostic sweep finished in ${result.totalDurationMs}ms.`,
        },
      ]);
      toast.success('Deep system diagnostics complete', {
        id: 'superadmin:system_health:diagnostics-complete',
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Diagnostics execution failed';
      setLogs((prev) => [...prev, { id: 'err', text: `[ERROR] ${message}` }]);
      toast.error(message, { id: 'superadmin:system_health:diagnostics-error' });
    } finally {
      setIsRunning(false);
    }
  }, [onRunDiagnostics]);

  useEffect(() => {
    if (isOpen) {
      void executeScan();
    }
  }, [isOpen, executeScan]);

  if (!isOpen) return null;

  const progressPct = Math.round((completedCount / steps.length) * 100);

  const handleDownloadLog = () => {
    const content = logs.map((l) => l.text).join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `diagnostics-report-${Date.now()}.txt`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success('Diagnostics report log downloaded', {
      id: 'superadmin:system_health:diagnostics-download',
    });
  };

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-overlay-backdrop backdrop-blur-md motion-safe:animate-in fade-in motion-safe:duration-base">
      <div className="relative w-full max-w-2xl rounded-2xl border border-border bg-card p-6 shadow-card text-text-primary flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-success-bg border border-success-border text-success-text">
              <Activity size={20} className={isRunning ? 'motion-safe:animate-spin' : ''} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-text-primary flex items-center gap-2">
                Deep System Diagnostics & Heartbeat Scan
              </h2>
              <p className="text-xs text-text-secondary">Autonomous verification across all microservices, cache layers & gateways</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
            aria-label="Close dialog"
          >
            <X size={18} />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="py-4 border-b border-border">
          <div className="flex justify-between items-center text-xs font-semibold mb-2">
            <span className="text-text-secondary">
              {isRunning ? `Verifying ${steps.length} telemetry layers...` : 'Diagnostic Scan Completed'}
            </span>
            <span className="text-success-text font-mono">{progressPct}%</span>
          </div>
          <div className="h-2 w-full rounded-full bg-surface overflow-hidden border border-success-border">
            <div
              className={`h-full sa-w-${Math.max(0, Math.min(100, Math.round(progressPct)))} bg-primary motion-safe:transition-all motion-safe:duration-300 rounded-full`}
            />
          </div>
        </div>

        {/* Diagnostic Steps List */}
        <div className="py-3 space-y-2 overflow-y-auto max-h-56 pr-1">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.id}
                className={`flex items-center justify-between p-3 rounded-xl border text-xs motion-safe:transition-all ${
                  step.status === 'running'
                    ? 'border-success-border bg-success-bg shadow-sm'
                    : step.status === 'passed'
                    ? 'border-success-border bg-surface'
                    : 'border-border bg-surface opacity-60'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`p-1.5 rounded-lg border ${
                      step.status === 'passed'
                        ? 'border-success-border bg-success-bg text-success-text'
                        : step.status === 'running'
                        ? 'border-info-border bg-info-bg text-info-text motion-safe:animate-pulse'
                        : 'border-border bg-card text-text-secondary'
                    }`}
                  >
                    <Icon size={14} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-text-primary">{step.name}</span>
                      <span className="px-1.5 py-0.2 rounded text-xs bg-card text-text-secondary border border-border">{step.category}</span>
                    </div>
                    <p className="text-xs text-text-secondary">{step.details}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-xs text-text-secondary">{step.latency}</span>
                  {step.status === 'running' && (
                    <RefreshCw size={14} className="text-info-text motion-safe:animate-spin" />
                  )}
                  {step.status === 'passed' && (
                    <CheckCircle2 size={16} className="text-success-text" />
                  )}
                  {step.status === 'pending' && (
                    <span className="text-xs text-text-secondary font-medium">Pending</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Live Terminal Log */}
        <div className="mt-3 rounded-xl bg-surface border border-border p-3 font-mono text-xs text-text-secondary max-h-32 overflow-y-auto space-y-1">
          <div className="flex items-center gap-1.5 text-text-secondary border-b border-border pb-1 mb-1 font-semibold uppercase tracking-wider text-xs">
            <Terminal size={12} />
            <span>Telemetry Diagnostic Console</span>
          </div>
          {logs.map((log) => (
            <div key={log.id} className={log.text.includes('SUCCESS') ? 'text-success-text' : log.text.includes('COMPLETE') ? 'text-primary-text font-bold' : 'text-text-secondary'}>
              {log.text}
            </div>
          ))}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-4 mt-4 border-t border-border">
          <button
            type="button"
            onClick={handleDownloadLog}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-surface hover:bg-surface-hover text-text-primary text-xs font-semibold motion-safe:transition-all cursor-pointer"
          >
            <Download size={13} />
            <span>Download Log</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void executeScan()}
              disabled={isRunning}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-success-border bg-success-bg hover:bg-surface-hover text-success-text text-xs font-semibold disabled:opacity-50 motion-safe:transition-all cursor-pointer"
            >
              <RefreshCw size={13} className={isRunning ? 'motion-safe:animate-spin' : ''} />
              <span>Re-run Diagnostics</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-xl bg-primary hover:bg-primary text-on-primary text-xs font-semibold motion-safe:transition-all cursor-pointer shadow-sm"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
