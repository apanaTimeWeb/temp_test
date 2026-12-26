'use client';

import { resolveAdminMembersEnquiriesErrorMessage } from '@/app/frontend_admin/admin_members/members_enquiries/utils/resolveAdminMembersEnquiriesErrorMessage';
import AdminEnquiriesEnquiryKanbanCard from '@/app/frontend_admin/admin_members/members_enquiries/components/AdminEnquiriesEnquiryKanbanCard';
import AdminMembersEnquiriesBulkWhatsAppModal from '@/app/frontend_admin/admin_members/members_enquiries/components/AdminMembersEnquiriesBulkWhatsAppModal';
import AdminMembersEnquiriesDetailModal from '@/app/frontend_admin/admin_members/members_enquiries/components/AdminMembersEnquiriesDetailModal';
import {
  AdminMembersEnquiriesHeaderKpis,
  type AdminCrmTimeRange,
} from '@/app/frontend_admin/admin_members/members_enquiries/components/AdminMembersEnquiriesHeaderKpis';
import AdminMembersEnquiriesImportModal from '@/app/frontend_admin/admin_members/members_enquiries/components/AdminMembersEnquiriesImportModal';
import AdminEnquiriesTable from '@/app/frontend_admin/admin_members/members_enquiries/components/AdminMembersEnquiriesTable';
import { ADMIN_MEMBERS_ENQUIRIES_ROUTES } from '@/app/frontend_admin/admin_members/members_enquiries/config/admin_members_enquiries.url_config';
import {
  ADMIN_ENQUIRIES_ENQUIRY_DOT_CLASSES,
  ADMIN_ENQUIRIES_ENQUIRY_KANBAN_COLUMNS,
  ADMIN_ENQUIRIES_ENQUIRY_STATUS_FILTERS,
} from '@/app/frontend_admin/admin_members/members_enquiries/constants/admin_members_enquiries.constants';
import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
import useEnquiriesPage from '@/app/frontend_admin/admin_members/members_enquiries/hooks/useAdminMembersEnquiriesPage';
import type { Enquiry } from '@/app/frontend_admin/admin_members/members_enquiries/schemas/AdminMembersEnquiriesSchema';
import type { AdminEnquiriesEnquiryKanbanCardProps } from '@/app/frontend_admin/admin_members/members_enquiries/types/AdminMembersEnquiriesComponentTypes';
import {
  buildAdminEnquiriesCsv,
  downloadAdminEnquiriesExcel,
  printAdminEnquiriesRoster,
} from '@/app/frontend_admin/admin_members/members_enquiries/utils/AdminMembersEnquiriesTextUtils';
import AdminEmptyState from '@/app/frontend_admin/components/ui/admin-primitives/AdminPrimitiveEmptyState';
import { Download, FileSpreadsheet, LayoutGrid, List, Mail, MessageSquare, MoreHorizontal, PhoneCall, Plus, Printer, Search, Smartphone, Upload } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useState } from 'react';
import { toast } from '@/lib/toast';

export { AdminEnquiriesEnquiryKanbanCard };
export type { AdminEnquiriesEnquiryKanbanCardProps };

export default function AdminEnquiriesPageView() {
  const t = useTranslations('ADMIN_ENQUIRIES');
  const tOr = useCallback(
    (key: string, fallback: string, values?: Record<string, string | number>) =>
      typeof t.has === 'function' && t.has(key) ? t(key, values) : fallback,
    [t],
  );
  const model = useEnquiriesPage();
  const { selectedBranch } = useAdminBranch();
  const { router, view, setView, search, setSearch, statusFilter, setStatusFilter, branchScoped, filtered, importEnquiries, isLoading, isError, error, refetch } = model;
  const [timeRange, setTimeRange] = useState<AdminCrmTimeRange>('all');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [isBulkWhatsAppOpen, setIsBulkWhatsAppOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [selectedEnquiryModal, setSelectedEnquiryModal] = useState<Enquiry | null>(null);

  const handleImportLeads = async (newLeads: Enquiry[]) => {
    try {
      const saved = await importEnquiries(newLeads);
      toast.success(tOr('IMPORT_SUCCESS', `Successfully imported ${saved.length} enquiry leads.`, { count: saved.length }), { id: 'admin-enquiries-import-success' });
    } catch (err) {
      toast.error(resolveAdminMembersEnquiriesErrorMessage(err, (k) => tOr(k, 'Failed to import enquiry leads'), 'IMPORT_ERROR'), { id: 'admin-enquiries-import-error' });
    }
  };

  const statusLabel = (status: string) => {
    const keys: Record<string, string> = { New: 'STATUS_NEW', Visited: 'STATUS_VISITED', Interested: 'STATUS_INTERESTED', Converted: 'STATUS_CONVERTED', Lost: 'STATUS_LOST' };
    return t(keys[status] ?? 'STATUS');
  };

  const applyTimeRange = useCallback((list: readonly Enquiry[]) => {
    if (timeRange === 'all') return list;
    const parseLocalDay = (raw: string): Date | null => {
      const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(raw.trim());
      if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 0, 0, 0, 0);
      const fallback = new Date(raw);
      return Number.isNaN(fallback.getTime()) ? null : new Date(fallback.getFullYear(), fallback.getMonth(), fallback.getDate(), 0, 0, 0, 0);
    };
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const startBound = customStartDate ? parseLocalDay(customStartDate) : null;
    const endBound = customEndDate ? parseLocalDay(customEndDate) : null;
    if (endBound) endBound.setHours(23, 59, 59, 999);
    return list.filter((enq) => {
      if (!enq.addedDate) return false;
      const d = parseLocalDay(enq.addedDate);
      if (!d) return false;
      if (timeRange === 'today') {
        const end = new Date(today);
        end.setHours(23, 59, 59, 999);
        return d >= today && d <= end;
      }
      if (timeRange === 'this_week') {
        const ws = new Date(today);
        ws.setDate(today.getDate() - today.getDay());
        return d >= ws;
      }
      if (timeRange === 'this_month') {
        const ms = new Date(today.getFullYear(), today.getMonth(), 1);
        return d >= ms;
      }
      if (timeRange === 'custom') {
        let ok = true;
        if (startBound) ok = ok && d >= startBound;
        if (endBound) ok = ok && d <= endBound;
        return ok;
      }
      return true;
    });
  }, [timeRange, customStartDate, customEndDate]);
  const kpiTimeFiltered = useMemo(() => applyTimeRange(branchScoped), [applyTimeRange, branchScoped]);
  const timeFiltered = useMemo(() => applyTimeRange(filtered), [applyTimeRange, filtered]);

  const colTimeFiltered = (status: Enquiry['status']) => timeFiltered.filter((e) => e.status === status);

  const timeRangeLabel = useMemo(
    () => (timeRange === 'all' ? tOr('RANGE_ALL_TIME', 'All Time') : timeRange === 'today' ? tOr('RANGE_TODAY', 'Today') : timeRange === 'this_week' ? tOr('RANGE_THIS_WEEK', 'This Week') : timeRange === 'this_month' ? tOr('RANGE_THIS_MONTH', 'This Month') : tOr('RANGE_CUSTOM_LABEL', 'Custom Range')),
    [timeRange, tOr],
  );

  const downloadCsv = () => {
    const blob = new Blob([buildAdminEnquiriesCsv(timeFiltered)], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'admin-crm-enquiries.csv';
    anchor.hidden = true;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.success(t('EXPORT_SUCCESS', { count: timeFiltered.length }), { id: 'admin-enquiries-export-csv' });
  };

  const downloadExcel = () => {
    downloadAdminEnquiriesExcel(timeFiltered, 'admin-crm-enquiries.xls');
    toast.success(tOr('EXCEL_EXPORT_SUCCESS', `Exported ${timeFiltered.length} enquiries to Excel (.xls)`, { count: timeFiltered.length }), { id: 'admin-enquiries-export-excel' });
  };

  return (
    <div className="w-full space-y-6 text-text-primary pb-10">
      <div className="min-w-0 space-y-6 text-text-primary">
        <AdminMembersEnquiriesHeaderKpis
          timeFiltered={kpiTimeFiltered}
          timeRange={timeRange}
          onChangeTimeRange={setTimeRange}
          customStartDate={customStartDate}
          customEndDate={customEndDate}
          onChangeStartDate={setCustomStartDate}
          onChangeEndDate={setCustomEndDate}
          timeRangeLabel={timeRangeLabel}
        />

        <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-3 shadow-card sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="relative min-w-0 flex-1 sm:max-w-sm">
            <Search size={14} className="absolute start-3 top-1/2 -translate-y-1/2 text-primary-text pointer-events-none" strokeWidth={2} aria-hidden="true" />
            <input
              maxLength={100}
              type="text"
              aria-label={t('SEARCH_ARIA')}
              disabled={false}
              className="min-h-11 w-full rounded-xl border border-border bg-input px-3 py-2 ps-9 text-xs text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              placeholder={t('SEARCH_PLACEHOLDER')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            data-testid="admin_enquiries-AdminEnquiriesPageView-control-009"
            aria-label={t('FILTER_ARIA')}
            className="min-h-11 rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            {ADMIN_ENQUIRIES_ENQUIRY_STATUS_FILTERS.map((status) => (
              <option key={status} value={status}>{status === 'All' ? t('ALL_STATUSES') : statusLabel(status)}</option>
            ))}
          </select>
          <div className="inline-flex items-center gap-1 rounded-xl border border-border bg-surface-highlight p-1 self-start sm:self-auto">
            <button
              type="button"
              data-testid="admin_enquiries-AdminEnquiriesPageView-control-001"
              className={`inline-flex h-11 w-11 items-center justify-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors ${view === 'kanban' ? 'bg-primary text-on-primary shadow-card' : 'text-primary-text hover:bg-surface-hover'}`}
              onClick={() => setView('kanban')}
              title={t('KANBAN_TITLE')}
              aria-label={t('KANBAN_SWITCH')}
              aria-pressed={view === 'kanban'}
            >
              <LayoutGrid size={16} strokeWidth={2} aria-hidden="true" />
            </button>
            <button
              type="button"
              data-testid="admin_enquiries-AdminEnquiriesPageView-control-002"
              className={`inline-flex h-11 w-11 items-center justify-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors ${view === 'table' ? 'bg-primary text-on-primary shadow-card' : 'text-primary-text hover:bg-surface-hover'}`}
              onClick={() => setView('table')}
              title={t('TABLE_TITLE')}
              aria-label={t('TABLE_SWITCH')}
              aria-pressed={view === 'table'}
            >
              <List size={16} strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={ADMIN_MEMBERS_ENQUIRIES_ROUTES.ADD}
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-on-primary shadow-card hover:bg-primary-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <Plus size={14} strokeWidth={2.2} aria-hidden="true" /> {t('ADD_ENQUIRY')}
            </Link>
            <button data-testid="admin_enquiries-AdminEnquiriesPageView-control-003" className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-warning bg-warning-bg px-3.5 py-2 text-xs font-medium text-warning-text hover:opacity-90 motion-safe:transition-opacity" type="button" onClick={() => setIsImportModalOpen(true)} title={t('IMPORT_TITLE')}>
              <Upload size={14} strokeWidth={2} aria-hidden="true" /> {t('IMPORT')}
            </button>
            <button data-testid="admin_enquiries-AdminEnquiriesPageView-control-004" className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-info bg-info-bg px-3.5 py-2 text-xs font-medium text-info-text hover:opacity-90 motion-safe:transition-opacity disabled:cursor-not-allowed disabled:opacity-40" type="button" disabled={timeFiltered.length === 0} title={t('EXPORT_DEMO_TITLE')} onClick={downloadCsv}>
              <Download size={14} strokeWidth={2} aria-hidden="true" /> {t('CSV')}
            </button>
            <button className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-success bg-success-bg px-3.5 py-2 text-xs font-medium text-success-text hover:opacity-90 motion-safe:transition-opacity disabled:cursor-not-allowed disabled:opacity-40" type="button" disabled={timeFiltered.length === 0} title={tOr('EXCEL_EXPORT_TITLE', 'Export Excel spreadsheet (.xls)')} onClick={downloadExcel}>
              <FileSpreadsheet size={14} strokeWidth={2} aria-hidden="true" /> {tOr('EXCEL_LABEL', 'Excel')}
            </button>
            <button data-testid="admin_enquiries-AdminEnquiriesPageView-control-005" className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-border-focus bg-primary-subtle px-3.5 py-2 text-xs font-medium text-primary-text hover:opacity-90 motion-safe:transition-opacity disabled:cursor-not-allowed disabled:opacity-40" type="button" disabled={timeFiltered.length === 0} onClick={() => printAdminEnquiriesRoster(timeFiltered)}>
              <Printer size={14} strokeWidth={2} aria-hidden="true" /> {t('PRINT')}
            </button>
            <button data-testid="admin_enquiries-AdminEnquiriesPageView-control-006" className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-success bg-success-bg px-3.5 py-2 text-xs font-semibold text-success-text hover:opacity-90 motion-safe:transition-opacity disabled:cursor-not-allowed disabled:opacity-40" type="button" disabled={timeFiltered.length === 0} title={t('WHATSAPP_TITLE')} onClick={() => setIsBulkWhatsAppOpen(true)}>
              <MessageSquare size={14} strokeWidth={2} aria-hidden="true" />
              <span>{tOr('BULK_WHATSAPP_BTN', `Bulk WhatsApp (${timeFiltered.length})`, { count: timeFiltered.length })}</span>
            </button>
          </div>
        </div>

        {isError && (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-danger bg-danger-bg p-4 text-sm text-danger-text">
            <span>{resolveAdminMembersEnquiriesErrorMessage(error, (k) => t(k), 'LOAD_FAILED')}</span>
            <button type="button" onClick={() => void refetch()} className="inline-flex min-h-11 items-center justify-center rounded-xl border border-danger bg-card px-4 py-2 text-xs font-semibold text-danger-text hover:bg-surface-hover">
              {tOr('RETRY', 'Retry')}
            </button>
          </div>
        )}

        {isLoading && timeFiltered.length === 0 && (
          <div role="status" className="rounded-2xl border border-border bg-card p-6 text-center text-sm text-text-secondary">
            {t('VIEW_LOADING')}
          </div>
        )}

        {view === 'kanban' && (
          timeFiltered.length === 0 ? (
            <div data-testid="admin_enquiries-AdminEnquiriesPageView-state-010" className="mt-12"><AdminEmptyState showIcon={false} title={t('NO_ENQUIRIES')} description={t('NO_MATCHING_ENQUIRIES')} /></div>
          ) : (
            <div className="grid min-w-0 grid-cols-[repeat(5,minmax(15rem,84vw))] gap-4 overflow-x-auto pb-2 md:grid-cols-[repeat(5,minmax(15rem,1fr))]">
              {ADMIN_ENQUIRIES_ENQUIRY_KANBAN_COLUMNS.map((col) => {
                const cards = colTimeFiltered(col.id);
                return (
                  <div key={col.id} className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card">
                    <div className="flex items-center justify-between gap-2 border-b border-border bg-surface-highlight p-3">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className={`h-2 w-2 shrink-0 rounded-full ${ADMIN_ENQUIRIES_ENQUIRY_DOT_CLASSES[col.id]}`} />
                        <span className="truncate text-xs font-bold text-text-primary uppercase tracking-wider">{statusLabel(col.label)}</span>
                        <span className="inline-flex min-h-5 min-w-5 items-center justify-center rounded-full bg-card px-2 text-xs font-bold text-text-secondary border border-border">{cards.length}</span>
                      </div>
                      <button type="button" data-testid="admin_enquiries-AdminEnquiriesPageView-control-013" className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-border bg-card text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-40" title={t('COLUMN_ACTIONS_UNAVAILABLE')} aria-label={t('COLUMN_OPTIONS')} disabled>
                        <MoreHorizontal size={16} strokeWidth={2} aria-hidden="true" />
                      </button>
                    </div>
                    <div className="flex min-h-40 flex-col gap-3 p-3">
                      {cards.length === 0 ? (
                        <div data-testid="admin_enquiries-AdminEnquiriesPageView-state-014" className="rounded-xl border border-dashed border-border p-4 text-center">
                          <PhoneCall size={18} strokeWidth={2} className="mx-auto text-text-disabled mb-2" aria-hidden="true" />
                          <p data-testid="admin_enquiries-AdminEnquiriesPageView-state-015" className="text-xs font-medium text-text-primary">{t('NO_STATUS_LEADS', { status: statusLabel(col.label) })}</p>
                          <p data-testid="admin_enquiries-AdminEnquiriesPageView-state-016" className="mt-1 text-xs text-text-secondary">{t('LEADS_MOVE_HINT', { status: statusLabel(col.label) })}</p>
                        </div>
                      ) : (
                        cards.map((enq) => <AdminEnquiriesEnquiryKanbanCard key={enq.id} enq={enq} colClass={col.cardClass} onClick={() => setSelectedEnquiryModal(enq)} />)
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )
        )}

        {view === 'table' && (
          <AdminEnquiriesTable enquiries={timeFiltered} onSelectEnquiry={setSelectedEnquiryModal} />
        )}
      </div>

      <AdminMembersEnquiriesDetailModal
        isOpen={Boolean(selectedEnquiryModal)}
        onClose={() => setSelectedEnquiryModal(null)}
        enquiry={selectedEnquiryModal}
        onNavigateFullPage={(id) => { setSelectedEnquiryModal(null); router.push(ADMIN_MEMBERS_ENQUIRIES_ROUTES.DETAIL(id)); }}
      />
      <AdminMembersEnquiriesBulkWhatsAppModal isOpen={isBulkWhatsAppOpen} onClose={() => setIsBulkWhatsAppOpen(false)} enquiries={timeFiltered} />
      <AdminMembersEnquiriesImportModal isOpen={isImportModalOpen} onClose={() => setIsImportModalOpen(false)} onImport={handleImportLeads} defaultBranch={selectedBranch?.name || ''} />
    </div>
  );
}
