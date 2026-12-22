// RESPONSIBILITY: Render 10-column data table displaying all 12 resource quotas per registered library account.
import React, { useState, useMemo } from 'react';
import { SuperadminUsageOverviewPagination } from '@/app/frontend_superadmin/superadmin_usage/usage_overview/components/SuperadminUsageOverviewPagination';
import { Eye, AlertCircle, Building2, HardDrive, MessageSquare, Database } from 'lucide-react';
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

export function SuperadminUsageOverviewTable({
  libraries,
  onSelectLibrary,
  page: controlledPage,
  pageSize: controlledPageSize,
  totalItems,
  onPageChange,
  onPageSizeChange,
}: SuperadminUsageOverviewTableProps) {
  const [localPage, setLocalPage] = useState(0);
  const [localPageSize, setLocalPageSize] = useState(10);

  const isServerPaginated =
    typeof totalItems === 'number' && typeof onPageChange === 'function';
  const activePage = isServerPaginated ? (controlledPage ?? 0) : localPage;
  const activePageSize = isServerPaginated ? (controlledPageSize ?? 10) : localPageSize;
  const activeTotal = isServerPaginated ? totalItems : libraries.length;

  const paginatedLibraries = useMemo(() => {
    if (isServerPaginated) return libraries;
    return libraries.slice(activePage * activePageSize, (activePage + 1) * activePageSize);
  }, [isServerPaginated, libraries, activePage, activePageSize]);
  return (
    <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-card">
      <div className="w-full overflow-x-auto scrollbar-thin">
        <table className="w-full min-w-[1050px] text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-border bg-surface text-text-secondary uppercase tracking-wider font-bold">
              {USAGE_TABLE_COLUMNS.map((col) => (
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
              const storagePct = calculateUsagePercent(lib.storageUsage.current, lib.storageUsage.limit);
              const storageColor = getQuotaColorClasses(lib.storageUsage.status);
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
                  {/* 1. Library Name */}
                  <td className="py-3.5 px-4">
                    <div className="font-bold text-text-primary group-hover:text-primary-text motion-safe:transition-colors flex items-center gap-1.5">
                      <Building2 className="h-3.5 w-3.5 text-text-secondary shrink-0" />
                      <span className="truncate max-w-[180px]">{lib.name}</span>
                    </div>
                    <div className="text-xs text-text-secondary font-mono mt-0.5">{lib.id}</div>
                  </td>

                  {/* 2. Plan Tier */}
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span className="px-2.5 py-0.5 rounded-full bg-surface text-text-primary font-semibold border border-border">
                      {lib.planName}
                    </span>
                  </td>

                  {/* 3. Branch Usage (Allowed vs Current) */}
                  <td className="py-3.5 px-4">
                    <div className="flex items-center justify-between gap-2 min-w-[110px]">
                      <span className={`font-bold ${branchColor.text}`}>
                        {lib.branchUsage.current} / {lib.branchUsage.limit}
                      </span>
                      <span className="text-xs font-mono text-text-secondary">{branchPct}%</span>
                    </div>
                    <div className="w-full bg-surface border border-border h-1.5 rounded-full mt-1.5 overflow-hidden">
                      <div className={`h-full sa-w-${Math.max(0, Math.min(100, Math.round(branchPct)))} rounded-full ${branchColor.bar}`} />
                    </div>
                    {lib.branchUsage.current >= lib.branchUsage.limit && (
                      <div className="flex items-center gap-1 text-xs text-danger-text mt-1 font-semibold">
                        <AlertCircle className="h-2.5 w-2.5" /> 4th branch blocked
                      </div>
                    )}
                  </td>

                  {/* 4. Admins & Staff */}
                  <td className="py-3.5 px-4 whitespace-nowrap text-text-secondary">
                    <div>
                      <span className="text-text-primary font-semibold">{lib.adminUsage.current}</span> / {lib.adminUsage.limit} Admins
                    </div>
                    <div className="text-xs text-text-secondary">
                      {lib.staffUsage.current} / {lib.staffUsage.limit} Staff
                    </div>
                  </td>

                  {/* 5. Members */}
                  <td className="py-3.5 px-4 min-w-[110px]">
                    <div className="flex items-center justify-between gap-1">
                      <span className={`font-bold ${memberColor.text}`}>{lib.memberUsage.current}</span>
                      <span className="text-text-secondary">/ {lib.memberUsage.limit}</span>
                    </div>
                    <div className="w-full bg-surface border border-border h-1.5 rounded-full mt-1.5 overflow-hidden">
                      <div className={`h-full sa-w-${Math.max(0, Math.min(100, Math.round(memberPct)))} rounded-full ${memberColor.bar}`} />
                    </div>
                  </td>

                  {/* 6. Storage & Files */}
                  <td className="py-3.5 px-4 min-w-[120px]">
                    <div className="flex items-center justify-between gap-1 text-text-secondary">
                      <span className="font-semibold text-text-primary">{lib.storageUsage.current} GB</span>
                      <span className="text-text-secondary">/ {lib.storageUsage.limit} GB</span>
                    </div>
                    <div className="w-full bg-surface border border-border h-1.5 rounded-full mt-1.5 overflow-hidden">
                      <div className={`h-full sa-w-${Math.max(0, Math.min(100, Math.round(storagePct)))} rounded-full ${storageColor.bar}`} />
                    </div>
                    <div className="text-xs text-text-secondary mt-1 flex items-center gap-1">
                      <HardDrive className="h-2.5 w-2.5" /> {lib.fileUploadUsage.fileCount} uploads
                    </div>
                  </td>

                  {/* 7. Communication (SMS & WhatsApp) */}
                  <td className="py-3.5 px-4 whitespace-nowrap text-text-secondary">
                    <div>
                      <span className="text-text-primary font-semibold">{(lib.smsUsage?.current ?? 0).toLocaleString()}</span> / {(lib.smsUsage?.limit ?? 0).toLocaleString()} SMS
                    </div>
                    <div className="text-xs text-text-secondary flex items-center gap-1 mt-0.5">
                      <MessageSquare className="h-2.5 w-2.5" /> {(lib.whatsappUsage?.current ?? 0).toLocaleString()} / {(lib.whatsappUsage?.limit ?? 0).toLocaleString()} WA
                    </div>
                  </td>

                  {/* 8. API & Backups */}
                  <td className="py-3.5 px-4 whitespace-nowrap text-text-secondary">
                    <div className="font-mono text-text-primary font-semibold">
                      {(lib.apiUsage.monthlyCalls / 1000).toFixed(1)}k / {(lib.apiUsage.monthlyLimit / 1000).toFixed(0)}k calls
                    </div>
                    <div className="text-xs text-success-text flex items-center gap-1 mt-0.5">
                      <Database className="h-2.5 w-2.5" /> {lib.backupUsage.backupSizeGb} GB • {lib.backupUsage.backupStatus}
                    </div>
                  </td>

                  {/* 9. Overage Policy */}
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${policyConfig.badgeClass}`}>
                      {policyConfig.label}
                    </span>
                    {lib.hasPendingRequest && (
                      <div className="text-xs text-warning-text font-semibold mt-1">
                        +1 Request Pending
                      </div>
                    )}
                  </td>

                  {/* 10. Action */}
                  <td className="py-3.5 px-4 whitespace-nowrap text-right">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectLibrary(lib.id);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-info-border bg-info-bg px-3 py-1.5 text-xs font-bold text-info-text hover:bg-surface-hover motion-safe:transition-all shadow-xs cursor-pointer motion-safe:active:scale-95"
                    >
                      <Eye className="h-3.5 w-3.5 text-info-text" /> View 12 Quotas
                    </button>
                  </td>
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
        onPageChange={(next) => (onPageChange ? onPageChange(next) : setLocalPage(next))}
        onPageSizeChange={(nextSize) => {
          if (onPageSizeChange) {
            onPageSizeChange(nextSize);
          } else {
            setLocalPageSize(nextSize);
            setLocalPage(0);
          }
        }}
        itemLabel="libraries"
      />
    </div>
  );
}