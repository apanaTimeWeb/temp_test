'use client';
// RESPONSIBILITY: Render accessible sortable paginated table for Branch Management with single-line horizontal actions.
import { useState, useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, GitBranch } from 'lucide-react';
import { displayValue } from '@/lib/display_value';
import { maskBranchPhone } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/utils/superadmin_branches_overview_mappers';
import type { SuperadminBranchRecord } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/types/SuperadminBranchesOverviewTypes';

interface SuperadminBranchesOverviewSemanticTableProps {
  branches: SuperadminBranchRecord[];
  onView: (b: SuperadminBranchRecord) => void;
  onEdit: (b: SuperadminBranchRecord) => void;
  onActivate: (id: string) => void;
  onSuspend: (b: SuperadminBranchRecord) => void;
  onCloseSafety: (b: SuperadminBranchRecord) => void;
  onRestore: (id: string) => void;
  onViewActivity: (b: SuperadminBranchRecord) => void;
  onViewReports: (b: SuperadminBranchRecord) => void;
  renderActionButtons: (b: SuperadminBranchRecord) => React.ReactNode;
}

export default function SuperadminBranchesOverviewSemanticTable({
  branches,
  onView,
  renderActionButtons,
}: SuperadminBranchesOverviewSemanticTableProps) {
  const t = useTranslations('SUPERADMIN_BRANCHES.OVERVIEW');
  const [pageSize, setPageSize] = useState(5);
  const [currentPage, setCurrentPage] = useState(0);
  const [sortField, setSortField] = useState<keyof SuperadminBranchRecord>('name');
  const [sortAsc, setSortAsc] = useState(true);

  const sorted = useMemo(() => {
    return [...branches].sort((a, b) => {
      const vA = a[sortField] ?? '';
      const vB = b[sortField] ?? '';
      const comp = String(vA).localeCompare(String(vB), undefined, { numeric: true });
      return sortAsc ? comp : -comp;
    });
  }, [branches, sortField, sortAsc]);

  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize));
  const activePage = Math.min(currentPage, pageCount - 1);
  const visible = sorted.slice(activePage * pageSize, (activePage + 1) * pageSize);

  const handleSort = (field: keyof SuperadminBranchRecord) => {
    if (sortField === field) setSortAsc(!sortAsc);
    else { setSortField(field); setSortAsc(true); }
  };

  const statusStyles: Record<string, string> = {
    active: 'bg-success-bg text-success-text border-border',
    suspended: 'bg-danger-bg text-danger-text border-border',
    closed: 'bg-surface text-text-secondary border-border',
    deactivated: 'bg-warning-bg text-warning-text border-border',
  };
  const statusLabels: Record<string, string> = {
    active: t('STATUS_ACTIVE'),
    suspended: t('STATUS_SUSPENDED'),
    closed: t('STATUS_CLOSED'),
    deactivated: t('STATUS_DEACTIVATED'),
  };

  return (
    <div className="rounded-2xl border border-border bg-card shadow-card overflow-hidden">
      <div className="overflow-x-auto w-full">
        <div className="w-full overflow-x-auto">
          <table className="sa-semantic-table w-full border-collapse text-left text-sm">
          <thead className="bg-surface border-b border-border text-text-secondary font-bold whitespace-normal xl:whitespace-nowrap">
            <tr>
              {/* Sticky First Column on wide viewports */}
              <th
                scope="col"
                aria-sort={sortField === 'name' ? (sortAsc ? 'ascending' : 'descending') : 'none'}
                className="xl:sticky xl:start-0 z-10 bg-surface border-e border-border px-2.5 py-2.5 xl:px-3.5 xl:py-3 text-xs font-bold uppercase tracking-wider text-text-secondary min-w-32"
              >
                <button type="button" onClick={() => handleSort('name')} className="inline-flex items-center gap-1 hover:text-text-primary cursor-pointer">
                  <span>{t('TABLE_COL_BRANCH')}</span>
                  <span aria-hidden="true">{sortField === 'name' ? (sortAsc ? '↑' : '↓') : ''}</span>
                </button>
              </th>
              <th
                scope="col"
                aria-sort={sortField === 'libraryName' ? (sortAsc ? 'ascending' : 'descending') : 'none'}
                className="px-2.5 py-2.5 xl:px-3.5 xl:py-3 text-xs font-bold uppercase tracking-wider text-text-secondary min-w-28"
              >
                <button type="button" onClick={() => handleSort('libraryName')} className="inline-flex items-center gap-1 hover:text-text-primary cursor-pointer">
                  <span>{t('TABLE_COL_LIBRARY')}</span>
                  <span aria-hidden="true">{sortField === 'libraryName' ? (sortAsc ? '↑' : '↓') : ''}</span>
                </button>
              </th>
              <th scope="col" className="px-2.5 py-2.5 xl:px-3.5 xl:py-3 text-xs font-bold uppercase tracking-wider text-text-secondary min-w-24">
                <span>{t('TABLE_COL_LOCATION')}</span>
              </th>
              <th scope="col" className="px-2.5 py-2.5 xl:px-3.5 xl:py-3 text-xs font-bold uppercase tracking-wider text-text-secondary min-w-24">
                <span>{t('TABLE_COL_MANAGER')}</span>
              </th>
              <th scope="col" className="px-2.5 py-2.5 xl:px-3.5 xl:py-3 text-xs font-bold uppercase tracking-wider text-text-secondary min-w-24 text-right">
                <span>{t('TABLE_COL_CAPACITY')}</span>
              </th>
              <th scope="col" className="px-2.5 py-2.5 xl:px-3.5 xl:py-3 text-xs font-bold uppercase tracking-wider text-text-secondary min-w-24">
                <span>{t('TABLE_COL_STATUS')}</span>
              </th>
              <th scope="col" className="px-2.5 py-2.5 xl:px-3.5 xl:py-3 text-xs font-bold uppercase tracking-wider text-text-secondary min-w-[190px]">
                <span>{t('TABLE_COL_ACTIONS')}</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-xs">
            {visible.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-12 text-center text-text-secondary">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <GitBranch size={28} className="text-text-secondary" aria-hidden="true" />
                    <span>{t('TABLE_EMPTY')}</span>
                  </div>
                </td>
              </tr>
            ) : (
              visible.map((branch) => (
                <tr
                  key={branch.id}
                  onClick={() => onView?.(branch)}
                  className="hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
                >
                  <td data-label="Branch" className="xl:sticky xl:start-0 z-10 bg-card border-e border-border px-2.5 py-2.5 xl:px-3.5 xl:py-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-primary-subtle border border-border flex items-center justify-center text-primary-text font-bold shrink-0">
                        <GitBranch size={15} />
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-text-primary truncate">{branch.name}</p>
                        <span className="font-mono text-xs text-primary-text px-1.5 py-0.5 rounded bg-primary-subtle border border-border">{branch.code}</span>
                      </div>
                    </div>
                  </td>

                  {/* Parent Library */}
                  <td data-label="Parent Library" className="px-2.5 py-2.5 xl:px-3.5 xl:py-3">
                    <p className="font-semibold text-text-primary">{branch.libraryName}</p>
                    <span className="text-xs text-text-secondary">{t('TABLE_ADMIN_PREFIX')}: {displayValue(branch.adminName)}</span>
                  </td>

                  {/* Location */}
                  <td data-label="Location" className="px-2.5 py-2.5 xl:px-3.5 xl:py-3 text-text-secondary">
                    <p className="font-medium text-text-primary">{displayValue(branch.city)}</p>
                    <span className="text-xs text-text-secondary">{displayValue(branch.state)}</span>
                  </td>

                  {/* Branch Contact (Help Desk) */}
                  <td data-label="Branch Contact" className="px-2.5 py-2.5 xl:px-3.5 xl:py-3">
                    <p className="font-semibold text-info-text">{displayValue(maskBranchPhone(branch.phone))}</p>
                    <span className="text-xs text-text-secondary block truncate">{displayValue(branch.email)}</span>
                  </td>

                  {/* Configured Seats, Plan Quota & Active Students */}
                  <td data-label="Capacity" className="px-2.5 py-2.5 xl:px-3.5 xl:py-3 text-right font-medium text-text-primary">
                    <div>
                      {branch.capacity > 0 ? (
                        <span className="text-text-secondary">
                          <strong className="text-warning-text">{branch.configuredSeats ?? 0}</strong>{' '}
                          {t('TABLE_SEATS_OF_CAP', { cap: branch.capacity })}
                        </span>
                      ) : (branch.configuredSeats ?? 0) > 0 ? (
                        <span className="text-text-secondary">
                          <strong className="text-warning-text">{branch.configuredSeats ?? 0}</strong>{' '}
                          {t('TABLE_SEATS')}
                        </span>
                      ) : (
                        <span className="text-text-secondary">{t('TABLE_PLAN_QUOTA')}</span>
                      )}
                    </div>
                    <div className="text-xs text-info-text">
                      {(branch.activeMembers ?? 0) === 1
                        ? t('TABLE_ACTIVE_STUDENTS', { count: 1 }).replace(/students\b/, 'student')
                        : t('TABLE_ACTIVE_STUDENTS', { count: branch.activeMembers ?? 0 })}
                    </div>
                  </td>

                  {/* Status */}
                  <td data-label="Status" className="px-2.5 py-2.5 xl:px-3.5 xl:py-3">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${statusStyles[branch.status] || statusStyles.active}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${branch.status === 'active' ? 'bg-success motion-safe:animate-pulse' : 'bg-disabled'}`} />
                      <span>{statusLabels[branch.status] ?? branch.status}</span>
                    </span>
                  </td>

                  {/* Actions */}
                  <td data-label="Actions" className="px-2.5 py-2.5 xl:px-3.5 xl:py-3" onClick={(e) => e.stopPropagation()}>
                    {renderActionButtons(branch)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        </div>
      </div>

      {/* Pagination Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3.5 border-t border-border bg-card text-xs text-text-secondary">
        <div className="flex items-center gap-3">
          <span className="text-text-secondary">
            {t('TABLE_SHOWING', {
              from: sorted.length === 0 ? 0 : activePage * pageSize + 1,
              to: Math.min((activePage + 1) * pageSize, sorted.length),
              total: sorted.length,
            })}
          </span>
          <div className="flex items-center gap-1.5 ml-2">
            <span className="text-xs text-text-secondary">{t('TABLE_PER_PAGE')}</span>
            <select
              id="branches-overview-page-size"
              name="branchesOverviewPageSize"
              aria-label={t('TABLE_ROWS_PER_PAGE_ARIA')}
              value={pageSize}
              onChange={(e) => { setPageSize(Number(e.target.value)); setCurrentPage(0); }}
              className="min-h-11 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs text-text-primary cursor-pointer focus:border-border-focus outline-none"
            >
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={20}>20</option>
            </select>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={activePage === 0}
            onClick={() => setCurrentPage(0)}
            className="inline-flex min-h-11 min-w-11 items-center justify-center p-1.5 rounded-lg border border-border bg-surface text-text-secondary hover:text-text-primary hover:bg-surface-hover disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
            title={t('TABLE_FIRST_PAGE')}
            aria-label={t('TABLE_FIRST_PAGE')}
          >
            <ChevronsLeft size={14} aria-hidden="true" />
          </button>
          <button
            type="button"
            disabled={activePage === 0}
            onClick={() => setCurrentPage(Math.max(0, activePage - 1))}
            className="inline-flex min-h-11 items-center gap-1 px-3 py-1.5 rounded-lg border border-border bg-surface text-text-secondary hover:text-text-primary hover:bg-surface-hover disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer font-medium"
          >
            <ChevronLeft size={13} aria-hidden="true" />
            <span>{t('TABLE_PREVIOUS')}</span>
          </button>

          {Array.from({ length: pageCount }).map((_, i) => (
            <button
              key={`branch-pg-${i}`}
              type="button"
              aria-current={activePage === i ? 'page' : undefined}
              onClick={() => setCurrentPage(i)}
              className={`min-w-11 min-h-11 px-2 rounded-lg text-xs font-bold motion-safe:transition-all cursor-pointer ${
                activePage === i
                  ? 'bg-primary text-on-primary shadow-sm font-extrabold'
                  : 'border border-border bg-surface text-text-secondary hover:bg-surface-hover hover:text-text-primary'
              }`}
            >
              {i + 1}
            </button>
          ))}

          <button
            type="button"
            disabled={activePage + 1 >= pageCount}
            onClick={() => setCurrentPage(Math.min(pageCount - 1, activePage + 1))}
            className="inline-flex min-h-11 items-center gap-1 px-3 py-1.5 rounded-lg border border-border bg-surface text-text-secondary hover:text-text-primary hover:bg-surface-hover disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer font-medium"
          >
            <span>{t('TABLE_NEXT')}</span>
            <ChevronRight size={13} aria-hidden="true" />
          </button>
          <button
            type="button"
            disabled={activePage + 1 >= pageCount}
            onClick={() => setCurrentPage(Math.max(0, pageCount - 1))}
            className="inline-flex min-h-11 min-w-11 items-center justify-center p-1.5 rounded-lg border border-border bg-surface text-text-secondary hover:text-text-primary hover:bg-surface-hover disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
            title={t('TABLE_LAST_PAGE')}
            aria-label={t('TABLE_LAST_PAGE')}
          >
            <ChevronsRight size={14} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
