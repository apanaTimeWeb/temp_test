'use client';
// Responsibility: AdminBlacklistRecordsTable component owned by admin_blacklist; responsibility folder: admin_blacklist_components_tables.

import type { AdminBlacklistRecordsTableProps } from '@/app/frontend_admin/admin_members/members_blacklist/types/AdminMembersBlacklistTypes';
import {
  exportBlacklistCsv,
  exportBlacklistExcel,
} from '@/app/frontend_admin/admin_members/members_blacklist/utils/adminMembersBlacklistCsvExcel';
import { printBlacklistRosterHtml } from '@/app/frontend_admin/admin_members/members_blacklist/utils/adminMembersBlacklistPrintHtml';
import { useAdminApplicationInfrastructureUrlQueryState } from '@/app/frontend_admin/lib/useAdminApplicationInfrastructureUrlQueryState';
import { DataGrid } from '@/app/frontend_admin/components/ui/data-grid/DataGrid';
import { displayValue } from '@/lib/display_value';
import { Download, FileSpreadsheet, Printer, Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';

function maskPhone(phone?: string): string {
  if (!phone || phone === '—') return '—';
  const digits = phone.replace(/\s+/g, '');
  if (digits.length <= 4) return '••••';
  return `${'•'.repeat(Math.max(4, digits.length - 4))}${digits.slice(-4)}`;
}

export default function AdminBlacklistRecordsTable({ records, columns, onRowClicked }: AdminBlacklistRecordsTableProps) {
  const [urlTablePage0, setUrlTablePage0] = useAdminApplicationInfrastructureUrlQueryState<number>('admin-blacklist-admin-blacklist-records-table-1-page', 0);
  const [search, setSearch] = useAdminApplicationInfrastructureUrlQueryState<string>('q', '');
  const [statusFilter, setStatusFilter] = useAdminApplicationInfrastructureUrlQueryState<'all' | 'Blacklisted' | 'Pardoned' | 'Expired'>('status', 'all', { validValues: ['all', 'Blacklisted', 'Pardoned', 'Expired'] });
  const t = useTranslations('ADMIN_BLACKLIST');
  const tl = (key: string, fallback: string) => (typeof t.has === 'function' && t.has(key) ? t(key) : fallback);

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (!q) return true;
      return Boolean(
        (r.name && r.name.toLowerCase().includes(q)) ||
        (r.phone && r.phone.toLowerCase().includes(q)) ||
        (r.reason && r.reason.toLowerCase().includes(q)) ||
        (r.blacklistedBy && r.blacklistedBy.toLowerCase().includes(q)) ||
        (r.previousSeat && r.previousSeat.toLowerCase().includes(q)),
      );
    });
  }, [records, search, statusFilter]);

  const effectivePage = Math.min(urlTablePage0, Math.max(0, Math.ceil(filteredRecords.length / 25) - 1));
  const paginatedMobileRecords = useMemo(
    () => filteredRecords.slice(effectivePage * 25, (effectivePage + 1) * 25),
    [filteredRecords, effectivePage],
  );

  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-card space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-60 max-w-md">
          <Search size={16} className="absolute start-3 top-1/2 -translate-y-1/2 text-primary-text" aria-hidden="true" />
          <input id="adm-members-blacklist-records-table-search" name="adm-members-blacklist-records-table-search"
            maxLength={100}
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setUrlTablePage0(0);
            }}
            placeholder={tl('SEARCH_PLACEHOLDER', 'Search blacklisted members by name, phone, reason...')}
            aria-label={tl('SEARCH_ARIA', 'Search blacklisted members')}
            className="min-h-11 w-full ps-9 pe-3 py-2 text-xs rounded-xl border border-border bg-input text-text-primary placeholder:text-text-secondary focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select id="adm-members-blacklist-records-table-status-filter" name="adm-members-blacklist-records-table-status-filter"
            aria-label={tl('FILTER_STATUS_ARIA', 'Filter blacklist status')}
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as 'all' | 'Blacklisted' | 'Pardoned' | 'Expired');
              setUrlTablePage0(0);
            }}
            className="min-h-11 rounded-xl border border-border bg-input px-3 py-1.5 text-xs font-semibold text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <option value="all">{tl('STATUS_ALL', 'All Statuses')}</option>
            <option value="Blacklisted">{t('STATUS_BLACKLISTED')}</option>
            <option value="Pardoned">{tl('STATUS_PARDONED', 'Pardoned')}</option>
            <option value="Expired">{tl('STATUS_EXPIRED', 'Expired')}</option>
          </select>
          <button
            type="button"
            onClick={() => exportBlacklistCsv(filteredRecords, 'blacklist-records.csv', true)}
            disabled={filteredRecords.length === 0}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-info bg-info-bg px-3 py-1.5 text-xs font-medium text-info-text hover:opacity-90 motion-safe:transition-opacity disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
            title={tl('EXPORT_CSV_TITLE', 'Export Blacklist to CSV')}
          >
            <Download size={14} strokeWidth={2} aria-hidden="true" />
            <span>{tl('CSV_SHORT', 'CSV')}</span>
          </button>
          <button
            type="button"
            onClick={() => exportBlacklistExcel(filteredRecords, 'blacklist-records.xls', true)}
            disabled={filteredRecords.length === 0}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-success bg-success-bg px-3 py-1.5 text-xs font-medium text-success-text hover:opacity-90 motion-safe:transition-opacity disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
            title={tl('EXPORT_EXCEL_TITLE', 'Export Blacklist to Excel (.xls)')}
          >
            <FileSpreadsheet size={14} strokeWidth={2} aria-hidden="true" />
            <span>{tl('EXPORT_EXCEL', 'Excel')}</span>
          </button>
          <button
            type="button"
            onClick={() => printBlacklistRosterHtml(filteredRecords)}
            disabled={filteredRecords.length === 0}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-border-focus bg-primary-subtle px-3 py-1.5 text-xs font-medium text-primary-text hover:opacity-90 motion-safe:transition-opacity disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
            title={tl('PRINT_ROSTER_TITLE', 'Print Blacklist Roster')}
          >
            <Printer size={14} strokeWidth={2} aria-hidden="true" />
            <span>{tl('PRINT_SHORT', 'Print')}</span>
          </button>
        </div>
      </div>

      <div className="grid gap-3 md:hidden" aria-label={t('TABLE_LABEL')}>
        {paginatedMobileRecords.map((r) => (
          <article
            key={`mobile-${r.id}`}
            onClick={() => onRowClicked?.(r)}
            className="rounded-xl border border-border bg-surface-highlight p-4 shadow-card space-y-2.5 cursor-pointer"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-bold text-text-primary">{displayValue(r.name)}</div>
                <div className="font-mono text-xs text-text-secondary">{maskPhone(r.phone)}</div>
              </div>
              <span className="inline-flex items-center rounded-full border border-border bg-card px-2.5 py-0.5 text-xs font-semibold text-text-primary">
                {displayValue(r.status)}
              </span>
            </div>
            <p className="text-xs text-text-secondary line-clamp-2">{displayValue(r.reason)}</p>
            <div className="flex items-center justify-between text-xs text-text-secondary pt-1 border-t border-border">
              <span>{displayValue(r.blacklistedOn)}</span>
              {onRowClicked ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRowClicked(r);
                  }}
                  className="inline-flex min-h-11 items-center rounded-lg border border-border-focus bg-primary-subtle px-3 text-xs font-semibold text-primary-text cursor-pointer"
                >
                  {t('OPEN_RECORD')}
                </button>
              ) : null}
            </div>
          </article>
        ))}
        {filteredRecords.length === 0 ? (
          <div className="rounded-xl border border-border bg-surface-highlight p-6 text-center text-xs text-text-secondary">
            {t('EMPTY_TITLE')}
          </div>
        ) : null}
        {filteredRecords.length > 25 ? (
          <div className="flex items-center justify-between gap-2 pt-2 text-xs text-text-secondary">
            <button
              type="button"
              disabled={effectivePage === 0}
              onClick={() => setUrlTablePage0(Math.max(0, effectivePage - 1))}
              className="inline-flex min-h-11 items-center rounded-xl border border-border bg-surface-highlight px-3 font-semibold text-text-primary disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              {tl('PAGINATION_PREV', 'Prev')}
            </button>
            <span className="tabular-nums">{tl('PAGINATION_PAGE', 'Page')} {effectivePage + 1} / {Math.ceil(filteredRecords.length / 25)}</span>
            <button
              type="button"
              disabled={(effectivePage + 1) * 25 >= filteredRecords.length}
              onClick={() => setUrlTablePage0(effectivePage + 1)}
              className="inline-flex min-h-11 items-center rounded-xl border border-border bg-surface-highlight px-3 font-semibold text-text-primary disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              {tl('PAGINATION_NEXT', 'Next')}
            </button>
          </div>
        ) : null}
      </div>

      <div className="hidden md:block overflow-hidden rounded-xl border border-border bg-surface-highlight">
        <DataGrid
          rowData={filteredRecords}
          columnDefs={columns}
          pagination
          pageSize={25}
          rowHeight={56}
          onRowClicked={onRowClicked}
          tableLabel={t('TABLE_LABEL')}
          mobileOpenLabel={t('OPEN_RECORD')}
          page={effectivePage}
          onPageChange={setUrlTablePage0}
        />
      </div>
    </div>
  );
}

export type { AdminBlacklistRecordsTableProps };
