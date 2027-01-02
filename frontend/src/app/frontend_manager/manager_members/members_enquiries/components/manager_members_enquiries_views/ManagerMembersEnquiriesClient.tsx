'use client';

import { Loader2, RefreshCw, Search } from 'lucide-react';
import { ManagerMembersEnquiriesHeaderBanner } from '@/app/frontend_manager/manager_members/members_enquiries/components/manager_members_enquiries_sections/ManagerMembersEnquiriesHeaderBanner';
import { ManagerMembersEnquiriesTable } from '@/app/frontend_manager/manager_members/members_enquiries/components/manager_members_enquiries_table_parts/ManagerMembersEnquiriesTable';
import { ManagerMembersEnquiriesBulkToolbar } from '@/app/frontend_manager/manager_members/members_enquiries/components/manager_members_enquiries_widgets/ManagerMembersEnquiriesBulkToolbar';
import { ManagerMembersEnquiriesBulkWhatsAppModal } from '@/app/frontend_manager/manager_members/members_enquiries/components/manager_members_enquiries_widgets/ManagerMembersEnquiriesBulkWhatsAppModal';
import { ManagerMembersEnquiriesKanban } from '@/app/frontend_manager/manager_members/members_enquiries/components/manager_members_enquiries_widgets/ManagerMembersEnquiriesKanban';
import { ManagerMembersEnquiriesKpis } from '@/app/frontend_manager/manager_members/members_enquiries/components/manager_members_enquiries_widgets/ManagerMembersEnquiriesKpis';
import { ManagerMembersEnquiriesTimeHorizonBar } from '@/app/frontend_manager/manager_members/members_enquiries/components/manager_members_enquiries_widgets/ManagerMembersEnquiriesTimeHorizonBar';
import { ManagerMembersEnquiriesToolbar } from '@/app/frontend_manager/manager_members/members_enquiries/components/manager_members_enquiries_widgets/ManagerMembersEnquiriesToolbar';
import { MANAGER_MEMBERS_ENQUIRIES_ROUTES } from '@/app/frontend_manager/manager_members/members_enquiries/config/manager_members_enquiries.url_config';
import { useManagerMembersEnquiriesConfirm } from '@/app/frontend_manager/manager_members/members_enquiries/hooks/useManagerMembersEnquiriesConfirm';
import { useManagerMembersEnquiriesBranchProfile } from '@/app/frontend_manager/manager_members/members_enquiries/hooks/useManagerMembersEnquiriesDetailAndAdd';
import {
useManagerMembersEnquiries,
type ManagerCrmTimeHorizon,
} from '@/app/frontend_manager/manager_members/members_enquiries/hooks/useManagerMembersEnquiriesEnquiries';
import { formatEnquiriesIstIsoDate, resolveSafeEnquiriesErrorMessage } from '@/app/frontend_manager/manager_members/members_enquiries/utils/ManagerMembersEnquiriesFormatting';
import { cleanManagerEnquiriesWhatsAppPhone, getManagerEnquiriesDemoPassMessage, getManagerEnquiriesDemoPassWhatsAppUrl } from '@/app/frontend_manager/manager_members/members_enquiries/utils/ManagerMembersEnquiriesUtilities';
import { getCurrentUser } from '@/lib/auth';
import { recordManualWhatsappDispatch } from '@/lib/whatsapp-log';
import { useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { toast } from '@/lib/toast';

// RESPONSIBILITY: Main Client view for CRM Enquiries with Executive Pipeline Analytics, Horizon Filtering and Bulk WhatsApp Dispatch.

export function ManagerMembersEnquiriesClient() {
  const tManagerUi = useTranslations('manager.manager_enquiries.ui');
  const tErrors = useTranslations('manager.manager_enquiries.errors');
  const router = useRouter();
  const tenantScope = useMemo(() => {
    const user = getCurrentUser('manager');
    return { tenantId: user?.tenantId ?? null, branchId: user?.branchId ?? null, userId: user?.id ?? null };
  }, []);

  const { confirm, dialog: confirmDialog } = useManagerMembersEnquiriesConfirm();
  const {
    error,
    isError,
    isPending,
    isFetching,
    refetch,
    filtered,
    page,
    limit,
    setPage,
    setLimit,
    total,
    view,
    setView,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    timeHorizon,
    setTimeHorizon,
    customStartDate,
    setCustomStartDate,
    customEndDate,
    setCustomEndDate,
    stats,
    getCardsByStatus,
    selectedIds,
    selectedEnquiries,
    bulkWhatsAppModalOpen,
    setBulkWhatsAppModalOpen,
    toggleSelectOne,
    toggleSelectAll,
    selectByStatus,
    selectAllFiltered,
    clearSelection,
    deleteSelected,
    markEnquiryAsLost,
  } = useManagerMembersEnquiries(tenantScope);
  const branchProfile = useManagerMembersEnquiriesBranchProfile(tenantScope).data ?? null;

  const statusLabels = {
    New: tManagerUi('new'),
    Visited: tManagerUi('visited'),
    Interested: tManagerUi('interested'),
    Converted: tManagerUi('converted'),
    Lost: tManagerUi('lost'),
  };

  const horizonLabel = useMemo(() => {
    switch (timeHorizon) {
      case 'all': return 'All Time';
      case 'today': return 'Today';
      case 'this_week': return 'This Week';
      case 'this_month': return 'This Month';
      case 'custom':
        return customStartDate && customEndDate
          ? `${customStartDate} to ${customEndDate}`
          : 'Custom Range';
      default: return 'All Time';
    }
  }, [timeHorizon, customStartDate, customEndDate]);

  const escapeCsv = (v: unknown) => {
    const s = String(v ?? '');
    const safe = /^[\t\r\n\u0000-\u0020\uFEFF]*[=+\-@]/.test(s) ? `'${s}` : s;
    return `"${safe.replaceAll('"', '""')}"`;
  };

  const handleExportCsv = () => {
    const headers = ['Name', 'Phone', 'Shift', 'Status', 'Handled By', 'Date'].map(escapeCsv).join(',');
    const rows = filtered
      .map((e) => [e.name, e.phone, e.shift, e.status, e.handledBy || '', e.addedDate || ''].map(escapeCsv).join(','))
      .join('\r\n');
    const blob = new Blob([`\uFEFF${headers}\r\n${rows}`], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = Object.assign(document.createElement('a'), {
      href: url,
      download: `manager_enquiries_${horizonLabel.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_${formatEnquiriesIstIsoDate()}.csv`,
      hidden: true,
    });
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const timeHorizonOptions: Array<{ id: ManagerCrmTimeHorizon; label: string }> = [
    { id: 'all', label: 'All Time' },
    { id: 'today', label: 'Today' },
    { id: 'this_week', label: 'This Week' },
    { id: 'this_month', label: 'This Month' },
    { id: 'custom', label: 'Custom Range' },
  ];

  if (isError) {
    return (
      <section className="crm-page p-6 sm:p-8" role="alert" aria-live="assertive">
        <div className="rounded-2xl border border-border bg-danger-bg p-8 text-center max-w-xl mx-auto shadow-sm">
          <p className="text-danger-text font-semibold text-base mb-1">{tManagerUi('unable_to_load_the_enquiry_pipeline')}</p>
          <p className="text-text-secondary text-sm mb-6">{error ? resolveSafeEnquiriesErrorMessage(error, tErrors, 'LOAD_FAILED') : tManagerUi('check_your_connection_and_try_again')}</p>
          <button
            type="button"
            className="mgr-btn-primary inline-flex min-h-11 items-center gap-2"
            onClick={() => { void refetch(); }}
            disabled={isFetching}
          >
            {isFetching ? <Loader2 size={15} className="motion-safe:animate-spin" aria-hidden="true" /> : <RefreshCw size={15} aria-hidden="true" />}
            {isFetching ? tManagerUi('retrying') : tManagerUi('try_again')}
          </button>
        </div>
      </section>
    );
  }

  const hasActiveFilters = Boolean(search || statusFilter !== 'All' || timeHorizon !== 'all');

  return (
    <div className="crm-page w-full max-w-full min-w-0 space-y-5 overflow-x-clip">
      {/* ── Executive Header Banner ── */}
      <ManagerMembersEnquiriesHeaderBanner
        filteredCount={filtered.length}
        horizonLabel={horizonLabel}
        isFetching={isFetching}
        onRefresh={() => { void refetch(); }}
        view={view}
        onViewChange={setView}
        onAddEnquiry={() => router.push(MANAGER_MEMBERS_ENQUIRIES_ROUTES.ADD)}
      />

      {/* ── Main Global Time Horizon Filter Bar ── */}
      <ManagerMembersEnquiriesTimeHorizonBar
        timeHorizon={timeHorizon}
        setTimeHorizon={setTimeHorizon}
        timeHorizonOptions={timeHorizonOptions}
        customStartDate={customStartDate}
        setCustomStartDate={setCustomStartDate}
        customEndDate={customEndDate}
        setCustomEndDate={setCustomEndDate}
      />

      {/* ── Executive CRM Funnel KPI Cards Grid ── */}
      <ManagerMembersEnquiriesKpis stats={stats} horizonLabel={horizonLabel} isLoadedPageOnly={total > filtered.length} />

      {/* ── Toolbar: Search, Status Filter & CSV Export ── */}
      <ManagerMembersEnquiriesToolbar
        search={search}
        setSearch={setSearch}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        statusLabels={statusLabels}
        filteredCount={filtered.length}
        horizonLabel={horizonLabel}
        hasActiveFilters={hasActiveFilters}
        onResetFilters={() => {
          setSearch('');
          setStatusFilter('All');
          setTimeHorizon('all');
          setCustomStartDate('');
          setCustomEndDate('');
          clearSelection();
        }}
        onExportCsv={handleExportCsv}
        onOpenBulkWhatsApp={() => setBulkWhatsAppModalOpen(true)}
      />

      {/* ── Bulk Lead Actions Toolbar ── */}
      <ManagerMembersEnquiriesBulkToolbar
        selectedCount={selectedIds.length}
        totalFilteredCount={filtered.length}
        onSelectAllFiltered={selectAllFiltered}
        onSelectByStatus={selectByStatus}
        onClearSelection={clearSelection}
        onOpenBulkWhatsApp={() => setBulkWhatsAppModalOpen(true)}
        onBulkDelete={() => {
          void confirm(
            `Delete ${selectedIds.length} selected enquiry record(s)? Converted enquiries cannot be deleted.`,
            tManagerUi('cancel'),
            'Delete',
          ).then((ok) => {
            if (ok) deleteSelected();
          });
        }}
        visitedCount={filtered.filter((e) => e.status === 'Visited').length}
        newCount={filtered.filter((e) => e.status === 'New').length}
        interestedCount={filtered.filter((e) => e.status === 'Interested').length}
      />

      {/* ── Views: Kanban Board or Table ── */}
      {filtered.length === 0 && !isPending ? (
        <div className="flex flex-col items-center justify-center p-16 text-center bg-card rounded-2xl border border-border space-y-3">
          <div className="w-12 h-12 rounded-full bg-primary-subtle text-primary-text flex items-center justify-center">
            <Search size={22} aria-hidden="true" />
          </div>
          <p className="text-base font-bold text-text-primary">
            No enquiries found for {horizonLabel}
          </p>
          <p className="text-xs text-text-secondary max-w-sm">
            There are no leads matching your selected time horizon or filter criteria.
          </p>
          <button
            type="button"
            onClick={() => {
              setTimeHorizon('all');
              setSearch('');
              setStatusFilter('All');
              setCustomStartDate('');
              setCustomEndDate('');
              clearSelection();
            }}
            className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold hover:bg-primary-hover shadow-sm motion-safe:transition-all cursor-pointer"
          >
            View All Time Leads
          </button>
        </div>
      ) : isPending ? (
        <div className="flex items-center justify-center p-24 bg-card rounded-2xl border border-border" role="status" aria-busy="true">
          <Loader2 size={28} className="text-primary-text motion-safe:animate-spin" aria-hidden="true" />
        </div>
      ) : view === 'kanban' ? (
        <ManagerMembersEnquiriesKanban
          isEmpty={filtered.length === 0}
          getCardsByStatus={getCardsByStatus}
        />
      ) : (
        <ManagerMembersEnquiriesTable
          filtered={filtered}
          selectedIds={selectedIds}
          onToggleSelectOne={toggleSelectOne}
          onToggleSelectAll={toggleSelectAll}
          serverTotal={total}
          serverPage={page}
          serverPageSize={limit}
          onServerPageChange={setPage}
          onServerPageSizeChange={setLimit}
          onQuickWhatsApp={(enq) => {
            const url = getManagerEnquiriesDemoPassWhatsAppUrl(enq, branchProfile);
            const phone = cleanManagerEnquiriesWhatsAppPhone(enq.phone);
            if (!url || !phone) { toast.error(`Valid phone number missing for ${enq.name}.`, { id: `enquiry-wa-invalid-${enq.id}` }); return; }
            const w = window.open(url, '_blank', 'noopener,noreferrer');
            if (w) w.opener = null;
            recordManualWhatsappDispatch({ recipientPhone: phone, messageContent: getManagerEnquiriesDemoPassMessage(enq, branchProfile), messageType: 'enquiry_demo_pass', branchId: branchProfile?.branchId ?? tenantScope.branchId ?? undefined });
          }}
          onMarkLost={(id, reason, notes) => {
            void markEnquiryAsLost(id, reason, notes).then((ok) => {
              if (ok) toast.success('Enquiry marked as Lost', { id: 'enquiry-mark-lost' });
            });
          }}
        />
      )}

      {/* ── Bulk WhatsApp Queue Dialog Modal ── */}
      <ManagerMembersEnquiriesBulkWhatsAppModal
        isOpen={bulkWhatsAppModalOpen}
        onClose={() => setBulkWhatsAppModalOpen(false)}
        recipients={selectedEnquiries.length > 0 ? selectedEnquiries : filtered}
        onClearSelection={clearSelection}
        branchProfile={branchProfile}
      />
      {confirmDialog}
    </div>
  );
}
