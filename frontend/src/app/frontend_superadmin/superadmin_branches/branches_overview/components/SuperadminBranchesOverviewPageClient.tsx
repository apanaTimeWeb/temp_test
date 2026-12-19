'use client';
// RESPONSIBILITY: Main orchestrator for Branch Management (Module 04) adhering to WEB_FRONTEND_ARCHITECTURE_AND_DEVELOPMENT_RULES_V1 (< 300 lines).
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { useSuperadminBranchesOverview } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/hooks/useSuperadminBranchesOverview';
import SuperadminBranchesOverviewHeader from '@/app/frontend_superadmin/superadmin_branches/branches_overview/components/SuperadminBranchesOverviewHeader';
import SuperadminBranchesOverviewKpiCards from '@/app/frontend_superadmin/superadmin_branches/branches_overview/components/SuperadminBranchesOverviewKpiCards';
import SuperadminBranchesOverviewFilterBar from '@/app/frontend_superadmin/superadmin_branches/branches_overview/components/SuperadminBranchesOverviewFilterBar';
import SuperadminBranchesOverviewListSkeleton from '@/app/frontend_superadmin/superadmin_branches/branches_overview/components/SuperadminBranchesOverviewListSkeleton';
import SuperadminBranchesOverviewSemanticTable from '@/app/frontend_superadmin/superadmin_branches/branches_overview/components/SuperadminBranchesOverviewSemanticTable';
import SuperadminBranchesOverviewActionButtons from '@/app/frontend_superadmin/superadmin_branches/branches_overview/components/SuperadminBranchesOverviewActionButtons';
import SuperadminBranchesOverviewCreateModal from '@/app/frontend_superadmin/superadmin_branches/branches_overview/components/SuperadminBranchesOverviewCreateModal';
import SuperadminBranchesOverviewCloseSafetyModal from '@/app/frontend_superadmin/superadmin_branches/branches_overview/components/SuperadminBranchesOverviewCloseSafetyModal';
import SuperadminBranchesOverviewTransferManagerModal from '@/app/frontend_superadmin/superadmin_branches/branches_overview/components/SuperadminBranchesOverviewTransferManagerModal';
import SuperadminBranchesOverviewDetailsModal from '@/app/frontend_superadmin/superadmin_branches/branches_overview/components/SuperadminBranchesOverviewDetailsModal';
import SuperadminBranchesOverviewEditModal from '@/app/frontend_superadmin/superadmin_branches/branches_overview/components/SuperadminBranchesOverviewEditModal';
import SuperadminBranchesOverviewActivityModal from '@/app/frontend_superadmin/superadmin_branches/branches_overview/components/SuperadminBranchesOverviewActivityModal';
import SuperadminBranchesOverviewReportsModal from '@/app/frontend_superadmin/superadmin_branches/branches_overview/components/SuperadminBranchesOverviewReportsModal';
import SuperadminBranchesOverviewSuspendModal from '@/app/frontend_superadmin/superadmin_branches/branches_overview/components/SuperadminBranchesOverviewSuspendModal';
import type { SuperadminBranchRecord } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/types/SuperadminBranchesOverviewTypes';
import { downloadSuperadminBranchesCsv } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/utils/superadmin_branches_overview_utils';
import { downloadSuperadminBranchesExcel } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/utils/superadmin_branches_overview_export_utils';
import { printSuperadminBranchesRoster } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/utils/superadmin_branches_overview_print_utils';
import SuperadminBranchesOverviewSectionBoundary from '@/app/frontend_superadmin/superadmin_branches/branches_overview/components/SuperadminBranchesOverviewSectionBoundary';

export default function SuperadminBranchesOverviewPageClient() {
  const searchParams = useSearchParams();
  const {
    branches, filteredBranches, auditLogs, isLoading, isFetching, isError, error,
    refetch, loadBranchAuditLogs, search, setSearch, selectedLibraryId, setSelectedLibraryId,
    statusFilter, setStatusFilter, availableLibraries, createBranch, updateBranch,
    activateBranch, suspendBranch, closeBranch, restoreBranch, transferManager,
  } = useSuperadminBranchesOverview();

  // Modals state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<SuperadminBranchRecord | null>(null);
  const [suspendTarget, setSuspendTarget] = useState<SuperadminBranchRecord | null>(null);
  const [safetyCloseTarget, setSafetyCloseTarget] = useState<SuperadminBranchRecord | null>(null);
  const [transferTarget, setTransferTarget] = useState<SuperadminBranchRecord | null>(null);
  const [detailsTarget, setDetailsTarget] = useState<SuperadminBranchRecord | null>(null);
  const [activityTarget, setActivityTarget] = useState<SuperadminBranchRecord | null>(null);
  const [reportsTarget, setReportsTarget] = useState<SuperadminBranchRecord | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => () => { if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current); }, []);

  useEffect(() => {
    if (searchParams?.get('action') === 'create') {
      setIsCreateOpen(true);
    }
  }, [searchParams]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 4000);
  }, []);

  const existingCodes = useMemo(() => branches.map((b) => b.code), [branches]);

  const handleExportCsv = () => { downloadSuperadminBranchesCsv(filteredBranches); showToast('Branch directory exported as UTF-8 CSV'); };
  const handleExportExcel = () => { downloadSuperadminBranchesExcel(filteredBranches); showToast('Branch directory exported as Excel (.xls)'); };
  const handlePrint = () => { printSuperadminBranchesRoster(filteredBranches); };

  const handleDuplicate = async (b: SuperadminBranchRecord) => {
    const suffix = globalThis.crypto?.randomUUID?.().replace(/-/g, '').slice(0, 4).toUpperCase() || Date.now().toString(36).slice(-4).toUpperCase();
    const newCode = `BR-CLONE-${suffix}`;
    const result = await createBranch({
      ...b,
      code: newCode,
      name: `${b.name} (Copy)`,
      openingDate: new Date().toISOString().split('T')[0],
      activeMembers: 0,
      outstandingBooks: 0,
      memberDues: 0,
      cashBalance: 0,
      allowedModules: { ...b.allowedModules },
    });
    if (result.success) {
      showToast(`Branch configuration duplicated as ${newCode}`);
    } else {
      showToast(result.error || 'Failed to duplicate branch');
    }
  };

  return (
    <div className="w-full max-w-full min-w-0 space-y-6 pb-12">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-5 right-5 z-30 rounded-xl border border-border bg-success-bg text-success-text px-4 py-3 shadow-card flex items-center gap-2 backdrop-blur-md motion-safe:animate-fade-in"
        >
          <span className="w-2 h-2 rounded-full bg-success motion-safe:animate-ping" />
          <span className="text-sm font-semibold">{toastMessage}</span>
        </div>
      )}

      {/* Hero Header */}
      <SuperadminBranchesOverviewHeader
        onCreateBranch={() => setIsCreateOpen(true)}
        onExportCsv={handleExportCsv}
        onExportExcel={handleExportExcel}
        onPrint={handlePrint}
        onRefresh={() => void refetch()}
        isRefreshing={isLoading || isFetching}
      />

      {isError && (
        <div className="p-4 rounded-2xl border border-border bg-danger-bg text-danger-text text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2" role="alert">
          <span>Failed to load branches: {error instanceof Error ? error.message : 'Server error'}</span>
          <button type="button" onClick={() => void refetch()} className="font-bold underline hover:no-underline cursor-pointer self-start sm:self-auto">
            Retry Query
          </button>
        </div>
      )}

      {isLoading ? (
        <SuperadminBranchesOverviewListSkeleton />
      ) : (
        <>
          {/* KPI Cards */}
          <SuperadminBranchesOverviewSectionBoundary sectionName="kpis">
            <SuperadminBranchesOverviewKpiCards branches={branches} />
          </SuperadminBranchesOverviewSectionBoundary>

          {/* Filter & Search Bar */}
          <SuperadminBranchesOverviewSectionBoundary sectionName="filters">
            <SuperadminBranchesOverviewFilterBar
            search={search}
            setSearch={setSearch}
            selectedLibraryId={selectedLibraryId}
            setSelectedLibraryId={setSelectedLibraryId}
            statusFilter={statusFilter}
            setStatusFilter={setStatusFilter}
            availableLibraries={availableLibraries}
            onReset={() => {
              setSearch('');
              setSelectedLibraryId('all');
              setStatusFilter('all');
            }}
            onExportCsv={handleExportCsv}
            onExportExcel={handleExportExcel}
            onPrint={handlePrint}
            filteredCount={filteredBranches.length}
            totalCount={branches.length}
          />
          </SuperadminBranchesOverviewSectionBoundary>

          {/* Paginated Accessible Table */}
          <SuperadminBranchesOverviewSectionBoundary sectionName="table">
          <SuperadminBranchesOverviewSemanticTable
            branches={filteredBranches}
            onView={(b) => setDetailsTarget(b)}
            onEdit={(b) => setEditTarget(b)}
            onActivate={(id) => {
              void activateBranch(id).then((r) => { if (r.success) showToast('Branch operational status updated to Active.'); });
            }}
            onSuspend={(b) => setSuspendTarget(b)}
            onCloseSafety={(b) => setSafetyCloseTarget(b)}
            onRestore={(id) => {
              void restoreBranch(id).then((r) => { if (r.success) showToast('Archived branch successfully restored to active status.'); });
            }}
            onTransferManager={(b) => setTransferTarget(b)}
            onViewActivity={(b) => {
              setActivityTarget(b);
              void loadBranchAuditLogs(b.id);
            }}
            onViewReports={(b) => setReportsTarget(b)}
            renderActionButtons={(branch) => (
              <SuperadminBranchesOverviewActionButtons
                branch={branch}
                onView={(b) => setDetailsTarget(b)}
                onEdit={(b) => setEditTarget(b)}
                onActivate={(id) => {
                  void activateBranch(id).then((r) => { if (r.success) showToast('Branch activated.'); });
                }}
                onSuspend={(b) => setSuspendTarget(b)}
                onCloseSafety={(b) => setSafetyCloseTarget(b)}
                onRestore={(id) => {
                  void restoreBranch(id).then((r) => { if (r.success) showToast('Branch restored.'); });
                }}
                onTransferManager={(b) => setTransferTarget(b)}
                onViewActivity={(b) => {
                  setActivityTarget(b);
                  void loadBranchAuditLogs(b.id);
                }}
                onViewReports={(b) => setReportsTarget(b)}
                onDuplicate={handleDuplicate}
              />
            )}
          />
          </SuperadminBranchesOverviewSectionBoundary>
        </>
      )}

      {/* Modals */}
      <SuperadminBranchesOverviewCreateModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        availableLibraries={availableLibraries}
        existingCodes={existingCodes}
        onSubmit={async (data) => {
          const res = await createBranch(data);
          if (res.success) {
            setIsCreateOpen(false);
            showToast(`New branch "${data.name}" (${data.code}) successfully created!`);
          }
          return res;
        }}
      />

      {editTarget && (
        <SuperadminBranchesOverviewEditModal
          branch={editTarget}
          isOpen={Boolean(editTarget)}
          onClose={() => setEditTarget(null)}
          onSave={(id, updates) => {
            void updateBranch(id, updates).then((res) => {
              if (res.success) {
                showToast(`Branch "${updates.name || editTarget.name}" details updated successfully!`);
                setEditTarget(null);
              }
            });
          }}
        />
      )}

      {safetyCloseTarget && (
        <SuperadminBranchesOverviewCloseSafetyModal
          branch={safetyCloseTarget}
          onClose={() => setSafetyCloseTarget(null)}
          onConfirmClose={async (id, notes, forceOverride) => {
            const res = await closeBranch(id, notes, forceOverride);
            if (res.success) {
              setSafetyCloseTarget(null);
              showToast(`Branch "${safetyCloseTarget.name}" software instance successfully decommissioned and archived.`);
            }
            return res;
          }}
        />
      )}

      {transferTarget && (
        <SuperadminBranchesOverviewTransferManagerModal
          branch={transferTarget}
          onClose={() => setTransferTarget(null)}
          onConfirmTransfer={(id, newManager, reason) => {
            void transferManager(id, newManager, reason).then((res) => {
              if (res.success) {
                setTransferTarget(null);
                showToast(`Branch manager successfully updated to ${newManager.name}.`);
              }
            });
          }}
        />
      )}

      {detailsTarget && <SuperadminBranchesOverviewDetailsModal branch={detailsTarget} onClose={() => setDetailsTarget(null)} />}
      {activityTarget && <SuperadminBranchesOverviewActivityModal branch={activityTarget} logs={auditLogs} onClose={() => setActivityTarget(null)} />}
      {reportsTarget && <SuperadminBranchesOverviewReportsModal branch={reportsTarget} onClose={() => setReportsTarget(null)} />}
      {suspendTarget && (
        <SuperadminBranchesOverviewSuspendModal
          branch={suspendTarget}
          onClose={() => setSuspendTarget(null)}
          onConfirm={(branchId, reason) => {
            void suspendBranch(branchId, reason).then((res) => {
              if (res.success) showToast(`Branch "${suspendTarget.name}" suspended. Sibling branches remain operational.`);
            });
          }}
        />
      )}
    </div>
  );
}
