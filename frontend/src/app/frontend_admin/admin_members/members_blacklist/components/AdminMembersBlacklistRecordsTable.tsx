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
  const t = useTranslations('ADMIN_BLACKLIST');

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return records;
    return records.filter(
      (r) =>
        (r.name && r.name.toLowerCase().includes(q)) ||
        (r.phone && r.phone.toLowerCase().includes(q)) ||
        (r.reason && r.reason.toLowerCase().includes(q)) ||
        (r.blacklistedBy && r.blacklistedBy.toLowerCase().includes(q)) ||
        (r.previousSeat && r.previousSeat.toLowerCase().includes(q)),
    );
  }, [records, search]);

  const effectivePage = Math.min(urlTablePage0, Math.max(0, Math.ceil(filteredRecords.length / 25) - 1));
  const paginatedMobileRecords = useMemo(
    () => filteredRecords.slice(effectivePage * 25, (effectivePage + 1) * 25),
    [filteredRecords, effectivePage],
  );

  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-card space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-60 max-w-md">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-primary-text" aria-hidden="true" />
          <input
            maxLength={100}
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setUrlTablePage0(0);
            }}
            placeholder="Search blacklisted members by name, phone, reason..."
            aria-label="Search blacklisted members"
            className="min-h-11 w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-border bg-input text-text-primary placeholder:text-text-secondary focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => exportBlacklistCsv(filteredRecords, 'smart-library-blacklist.csv', false)}
            disabled={filteredRecords.length === 0}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-info bg-info-bg px-3 py-1.5 text-xs font-medium text-info-text hover:opacity-90 motion-safe:transition-opacity disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
            title="Export Blacklist to CSV"
          >
            <Download size={14} strokeWidth={2} aria-hidden="true" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={() => exportBlacklistExcel(filteredRecords, 'smart-library-blacklist.xls', false)}
            disabled={filteredRecords.length === 0}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-success bg-success-bg px-3 py-1.5 text-xs font-medium text-success-text hover:opacity-90 motion-safe:transition-opacity disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
            title="Export Blacklist to Excel (.xls)"
          >
            <FileSpreadsheet size={14} strokeWidth={2} aria-hidden="true" />
            <span>Excel</span>
          </button>
          <button
            type="button"
            onClick={() => printBlacklistRosterHtml(filteredRecords)}
            disabled={filteredRecords.length === 0}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-border-focus bg-primary-subtle px-3 py-1.5 text-xs font-medium text-primary-text hover:opacity-90 motion-safe:transition-opacity disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
            title="Print Blacklist Roster"
          >
            <Printer size={14} strokeWidth={2} aria-hidden="true" />
            <span>Print</span>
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
