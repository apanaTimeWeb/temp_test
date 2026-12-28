'use client';
/** Responsibility: Column definitions builder for SuperadminLibrariesOverviewPageClient data table. */
import Link from 'next/link';
import { Building, MapPin, Users } from 'lucide-react';
import type { SemanticCellParams, SemanticColumnDef } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/components/SuperadminLibrariesOverviewSemanticTable';
import SuperadminLibrariesOverviewActionButtons from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/components/SuperadminLibrariesOverviewActionButtons';
import { SuperadminLibrariesFormatMajorPreviewCurrency } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/utils/SuperadminLibrariesOverviewFormattingUtilities';
import type { SuperadminLibrariesLibrary } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/types/SuperadminLibrariesOverviewTypes';

const PLAN_STYLES: Record<string, string> = {
  Enterprise: 'bg-purple-bg text-purple-text border-border',
  Pro: 'bg-primary-subtle text-primary-text border-border',
  Custom: 'bg-warning-bg text-warning-text border-border',
  Starter: 'bg-info-bg text-info-text border-border',
  Unassigned: 'bg-surface text-text-secondary border-border',
  Basic: 'bg-surface text-text-secondary border-border',
};

const STATUS_BADGE_STYLES: Record<string, { badge: string; dot: string; label: string }> = {
  Active: { badge: 'bg-success-bg text-success-text border-border', dot: 'bg-success motion-safe:animate-pulse', label: 'Active' },
  Trial: { badge: 'bg-info-bg text-info-text border-border', dot: 'bg-info', label: 'Trial' },
  Maintenance: { badge: 'bg-warning-bg text-warning-text border-border', dot: 'bg-warning', label: 'Maintenance' },
  Suspended: { badge: 'bg-danger-bg text-danger-text border-border', dot: 'bg-danger', label: 'Suspended' },
  Draft: { badge: 'bg-surface text-text-secondary border-border', dot: 'bg-text-secondary', label: 'Draft' },
};

function getSuperadminInteractiveTestIdSuffix(value: unknown): string {
  const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  for (const field of ['id', 'uuid', 'recordId', 'userId', 'assetId', 'libraryId', 'planId', 'code', 'name']) {
    const candidate = record[field];
    if (typeof candidate === 'string' || typeof candidate === 'number') return String(candidate);
  }
  return 'missing-domain-id';
}

interface BuildLibraryColumnsOptions {
  locale: string;
  t: (key: string) => string;
  onView: (lib: SuperadminLibrariesLibrary) => void;
  onEdit: (lib: SuperadminLibrariesLibrary) => void;
  onToggleStatus: (id: string) => Promise<void> | void;
  onImpersonate: (lib: SuperadminLibrariesLibrary) => void;
  onDuplicate: (lib: SuperadminLibrariesLibrary) => void;
  onDelete?: (lib: SuperadminLibrariesLibrary) => void;
  showToast: (msg: string, isErr?: boolean) => void;
}

export function buildLibrariesOverviewColumnDefs({
  locale, t, onView, onEdit, onToggleStatus, onImpersonate, onDuplicate, onDelete, showToast,
}: BuildLibraryColumnsOptions): SemanticColumnDef<SuperadminLibrariesLibrary>[] {
  return [
    {
      headerName: t('COPY.LIBRARY_NAME'),
      field: 'name',
      flex: 2,
      minWidth: 160,
      cellRenderer: (p: SemanticCellParams<SuperadminLibrariesLibrary>) => {
        const plan = p.data?.plan ?? 'Unassigned';
        const planCls = PLAN_STYLES[plan] ?? PLAN_STYLES.Unassigned;
        const initials = p.data?.name?.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase() || 'LB';
        return (
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs bg-primary-subtle text-primary-text border border-border shrink-0">{initials}</div>
            <div className="min-w-0">
              <p className="font-semibold text-text-primary text-sm truncate">{p.data?.name}</p>
              <div className="flex items-center flex-wrap gap-1.5 mt-0.5">
                <span className={`inline-flex items-center whitespace-nowrap px-1.5 py-0.5 rounded text-xs font-bold border uppercase tracking-wider ${planCls}`}>{plan}</span>
                <span className="text-xs text-text-secondary truncate">{p.data?.owner || 'Owner unset'}</span>
                {p.data?.code ? <span className="text-xs font-mono text-text-secondary">({p.data.code})</span> : null}
              </div>
              <div className="flex items-center flex-wrap gap-1.5 mt-1">
                <Link
                  href="/superadmin/superadmin_branches/branches_overview"
                  onClick={(e) => e.stopPropagation()}
                  className="whitespace-nowrap text-xs text-info-text hover:underline font-medium"
                >
                  {p.data?.branches ? `${p.data.branches} ${p.data.branches === 1 ? 'Branch' : 'Branches'}` : 'Manage Branches'}
                </Link>
              </div>
            </div>
          </div>
        );
      },
    },
    {
      headerName: t('COPY.LOCATION'),
      field: 'location',
      flex: 1.4,
      minWidth: 120,
      cellRenderer: (p: SemanticCellParams<SuperadminLibrariesLibrary>) => (
        <div className="flex items-center gap-1.5 text-xs text-text-secondary"><MapPin size={13} className="text-primary-text shrink-0" /><span className="truncate">{p.data?.location}</span></div>
      ),
    },
    {
      headerName: t('COPY.TABLE_COLUMN_CAPACITY_BRANCHES_USERS'),
      flex: 1.3,
      minWidth: 120,
      cellRenderer: (p: SemanticCellParams<SuperadminLibrariesLibrary>) => (
        <div className="flex flex-col gap-0.5 justify-center">
          <div className="flex items-center gap-1.5 text-xs font-bold text-text-primary"><Building size={12} className="text-primary-text shrink-0" /><span>{p.data?.branches ?? 0} {(p.data?.branches ?? 0) === 1 ? 'Branch' : 'Branches'}</span></div>
          <div className="flex items-center gap-1.5 text-xs text-text-secondary"><Users size={11} className="text-info-text shrink-0" /><span>{(p.data?.students ?? 0).toLocaleString()} {(p.data?.students ?? 0) === 1 ? 'Student' : 'Students'}</span></div>
        </div>
      ),
    },
    {
      headerName: t('COPY.TABLE_COLUMN_LTV_REVENUE_SAMPLE'),
      field: 'revenue',
      flex: 1.1,
      minWidth: 100,
      cellRenderer: (p: SemanticCellParams<SuperadminLibrariesLibrary>) => (
        <div className="flex items-center gap-1 font-bold text-warning-text text-xs sm:text-sm"><span>{SuperadminLibrariesFormatMajorPreviewCurrency(p.data?.revenue ?? 0, 'INR', locale)}</span></div>
      ),
    },
    {
      headerName: t('COPY.TABLE_COLUMN_STATUS'),
      field: 'status',
      flex: 1,
      minWidth: 110,
      cellRenderer: (p: SemanticCellParams<SuperadminLibrariesLibrary>) => {
        const key = String(p.data?.status ?? 'Maintenance');
        const style = STATUS_BADGE_STYLES[key] ?? STATUS_BADGE_STYLES.Maintenance;
        return (
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${style.badge}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
            <span>{style.label}</span>
          </span>
        );
      },
    },
    {
      headerName: 'Actions',
      field: 'id',
      flex: 1.5,
      minWidth: 196,
      sortable: false,
      filter: false,
      cellRenderer: (p: SemanticCellParams<SuperadminLibrariesLibrary>) => {
        if (!p.data) return null;
        return (
          <SuperadminLibrariesOverviewActionButtons
            library={p.data}
            testIdSuffix={getSuperadminInteractiveTestIdSuffix(p.data)}
            onView={onView}
            onEdit={onEdit}
            onToggleStatus={(id) => void onToggleStatus(id)}
            onImpersonate={onImpersonate}
            onDuplicate={onDuplicate}
            onDelete={onDelete}
            showToast={showToast}
          />
        );
      },
    },
  ];
}
