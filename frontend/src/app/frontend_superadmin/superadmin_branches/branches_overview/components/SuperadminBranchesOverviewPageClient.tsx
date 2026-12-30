'use client';
// RESPONSIBILITY: Main orchestrator for Branch Management (Module 04) adhering to WEB_FRONTEND_ARCHITECTURE_AND_DEVELOPMENT_RULES_V1 (< 300 lines).
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { useSuperadminBranchesOverview } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/hooks/useSuperadminBranchesOverview';
import SuperadminBranchesOverviewHeader from '@/app/frontend_superadmin/superadmin_branches/branches_overview/components/SuperadminBranchesOverviewHeader';
import SuperadminBranchesOverviewKpiCards from '@/app/frontend_superadmin/superadmin_branches/branches_overview/components/SuperadminBranchesOverviewKpiCards';
import SuperadminBranchesOverviewFilterBar from '@/app/frontend_superadmin/superadmin_branches/branches_overview/components/SuperadminBranchesOverviewFilterBar';
import SuperadminBranchesOverviewListSkeleton from '@/app/frontend_superadmin/superadmin_branches/branches_overview/components/SuperadminBranchesOverviewListSkeleton';
import SuperadminBranchesOverviewSemanticTable from '@/app/frontend_superadmin/superadmin_branches/branches_overview/components/SuperadminBranchesOverviewSemanticTable';
import SuperadminBranchesOverviewActionButtons from '@/app/frontend_superadmin/superadmin_branches/branches_overview/components/SuperadminBranchesOverviewActionButtons';
import SuperadminBranchesOverviewCreateModal from '@/app/frontend_superadmin/superadmin_branches/branches_overview/components/SuperadminBranchesOverviewCreateModal';
import SuperadminBranchesOverviewCloseSafetyModal from '@/app/frontend_superadmin/superadmin_branches/branches_overview/components/SuperadminBranchesOverviewCloseSafetyModal';
import SuperadminBranchesOverviewDetailsModal from '@/app/frontend_superadmin/superadmin_branches/branches_overview/components/SuperadminBranchesOverviewDetailsModal';
import SuperadminBranchesOverviewEditModal from '@/app/frontend_superadmin/superadmin_branches/branches_overview/components/SuperadminBranchesOverviewEditModal';
import SuperadminBranchesOverviewActivityModal from '@/app/frontend_superadmin/superadmin_branches/branches_overview/components/SuperadminBranchesOverviewActivityModal';
import SuperadminBranchesOverviewReportsModal from '@/app/frontend_superadmin/superadmin_branches/branches_overview/components/SuperadminBranchesOverviewReportsModal';
import SuperadminBranchesOverviewSuspendModal from '@/app/frontend_superadmin/superadmin_branches/branches_overview/components/SuperadminBranchesOverviewSuspendModal';
import SuperadminBranchesOverviewDuplicateModal from '@/app/frontend_superadmin/superadmin_branches/branches_overview/components/SuperadminBranchesOverviewDuplicateModal';
import type { SuperadminBranchRecord } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/types/SuperadminBranchesOverviewTypes';
import { downloadSuperadminBranchesCsv } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/utils/superadmin_branches_overview_utils';
import { downloadSuperadminBranchesExcel } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/utils/superadmin_branches_overview_export_utils';
import { printSuperadminBranchesRoster } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/utils/superadmin_branches_overview_print_utils';
import SuperadminBranchesOverviewSectionBoundary from '@/app/frontend_superadmin/superadmin_branches/branches_overview/components/SuperadminBranchesOverviewSectionBoundary';
import {
  BranchesOverviewRequestError,
  formatBranchesOverviewErrorTag,
} from '@/app/frontend_superadmin/superadmin_branches/branches_overview/utils/superadmin_branches_overview_error';

export default function SuperadminBranchesOverviewPageClient() {
  const t = useTranslations('SUPERADMIN_BRANCHES.OVERVIEW');
  const searchParams = useSearchParams();
  const {
    branches, filteredBranches, auditLogs, isLoading, isFetching, isError, error,
    refetch, loadBranchAuditLogs, search, setSearch, selectedLibraryId, setSelectedLibraryId,
    statusFilter, setStatusFilter, availableLibraries, createBranch, updateBranch,
    activateBranch, suspendBranch, closeBranch, restoreBranch,
  } = useSuperadminBranchesOverview();

  const resolveLoadErrorText = (err: unknown): string => {
    if (err instanceof BranchesOverviewRequestError) {
      if (err.statusCode === 401) return `${t('LOAD_ERROR_401')}${formatBranchesOverviewErrorTag(err)}`;
      if (err.statusCode === 403) return `${t('LOAD_ERROR_403')}${formatBranchesOverviewErrorTag(err)}`;
      if (err.statusCode === 404) return `${t('LOAD_ERROR_404')}${formatBranchesOverviewErrorTag(err)}`;
      if (err.statusCode === 408 || err.statusCode === 504) return `${t('LOAD_ERROR_TIMEOUT')}${formatBranchesOverviewErrorTag(err)}`;
    }
    return `${t('LOAD_ERROR')}${formatBranchesOverviewErrorTag(err)}`;
  };

  // Modals state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<SuperadminBranchRecord | null>(null);
  const [suspendTarget, setSuspendTarget] = useState<SuperadminBranchRecord | null>(null);
  const [safetyCloseTarget, setSafetyCloseTarget] = useState<SuperadminBranchRecord | null>(null);
  const [detailsTarget, setDetailsTarget] = useState<SuperadminBranchRecord | null>(null);
  const [activityTarget, setActivityTarget] = useState<SuperadminBranchRecord | null>(null);
  const [reportsTarget, setReportsTarget] = useState<SuperadminBranchRecord | null>(null);
  const [duplicateTarget, setDuplicateTarget] = useState<SuperadminBranchRecord | null>(null);
  const [duplicateError, setDuplicateError] = useState<string | null>(null);
  const [isDuplicating, setIsDuplicating] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => () => { if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current); }, []);

  useEffect(() => {
    if (searchParams?.get('action') === 'create') {
      setIsCreateOpen(true);
    }
  }, [searchParams]);

  const showToast = useCallback((msg: string) => {
    toast.success(msg, { id: 'superadmin:branches_overview:feedback' });
    setToastMessage(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 4000);
  }, []);

  const existingCodes = useMemo(() => branches.map((b) => b.code), [branches]);

  const handleExportCsv = () => { downloadSuperadminBranchesCsv(filteredBranches); showToast(t('EXPORT_CSV')); };
  const handleExportExcel = () => { downloadSuperadminBranchesExcel(filteredBranches); showToast(t('EXPORT_EXCEL')); };
  const handlePrint = () => { printSuperadminBranchesRoster(filteredBranches); };

  const handleConfirmDuplicate = async (b: SuperadminBranchRecord) => {
    setIsDuplicating(true);
    setDuplicateError(null);
    try {
      const result = await createBranch({
        ...b, code: '', name: `${b.name} (Copy)`, openingDate: new Date().toISOString().split('T')[0],
        activeMembers: 0, configuredSeats: 0, outstandingBooks: 0, memberDues: 0, memberDuesMinor: '0', cashBalance: 0, allowedModules: { ...b.allowedModules },
      });
      if (result.success) {
        setDuplicateTarget(null);
        showToast(t('TOAST_DUPLICATED', { code: result.code || 'AUTO' }));
      } else {
        setDuplicateError(result.error || t('TOAST_DUPLICATE_ERROR'));
      }
    } finally {
      setIsDuplicating(false);
    }
  };

  return (
    <div className="w-full max-w-full min-w-0 space-y-6 pb-12">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-5 right-5 z-50 rounded-xl border border-border bg-success-bg text-success-text px-4 py-3 shadow-card flex items-center gap-2 backdrop-blur-md motion-safe:animate-fade-in"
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
        onRefresh={() => void refetch().catch(() => {})}
        isRefreshing={isLoading || isFetching}
      />

      {isError && (
        <div className="p-4 rounded-2xl border border-border bg-danger-bg text-danger-text text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2" role="alert">
          <span>{resolveLoadErrorText(error)}</span>
          <button type="button" onClick={() => void refetch().catch(() => {})} className="inline-flex min-h-11 items-center font-bold underline hover:no-underline cursor-pointer self-start sm:self-auto">
            {t('RETRY')}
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
              void activateBranch(id).then((r) => { if (r.success) showToast(t('TOAST_ACTIVATED')); });
            }}
            onSuspend={(b) => setSuspendTarget(b)}
            onCloseSafety={(b) => setSafetyCloseTarget(b)}
            onRestore={(id) => {
              void restoreBranch(id).then((r) => { if (r.success) showToast(t('TOAST_RESTORED')); });
            }}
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
                  void activateBranch(id).then((r) => { if (r.success) showToast(t('TOAST_ACTIVATED_SHORT')); });
                }}
                onSuspend={(b) => setSuspendTarget(b)}
                onCloseSafety={(b) => setSafetyCloseTarget(b)}
                onRestore={(id) => {
                  void restoreBranch(id).then((r) => { if (r.success) showToast(t('TOAST_RESTORED_SHORT')); });
                }}
                onViewActivity={(b) => {
                  setActivityTarget(b);
                  void loadBranchAuditLogs(b.id);
                }}
                onViewReports={(b) => setReportsTarget(b)}
                onDuplicate={(b) => { setDuplicateError(null); setDuplicateTarget(b); }}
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
            showToast(t('TOAST_CREATED', { name: data.name, code: res.code || data.code || 'AUTO' }));
          }
          return res;
        }}
      />

      {editTarget && (
        <SuperadminBranchesOverviewEditModal
          branch={editTarget}
          library={availableLibraries.find((l) => l.id === editTarget.libraryId) ?? null}
          isOpen={Boolean(editTarget)}
          onClose={() => setEditTarget(null)}
          onSave={async (id, updates) => {
            const res = await updateBranch(id, updates);
            if (res.success) {
              showToast(t('TOAST_UPDATED', { name: updates.name || editTarget.name }));
            }
            return res;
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
              showToast(t('TOAST_CLOSED', { name: safetyCloseTarget.name }));
            }
            return res;
          }}
        />
      )}

      {detailsTarget && (
        <SuperadminBranchesOverviewDetailsModal
          branch={detailsTarget}
          library={availableLibraries.find((l) => l.id === detailsTarget.libraryId) ?? null}
          onClose={() => setDetailsTarget(null)}
        />
      )}
      {activityTarget && <SuperadminBranchesOverviewActivityModal branch={activityTarget} logs={auditLogs} onClose={() => setActivityTarget(null)} />}
      {reportsTarget && <SuperadminBranchesOverviewReportsModal branch={reportsTarget} onClose={() => setReportsTarget(null)} />}
      {suspendTarget && (
        <SuperadminBranchesOverviewSuspendModal
          branch={suspendTarget}
          onClose={() => setSuspendTarget(null)}
          onConfirm={async (branchId, reason) => {
            const res = await suspendBranch(branchId, reason);
            if (res.success) showToast(t('TOAST_SUSPENDED', { name: suspendTarget.name }));
            return res;
          }}
        />
      )}
      {duplicateTarget && (
        <SuperadminBranchesOverviewDuplicateModal
          branch={duplicateTarget}
          isSubmitting={isDuplicating}
          error={duplicateError}
          onClose={() => { setDuplicateError(null); setDuplicateTarget(null); }}
          onConfirm={handleConfirmDuplicate}
        />
      )}
    </div>
  );
}
