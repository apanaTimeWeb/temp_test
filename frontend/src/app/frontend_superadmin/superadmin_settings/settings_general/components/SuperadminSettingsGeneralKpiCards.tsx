'use client';
/**
 * Responsibility: Renders high-level platform status KPI cards for Global Settings matching the Support Helpdesk luxury palette.
 * Data-Flow: Form watch values -> SuperadminSettingsGeneralKpiCards -> visual KPI metrics with cyber glows.
 */
import type { FC } from 'react';
import { ShieldCheck, Building2, Database, Zap, Lock, HardDrive } from 'lucide-react';
import { useFormContext } from 'react-hook-form';
import type { SuperadminSettingsFormValues } from '@/app/frontend_superadmin/superadmin_settings/settings_general/types/SuperadminSettingsGeneralTypes';

export const SuperadminSettingsGeneralKpiCards: FC = () => {
  const { watch } = useFormContext<SuperadminSettingsFormValues>();

  const mfaEnforcement = watch('securityPolicy.mfaEnforcement') ?? 'SUPERADMIN_ONLY';
  const defaultCapacity = watch('branchDefaults.defaultMemberCapacity') ?? 500;
  const storageQuota = watch('uploadRestrictions.branchStorageQuotaGb') ?? 25;
  const auditYears = watch('dataRetention.auditLogsRetentionYears') ?? 3;
  const memberLogsDays = watch('dataRetention.memberLogsRetentionDays') ?? 90;

  return (
    <section className="grid grid-cols-1 sm:grid-cols-3 gap-4" aria-label="Global Settings Status Metrics">
      {/* Security & Access Baseline */}
      <div className="group relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:transition-all motion-safe:duration-300 hover:border-border-focus">
        <div className="relative flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
            Security Baseline
          </span>
          <div className="p-2.5 rounded-xl border shrink-0 bg-danger-bg border-danger-border text-danger-text">
            <ShieldCheck size={18} strokeWidth={2.2} />
          </div>
        </div>
        <p className="mt-3 text-2xl sm:text-3xl font-extrabold tracking-tight text-danger-text">
          {mfaEnforcement === 'SUPERADMIN_ONLY'
            ? 'SuperAdmin MFA'
            : mfaEnforcement === 'ALL_ADMINS'
            ? 'Strict All-Admin'
            : 'MFA Standard'}
        </p>
        <div className="mt-2.5 flex items-center gap-1.5 text-xs text-text-secondary">
          <span className="inline-flex items-center gap-1 font-semibold rounded-full px-2 py-0.5 border text-danger-text bg-danger-bg border-danger-border">
            <Lock size={11} /> Zero-Trust Protocol Active
          </span>
        </div>
      </div>

      {/* Branch & Capacity Limits */}
      <div className="group relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:transition-all motion-safe:duration-300 hover:border-border-focus">
        <div className="relative flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
            Tenant Baseline Quota
          </span>
          <div className="p-2.5 rounded-xl border shrink-0 bg-warning-bg border-warning-border text-warning-text">
            <Building2 size={18} strokeWidth={2.2} />
          </div>
        </div>
        <p className="mt-3 text-2xl sm:text-3xl font-extrabold tracking-tight text-warning-text">
          {defaultCapacity} Patrons
        </p>
        <div className="mt-2.5 flex items-center gap-1.5 text-xs text-text-secondary">
          <span className="inline-flex items-center gap-1 font-semibold rounded-full px-2 py-0.5 border text-warning-text bg-warning-bg border-warning-border">
            <HardDrive size={11} /> {storageQuota} GB Storage Per Branch
          </span>
        </div>
      </div>

      {/* Data Retention & Backups */}
      <div className="group relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:transition-all motion-safe:duration-300 hover:border-border-focus">
        <div className="relative flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
            Compliance &amp; Snapshots
          </span>
          <div className="p-2.5 rounded-xl border shrink-0 bg-info-bg border-border text-info-text">
            <Database size={18} strokeWidth={2.2} />
          </div>
        </div>
        <p className="mt-3 text-2xl sm:text-3xl font-extrabold tracking-tight text-info-text">
          {auditYears} Years Audit
        </p>
        <div className="mt-2.5 flex items-center gap-1.5 text-xs text-text-secondary">
          <span className="inline-flex items-center gap-1 font-semibold rounded-full px-2 py-0.5 border text-info-text bg-info-bg border-border">
            <Zap size={11} /> {memberLogsDays}d Logs • Daily Snapshots
          </span>
        </div>
      </div>
    </section>
  );
};
