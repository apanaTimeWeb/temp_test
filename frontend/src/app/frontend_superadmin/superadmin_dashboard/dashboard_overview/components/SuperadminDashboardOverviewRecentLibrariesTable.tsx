'use client';
/** Responsibility: Superadmin Dashboard Recent Libraries Table; displays recent tenant registrations with plan/status badges, avatar chips, and action links. */
import type { SemanticCellParams as ICellRendererParams, SemanticColumnDef as ColDef } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/components/SuperadminDashboardOverviewSemanticTable';
import SuperadminDashboardOverviewSemanticTable from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/components/SuperadminDashboardOverviewSemanticTable';
import { useMemo } from 'react';
import { displayValue } from '@/lib/display_value';
import Link from 'next/link';
import type { SuperadminDashboardRecentLibrariesTableProps, SuperadminDashboardRecentLibrary as Library } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/types/SuperadminDashboardOverviewTypes';
import { ExternalLink, Building2 } from 'lucide-react';
import { SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES } from "@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/config/superadmin_dashboard_overview.url_config";
import { useTranslations } from 'next-intl';

const PLAN_STYLES: Record<string, string> = {
  Enterprise: 'bg-purple-bg text-purple-text border-border',
  Pro:        'bg-info-bg text-info-text border-border',
  Starter:    'bg-primary-subtle text-primary-text border-border',
  Basic:      'bg-input text-text-secondary border-border',
};

const STATUS_STYLES: Record<string, { badge: string; dot?: string; label: string }> = {
  active: {
    badge: 'bg-success-bg text-success-text border-border',
    dot: 'bg-success',
    label: 'Active',
  },
  setup: {
    badge: 'bg-info-bg text-info-text border-border',
    dot: 'bg-info',
    label: 'In Setup',
  },
  inactive: {
    badge: 'bg-danger-bg text-danger-text border-border',
    dot: 'bg-danger',
    label: 'Inactive',
  },
};

/**
 * Performs the superadmin dashboard overview recent libraries table operation within dashboard overview.
 */
export default function SuperadminDashboardOverviewRecentLibrariesTable({ data }: SuperadminDashboardRecentLibrariesTableProps) {
  const t = useTranslations('SUPERADMIN_DASHBOARD');

  const colDefs = useMemo<ColDef<Library>[]>(() => [
    {
      headerName: t('COPY.LIBRARY'),
      field: 'name',
      flex: 2,
      minWidth: 180,
      cellRenderer: (p: ICellRendererParams<Library>) => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs bg-info-bg text-info-text border border-border shrink-0 shadow-card">
            {p.data?.initials}
          </div>
          <div>
            <span className="font-semibold text-text-primary text-sm block leading-tight">{p.data?.name}</span>
            {p.data?.city && <span className="text-xs text-text-secondary block mt-0.5">{p.data.city}</span>}
          </div>
        </div>
      ),
    },
    {
      headerName: t('COPY.OWNER'),
      field: 'owner',
      flex: 1.5,
      minWidth: 140,
      cellRenderer: (p: ICellRendererParams<Library>) => (
        <span className="text-text-primary text-xs sm:text-sm font-medium">{p.data?.owner}</span>
      ),
    },
    {
      headerName: 'Branches',
      field: 'branches' as keyof Library,
      flex: 1.1,
      minWidth: 120,
      cellRenderer: (p: ICellRendererParams<Library>) => {
        const count = p.data?.branches ?? 0;
        return (
          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-primary-subtle text-primary-text border border-border">
              <Building2 size={12} className="text-primary-text" />
              <span>{count} {count === 1 ? 'Branch' : 'Branches'}</span>
            </span>
          </div>
        );
      },
    },
    {
      headerName: t('COPY.STUDENTS'),
      field: 'students',
      flex: 1.0,
      minWidth: 120,
      cellRenderer: (p: ICellRendererParams<Library>) => {
        const studentCount = p.data?.students ?? 0;
        const configuredSeats = p.data?.configuredSeats ?? 0;
        const totalCap = p.data?.totalCapacity ?? 0;
        return (
          <div className="leading-tight">
            <span className="font-bold text-text-primary text-xs sm:text-sm block">
              {studentCount.toLocaleString()} {studentCount === 1 ? 'student' : 'students'}
            </span>
            <span className="text-xs text-text-secondary block mt-0.5">
              {configuredSeats.toLocaleString()} seats / {totalCap.toLocaleString()} cap
            </span>
          </div>
        );
      },
    },
    {
      headerName: t('COPY.PLAN'),
      field: 'plan',
      flex: 0.8,
      minWidth: 100,
      cellRenderer: (p: ICellRendererParams<Library>) => {
        const plan = p.data?.plan ?? 'Basic';
        const cls = PLAN_STYLES[plan] ?? PLAN_STYLES.Basic;
        return (
          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-bold border uppercase tracking-wider ${cls}`}>
            {plan}
          </span>
        );
      },
    },
    {
      headerName: t('COPY.STATUS'),
      field: 'status',
      flex: 0.9,
      minWidth: 110,
      cellRenderer: (p: ICellRendererParams<Library>) => {
        const status = p.data?.status ?? 'inactive';
        const config = STATUS_STYLES[status] ?? STATUS_STYLES.inactive;
        return (
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap ${config.badge}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${config.dot} ${status === 'active' ? 'motion-safe:animate-pulse' : ''}`} />
            <span>{config.label}</span>
          </span>
        );
      },
    },
    {
      headerName: t('COPY.JOINED'),
      field: 'joinedAt',
      flex: 0.9,
      minWidth: 100,
      cellRenderer: (p: ICellRendererParams<Library>) => {
        const value = p.data?.joinedAt ?? '';
        return <span className="text-xs text-text-secondary">{displayValue(value)}</span>;
      },
    },
    {
      headerName: t('COPY.ACTION_LABEL'),
      field: 'name',
      flex: 0.8,
      minWidth: 90,
      sortable: false,
      filter: false,
      cellRenderer: (p: ICellRendererParams<Library>) => (
        <Link
          href={SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.LIBRARIES}
          className="inline-flex min-h-11 px-2.5 items-center justify-center rounded-lg border border-border bg-primary-subtle text-xs font-semibold text-primary-text hover:text-on-primary hover:bg-primary motion-safe:transition-all shadow-xs"
          title={`${t('COPY.MANAGE_LABEL')} ${p.data?.name ?? ''}`}
        >
          <span>{t('COPY.MANAGE_LABEL')}</span>
        </Link>
      ),
    },
  ], [t]);

  return (
    <div className="rounded-2xl border border-border bg-card shadow-card overflow-hidden">
      {/* Table Header */}
      <div className="p-5 sm:p-6 flex flex-wrap items-center justify-between gap-3 border-b border-border">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-primary-subtle border border-border">
            <Building2 size={18} className="text-primary-text" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-text-primary">Recent Library Accounts</h2>
            <p className="text-xs text-text-secondary">Newly onboarded tenant partners</p>
          </div>
        </div>

        <Link
          href={SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.LIBRARIES}
          className="inline-flex min-h-11 items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-primary-subtle text-xs font-semibold text-primary-text hover:text-on-primary hover:bg-primary motion-safe:transition-all shadow-sm motion-safe:active:scale-95 cursor-pointer"
          data-testid="superadmin-dashboard-recent-libraries-view-all"
        >
          <span>{t("COPY.VIEW_ALL")}</span>
          <ExternalLink size={13} />
        </Link>
      </div>

      {/* Semantic Table */}
      <div className="sa-dashboard-recent-libraries-chart">
        <SuperadminDashboardOverviewSemanticTable<Library>
          rowData={data}
          columnDefs={colDefs}
          pagination={true}
          paginationPageSize={5}
          rowHeight={54}
          headerHeight={46}
          suppressCellFocus={true}
        />
      </div>
    </div>
  );
}
