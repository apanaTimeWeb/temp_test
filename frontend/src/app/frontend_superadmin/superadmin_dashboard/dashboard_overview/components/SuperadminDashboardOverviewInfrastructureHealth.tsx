'use client';
/** Responsibility: Superadmin Dashboard Infrastructure Health; monitors servers, database clusters, backup archives, and open SLA support tickets. */
import Link from 'next/link';
import {
  Activity,
  Server,
  Database,
  HardDriveDownload,
  Headphones,
  ArrowUpRight,
  ShieldCheck,
  CheckCircle2,
  Clock,
  AlertCircle,
} from 'lucide-react';
import type {
  SuperadminDashboardInfrastructureHealthExtended,
  SuperadminDashboardSupportTicketItem,
} from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/types/SuperadminDashboardOverviewTypes';
import { SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/config/superadmin_dashboard_overview.url_config';

interface SuperadminDashboardOverviewInfrastructureHealthProps {
  health: SuperadminDashboardInfrastructureHealthExtended;
  tickets: SuperadminDashboardSupportTicketItem[];
}

export default function SuperadminDashboardOverviewInfrastructureHealth({
  health,
  tickets,
}: SuperadminDashboardOverviewInfrastructureHealthProps) {
  const getTicketPriorityBadge = (priority: SuperadminDashboardSupportTicketItem['priority']) => {
    switch (priority) {
      case 'critical':
        return (
          <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-danger-bg text-danger-text border border-border">
            CRITICAL
          </span>
        );
      case 'high':
        return (
          <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-warning-bg text-warning-text border border-border">
            HIGH
          </span>
        );
      default:
        return (
          <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-info-bg text-info-text border border-border">
            NORMAL
          </span>
        );
    }
  };

  return (
    <section aria-label="System Infrastructure & Support Tickets" className="grid grid-cols-1 lg:grid-cols-12 gap-5 mb-6">
      {/* ─── Left: Infrastructure & Backup Health (7 cols) ─── */}
      <div className="lg:col-span-7 rounded-2xl border border-border bg-card p-5 shadow-card flex flex-col justify-between">
        <div>
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5 border-b border-border">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-success-bg border border-border text-success-text">
                <Activity size={18} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-text-primary flex items-center gap-2 flex-wrap">
                  <span>Server & Database Health</span>
                  <span
                    className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-bold border border-border ${
                      health.serverStatus === 'healthy' && health.databaseStatus === 'healthy'
                        ? 'bg-success-bg text-success-text'
                        : health.serverStatus === 'down' || health.databaseStatus === 'down'
                        ? 'bg-danger-bg text-danger-text'
                        : 'bg-warning-bg text-warning-text'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full motion-safe:animate-pulse ${
                        health.serverStatus === 'healthy' && health.databaseStatus === 'healthy'
                          ? 'bg-success'
                          : health.serverStatus === 'down' || health.databaseStatus === 'down'
                          ? 'bg-danger'
                          : 'bg-warning'
                      }`}
                    />
                    {health.serverStatus === 'healthy' && health.databaseStatus === 'healthy'
                      ? 'All Systems Operational'
                      : health.serverStatus === 'down' || health.databaseStatus === 'down'
                      ? 'Database Offline'
                      : 'Degraded Health'}
                  </span>
                </h3>
                <p className="text-xs text-text-secondary">Node runtime cluster, PostgreSQL replication, and cloud backup</p>
              </div>
            </div>

            <Link
              href={SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.SYSTEM_HEALTH}
              className="text-xs font-semibold text-success-text hover:opacity-80 flex items-center gap-1 motion-safe:transition-colors"
            >
              <span>Telemetry</span>
              <ArrowUpRight size={13} />
            </Link>
          </div>

          {/* Grid of 4 Health Dimension Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mt-4">
            {/* Server / API Health */}
            <div className="p-3.5 rounded-xl border border-border bg-surface space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 text-text-secondary font-semibold">
                  <Server size={14} className="text-success-text" />
                  Server / API Health
                </span>
                <span className="text-xs font-bold text-success-text">{health.uptime}</span>
              </div>
              <div className="flex items-baseline justify-between text-xs text-text-secondary">
                <span>Latency: <strong className="text-text-primary">{health.apiLatency}</strong></span>
                <span>Err Rate: <strong className="text-success-text">{health.apiErrorRate}</strong></span>
              </div>
              <div className="w-full h-1.5 bg-card rounded-full overflow-hidden">
                <div className="h-full sa-w-99 bg-success rounded-full" />
              </div>
            </div>

            {/* Database Health */}
            <div className="p-3.5 rounded-xl border border-border bg-surface space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 text-text-secondary font-semibold">
                  <Database size={14} className="text-info-text" />
                  Database Health
                </span>
                <span className="text-xs font-bold text-info-text">Primary + Replica</span>
              </div>
              <div className="flex items-baseline justify-between text-xs text-text-secondary">
                <span>Connections: <strong className="text-text-primary">{health.dbConnections}</strong></span>
                <span>R: <strong className="text-text-primary">{health.dbReadLatency}</strong> / W: <strong className="text-text-primary">{health.dbWriteLatency}</strong></span>
              </div>
              <div className="w-full h-1.5 bg-card rounded-full overflow-hidden">
                <div className="h-full sa-w-21 bg-info rounded-full" />
              </div>
            </div>

            {/* Data Backup Status */}
            <div className="p-3.5 rounded-xl border border-border bg-surface space-y-2 sm:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="flex items-center gap-1.5 text-text-secondary font-semibold">
                  <HardDriveDownload size={14} className="text-info-text" />
                  Data Backup Status
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-info-text">
                  <CheckCircle2 size={12} />
                  {health.lastBackup && health.lastBackup !== '—'
                    ? `Snapshot Completed (${health.lastBackup})`
                    : 'Scheduled Backup Policy'}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-text-secondary flex-wrap gap-2">
                <span>Archive: <strong className="text-text-primary">{health.backupSize}</strong></span>
                <span>Target: <strong className="text-text-primary">Managed PostgreSQL Storage</strong></span>
                <Link
                  href={SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.DATA}
                  className="text-info-text hover:underline font-semibold"
                >
                  Manage Backups ➔
                </Link>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-border flex flex-wrap items-center justify-between gap-2 text-xs text-text-secondary">
          <span>Continuous automated failover active</span>
          <span className="text-success-text font-medium">SSL / TLS 1.3 Strict</span>
        </div>
      </div>

      {/* ─── Right: Open Support Tickets (5 cols) ─── */}
      <div className="lg:col-span-5 rounded-2xl border border-border bg-card p-5 shadow-card flex flex-col justify-between">
        <div>
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5 border-b border-border">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-primary-subtle border border-border text-primary-text">
                <Headphones size={18} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-text-primary flex items-center gap-2 flex-wrap">
                  <span>Open Support Tickets</span>
                  <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-primary-subtle text-primary-text border border-border">
                    {tickets.length} Active
                  </span>
                </h3>
                <p className="text-xs text-text-secondary">Library owner escalations with SLA timers</p>
              </div>
            </div>

            <Link
              href={SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.SUPPORT_TICKETS}
              className="text-xs font-semibold text-primary-text hover:opacity-80 flex items-center gap-1 motion-safe:transition-colors"
            >
              <span>Tickets</span>
              <ArrowUpRight size={13} />
            </Link>
          </div>

          {/* Ticket list */}
          <div className="mt-4 space-y-3">
            {tickets.length === 0 ? (
              <div className="p-4 rounded-xl border border-border bg-surface text-center text-xs text-text-secondary">
                No open support tickets in queue.
              </div>
            ) : tickets.map((ticket) => (
              <Link
                key={ticket.id}
                href={SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.SUPPORT_TICKETS}
                className="group block p-3 rounded-xl border border-border bg-surface hover:bg-surface-hover hover:border-border-focus motion-safe:transition-all"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-primary-text">
                        {ticket.ticketNumber}
                      </span>
                      <span className="text-xs text-text-secondary font-medium truncate">
                        {ticket.libraryName}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-text-primary group-hover:text-primary-text motion-safe:transition-colors line-clamp-1">
                      {ticket.subject}
                    </p>
                  </div>
                  {getTicketPriorityBadge(ticket.priority)}
                </div>

                <div className="mt-2 flex items-center justify-between text-xs text-text-secondary">
                  <span className="flex items-center gap-1 text-warning-text font-semibold">
                    <Clock size={11} />
                    SLA: {ticket.slaMinutesRemaining}m remaining
                  </span>
                  <span className="text-text-secondary group-hover:text-text-primary motion-safe:transition-colors">
                    {ticket.createdAt}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-border flex flex-wrap items-center justify-between gap-2 text-xs text-text-secondary">
          <span>{tickets.length} open ticket(s) currently tracked</span>
          <Link href={SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.SUPPORT_TICKETS} className="text-primary-text hover:underline">
            Resolve All
          </Link>
        </div>
      </div>
    </section>
  );
}
