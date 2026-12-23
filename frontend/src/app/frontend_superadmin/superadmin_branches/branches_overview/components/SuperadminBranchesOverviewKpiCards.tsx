'use client';
// RESPONSIBILITY: Display top metrics for Branch Management.
import { useTranslations } from 'next-intl';
import { GitBranch, CheckCircle2, ShieldAlert, XCircle, Armchair } from 'lucide-react';
import type { SuperadminBranchRecord } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/types/SuperadminBranchesOverviewTypes';

interface SuperadminBranchesOverviewKpiCardsProps {
  branches: SuperadminBranchRecord[];
}

export default function SuperadminBranchesOverviewKpiCards({ branches }: SuperadminBranchesOverviewKpiCardsProps) {
  const t = useTranslations('SUPERADMIN_BRANCHES.OVERVIEW');
  const total = branches.length;
  const active = branches.filter((b) => b.status === 'active').length;
  const suspended = branches.filter((b) => b.status === 'suspended').length;
  const closed = branches.filter((b) => b.status === 'closed').length;
  const totalConfiguredSeats = branches.reduce((sum, b) => sum + (b.configuredSeats ?? 0), 0);
  const totalCapacity = branches.reduce((sum, b) => sum + (b.capacity || 0), 0);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 sm:gap-4" aria-label={t('KPI_ARIA')}>
      <div className="rounded-xl border border-border bg-card p-4 shadow-card hover:border-border motion-safe:transition-colors">
        <div className="flex items-center justify-between text-text-secondary mb-2">
          <span className="text-xs font-semibold uppercase tracking-wider">{t('KPI_TOTAL')}</span>
          <GitBranch size={16} className="text-text-primary" aria-hidden="true" />
        </div>
        <p className="text-2xl font-black text-text-primary">{total}</p>
        <p className="text-xs text-text-secondary mt-1">{t('KPI_TOTAL_SUB')}</p>
      </div>

      <div className="rounded-xl border border-border bg-card p-4 shadow-card hover:border-border-focus motion-safe:transition-colors">
        <div className="flex items-center justify-between text-text-secondary mb-2">
          <span className="text-xs font-semibold uppercase tracking-wider">{t('KPI_ACTIVE')}</span>
          <CheckCircle2 size={16} className="text-success-text" aria-hidden="true" />
        </div>
        <p className="text-2xl font-black text-text-primary">{active}</p>
        <p className="text-xs text-success-text mt-1">{t('KPI_ACTIVE_SUB', { percent: Math.round((active / Math.max(1, total)) * 100) })}</p>
      </div>

      <div className="rounded-xl border border-border bg-card p-4 shadow-card hover:border-border-focus motion-safe:transition-colors">
        <div className="flex items-center justify-between text-text-secondary mb-2">
          <span className="text-xs font-semibold uppercase tracking-wider">{t('KPI_SUSPENDED')}</span>
          <ShieldAlert size={16} className="text-danger-text" aria-hidden="true" />
        </div>
        <p className="text-2xl font-black text-text-primary">{suspended}</p>
        <p className="text-xs text-danger-text mt-1">{t('KPI_SUSPENDED_SUB')}</p>
      </div>

      <div className="rounded-xl border border-border bg-card p-4 shadow-card hover:border-border-focus motion-safe:transition-colors">
        <div className="flex items-center justify-between text-text-secondary mb-2">
          <span className="text-xs font-semibold uppercase tracking-wider">{t('KPI_CLOSED')}</span>
          <XCircle size={16} className="text-text-secondary" aria-hidden="true" />
        </div>
        <p className="text-2xl font-black text-text-primary">{closed}</p>
        <p className="text-xs text-text-secondary mt-1">{t('KPI_CLOSED_SUB')}</p>
      </div>

      <div className="rounded-xl border border-border bg-card p-4 shadow-card hover:border-border-focus motion-safe:transition-colors">
        <div className="flex items-center justify-between text-text-secondary mb-2">
          <span className="text-xs font-semibold uppercase tracking-wider">{t('KPI_SEATS')}</span>
          <Armchair size={16} className="text-warning-text" aria-hidden="true" />
        </div>
        <p className="text-2xl font-black text-warning-text">{totalConfiguredSeats.toLocaleString('en-IN')}</p>
        <p className="text-xs text-text-secondary mt-1">{t('KPI_SEATS_CAP_SUB', { capacity: totalCapacity.toLocaleString('en-IN') })}</p>
      </div>
    </div>
  );
}
