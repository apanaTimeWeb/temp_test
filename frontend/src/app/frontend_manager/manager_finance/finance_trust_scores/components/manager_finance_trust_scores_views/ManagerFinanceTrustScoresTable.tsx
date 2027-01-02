'use client';

import { ManagerFinanceTrustScoresEmptyState } from '@/app/frontend_manager/manager_finance/finance_trust_scores/components/manager_finance_trust_scores_empty_states/ManagerFinanceTrustScoresEmptyState';
import { ArrowDown, ArrowUp, ArrowUpDown, Clock, ShieldAlert, ShieldCheck, ShieldX } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useId } from 'react';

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

export function isUnratedTrustScoreStudent(s: Pick<ManagerTrustScoreStudent, 'totalPromises' | 'fulfilledCount' | 'timesChanged' | 'trustScore'>): boolean {
  return s.totalPromises === 0 || (s.fulfilledCount === 0 && s.timesChanged === 0 && s.trustScore === 50);
}

export type TrustSortField = 'rank' | 'studentName' | 'shift' | 'trustScore' | 'totalPromises' | 'timesChanged' | 'fulfilledCount' | 'badge';

const BADGE_CLASS: Record<string, string> = {
  reliable: 'fin-badge fin-badge--success',
  moderate: 'fin-badge fin-badge--warning',
  low: 'fin-badge fin-badge--danger',
  unrated: 'fin-badge fin-badge--neutral',
};

const BADGE_ICON: Record<string, typeof ShieldCheck> = {
  reliable: ShieldCheck,
  moderate: ShieldAlert,
  low: ShieldX,
  unrated: Clock,
};

function TrustGauge({ score, badge, label, unrated }: { score: number; badge: string; label: string; unrated?: boolean }) {
  if (unrated) {
    return (
      <div className="flex items-center gap-2.5 min-w-[110px]" title={label}>
        <progress
          value={0}
          max={100}
          aria-label={label}
          className="fin-trust-progress flex-1"
        />
        <span className="text-xs font-bold text-text-secondary shrink-0 w-7 text-right">—</span>
      </div>
    );
  }
  const clampedScore = Math.min(100, Math.max(0, score));
  const tier = badge.trim().toLowerCase();
  // Drive gauge color from authoritative BE badge enum (zero hardcoded 70/40 mismatch, MG-P4-U21-B02).
  const colorText = tier === 'reliable' ? 'text-success-text' : tier === 'moderate' ? 'text-warning-text' : 'text-danger-text';
  const progressMod = tier === 'reliable' ? 'fin-trust-progress--success' : tier === 'moderate' ? 'fin-trust-progress--warning' : 'fin-trust-progress--danger';

  return (
    <div className="flex items-center gap-2.5 min-w-[110px]" title={`${score}/100 (${label})`}>
      <progress
        value={clampedScore}
        max={100}
        aria-label={`${clampedScore}/100 (${label})`}
        className={`fin-trust-progress flex-1 ${progressMod}`}
      />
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
  const rowsPerPageId = useId();
  const effectivePage = Math.min(page, pageCount - 1);
  const startItem = totalRows === 0 ? 0 : effectivePage * pageSize + 1;
  const endItem = Math.min((effectivePage + 1) * pageSize, totalRows);

  const renderSortableHeader = (field: TrustSortField, label: string, align: 'left' | 'center' | 'right' = 'left') => {
    const isActive = sortField === field;
    const alignClass = align === 'right' ? 'text-right' : align === 'center' ? 'text-center' : 'text-left';
    const btnAlign = align === 'right' ? 'ml-auto' : align === 'center' ? 'mx-auto' : '';
    return (
      <th
        scope="col"
        aria-sort={isActive ? (sortDirection === 'asc' ? 'ascending' : 'descending') : undefined}
        className={`py-2 px-4 ${alignClass}`}
      >
        <button
          type="button"
          onClick={() => onToggleSort(field)}
          className={`group inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded px-1 -mx-1 ${btnAlign}`}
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
            <ArrowUpDown size={14} className="text-text-secondary opacity-50 group-hover:opacity-100 motion-safe:transition-colors shrink-0" aria-hidden="true" />
          )}
        </button>
      </th>
    );
  };

  const badgeText = (badge: string, unrated = false) => {
    if (unrated) return tManagerUi('unrated_badge');
    const tier = badge.trim().toLowerCase();
    return tier === 'reliable' ? tManagerUi('reliable_9ad75f') : tier === 'moderate' ? tManagerUi('moderate') : tManagerUi('low_trust');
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
                  <div className="fin-empty-state__icon">
                    <ShieldCheck size={32} aria-hidden="true" />
                  </div>
                  <p className="fin-empty-state__title">
                    {searchQuery ? tManagerUi('empty_search_results') : tManagerUi('start_recording_payment_promises_to_build_trust_scores')}
                  </p>
                </ManagerFinanceTrustScoresEmptyState>
              </td>
            </tr>
          ) : (
            paginated.map((s) => {
              const unrated = isUnratedTrustScoreStudent(s);
              const normalizedBadge = s.badge.trim().toLowerCase();
              const badgeKey = unrated ? 'unrated' : normalizedBadge;
              const Icon = BADGE_ICON[badgeKey] || ShieldCheck;
              const gaugeLabel = unrated ? tManagerUi('unrated_history_label') : badgeText(s.badge);
              return (
                <tr key={s.smartId || `${s.rank}-${s.studentName}`} className="fin-table-hover-row fin-table-row border-b border-border last:border-0 hover:bg-surface-hover even:bg-surface-zebra h-12">
                  <td className="py-3 px-4 fin-mono">#{s.rank}</td>
                  <td className="py-3 px-4">
                    <div className="fin-cell-name font-medium">{s.studentName}</div>
                    <div className="fin-cell-subtext">{s.smartId}</div>
                  </td>
                  <td className="py-3 px-4">
                    {s.shift ? (
                      <span className="fin-badge fin-badge--neutral">{shiftLabels[s.shift] ?? s.shift}</span>
                    ) : (
                      <span className="fin-text-muted">—</span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <TrustGauge score={s.trustScore} badge={s.badge} label={gaugeLabel} unrated={unrated} />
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
                    <span className={`${BADGE_CLASS[badgeKey] || 'fin-badge'} flex items-center gap-1 w-fit`} title={unrated ? tManagerUi('unrated_history_label') : undefined}>
                      <Icon size={11} aria-hidden="true" />
                      {badgeText(s.badge, unrated)}
                    </span>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>

      {totalRows > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-border px-4 py-3 text-xs sm:text-sm text-text-secondary print:hidden">
          <span className="text-xs text-center sm:text-left">
            {tManagerUi('pagination_showing', { start: startItem, end: endItem, total: totalRows })}
          </span>
          <div className="flex items-center justify-center sm:justify-end gap-3 sm:gap-4 flex-wrap w-full sm:w-auto">
            <div className="flex items-center gap-1.5">
              <label htmlFor={rowsPerPageId} className="text-xs text-text-secondary whitespace-nowrap">
                {tManagerUi('rows_per_page_label')}
              </label>
              <select
                id={rowsPerPageId}
                name="pageSize"
                value={pageSize}
                onChange={(e) => onPageSizeChange(Number(e.target.value))}
                className="min-h-11 rounded-lg border border-border bg-card px-2 py-1 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer shadow-sm"
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="mgr-btn-ghost mgr-btn-sm min-h-11 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-40 disabled:cursor-not-allowed text-xs"
                disabled={effectivePage <= 0}
                aria-disabled={effectivePage <= 0}
                onClick={() => onPageChange(Math.max(0, effectivePage - 1))}
              >
                {tManagerUi('previous_label')}
              </button>
              <span className="text-xs text-text-secondary px-1" aria-current="page">
                {tManagerUi('pagination_page_of', { current: effectivePage + 1, total: pageCount })}
              </span>
              <button
                type="button"
                className="mgr-btn-ghost mgr-btn-sm min-h-11 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-40 disabled:cursor-not-allowed text-xs"
                disabled={effectivePage >= pageCount - 1}
                aria-disabled={effectivePage >= pageCount - 1}
                onClick={() => onPageChange(Math.min(pageCount - 1, effectivePage + 1))}
              >
                {tManagerUi('next_label')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
