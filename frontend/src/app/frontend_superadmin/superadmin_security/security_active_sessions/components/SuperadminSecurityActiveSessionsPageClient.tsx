'use client';
/** Responsibility: renders the superadmin_security active sessions route UI; delegates state and API orchestration to useSuperadminSecurityActiveSessions. */
/** Data-Flow: canonical route -> SuperadminSecurityActiveSessionsPageClient -> useSuperadminSecurityActiveSessions -> presentation. */
import { useState } from 'react';
import { ShieldAlert, AlertCircle, Activity, Globe, ShieldCheck, Users } from 'lucide-react';
import SuperadminSecurityActiveSessionsEmptyState from '@/app/frontend_superadmin/superadmin_security/security_active_sessions/components/SuperadminSecurityActiveSessionsEmptyState';
import SuperadminSecurityActiveSessionsListSkeleton from '@/app/frontend_superadmin/superadmin_security/security_active_sessions/components/SuperadminSecurityActiveSessionsListSkeleton';
import SuperadminSecurityActiveSessionsOperationsPanels from '@/app/frontend_superadmin/superadmin_security/security_active_sessions/components/SuperadminSecurityActiveSessionsOperationsPanels';
import { useSuperadminSecurityActiveSessions } from '@/app/frontend_superadmin/superadmin_security/security_active_sessions/hooks/useSuperadminSecurityActiveSessions';

export default function SuperadminSecurityActiveSessionsPageClient() {
  const [activeTab] = useState('Active Sessions');
  const {
    tCopy,
    sessions,
    filteredSessions,
    loading,
    errorMessage,
    sessionScope,
    setSessionScope,
    newIp,
    setNewIp,
    totalSessions,
    superadminCount,
    tenantAdminCount,
    handleForceLogout,
    handleAddIp,
    showToast,
  } = useSuperadminSecurityActiveSessions();

  if (loading) {
    return <SuperadminSecurityActiveSessionsListSkeleton />;
  }

  return (
    <div className="w-full max-w-full min-w-0 space-y-6 pb-12">
      {errorMessage && (
        <div className="flex items-start gap-3 rounded-2xl border border-border bg-danger-bg p-4 text-xs sm:text-sm text-danger-text" role="alert">
          <AlertCircle size={18} className="mt-0.5 shrink-0 text-danger-text" aria-hidden="true" />
          <p className="min-w-0 flex-1 leading-relaxed">{errorMessage}</p>
        </div>
      )}

      {sessions.length === 0 && !errorMessage && <SuperadminSecurityActiveSessionsEmptyState filtered />}

      {/* Hero Header */}
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-primary-subtle text-primary-text">
                <ShieldAlert size={24} aria-hidden="true" />
              </div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary">
                Active User & Admin Sessions
              </h1>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-success-bg px-3 py-1 text-xs font-semibold text-success-text">
                <span className="h-1.5 w-1.5 rounded-full bg-success motion-safe:animate-pulse" />
                Live Telemetry Active
              </span>
            </div>
            <p className="text-xs sm:text-sm text-text-secondary max-w-2xl leading-relaxed">
              Real-time surveillance and granular access termination across SuperAdmin, Tenant Library Admins, and Branch Staff active token sessions.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2 rounded-xl border border-border bg-danger-bg px-3.5 py-2 text-xs font-bold text-danger-text">
              <AlertCircle size={15} className="text-danger-text" aria-hidden="true" />
              <span>{tCopy('COPY.CRITICAL_ZONE_SUPERADMIN_ONLY')}</span>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-border bg-primary-subtle px-3.5 py-2 text-xs font-bold text-primary-text">
              <Activity size={15} className="text-primary-text" aria-hidden="true" />
              <span>{totalSessions} Active Sessions</span>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-border bg-card p-5 shadow-card hover:border-border-focus motion-safe:transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">Total Active Sessions</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-primary-subtle text-primary-text">
              <Users size={18} />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-text-primary tabular-nums">{totalSessions}</div>
          <div className="text-xs text-text-secondary mt-1">Live tokens authenticated</div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 shadow-card hover:border-border-focus motion-safe:transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">Active Concurrency</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-success-bg text-success-text">
              <Activity size={18} />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-success-text tabular-nums">{totalSessions}</div>
          <div className="text-xs text-text-secondary mt-1">Simultaneous active portals</div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 shadow-card hover:border-border-focus motion-safe:transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">SuperAdmin Sessions</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-purple-bg text-purple-text">
              <ShieldCheck size={18} />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-purple-text tabular-nums">{superadminCount}</div>
          <div className="text-xs text-text-secondary mt-1">Privileged root access</div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 shadow-card hover:border-border-focus motion-safe:transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">Tenant Library Admins</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-info-bg text-info-text">
              <Globe size={18} />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-info-text tabular-nums">{tenantAdminCount}</div>
          <div className="text-xs text-text-secondary mt-1">Branch staff & librarians</div>
        </div>
      </div>

      {/* Content Panes */}
      <div
        className="rounded-2xl border border-border bg-card shadow-card overflow-hidden min-h-[420px] flex flex-col"
        aria-label="Active Sessions Settings"
        tabIndex={0}
      >
        {/* Scope Filter Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-6 bg-surface">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-text-secondary">Filter Scope:</span>
            <div className="inline-flex flex-wrap rounded-xl bg-card p-1 border border-border gap-1">
              <button
                type="button"
                onClick={() => setSessionScope('all')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold motion-safe:transition-all cursor-pointer ${
                  sessionScope === 'all'
                    ? 'bg-primary text-on-primary shadow-xs'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                All Sessions ({totalSessions})
              </button>
              <button
                type="button"
                onClick={() => setSessionScope('superadmin')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold motion-safe:transition-all cursor-pointer ${
                  sessionScope === 'superadmin'
                    ? 'bg-primary text-on-primary shadow-xs'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                Superadmin ({superadminCount})
              </button>
              <button
                type="button"
                onClick={() => setSessionScope('library_admin')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold motion-safe:transition-all cursor-pointer ${
                  sessionScope === 'library_admin'
                    ? 'bg-primary text-on-primary shadow-xs'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                Library Admins & Staff ({tenantAdminCount})
              </button>
            </div>
          </div>
          <span className="text-xs font-mono text-primary-text bg-primary-subtle px-3 py-1 rounded-lg border border-border">
            Showing {filteredSessions.length} of {totalSessions} sessions
          </span>
        </div>

        <SuperadminSecurityActiveSessionsOperationsPanels
          activeTab={activeTab}
          newIp={newIp}
          setNewIp={setNewIp}
          ipRules={[]}
          sessions={filteredSessions}
          failedLogins={[]}
          handleAddIp={handleAddIp}
          handleForceLogout={handleForceLogout}
          handleExportLogs={() => undefined}
          showToast={showToast}
        />
      </div>
    </div>
  );
}
