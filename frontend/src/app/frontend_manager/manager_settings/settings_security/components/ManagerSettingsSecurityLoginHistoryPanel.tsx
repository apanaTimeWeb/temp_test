'use client';

import type { ManagerLoginHistoryEntry } from '@/app/frontend_manager/manager_settings/settings_security/types/ManagerSettingsSecurityTypes';
import { formatSecurityLocalIsoDate } from '@/app/frontend_manager/manager_settings/settings_security/utils/ManagerSettingsSecurityFormatting';
import { AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight, Globe, History, Laptop, MapPin, XCircle } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';

interface ManagerSettingsSecurityLoginHistoryPanelProps {
  history: ManagerLoginHistoryEntry[];
  serverTotal?: number;
  serverPage?: number;
  serverLimit?: number;
  onServerPageChange?: (page: number) => void;
}

function toLocalIsoDate(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const dt = new Date(trimmed);
  return Number.isNaN(dt.getTime()) ? null : formatSecurityLocalIsoDate(dt);
}

export function ManagerSettingsSecurityLoginHistoryPanel({
  history,
  serverTotal,
  serverPage = 1,
  serverLimit = 50,
  onServerPageChange,
}: ManagerSettingsSecurityLoginHistoryPanelProps) {
  const tUi = useTranslations('manager.manager_settings_security.ui');
  const [filter, setFilter] = useState<'all' | 'success' | 'failed'>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const todayIst = formatSecurityLocalIsoDate();

  const filteredHistory = useMemo(() => history.filter((item) => {
    if (filter !== 'all' && item.status !== filter) return false;
    if (dateFrom || dateTo) {
      const d = toLocalIsoDate(item.timestamp);
      if (!d) return false;
      if (dateFrom && d < dateFrom) return false;
      if (dateTo && d > dateTo) return false;
    }
    return true;
  }), [history, filter, dateFrom, dateTo]);
  const totalPages = Math.max(1, Math.ceil(filteredHistory.length / pageSize));
  const effectivePage = Math.min(Math.max(0, page), totalPages - 1);
  const startItem = filteredHistory.length === 0 ? 0 : effectivePage * pageSize + 1;
  const endItem = Math.min((effectivePage + 1) * pageSize, filteredHistory.length);
  const paginatedHistory = useMemo(() => filteredHistory.slice(effectivePage * pageSize, (effectivePage + 1) * pageSize), [filteredHistory, effectivePage, pageSize]);

  const counts = useMemo(() => ({
    all: history.length,
    success: history.filter((h) => h.status === 'success').length,
    failed: history.filter((h) => h.status === 'failed').length,
  }), [history]);

  const totalServerPages = serverTotal ? Math.max(1, Math.ceil(serverTotal / serverLimit)) : 1;

  return (
    <div data-testid="manager_settings_security-history-panel" className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-3">
        <div>
          <h2 className="text-sm sm:text-base font-bold text-text-primary flex items-center gap-2">
            <History size={18} className="text-warning" />
            <span>{tUi('history_heading')}</span>
          </h2>
          <p className="text-xs text-text-secondary mt-0.5">{tUi('history_subheading')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-border bg-surface-highlight p-1 self-start sm:self-auto">
          <button type="button" onClick={() => { setFilter('all'); setPage(0); }} className={`min-h-11 rounded-md px-2.5 py-1 text-xs font-semibold cursor-pointer ${filter === 'all' ? 'bg-warning-bg text-warning-text border border-warning' : 'text-text-secondary hover:text-text-primary'}`}>
            {tUi('filter_all')} ({counts.all})
          </button>
          <button type="button" onClick={() => { setFilter('success'); setPage(0); }} className={`min-h-11 rounded-md px-2.5 py-1 text-xs font-semibold cursor-pointer ${filter === 'success' ? 'bg-success-bg text-success-text border border-success' : 'text-text-secondary hover:text-text-primary'}`}>
            {tUi('filter_success')} ({counts.success})
          </button>
          <button type="button" onClick={() => { setFilter('failed'); setPage(0); }} className={`min-h-11 rounded-md px-2.5 py-1 text-xs font-semibold cursor-pointer ${filter === 'failed' ? 'bg-danger-bg text-danger-text border border-danger' : 'text-text-secondary hover:text-text-primary'}`}>
            {tUi('filter_failed')} ({counts.failed})
          </button>
        </div>
      </div>

      {history.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-1.5 text-xs text-text-secondary">
            <span>From</span>
            <input id="man-settings-security-login-history-panel-date-from" name="man-settings-security-login-history-panel-date-from" type="date" max={dateTo || todayIst} data-testid="manager_settings_security-history-date-from" aria-label="Filter login history date from" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setPage(0); }} className="min-h-11 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-mono text-text-primary focus:border-primary focus:outline-none" />
          </label>
          <label className="inline-flex items-center gap-1.5 text-xs text-text-secondary">
            <span>To</span>
            <input id="man-settings-security-login-history-panel-date-to" name="man-settings-security-login-history-panel-date-to" type="date" min={dateFrom || undefined} max={todayIst} data-testid="manager_settings_security-history-date-to" aria-label="Filter login history date to" value={dateTo} onChange={(e) => { setDateTo(e.target.value); setPage(0); }} className="min-h-11 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-mono text-text-primary focus:border-primary focus:outline-none" />
          </label>
          {(dateFrom || dateTo) && (
            <button type="button" data-testid="manager_settings_security-history-clear-dates" onClick={() => { setDateFrom(''); setDateTo(''); setPage(0); }} className="min-h-11 rounded-lg border border-border bg-surface-highlight px-2.5 py-1.5 text-xs font-semibold text-text-secondary hover:text-text-primary cursor-pointer">
              Clear Dates
            </button>
          )}
        </div>
      )}

      {filteredHistory.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-6 text-center">
          <p className="text-xs text-text-secondary">{tUi('no_history_records')}</p>
        </div>
      ) : (
        <>
          <div className="mgr-sec-panel-surface hidden md:block overflow-hidden rounded-xl border">
            <div className="w-full overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border bg-surface-highlight text-xs font-semibold text-text-secondary whitespace-nowrap">
                  <tr>
                    <th className="px-4 py-2.5">{tUi('col_timestamp')}</th>
                    <th className="px-4 py-2.5">{tUi('col_status')}</th>
                    <th className="px-4 py-2.5">{tUi('col_device_browser')}</th>
                    <th className="px-4 py-2.5">{tUi('col_ip_location')}</th>
                    <th className="px-4 py-2.5">{tUi('col_details')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {paginatedHistory.map((item) => (
                    <tr key={item.id} className="hover:bg-surface-hover">
                      <td className="whitespace-nowrap px-4 py-3 font-medium text-text-primary">{item.timestamp}</td>
                      <td className="whitespace-nowrap px-4 py-3">
                        {item.status === 'success' ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-success bg-success-bg px-2 py-0.5 text-xs font-bold text-success-text"><CheckCircle2 size={10} /> {tUi('status_success')}</span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full border border-danger bg-danger-bg px-2 py-0.5 text-xs font-bold text-danger-text"><XCircle size={10} /> {tUi('status_failed')}</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-text-primary"><div className="flex items-center gap-1.5"><Laptop size={13} className="text-text-secondary" /><span>{item.device}</span><span className="text-text-secondary">({item.browser})</span></div></td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-text-secondary"><div className="flex items-center gap-2"><Globe size={11} /><span>{item.ip}</span><MapPin size={11} /><span>{item.location}</span></div></td>
                      <td className="px-4 py-3 text-xs">{item.failureReason ? <span className="inline-flex items-center gap-1 text-danger font-medium"><AlertTriangle size={12} className="shrink-0" />{item.failureReason}</span> : <span className="text-text-secondary">{tUi('authorized_login_detail')}</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="md:hidden space-y-2">
            {paginatedHistory.map((item) => (
              <div key={item.id} className="mgr-sec-panel-surface rounded-xl border p-3 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-text-primary">{item.timestamp}</span>
                  {item.status === 'success' ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-success-bg border border-success px-2 py-0.5 text-xs font-bold text-success-text"><CheckCircle2 size={10} /> {tUi('status_success')}</span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-danger-bg border border-danger px-2 py-0.5 text-xs font-bold text-danger-text"><XCircle size={10} /> {tUi('status_failed')}</span>
                  )}
                </div>
                <div className="text-text-primary flex items-center gap-1.5"><Laptop size={12} className="text-text-secondary" /><span>{item.device}</span><span className="text-text-secondary">({item.browser})</span></div>
                <div className="flex flex-wrap items-center gap-3 text-xs text-text-secondary pt-1 border-t border-border"><span className="font-mono">{item.ip}</span><span>•</span><span>{item.location}</span></div>
                {item.failureReason && <p className="text-xs text-danger font-medium flex items-center gap-1"><AlertTriangle size={11} />{item.failureReason}</p>}
              </div>
            ))}
          </div>

          <div className="mgr-sec-panel-surface flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 rounded-xl border text-xs text-text-secondary">
            <div className="flex items-center gap-3">
              <span>{startItem}–{endItem} / {filteredHistory.length}</span>
              <select id="mgr-sec-history-size" name="historyPageSize" aria-label={tUi('rows_label')} value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setPage(0); }} className="min-h-11 rounded-lg border border-border bg-surface px-2 py-1 text-xs text-text-primary cursor-pointer">
                {[5, 10, 20, 50].map((size) => <option key={size} value={size}>{size}</option>)}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" className="min-h-11 inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-warning bg-warning-bg text-warning-text disabled:opacity-30 text-xs font-semibold cursor-pointer" disabled={effectivePage <= 0} onClick={() => setPage((p) => Math.max(0, p - 1))}><ChevronLeft size={14} /></button>
              <span className="text-xs text-text-secondary px-1 font-mono">{effectivePage + 1} / {totalPages}</span>
              <button type="button" className="min-h-11 inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-warning bg-warning-bg text-warning-text disabled:opacity-30 text-xs font-semibold cursor-pointer" disabled={effectivePage >= totalPages - 1} onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}><ChevronRight size={14} /></button>
            </div>
          </div>

          {onServerPageChange && totalServerPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card px-4 py-2 text-xs text-text-secondary">
              <span>{tUi('server_batch_info', { page: serverPage, totalPages: totalServerPages, total: serverTotal ?? history.length })}</span>
              <div className="flex items-center gap-2">
                <button type="button" disabled={serverPage <= 1} onClick={() => { onServerPageChange(Math.max(1, serverPage - 1)); setPage(0); }} className="min-h-11 rounded-lg border border-border bg-surface px-3 font-semibold text-text-primary disabled:opacity-50 cursor-pointer">{tUi('previous_batch')}</button>
                <button type="button" disabled={serverPage >= totalServerPages} onClick={() => { onServerPageChange(serverPage + 1); setPage(0); }} className="min-h-11 rounded-lg border border-border bg-surface px-3 font-semibold text-text-primary disabled:opacity-50 cursor-pointer">{tUi('next_batch')}</button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
