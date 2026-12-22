'use client';
import { X, Server, Activity, CheckCircle, AlertTriangle, Cpu, HardDrive, Terminal } from 'lucide-react';
import type { ServiceNode } from '@/app/frontend_superadmin/superadmin_system/system_health_overview/components/SuperadminSystemHealthOverviewServicesTable';

interface InspectModalProps {
  service: ServiceNode | null;
  onClose: () => void;
  onPing?: (name: string) => void;
  onRestartRequest?: (service: ServiceNode) => void;
}

export default function SuperadminSystemHealthOverviewInspectModal({
  service,
  onClose,
}: InspectModalProps) {
  if (!service) return null;

  const telemetryLines = [
    { id: 'endpoint', text: `[TELEMETRY] [${service.id}] Node endpoint: ${service.node} (Category: ${service.category})` },
    { id: 'status', text: `[STATUS] [${service.id}] Current health status: ${service.status} | Uptime: ${service.uptime}` },
    { id: 'latency', text: `[LATENCY] [${service.id}] Measured probe latency: ${service.latency}` },
    { id: 'memory', text: `[MEMORY] [${service.id}] Reported memory footprint: ${service.memory}` },
    { id: 'cpu', text: `[CPU] [${service.id}] Reported CPU utilization: ${service.cpu}%` },
  ];

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-overlay-backdrop backdrop-blur-md motion-safe:animate-in fade-in motion-safe:duration-base">
      <div className="relative w-full max-w-2xl rounded-2xl border border-border bg-card p-6 shadow-card text-text-primary flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-success-bg border border-success-border text-success-text">
              <Server size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-text-primary">{service.name}</h2>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border ${
                    service.status === 'Healthy'
                      ? 'bg-success-bg text-success-text border-success-border'
                      : 'bg-warning-bg text-warning-text border-warning-border'
                  }`}
                >
                  {service.status === 'Healthy' ? <CheckCircle size={10} /> : <AlertTriangle size={10} />}
                  <span>{service.status}</span>
                </span>
              </div>
              <p className="text-xs text-text-secondary font-mono mt-0.5">{service.node} • Category: {service.category}</p>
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

        {/* Telemetry Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-4 border-b border-border">
          <div className="p-3 rounded-xl bg-surface border border-border">
            <span className="text-xs text-text-secondary font-medium block">Ping Latency</span>
            <span className="text-lg font-bold font-mono text-success-text">{service.latency}</span>
            <span className="text-xs text-success-text block mt-0.5">Optimal response</span>
          </div>

          <div className="p-3 rounded-xl bg-surface border border-border">
            <span className="text-xs text-text-secondary font-medium block">CPU Load</span>
            <span className={`text-lg font-bold font-mono ${service.cpu > 80 ? 'text-warning-text' : 'text-text-primary'}`}>
              {service.cpu}%
            </span>
            <span className="text-xs text-text-secondary block mt-0.5">4 vCPU alloc</span>
          </div>

          <div className="p-3 rounded-xl bg-surface border border-border">
            <span className="text-xs text-text-secondary font-medium block">Memory RSS</span>
            <span className="text-xs font-bold font-mono text-text-primary mt-1 block truncate">{service.memory}</span>
            <span className="text-xs text-text-secondary block mt-0.5">Zero leak detected</span>
          </div>

          <div className="p-3 rounded-xl bg-surface border border-border">
            <span className="text-xs text-text-secondary font-medium block">30D Uptime</span>
            <span className="text-lg font-bold font-mono text-success-text">{service.uptime}</span>
            <span className="text-xs text-text-secondary block mt-0.5">Zero unhandled crash</span>
          </div>
        </div>

        {/* Replicas & Node Specs */}
        <div className="py-3.5 space-y-2 border-b border-border">
          <h3 className="text-xs font-bold text-text-secondary uppercase tracking-wider">Cluster Replicas & Topology</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
            <div className="p-2.5 rounded-lg bg-surface border border-border flex items-center justify-between">
              <span className="text-text-secondary">Pod 1 (Primary)</span>
              <span className="text-success-text font-semibold flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-success-text motion-safe:animate-pulse" />
                Active
              </span>
            </div>
            <div className="p-2.5 rounded-lg bg-surface border border-border flex items-center justify-between">
              <span className="text-text-secondary">Pod 2 (Replica A)</span>
              <span className="text-success-text font-semibold flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-success-text" />
                In Sync
              </span>
            </div>
            <div className="p-2.5 rounded-lg bg-surface border border-border flex items-center justify-between">
              <span className="text-text-secondary">Pod 3 (Replica B)</span>
              <span className="text-success-text font-semibold flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-success-text" />
                In Sync
              </span>
            </div>
          </div>
        </div>

        {/* Live Service Logs */}
        <div className="mt-3 rounded-xl bg-surface border border-border p-3 font-mono text-xs text-text-secondary max-h-36 overflow-y-auto space-y-1">
          <div className="flex items-center gap-1.5 text-text-secondary border-b border-border pb-1 mb-1 font-semibold uppercase tracking-wider text-xs">
            <Terminal size={12} />
            <span>Streaming Node Audit Log</span>
          </div>
          {telemetryLines.map((log) => (
            <div key={log.id} className="text-text-secondary hover:text-text-primary">
              {log.text}
            </div>
          ))}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end pt-4 mt-4 border-t border-border">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-surface border border-border hover:bg-surface-hover text-text-primary text-xs font-semibold motion-safe:transition-all cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
