'use client';
import { X, Server, CheckCircle, AlertTriangle, Terminal } from 'lucide-react';
import type { ServiceNode } from '@/app/frontend_superadmin/superadmin_system/system_health_overview/components/SuperadminSystemHealthOverviewServicesTable';
import { ModalPortal } from '@/components/ui/ModalPortal';

interface InspectModalProps {
  service: ServiceNode | null;
  onClose: () => void;
  cpuCount?: number | null;
  onPing?: (name: string) => void;
  onRestartRequest?: (service: ServiceNode) => void;
}

export default function SuperadminSystemHealthOverviewInspectModal({
  service,
  onClose,
  cpuCount = null,
}: InspectModalProps) {
  if (!service) return null;

  const telemetryLines = [
    { id: 'endpoint', text: `[TELEMETRY] [${service.id}] Endpoint: ${service.node} (Category: ${service.category})` },
    { id: 'status', text: `[STATUS] [${service.id}] Health status: ${service.status} | Uptime: ${service.uptime}` },
    { id: 'latency', text: `[LATENCY] [${service.id}] Measured probe latency: ${service.latency}` },
    { id: 'memory', text: `[MEMORY] [${service.id}] Reported footprint: ${service.memory}` },
    { id: 'cpu', text: `[CPU] [${service.id}] Reported utilization: ${service.cpu}%` },
  ];

  return (
    <ModalPortal><div role="dialog" aria-modal="true" className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-overlay-backdrop backdrop-blur-md motion-safe:animate-in fade-in motion-safe:duration-base">
      <div className="relative w-full max-w-2xl rounded-2xl border border-border bg-card p-6 shadow-sm text-text-primary flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between pb-4 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-info-bg border border-info text-info-text">
              <Server size={20} aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-text-primary">{service.name}</h2>
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border ${service.status === 'Healthy' ? 'bg-success-bg text-success-text border-success' : 'bg-warning-bg text-warning-text border-warning'}`}>
                  {service.status === 'Healthy' ? <CheckCircle size={10} aria-hidden="true" /> : <AlertTriangle size={10} aria-hidden="true" />}
                  <span>{service.status}</span>
                </span>
              </div>
              <p className="text-xs text-text-secondary font-mono mt-0.5">{service.node} • Category: {service.category}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer" aria-label="Close dialog">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-4 border-b border-border">
          <div className="p-3 rounded-xl bg-surface border border-border">
            <span className="text-xs text-text-secondary font-medium block">Probe Latency</span>
            <span className="text-lg font-bold font-mono text-text-primary">{service.latency}</span>
            <span className="text-xs text-text-secondary block mt-0.5">Latest check</span>
          </div>

          <div className="p-3 rounded-xl bg-surface border border-border">
            <span className="text-xs text-text-secondary font-medium block">CPU Load</span>
            <span className={`text-lg font-bold font-mono ${service.cpu > 80 ? 'text-warning-text' : 'text-text-primary'}`}>{service.cpu}%</span>
            <span className="text-xs text-text-secondary block mt-0.5">{cpuCount ? `${cpuCount} vCPU host` : 'Host CPU'}</span>
          </div>

          <div className="p-3 rounded-xl bg-surface border border-border">
            <span className="text-xs text-text-secondary font-medium block">Memory / State</span>
            <span className="text-xs font-bold font-mono text-text-primary mt-1 block truncate">{service.memory}</span>
            <span className="text-xs text-text-secondary block mt-0.5">Live snapshot</span>
          </div>

          <div className="p-3 rounded-xl bg-surface border border-border">
            <span className="text-xs text-text-secondary font-medium block">Process Uptime</span>
            <span className="text-lg font-bold font-mono text-text-primary">{service.uptime}</span>
            <span className="text-xs text-text-secondary block mt-0.5">Current process</span>
          </div>
        </div>

        <div className="py-3.5 space-y-2 border-b border-border">
          <h3 className="text-xs font-bold text-text-secondary uppercase tracking-wider">Runtime Topology</h3>
          <div className="p-2.5 rounded-lg bg-surface border border-border flex items-center justify-between text-xs">
            <span className="text-text-secondary">Single-Host Process Runtime (No Multi-Replica Kubernetes Cluster)</span>
            <span className="text-text-primary font-semibold">{service.status}</span>
          </div>
        </div>

        <div className="mt-3 rounded-xl bg-surface border border-border p-3 font-mono text-xs text-text-secondary max-h-36 overflow-y-auto space-y-1">
          <div className="flex items-center gap-1.5 text-text-secondary border-b border-border pb-1 mb-1 font-semibold uppercase tracking-wider text-xs">
            <Terminal size={12} aria-hidden="true" />
            <span>Node Telemetry Snapshot</span>
          </div>
          {telemetryLines.map((log) => (
            <div key={log.id} className="text-text-secondary hover:text-text-primary">{log.text}</div>
          ))}
        </div>

        <div className="flex items-center justify-end pt-4 mt-4 border-t border-border">
          <button type="button" onClick={onClose} className="min-h-11 px-4 py-1.5 rounded-xl bg-surface border border-border hover:bg-surface-hover text-text-primary text-xs font-semibold cursor-pointer">
            Close
          </button>
        </div>
      </div>
    </div></ModalPortal>
  );
}
