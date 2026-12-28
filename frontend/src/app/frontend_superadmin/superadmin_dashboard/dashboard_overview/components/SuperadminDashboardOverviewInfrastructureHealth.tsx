'use client';
/** Responsibility: Superadmin Dashboard Infrastructure Health; displays truthful PostgreSQL, backup, dead-letter job, and open SLA support ticket telemetry. */
import Link from 'next/link';
import {
  Activity,
  Server,
  Database,
  HardDriveDownload,
  Headphones,
  ArrowUpRight,
  CheckCircle2,
  AlertTriangle,
  Clock,
} from 'lucide-react';
import type {
  SuperadminDashboardInfrastructureHealthExtended,
  SuperadminDashboardSupportTicketItem,
} from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/types/SuperadminDashboardOverviewTypes';
import { SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/config/superadmin_dashboard_overview.url_config';

interface SuperadminDashboardOverviewInfrastructureHealthProps {
  health: SuperadminDashboardInfrastructureHealthExtended;
  tickets: SuperadminDashboardSupportTicketItem[];
  totalOpenTickets?: number;
}

export default function SuperadminDashboardOverviewInfrastructureHealth({
  health,
  tickets,
  totalOpenTickets,
}: SuperadminDashboardOverviewInfrastructureHealthProps) {
  const trackedTickets = typeof totalOpenTickets === 'number' && Number.isFinite(totalOpenTickets) ? Math.max(totalOpenTickets, tickets.length) : tickets.length;
  const isHealthy = health.serverStatus === 'healthy' && health.databaseStatus === 'healthy';
  const isDown = health.serverStatus === 'down' || health.databaseStatus === 'down';
  const hasBackup = health.backupStatus === 'success' && Boolean(health.lastBackup && health.lastBackup !== '—');
  const backupFailed = health.backupStatus === 'failed';

  const getTicketPriorityBadge = (priority: SuperadminDashboardSupportTicketItem['priority']) => {
    switch (priority) {
      case 'critical':
        return <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-danger-bg text-danger-text border border-border">CRITICAL</span>;
      case 'high':
        return <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-warning-bg text-warning-text border border-border">HIGH</span>;
      default:
        return <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-info-bg text-info-text border border-border">NORMAL</span>;
    }
  };

  return (
    <section aria-label="System Infrastructure & Support Tickets" className="grid grid-cols-1 lg:grid-cols-12 lg:items-start gap-5 mb-6">
      <div className="lg:col-span-7 rounded-2xl border border-border bg-card p-5 shadow-card flex flex-col justify-between">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5 border-b border-border">
            <div className="flex items-center gap-2.5">
              <div className={`p-2 rounded-xl border border-border ${isHealthy ? 'bg-success-bg text-success-text' : isDown ? 'bg-danger-bg text-danger-text' : 'bg-warning-bg text-warning-text'}`}>
                <Activity size={18} strokeWidth={2} aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-text-primary flex items-center gap-2 flex-wrap">
                  <span>Server &amp; Database Health</span>
                  <span
                    className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-bold border border-border ${
                      isHealthy ? 'bg-success-bg text-success-text' : isDown ? 'bg-danger-bg text-danger-text' : 'bg-warning-bg text-warning-text'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full motion-safe:animate-pulse ${
                        isHealthy ? 'bg-success' : isDown ? 'bg-danger' : 'bg-warning'
                      }`}
                      aria-hidden="true"
                    />
                    {isHealthy ? 'Healthy' : isDown ? 'Database Offline' : 'Needs Attention'}
                  </span>
                </h3>
                <p className="text-xs text-text-secondary">Live PostgreSQL ping, active connections, dead-letter jobs, and backup status</p>
              </div>
            </div>

            <Link
              href={SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.SYSTEM_HEALTH}
              className="text-xs font-semibold text-primary-text hover:opacity-80 flex items-center gap-1 motion-safe:transition-colors"
            >
              <span>Telemetry</span>
              <ArrowUpRight size={13} aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mt-4">
            <div className="p-3.5 rounded-xl border border-border bg-surface space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 text-text-secondary font-semibold">
                  <Server size={14} className={isHealthy ? 'text-success-text' : 'text-warning-text'} aria-hidden="true" />
                  Background Jobs &amp; Runtime
                </span>
                <span className={`text-xs font-bold ${isHealthy ? 'text-success-text' : isDown ? 'text-danger-text' : 'text-warning-text'}`}>
                  {health.uptime}
                </span>
              </div>
              <div className="flex items-baseline justify-between text-xs text-text-secondary gap-2 flex-wrap">
                <span>Dead-Letter: <strong className={health.failedJobsCount > 0 ? 'text-danger-text' : 'text-success-text'}>{health.failedJobsCount}</strong></span>
                <span>Pending: <strong className={(health.pendingJobsCount ?? 0) > 0 ? 'text-warning-text' : 'text-text-primary'}>{health.pendingJobsCount ?? 0}</strong></span>
                <span>Err Rate: <strong className="text-text-primary">{health.apiErrorRate}</strong></span>
              </div>
            </div>

            <div className="p-3.5 rounded-xl border border-border bg-surface space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 text-text-secondary font-semibold">
                  <Database size={14} className="text-info-text" aria-hidden="true" />
                  Database Health
                </span>
                <span className={`text-xs font-bold ${health.databaseStatus === 'healthy' ? 'text-success-text' : 'text-danger-text'}`}>
                  {health.databaseStatus === 'healthy' ? 'PostgreSQL Online' : 'Offline'}
                </span>
              </div>
              <div className="flex items-baseline justify-between text-xs text-text-secondary gap-2 flex-wrap">
                <span>Connections: <strong className="text-text-primary">{health.dbConnections}</strong></span>
                <span>Ping: <strong className="text-text-primary">{health.dbReadLatency}</strong></span>
              </div>
            </div>

            <div className="p-3.5 rounded-xl border border-border bg-surface space-y-2 sm:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="flex items-center gap-1.5 text-text-secondary font-semibold">
                  <HardDriveDownload size={14} className={hasBackup ? 'text-success-text' : backupFailed ? 'text-danger-text' : 'text-warning-text'} aria-hidden="true" />
                  Data Backup Status
                </span>
                <span className={`inline-flex items-center gap-1 text-xs font-bold ${hasBackup ? 'text-success-text' : backupFailed ? 'text-danger-text' : 'text-warning-text'}`}>
                  {hasBackup ? <CheckCircle2 size={12} aria-hidden="true" /> : <AlertTriangle size={12} aria-hidden="true" />}
                  {hasBackup
                    ? `Snapshot Recorded (${health.lastBackup})`
                    : backupFailed
                      ? 'Latest Backup Failed'
                      : 'No Backup Recorded'}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-text-secondary flex-wrap gap-2">
                <span>Archive Size: <strong className="text-text-primary">{health.backupSize}</strong></span>
                <span>Sessions Active: <strong className="text-text-primary">{health.activeUsers}</strong></span>
                <Link
                  href={SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.DATA}
                  className="text-info-text hover:underline font-semibold"
                >
                  Manage Backups →
                </Link>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-border flex flex-wrap items-center justify-between gap-2 text-xs text-text-secondary">
          <span>Telemetry sampled directly from PostgreSQL</span>
          <span className={health.failedJobsCount > 0 ? 'text-danger-text font-semibold' : (health.pendingJobsCount ?? 0) >= 50 ? 'text-warning-text font-semibold' : 'text-success-text font-medium'}>
            {health.failedJobsCount > 0
              ? `${health.failedJobsCount} dead-letter outbox event(s)${(health.pendingJobsCount ?? 0) > 0 ? ` • ${health.pendingJobsCount} pending` : ''}`
              : (health.pendingJobsCount ?? 0) >= 50
                ? `${health.pendingJobsCount} stuck pending outbox event(s)`
                : (health.pendingJobsCount ?? 0) > 0
                  ? `${health.pendingJobsCount} pending outbox event(s)`
                  : 'No dead-letter background events'}
          </span>
        </div>
      </div>

      <div className="lg:col-span-5 rounded-2xl border border-border bg-card p-5 shadow-card flex flex-col justify-between">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5 border-b border-border">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-primary-subtle border border-border text-primary-text">
                <Headphones size={18} strokeWidth={2} aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-text-primary flex items-center gap-2 flex-wrap">
                  <span>Open Support Tickets</span>
                  <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-primary-subtle text-primary-text border border-border">
                    {trackedTickets} Active
                  </span>
                </h3>
                <p className="text-xs text-text-secondary">Library owner escalations synced from all portals</p>
              </div>
            </div>

            <Link
              href={SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.SUPPORT_TICKETS}
              className="text-xs font-semibold text-primary-text hover:opacity-80 flex items-center gap-1 motion-safe:transition-colors"
            >
              <span>Tickets</span>
              <ArrowUpRight size={13} aria-hidden="true" />
            </Link>
          </div>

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
                      <span className="text-xs font-mono font-bold text-primary-text">{ticket.ticketNumber}</span>
                      <span className="text-xs text-text-secondary font-medium truncate">{ticket.libraryName}</span>
                    </div>
                    <p className="text-xs font-semibold text-text-primary group-hover:text-primary-text motion-safe:transition-colors line-clamp-1">
                      {ticket.subject}
                    </p>
                  </div>
                  {getTicketPriorityBadge(ticket.priority)}
                </div>

                <div className="mt-2 flex items-center justify-between text-xs text-text-secondary">
                  <span className="flex items-center gap-1 text-warning-text font-semibold">
                    <Clock size={11} aria-hidden="true" />
                    {ticket.slaMinutesRemaining > 0 ? `SLA: ${ticket.slaMinutesRemaining}m left` : 'Status: ' + ticket.status}
                  </span>
                  <span className="text-text-secondary group-hover:text-text-primary motion-safe:transition-colors">{ticket.createdAt}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-border flex flex-wrap items-center justify-between gap-2 text-xs text-text-secondary">
          <span>
            {trackedTickets} open ticket(s) currently tracked
            {trackedTickets > tickets.length ? ` (latest ${tickets.length} shown)` : ''}
          </span>
          <Link href={SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.SUPPORT_TICKETS} className="text-primary-text hover:underline">
            Resolve All
          </Link>
        </div>
      </div>
    </section>
  );
}
