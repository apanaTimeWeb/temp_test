// RESPONSIBILITY: Render live quota table with working category tab column filtering and server pagination.
import React, { useState, useMemo } from 'react';
import { Eye, AlertCircle, Building2, HardDrive, MessageSquare, Database, Zap } from 'lucide-react';
import { SuperadminUsageOverviewPagination } from '@/app/frontend_superadmin/superadmin_usage/usage_overview/components/SuperadminUsageOverviewPagination';
import { useSuperadminUsageOverviewStore } from '@/app/frontend_superadmin/superadmin_usage/usage_overview/state/useSuperadminUsageOverviewStore';
import type { LibraryUsageRecord } from '@/app/frontend_superadmin/superadmin_usage/usage_overview/types/SuperadminUsageOverviewTypes';
import { calculateUsagePercent, getQuotaColorClasses } from '@/app/frontend_superadmin/superadmin_usage/usage_overview/utils/SuperadminUsageOverviewFormatters';
import { OVERAGE_POLICIES, USAGE_TABLE_COLUMNS } from '@/app/frontend_superadmin/superadmin_usage/usage_overview/constants/SuperadminUsageOverviewConstants';

interface SuperadminUsageOverviewTableProps {
  libraries: LibraryUsageRecord[];
  onSelectLibrary: (id: string) => void;
  page?: number;
  pageSize?: number;
  totalItems?: number;
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
}

const VISIBLE_BY_TAB: Readonly<Record<string, readonly string[]>> = {
  all: ['library', 'plan', 'branches', 'users', 'members', 'seats_lockers', 'storage', 'communication', 'overage', 'actions'],
  branches: ['library', 'plan', 'branches', 'users', 'members', 'seats_lockers', 'overage', 'actions'],
  storage: ['library', 'plan', 'storage', 'overage', 'actions'],
  communication: ['library', 'plan', 'communication', 'overage', 'actions'],
  system: ['library', 'plan', 'system_events', 'overage', 'actions'],
};

export function SuperadminUsageOverviewTable({
  libraries,
  onSelectLibrary,
  page: controlledPage,
  pageSize: controlledPageSize,
  totalItems,
  onPageChange,
  onPageSizeChange,
}: SuperadminUsageOverviewTableProps) {
  const categoryTab = useSuperadminUsageOverviewStore((s) => s.categoryTab);
  const [localPage, setLocalPage] = useState(0);
  const [localPageSize, setLocalPageSize] = useState(10);

  const isServerPaginated = typeof totalItems === 'number' && typeof onPageChange === 'function';
  const activePage = isServerPaginated ? (controlledPage ?? 0) : localPage;
  const activePageSize = isServerPaginated ? (controlledPageSize ?? 10) : localPageSize;
  const activeTotal = isServerPaginated ? totalItems : libraries.length;

  const paginatedLibraries = useMemo(() => {
    if (isServerPaginated) return libraries;
    return libraries.slice(activePage * activePageSize, (activePage + 1) * activePageSize);
  }, [isServerPaginated, libraries, activePage, activePageSize]);

  const visibleIds = useMemo(() => new Set(VISIBLE_BY_TAB[categoryTab] ?? VISIBLE_BY_TAB.all), [categoryTab]);
  const show = (id: string) => visibleIds.has(id);
  const columns = useMemo(() => {
    if (categoryTab === 'system') {
      return [
        { id: 'library', label: 'Library Account' },
        { id: 'plan', label: 'Plan Tier' },
        { id: 'system_events', label: 'Audit Events (30d) & Backups' },
        { id: 'overage', label: 'Quota Status' },
        { id: 'actions', label: 'Actions' },
      ];
    }
    return USAGE_TABLE_COLUMNS.filter((c) => visibleIds.has(c.id));
  }, [categoryTab, visibleIds]);

  return (
    <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-sm">
      <div className="w-full overflow-x-auto scrollbar-thin">
        <table className="w-full min-w-[780px] text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-border bg-surface text-text-secondary uppercase tracking-wider font-bold">
              {columns.map((col) => (
                <th key={col.id} scope="col" className="py-3.5 px-4 whitespace-nowrap">
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {paginatedLibraries.map((lib) => {
              const branchPct = calculateUsagePercent(lib.branchUsage.current, lib.branchUsage.limit);
              const branchColor = getQuotaColorClasses(lib.branchUsage.status);
              const memberPct = calculateUsagePercent(lib.memberUsage.current, lib.memberUsage.limit);
              const memberColor = getQuotaColorClasses(lib.memberUsage.status);
              const seatUsed = lib.seatUsage?.current ?? 0;
              const seatLimit = lib.seatUsage?.limit ?? 0;
              const lockerUsed = lib.lockerUsage?.current ?? 0;
              const lockerLimit = lib.lockerUsage?.limit ?? 0;
              const policyConfig = OVERAGE_POLICIES[lib.overagePolicy] ?? OVERAGE_POLICIES.HARD_STOP;

              return (
                <tr
                  key={lib.id}
                  onClick={() => onSelectLibrary(lib.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectLibrary(lib.id);
                    }
                  }}
                  tabIndex={0}
                  className="hover:bg-surface-hover motion-safe:transition-colors cursor-pointer group"
                >
                  {show('library') && (
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-text-primary group-hover:text-primary-text motion-safe:transition-colors flex items-center gap-1.5">
                        <Building2 className="h-3.5 w-3.5 text-text-secondary shrink-0" aria-hidden="true" />
                        <span className="truncate max-w-[180px]">{lib.name}</span>
                      </div>
                      <div className="text-xs text-text-secondary font-mono mt-0.5">{lib.id}</div>
                    </td>
                  )}
                  {show('plan') && (
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="px-2.5 py-0.5 rounded-full bg-surface text-text-primary font-semibold border border-border">
                        {lib.planName}
                      </span>
                    </td>
                  )}
                  {show('branches') && (
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-between gap-2 min-w-[110px]">
                        <span className={`font-bold ${branchColor.text}`}>
                          {lib.branchUsage.current} / {lib.branchUsage.limit > 0 ? lib.branchUsage.limit : '∞'}
                        </span>
                        <span className="text-xs font-mono text-text-secondary">
                          {lib.branchUsage.limit > 0 ? `${branchPct}%` : '—'}
                        </span>
                      </div>
                      <div className="w-full bg-surface border border-border h-1.5 rounded-full mt-1.5 overflow-hidden">
                        <div
                          role="progressbar"
                          aria-valuenow={Math.max(0, Math.min(100, Math.round(branchPct)))}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          className={`h-full rounded-full ${branchColor.bar}`}
                          style={{ width: `${Math.max(0, Math.min(100, Math.round(branchPct)))}%` }}
                        />
                      </div>
                      {lib.branchUsage.limit > 0 && lib.branchUsage.current >= lib.branchUsage.limit && (
                        <div className="flex items-center gap-1 text-xs text-danger-text mt-1 font-semibold">
                          <AlertCircle className="h-2.5 w-2.5" aria-hidden="true" /> Limit reached
                        </div>
                      )}
                    </td>
                  )}
                  {show('users') && (
                    <td className="py-3.5 px-4 whitespace-nowrap text-text-secondary">
                      <div>
                        <span className="text-text-primary font-semibold">{lib.adminUsage.current}</span> / {lib.adminUsage.limit > 0 ? lib.adminUsage.limit : '∞'} Admins
                      </div>
                      <div className="text-xs text-text-secondary">
                        {lib.staffUsage.current} / {lib.staffUsage.limit > 0 ? lib.staffUsage.limit : '∞'} Staff
                      </div>
                    </td>
                  )}
                  {show('members') && (
                    <td className="py-3.5 px-4 min-w-[110px]">
                      <div className="flex items-center justify-between gap-1">
                        <span className={`font-bold ${memberColor.text}`}>{lib.memberUsage.current}</span>
                        <span className="text-text-secondary">/ {lib.memberUsage.limit > 0 ? lib.memberUsage.limit : '∞'}</span>
                      </div>
                      <div className="w-full bg-surface border border-border h-1.5 rounded-full mt-1.5 overflow-hidden">
                        <div
                          role="progressbar"
                          aria-valuenow={Math.max(0, Math.min(100, Math.round(memberPct)))}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          className={`h-full rounded-full ${memberColor.bar}`}
                          style={{ width: `${Math.max(0, Math.min(100, Math.round(memberPct)))}%` }}
                        />
                      </div>
                    </td>
                  )}
                  {show('seats_lockers') && (
                    <td className="py-3.5 px-4 whitespace-nowrap text-text-secondary">
                      <div className="flex items-center gap-1">
                        <Database className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                        <span className="text-text-primary font-semibold">{seatUsed}</span> / {seatLimit > 0 ? seatLimit : '∞'} Seats
                      </div>
                      <div className="text-xs text-text-secondary mt-0.5">
                        {lockerUsed} / {lockerLimit > 0 ? lockerLimit : '∞'} Lockers
                      </div>
                    </td>
                  )}
                  {show('storage') && (
                    <td className="py-3.5 px-4 min-w-[110px] text-text-secondary">
                      <div className="flex items-center gap-1 font-semibold text-text-primary">
                        <HardDrive className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                        <span>{lib.storageUsage.limit > 0 ? `${lib.storageUsage.current} / ${lib.storageUsage.limit} GB` : `${lib.storageUsage.current} GB`}</span>
                      </div>
                      <div className="text-xs text-text-secondary mt-0.5">
                        {lib.storageUsage.details ?? 'Live disk usage'}
                      </div>
                    </td>
                  )}
                  {show('communication') && (
                    <td className="py-3.5 px-4 whitespace-nowrap text-text-secondary">
                      <div>
                        <span className="text-text-primary font-semibold">{(lib.smsUsage?.limit ?? 0).toLocaleString()}</span> SMS quota
                      </div>
                      <div className="text-xs text-text-secondary flex items-center gap-1 mt-0.5">
                        <MessageSquare className="h-2.5 w-2.5" aria-hidden="true" /> {(lib.whatsappUsage?.limit ?? 0).toLocaleString()} WA quota
                      </div>
                    </td>
                  )}
                  {show('system_events') && (
                    <td className="py-3.5 px-4 whitespace-nowrap text-text-secondary">
                      <div className="flex items-center gap-1 text-text-primary font-semibold font-mono">
                        <Zap className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                        {(lib.apiUsage?.monthlyCalls ?? 0).toLocaleString()} audit events (30d)
                      </div>
                      <div className="text-xs text-text-secondary mt-0.5">HTTP ingress &amp; exports not metered yet</div>
                    </td>
                  )}
                  {show('overage') && (
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${policyConfig.badgeClass}`}>
                        {policyConfig.label}
                      </span>
                    </td>
                  )}
                  {show('actions') && (
                    <td className="py-3.5 px-4 whitespace-nowrap text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectLibrary(lib.id);
                        }}
                        className="inline-flex items-center gap-1.5 min-h-11 rounded-xl border border-info bg-info-bg px-3 py-1.5 text-xs font-bold text-info-text hover:bg-surface-hover motion-safe:transition-all shadow-xs cursor-pointer motion-safe:active:scale-95"
                      >
                        <Eye className="h-3.5 w-3.5 text-info-text" aria-hidden="true" /> View Details
                      </button>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <SuperadminUsageOverviewPagination
        page={activePage}
        pageSize={activePageSize}
        totalItems={activeTotal}
        onPageChange={isServerPaginated ? onPageChange : setLocalPage}
        onPageSizeChange={isServerPaginated && onPageSizeChange ? onPageSizeChange : setLocalPageSize}
      />
    </div>
  );
}
