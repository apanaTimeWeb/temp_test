// components/SuperadminDataOverviewActivityFeed.tsx
// RESPONSIBILITY: Renders filterable, paginated backup & DR activity table with real status icons, download button, and EN/HI i18n.
'use client';

import React from 'react';
import { Archive, ArrowDownToLine, ArrowUpFromLine, CheckCircle2, Clock, Download, History, RotateCcw, XCircle } from 'lucide-react';
import { useTranslations } from 'next-intl';
import SuperadminDataOverviewPagination from '@/app/frontend_superadmin/superadmin_data/data_overview/components/SuperadminDataOverviewPagination';
import type { DataOverviewActivityFilter } from '@/app/frontend_superadmin/superadmin_data/data_overview/state/useSuperadminDataOverviewStore';
import type { SuperadminDataOverviewActivityItem } from '@/app/frontend_superadmin/superadmin_data/data_overview/types/superadmin_data_overview.types';
import {
  formatDurationSeconds,
  formatTimestamp,
  getStatusBadgeVariant,
} from '@/app/frontend_superadmin/superadmin_data/data_overview/utils/superadmin_data_overview_formatters';
import { displayValue } from '@/lib/display_value';

interface SuperadminDataOverviewActivityFeedProps {
  activities: SuperadminDataOverviewActivityItem[];
  currentFilter: DataOverviewActivityFilter;
  onFilterChange: (filter: DataOverviewActivityFilter) => void;
  onDownloadBackup?: (backupId: string) => void;
}

export function SuperadminDataOverviewActivityFeed({
  activities,
  currentFilter,
  onFilterChange,
  onDownloadBackup,
}: SuperadminDataOverviewActivityFeedProps) {
  const t = useTranslations('SUPERADMIN_DATA_OVERVIEW_COPY');
  const [page, setPage] = React.useState(0);
  const [pageSize, setPageSize] = React.useState(10);

  React.useEffect(() => {
    const maxPage = Math.max(0, Math.ceil(activities.length / pageSize) - 1);
    if (page > maxPage) setPage(maxPage);
  }, [activities.length, page, pageSize]);

  const paginatedActivities = React.useMemo(
    () => activities.slice(page * pageSize, (page + 1) * pageSize),
    [activities, page, pageSize],
  );

  const getIconForType = (type: string) => {
    switch (type) {
      case 'BACKUP': return <Clock size={14} className="text-purple-text" aria-hidden="true" />;
      case 'RESTORE': return <RotateCcw size={14} className="text-success-text" aria-hidden="true" />;
      case 'EXPORT': return <ArrowUpFromLine size={14} className="text-info-text" aria-hidden="true" />;
      case 'IMPORT': return <ArrowDownToLine size={14} className="text-primary-text" aria-hidden="true" />;
      case 'ARCHIVE': return <Archive size={14} className="text-warning-text" aria-hidden="true" />;
      default: return <History size={14} className="text-text-secondary" aria-hidden="true" />;
    }
  };

  const getStatusIcon = (status: SuperadminDataOverviewActivityItem['status']) => {
    if (status === 'SUCCESS') return <CheckCircle2 size={11} aria-hidden="true" />;
    if (status === 'FAILED') return <XCircle size={11} aria-hidden="true" />;
    return <Clock size={11} aria-hidden="true" />;
  };

  return (
    <div className="rounded-xl border border-border bg-card shadow-xs overflow-hidden" data-testid="data_overview-activity-feed">
      <div className="p-4 border-b border-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <History size={18} className="text-purple-text" aria-hidden="true" />
          <h3 className="text-sm font-bold text-text-primary">{t('ACTIVITY_TITLE')}</h3>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap" role="group" aria-label={t('ACTIVITY_FILTER_ARIA')}>
          {(['ALL', 'BACKUP', 'RESTORE', 'EXPORT', 'IMPORT', 'ARCHIVE'] as const).map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => {
                onFilterChange(filter);
                setPage(0);
              }}
              className={`px-3 py-2 min-h-11 rounded-lg text-xs font-semibold motion-safe:transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                currentFilter === filter
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface text-text-secondary hover:bg-surface-hover hover:text-text-primary'
              }`}
              data-testid={`data_overview-filter-${filter.toLowerCase()}`}
            >
              {filter}
            </button>
          ))}
        </div>
      </div>

      {activities.length === 0 ? (
        <div className="p-8 text-center text-xs text-text-secondary">{t('ACTIVITY_EMPTY')}</div>
      ) : (
        <>
          <div className="w-full overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="whitespace-nowrap">
                <tr className="border-b border-border bg-surface text-text-secondary uppercase tracking-wider font-semibold">
                  <th scope="col" className="py-3 px-4">{t('ACTIVITY_COL_EVENT')}</th>
                  <th scope="col" className="py-3 px-4">{t('ACTIVITY_COL_TENANT')}</th>
                  <th scope="col" className="py-3 px-4">{t('ACTIVITY_COL_TIME')}</th>
                  <th scope="col" className="py-3 px-4">{t('ACTIVITY_COL_DURATION')}</th>
                  <th scope="col" className="py-3 px-4 text-right">{t('ACTIVITY_COL_STATUS')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {paginatedActivities.map((act) => {
                  const badge = getStatusBadgeVariant(act.status);
                  return (
                    <tr key={act.id} className="hover:bg-surface-hover motion-safe:transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-start gap-2.5">
                          <span className="p-1 rounded-md bg-surface mt-0.5">{getIconForType(act.type)}</span>
                          <div>
                            <div className="font-semibold text-text-primary">{act.title}</div>
                            <div className="text-xs text-text-secondary mt-0.5">{act.details}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded bg-surface text-text-primary border border-border font-mono text-xs">
                          {displayValue(act.tenantName)}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-text-secondary whitespace-nowrap">{formatTimestamp(act.timestamp)}</td>
                      <td className="py-3 px-4 text-text-primary font-mono">{formatDurationSeconds(act.durationSeconds)}</td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-2 justify-end">
                          {act.canDownload && act.backupId && onDownloadBackup && (
                            <button
                              type="button"
                              onClick={() => onDownloadBackup(act.backupId as string)}
                              className="min-h-11 inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-border bg-surface text-info-text hover:bg-surface-hover text-xs font-semibold cursor-pointer"
                            >
                              <Download size={12} aria-hidden="true" />
                              <span>{t('ACTIVITY_DOWNLOAD')}</span>
                            </button>
                          )}
                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${badge.bg} ${badge.text}`}>
                            {getStatusIcon(act.status)}
                            {badge.label}
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <SuperadminDataOverviewPagination
            page={page}
            pageSize={pageSize}
            totalItems={activities.length}
            onPageChange={setPage}
            onPageSizeChange={(nextSize) => {
              setPageSize(nextSize);
              setPage(0);
            }}
            itemLabel="operations"
          />
        </>
      )}
    </div>
  );
}
