// RESPONSIBILITY: Render 10-column data table displaying all 12 resource quotas per registered library account.
import React, { useState, useMemo } from 'react';
import { SuperadminTablePagination } from '@/app/frontend_superadmin/components/SuperadminTablePagination';
import { Eye, AlertCircle, Building2, HardDrive, MessageSquare, Database } from 'lucide-react';
import type { LibraryUsageRecord } from '@/app/frontend_superadmin/superadmin_usage/usage_overview/types/SuperadminUsageOverviewTypes';
import { calculateUsagePercent, getQuotaColorClasses } from '@/app/frontend_superadmin/superadmin_usage/usage_overview/utils/SuperadminUsageOverviewFormatters';
import { OVERAGE_POLICIES, USAGE_TABLE_COLUMNS } from '@/app/frontend_superadmin/superadmin_usage/usage_overview/constants/SuperadminUsageOverviewConstants';

interface SuperadminUsageOverviewTableProps {
  libraries: LibraryUsageRecord[];
  onSelectLibrary: (id: string) => void;
}

export function SuperadminUsageOverviewTable({
  libraries,
  onSelectLibrary,
}: SuperadminUsageOverviewTableProps) {
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  const paginatedLibraries = useMemo(() => {
    return libraries.slice(page * pageSize, (page + 1) * pageSize);
  }, [libraries, page, pageSize]);
  return (
    <div className="rounded-2xl border border-indigo-500/25 bg-white dark:bg-[#0a0d24]/90 overflow-hidden shadow-2xl backdrop-blur-xl">
      <div className="w-full overflow-x-auto scrollbar-thin">
        <table className="w-full min-w-[1050px] text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-indigo-500/20 bg-white dark:bg-[#060818]/90 text-slate-600 dark:text-slate-400 uppercase tracking-wider font-bold">
              {USAGE_TABLE_COLUMNS.map((col) => (
                <th key={col.id} className="py-3.5 px-4 whitespace-nowrap">
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-indigo-500/15">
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
                  className="hover:bg-indigo-500/[0.06] motion-safe:transition-colors cursor-pointer group"
                >
                  {/* 1. Library Name */}
                  <td className="py-3.5 px-4">
                    <div className="font-bold text-slate-900 dark:text-white group-hover:text-sky-300 motion-safe:transition-colors flex items-center gap-1.5">
                      <Building2 className="h-3.5 w-3.5 text-slate-600 dark:text-slate-400 shrink-0" />
                      <span className="truncate max-w-[180px]">{lib.name}</span>
                    </div>
                    <div className="text-[10px] text-slate-600 dark:text-slate-400 font-mono mt-0.5">{lib.id}</div>
                  </td>

                  {/* 2. Plan Tier */}
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span className="px-2.5 py-0.5 rounded-full bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 font-semibold border border-indigo-500/25">
                      {lib.planName}
                    </span>
                  </td>

                  {/* 3. Branch Usage (Allowed vs Current) */}
                  <td className="py-3.5 px-4">
                    <div className="flex items-center justify-between gap-2 min-w-[110px]">
                      <span className={`font-bold ${branchColor.text}`}>
                        {lib.branchUsage.current} / {lib.branchUsage.limit}
                      </span>
                      <span className="text-[10px] font-mono text-slate-600 dark:text-slate-400">{branchPct}%</span>
                    </div>
                    <div className="w-full bg-white dark:bg-slate-900 border border-indigo-500/15 h-1.5 rounded-full mt-1.5 overflow-hidden">
                      <div className={`h-full sa-w-${Math.max(0, Math.min(100, Math.round(branchPct)))} rounded-full ${branchColor.bar}`} />
                    </div>
                    {lib.branchUsage.current >= lib.branchUsage.limit && (
                      <div className="flex items-center gap-1 text-[10px] text-red-600 dark:text-red-400 mt-1 font-semibold">
                        <AlertCircle className="h-2.5 w-2.5" /> 4th branch blocked
                      </div>
                    )}
                  </td>

                  {/* 4. Admins & Staff */}
                  <td className="py-3.5 px-4 whitespace-nowrap text-slate-700 dark:text-slate-300">
                    <div>
                      <span className="text-slate-900 dark:text-white font-semibold">{lib.adminUsage.current}</span> / {lib.adminUsage.limit} Admins
                    </div>
                    <div className="text-[10px] text-slate-600 dark:text-slate-400">
                      {lib.staffUsage.current} / {lib.staffUsage.limit} Staff
                    </div>
                  </td>

                  {/* 5. Members */}
                  <td className="py-3.5 px-4 min-w-[110px]">
                    <div className="flex items-center justify-between gap-1">
                      <span className={`font-bold ${memberColor.text}`}>{lib.memberUsage.current}</span>
                      <span className="text-slate-600 dark:text-slate-400">/ {lib.memberUsage.limit}</span>
                    </div>
                    <div className="w-full bg-white dark:bg-slate-900 border border-indigo-500/15 h-1.5 rounded-full mt-1.5 overflow-hidden">
                      <div className={`h-full sa-w-${Math.max(0, Math.min(100, Math.round(memberPct)))} rounded-full ${memberColor.bar}`} />
                    </div>
                  </td>

                  {/* 6. Storage & Files */}
                  <td className="py-3.5 px-4 min-w-[120px]">
                    <div className="flex items-center justify-between gap-1 text-slate-700 dark:text-slate-300">
                      <span className="font-semibold text-slate-900 dark:text-white">{lib.storageUsage.current} GB</span>
                      <span className="text-slate-600 dark:text-slate-400">/ {lib.storageUsage.limit} GB</span>
                    </div>
                    <div className="w-full bg-white dark:bg-slate-900 border border-indigo-500/15 h-1.5 rounded-full mt-1.5 overflow-hidden">
                      <div className={`h-full sa-w-${Math.max(0, Math.min(100, Math.round(storagePct)))} rounded-full ${storageColor.bar}`} />
                    </div>
                    <div className="text-[10px] text-slate-600 dark:text-slate-400 mt-1 flex items-center gap-1">
                      <HardDrive className="h-2.5 w-2.5" /> {lib.fileUploadUsage.fileCount} uploads
                    </div>
                  </td>

                  {/* 7. Communication (SMS & WhatsApp) */}
                  <td className="py-3.5 px-4 whitespace-nowrap text-slate-700 dark:text-slate-300">
                    <div>
                      <span className="text-slate-900 dark:text-white font-semibold">{lib.smsUsage.current.toLocaleString()}</span> / {lib.smsUsage.limit.toLocaleString()} SMS
                    </div>
                    <div className="text-[10px] text-slate-600 dark:text-slate-400 flex items-center gap-1 mt-0.5">
                      <MessageSquare className="h-2.5 w-2.5" /> {lib.whatsappUsage.current.toLocaleString()} / {lib.whatsappUsage.limit.toLocaleString()} WA
                    </div>
                  </td>

                  {/* 8. API & Backups */}
                  <td className="py-3.5 px-4 whitespace-nowrap text-slate-700 dark:text-slate-300">
                    <div className="font-mono text-slate-900 dark:text-white font-semibold">
                      {(lib.apiUsage.monthlyCalls / 1000).toFixed(1)}k / {(lib.apiUsage.monthlyLimit / 1000).toFixed(0)}k calls
                    </div>
                    <div className="text-[10px] text-emerald-600 dark:text-emerald-400 flex items-center gap-1 mt-0.5">
                      <Database className="h-2.5 w-2.5" /> {lib.backupUsage.backupSizeGb} GB • {lib.backupUsage.backupStatus}
                    </div>
                  </td>

                  {/* 9. Overage Policy */}
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${policyConfig.badgeClass}`}>
                      {policyConfig.label}
                    </span>
                    {lib.hasPendingRequest && (
                      <div className="text-[10px] text-amber-600 dark:text-amber-400 font-semibold mt-1">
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
                      className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/40 bg-sky-500/15 px-3 py-1.5 text-xs font-bold text-sky-700 dark:text-sky-300 hover:bg-sky-500/25 hover:text-white motion-safe:transition-all shadow-xs cursor-pointer active:scale-95"
                    >
                      <Eye className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" /> View 12 Quotas
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <SuperadminTablePagination
        page={page}
        pageSize={pageSize}
        totalItems={libraries.length}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        itemLabel="libraries"
      />
    </div>
  );
}