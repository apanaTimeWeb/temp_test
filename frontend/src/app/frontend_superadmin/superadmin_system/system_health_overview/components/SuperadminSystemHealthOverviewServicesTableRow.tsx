'use client';
import { Activity, RefreshCw, Eye, RotateCw } from 'lucide-react';
import type { ServiceNode } from '@/app/frontend_superadmin/superadmin_system/system_health_overview/components/SuperadminSystemHealthOverviewServicesTable';

interface ServicesTableRowProps {
  item: ServiceNode;
  pingingId: string | null;
  onPing: (name: string, id: string) => void;
  onInspect: (item: ServiceNode) => void;
  onRestart: (item: ServiceNode) => void;
}

export function SuperadminSystemHealthOverviewServicesTableRow({
  item,
  pingingId,
  onPing,
  onInspect,
  onRestart,
}: ServicesTableRowProps) {
  const isPinging = pingingId === item.id;

  return (
    <tr className="hover:bg-surface-hover motion-safe:transition-colors group">
      <td className="px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <span className="w-2 h-2 rounded-full bg-success-text shrink-0" />
          <div>
            <span className="font-bold text-text-primary block group-hover:text-primary-text motion-safe:transition-colors">
              {item.name}
            </span>
            <span className="text-xs text-text-secondary">{item.category}</span>
          </div>
        </div>
      </td>

      <td className="px-5 py-3.5 font-mono text-text-secondary text-xs">
        <span className="px-2 py-0.5 rounded-md bg-surface border border-border">
          {item.node}
        </span>
      </td>

      <td className="px-5 py-3.5 font-mono font-bold text-success-text">
        <span className="flex items-center gap-1.5">
          <Activity size={12} className="text-success-text" />
          {item.latency}
        </span>
      </td>

      <td className="px-5 py-3.5 min-w-44">
        <div className="flex items-center justify-between text-xs mb-1">
          <span className="text-text-secondary">{item.memory}</span>
          <span className={`font-bold ${item.cpu > 80 ? 'text-warning-text' : 'text-text-primary'}`}>
            {item.cpu}% CPU
          </span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-surface overflow-hidden">
          <div
            role="progressbar"
            aria-valuenow={Math.max(0, Math.min(100, Math.round(item.cpu)))}
            aria-valuemin={0}
            aria-valuemax={100}
            className={`h-full rounded-full motion-safe:transition-all motion-safe:duration-300 ${
              item.cpu > 80 ? 'bg-warning-text' : 'bg-primary'
            }`}
            style={{ width: `${Math.max(0, Math.min(100, Math.round(item.cpu)))}%` }}
          />
        </div>
      </td>

      <td className="px-5 py-3.5 font-mono text-text-primary font-semibold">{item.uptime}</td>

      <td className="px-5 py-3.5">
        <span
          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
            item.status === 'Healthy'
              ? 'bg-success-bg text-success-text border-success'
              : item.status === 'Degraded'
              ? 'bg-warning-bg text-warning-text border-warning'
              : 'bg-surface text-text-secondary border-border'
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              item.status === 'Healthy' ? 'bg-success-text motion-safe:animate-pulse' : 'bg-warning-text'
            }`}
          />
          <span>{item.status}</span>
        </span>
      </td>

      <td className="px-5 py-3.5 text-right">
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => onPing(item.name, item.id)}
            disabled={isPinging}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-success bg-success-bg text-success-text hover:bg-surface-hover text-xs font-semibold motion-safe:transition-all cursor-pointer shadow-xs motion-safe:active:scale-95 disabled:opacity-50"
            title="Send ping heartbeat probe"
          >
            <RefreshCw size={11} className={isPinging ? 'motion-safe:animate-spin' : ''} />
            <span>{isPinging ? 'Pinging' : 'Ping'}</span>
          </button>

          <button
            type="button"
            onClick={() => onInspect(item)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-info bg-info-bg text-info-text hover:bg-surface-hover text-xs font-semibold motion-safe:transition-all cursor-pointer shadow-xs motion-safe:active:scale-95"
            title="Inspect node telemetry & logs"
          >
            <Eye size={11} />
            <span>Inspect</span>
          </button>

          <button
            type="button"
            onClick={() => onRestart(item)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-warning bg-warning-bg text-warning-text hover:bg-surface-hover text-xs font-semibold motion-safe:transition-all cursor-pointer shadow-xs motion-safe:active:scale-95"
            title="Graceful restart worker"
          >
            <RotateCw size={11} />
            <span>Restart</span>
          </button>
        </div>
      </td>
    </tr>
  );
}
