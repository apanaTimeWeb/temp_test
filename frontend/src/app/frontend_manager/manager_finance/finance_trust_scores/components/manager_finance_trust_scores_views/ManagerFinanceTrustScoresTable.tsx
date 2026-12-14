'use client';
import { ManagerFinanceTrustScoresEmptyState } from '@/app/frontend_manager/manager_finance/finance_trust_scores/components/manager_finance_trust_scores_empty_states/ManagerFinanceTrustScoresEmptyState';
import { ArrowDown,ArrowUp,ArrowUpDown,ShieldAlert,ShieldCheck,ShieldX } from 'lucide-react';
import { useTranslations } from 'next-intl';
export interface ManagerTrustScoreStudent {
  rank: number;
  studentName: string;
  smartId: string;
  shift: string;
  trustScore: number;
  totalPromises: number;
  timesChanged: number;
  fulfilledCount: number;
  badge: string;
}

export type TrustSortField = 'rank' | 'studentName' | 'shift' | 'trustScore' | 'totalPromises' | 'timesChanged' | 'fulfilledCount' | 'badge';

const BADGE_CLASS: Record<string, string> = {
  reliable: 'fin-badge fin-badge--success',
  moderate: 'fin-badge fin-badge--warning',
  low: 'fin-badge fin-badge--danger',
};

const BADGE_ICON: Record<string, typeof ShieldCheck> = {
  reliable: ShieldCheck,
  moderate: ShieldAlert,
  low: ShieldX,
};

function TrustGauge({ score }: { score: number }) {
  const colorText = score >= 70 ? 'text-success' : score >= 40 ? 'text-warning' : 'text-danger';
  const colorBg = score >= 70 ? 'bg-success' : score >= 40 ? 'bg-warning' : 'bg-danger';
  const label = score >= 70 ? 'Reliable' : score >= 40 ? 'Moderate' : 'Low';
  const clampedScore = Math.min(100, Math.max(0, score));

  return (
    <div className="flex items-center gap-2.5 min-w-[110px]" title={`Trust Score: ${score}/100 (${label})`}>
      <div
        className="fin-trust-track flex-1"
        role="progressbar"
        aria-valuenow={score}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Trust score: ${score} out of 100, ${label}`}
      >
        <div
          className={`fin-trust-fill motion-safe:transition-all motion-safe:duration-normal mgr-dynamic-width-${Math.min(100, Math.max(0, Math.round(clampedScore)))} ${colorBg}`}
        />
      </div>
      <span className={`text-xs font-bold ${colorText} shrink-0 w-7 text-right`}>{score}</span>
    </div>
  );
}

interface ManagerFinanceTrustScoresTableProps {
  paginated: ManagerTrustScoreStudent[];
  totalRows: number;
  filteredCount: number;
  searchQuery: string;
  shiftLabels: Record<string, string>;
  sortField: TrustSortField | null;
  sortDirection: 'asc' | 'desc';
  onToggleSort: (field: TrustSortField) => void;
  page: number;
  pageSize: number;
  pageCount: number;
  onPageChange: (newPage: number) => void;
  onPageSizeChange: (newPageSize: number) => void;
}

export function ManagerFinanceTrustScoresTable({
  paginated,
  totalRows,
  filteredCount,
  searchQuery,
  shiftLabels,
  sortField,
  sortDirection,
  onToggleSort,
  page,
  pageSize,
  pageCount,
  onPageChange,
  onPageSizeChange,
}: ManagerFinanceTrustScoresTableProps) {
  const tManagerUi = useTranslations('manager.manager_trust_scores.ui');
  const effectivePage = Math.min(page, pageCount - 1);
  const startItem = totalRows === 0 ? 0 : effectivePage * pageSize + 1;
  const endItem = Math.min((effectivePage + 1) * pageSize, totalRows);

  const renderSortableHeader = (field: TrustSortField, label: string, align: 'left' | 'center' | 'right' = 'left') => {
    const isActive = sortField === field;
    return (
      <th
        scope="col"
        aria-sort={isActive ? (sortDirection === 'asc' ? 'ascending' : 'descending') : undefined}
        className={`py-3 px-4 ${align === 'right' ? 'text-right' : align === 'center' ? 'text-center' : 'text-left'}`}
      >
        <button
          type="button"
          onClick={() => onToggleSort(field)}
          className={`group inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded px-1 -mx-1 ${align === 'right' ? 'ml-auto' : align === 'center' ? 'mx-auto' : ''}`}
          aria-label={`${label}, sort ${isActive ? (sortDirection === 'asc' ? 'descending' : 'ascending') : 'ascending'}`}
        >
          <span>{label}</span>
          {isActive ? (
            sortDirection === 'asc' ? (
              <ArrowUp size={14} className="text-text-primary font-bold shrink-0" aria-hidden="true" />
            ) : (
              <ArrowDown size={14} className="text-text-primary font-bold shrink-0" aria-hidden="true" />
            )
          ) : (
            <ArrowUpDown size={14} className="text-text-secondary opacity-40 group-hover:opacity-100 motion-safe:transition-colors shrink-0" aria-hidden="true" />
          )}
        </button>
      </th>
    );
  };

  return (
    <div className="w-full fin-card overflow-x-auto">
      <table className="w-full min-w-[850px]">
        <thead className="whitespace-nowrap">
          <tr className="fin-table-header-row bg-surface-highlight text-xs uppercase text-text-secondary font-semibold">
            {renderSortableHeader('rank', tManagerUi('rank'), 'left')}
            {renderSortableHeader('studentName', tManagerUi('student'), 'left')}
            {renderSortableHeader('shift', tManagerUi('shift'), 'left')}
            {renderSortableHeader('trustScore', tManagerUi('trust_score'), 'left')}
            {renderSortableHeader('totalPromises', tManagerUi('total_promises'), 'center')}
            {renderSortableHeader('timesChanged', tManagerUi('times_changed'), 'center')}
            {renderSortableHeader('fulfilledCount', tManagerUi('fulfilled'), 'center')}
            {renderSortableHeader('badge', tManagerUi('badge'), 'left')}
          </tr>
        </thead>
        <tbody>
          {filteredCount === 0 ? (
            <tr>
              <td colSpan={8}>
                <ManagerFinanceTrustScoresEmptyState className="fin-empty-state">
                  <div className="fin-empty-state__icon">🛡️</div>
                  <p className="fin-empty-state__title">
                    {searchQuery ? 'No students found matching your search query.' : tManagerUi('start_recording_payment_promises_to_build_trust_scores')}
                  </p>
                </ManagerFinanceTrustScoresEmptyState>
              </td>
            </tr>
          ) : (
            paginated.map((s) => {
              const Icon = BADGE_ICON[s.badge] || ShieldCheck;
              return (
                <tr key={s.smartId} className="fin-table-hover-row fin-table-row border-b border-border last:border-0 hover:bg-surface-hover even:bg-surface-zebra h-12">
                  <td className="py-3 px-4 fin-mono">#{s.rank}</td>
                  <td className="py-3 px-4">
                    <div className="fin-cell-name font-medium">{s.studentName}</div>
                    <div className="fin-cell-subtext">{s.smartId}</div>
                  </td>
                  <td className="py-3 px-4">
                    <span className="fin-badge fin-badge--neutral">{shiftLabels[s.shift] ?? s.shift}</span>
                  </td>
                  <td className="py-3 px-4">
                    <TrustGauge score={s.trustScore} />
                  </td>
                  <td className="py-3 px-4 text-center fin-text-body">{s.totalPromises}</td>
                  <td className="py-3 px-4 text-center">
                    {s.timesChanged > 0 ? (
                      <span className="fin-text-warning">{s.timesChanged}{tManagerUi('x')}</span>
                    ) : (
                      <span className="fin-text-muted">0</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-center fin-text-body">{s.fulfilledCount}</td>
                  <td className="py-3 px-4">
                    <span className={`${BADGE_CLASS[s.badge] || 'fin-badge'} flex items-center gap-1 w-fit`}>
                      <Icon size={11} />
                      {s.badge === 'reliable' ? tManagerUi('reliable_9ad75f') : s.badge === 'moderate' ? tManagerUi('moderate') : tManagerUi('low_trust')}
                    </span>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>

      {totalRows > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-border px-4 py-3 text-xs sm:text-sm text-text-secondary">
          <span className="text-xs text-center sm:text-left">
            Showing {startItem}–{endItem} of {totalRows} results
          </span>
          <div className="flex items-center justify-center sm:justify-end gap-3 sm:gap-4 flex-wrap w-full sm:w-auto">
            <div className="flex items-center gap-1.5">
              <label htmlFor="rows-per-page-finance-trust-scores" className="text-xs text-text-secondary whitespace-nowrap">
                Rows per page:
              </label>
              <select
                id="rows-per-page-finance-trust-scores"
                name="pageSize"
                value={pageSize}
                onChange={(e) => onPageSizeChange(Number(e.target.value))}
                className="rounded-lg border border-border bg-card px-2 py-1 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer shadow-xs"
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="mgr-btn-ghost mgr-btn-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-40 disabled:cursor-not-allowed text-xs"
                disabled={effectivePage <= 0}
                aria-disabled={effectivePage <= 0}
                onClick={() => onPageChange(Math.max(0, effectivePage - 1))}
              >
                Previous
              </button>
              <span className="text-xs text-text-secondary px-1" aria-current="page">
                Page {effectivePage + 1} of {pageCount}
              </span>
              <button
                type="button"
                className="mgr-btn-ghost mgr-btn-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-40 disabled:cursor-not-allowed text-xs"
                disabled={effectivePage >= pageCount - 1}
                aria-disabled={effectivePage >= pageCount - 1}
                onClick={() => onPageChange(Math.min(pageCount - 1, effectivePage + 1))}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

