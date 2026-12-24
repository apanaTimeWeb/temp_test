'use client';
import {
  SUPERADMIN_SYSTEM_HEALTH_NETWORK_ICONS,
  SUPERADMIN_SYSTEM_HEALTH_KPI_THEMES as KPI_THEMES,
} from '@/app/frontend_superadmin/superadmin_system/system_health_overview/constants/SuperadminSystemHealthOverviewConstants';

interface NetworkMetricsProps {
  remoteHealth?: Record<string, unknown> | null;
}

export default function SuperadminSystemHealthOverviewNetworkMetrics({ remoteHealth = null }: NetworkMetricsProps) {
  const telemetry =
    remoteHealth?.telemetry && typeof remoteHealth.telemetry === 'object'
      ? (remoteHealth.telemetry as Record<string, unknown>)
      : null;

  if (!telemetry) {
    return (
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6" aria-label="Live Server Telemetry">
        {(['requests', 'latency', 'errors', 'websockets'] as const).map((slot) => (
          <div key={slot} className="h-36 rounded-2xl border border-border bg-card p-5 shadow-sm motion-safe:animate-pulse" />
        ))}
      </section>
    );
  }

  const realCards = [
    {
      id: 'requests' as const,
      label: 'API Server Uptime',
      value: String(telemetry.uptimeLabel ?? '0m'),
      unit: String(telemetry.nodeVersion ?? 'Node.js'),
      trend: String(telemetry.hostname ?? 'Live'),
      progress: 100,
    },
    {
      id: 'latency' as const,
      label: 'PostgreSQL Ping Latency',
      value: String(telemetry.dbLatencyMs ?? 0),
      unit: 'ms',
      trend: `${String(telemetry.dbConnections ?? 0)} active conns`,
      progress: Math.min(100, Math.max(8, Number(telemetry.dbLatencyMs ?? 1) * 5)),
    },
    {
      id: 'errors' as const,
      label: 'Outbox Pending Events',
      value: String(remoteHealth?.outboxLagEvents ?? 0),
      unit: 'events',
      trend: String(remoteHealth?.postgresMaster ?? 'UP') === 'UP' ? 'DB Connected' : 'DB Degraded',
      progress: Math.min(100, Number(remoteHealth?.outboxLagEvents ?? 0)),
    },
    {
      id: 'websockets' as const,
      label: 'Host CPU / RAM Load',
      value: `${String(telemetry.cpuPercent ?? 0)}%`,
      unit: `RAM ${String(telemetry.memoryPercent ?? 0)}%`,
      trend: `${String(telemetry.memoryUsedGb ?? 0)} / ${String(telemetry.memoryTotalGb ?? 0)} GB`,
      progress: Number(telemetry.memoryPercent ?? 0),
    },
  ];

  return (
    <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6" aria-label="Live Server Telemetry">
      {realCards.map((card) => {
        const MetricIcon = SUPERADMIN_SYSTEM_HEALTH_NETWORK_ICONS[card.id];
        const theme = KPI_THEMES[card.id] || KPI_THEMES.requests;
        return (
          <div
            key={card.id}
            className={`group relative overflow-hidden rounded-2xl border ${theme.border} ${theme.bg} p-5 ${theme.shadow} motion-safe:transition-all motion-safe:duration-300 hover:scale-[1.01]`}
          >
            <div className="relative flex justify-between items-start mb-3">
              <div className={`p-2.5 rounded-xl border shrink-0 shadow-xs ${theme.iconBox}`}>
                <MetricIcon size={18} strokeWidth={2.2} aria-hidden="true" />
              </div>
              <span className={`inline-flex items-center gap-1.5 font-semibold rounded-full px-2.5 py-0.5 border text-xs ${theme.badge}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${theme.pulseDot} motion-safe:animate-pulse`} />
                <span>{card.trend}</span>
              </span>
            </div>
            <p className="relative text-xs font-semibold uppercase tracking-wider text-text-secondary mb-1">
              {card.label}
            </p>
            <div className="relative flex items-baseline gap-1.5 mb-3">
              <span className={`text-2xl sm:text-3xl font-extrabold font-mono tracking-tight ${theme.valueColor}`}>
                {card.value}
              </span>
              <span className={`text-xs font-medium ${theme.unitColor}`}>{card.unit}</span>
            </div>
            <div className="relative h-1.5 w-full rounded-full bg-surface overflow-hidden">
              <div
                role="progressbar"
                aria-valuenow={Math.max(4, Math.min(100, Math.round(card.progress)))}
                aria-valuemin={0}
                aria-valuemax={100}
                className={`h-full rounded-full bg-gradient-to-r ${theme.progressBar}`}
                style={{ width: `${Math.max(4, Math.min(100, Math.round(card.progress)))}%` }}
              />
            </div>
          </div>
        );
      })}
    </section>
  );
}
