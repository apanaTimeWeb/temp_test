'use client';

import { AdminSettingsBranchesCreateModal, type AdminBranchCreateFormValues } from '@/app/frontend_admin/admin_settings/settings_branches/components/AdminSettingsBranchesCreateModal';
import { AdminSettingsBranchesEditModal, type AdminBranchEditFormValues } from '@/app/frontend_admin/admin_settings/settings_branches/components/AdminSettingsBranchesEditModal';
import { AdminSettingsBranchesMobileList } from '@/app/frontend_admin/admin_settings/settings_branches/components/AdminSettingsBranchesMobileList';
import { AdminSettingsBranchesTable } from '@/app/frontend_admin/admin_settings/settings_branches/components/AdminSettingsBranchesTable';
import { useAdminSettingsBranchesData } from '@/app/frontend_admin/admin_settings/settings_branches/hooks/useAdminSettingsBranchesData';
import type { AdminBranchSortField, AdminSettingsBranchRecord } from '@/app/frontend_admin/admin_settings/settings_branches/types/AdminSettingsBranchesTypes';
import { useAdminApplicationInfrastructureUrlQueryState } from '@/app/frontend_admin/lib/useAdminApplicationInfrastructureUrlQueryState';
import { AdminTablePagination } from '@/app/frontend_admin/components/ui/table/AdminTablePagination';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogFooter from '@/app/frontend_admin/components/ui/dialog/DialogFooter';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { Building2, Plus, Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';

export default function AdminSettingsBranchesPanel() {
  const t = useTranslations('ADMIN_BRANCHES');
  const tOr = (key: string, fallback: string) => (typeof t.has === 'function' && t.has(key) ? t(key) : fallback);
  const { branches, quota, isLoading, isError, errorMessage, refetch, isUpdating, isCreating, createBranch, saveBranchEdit, toggleBranchStatus, serverValidationErrors, clearServerValidationErrors } = useAdminSettingsBranchesData();
  const [search, setSearch] = useAdminApplicationInfrastructureUrlQueryState<string>('q', '');
  const [sortField, setSortField] = useAdminApplicationInfrastructureUrlQueryState<AdminBranchSortField | 'none'>('sort', 'none', { validValues: ['none', 'name', 'manager', 'status'] });
  const [sortDirection, setSortDirection] = useAdminApplicationInfrastructureUrlQueryState<'asc' | 'desc'>('dir', 'asc', { validValues: ['asc', 'desc'] });
  const [page, setPage] = useAdminApplicationInfrastructureUrlQueryState<number>('page', 0);
  const [pageSize, setPageSize] = useAdminApplicationInfrastructureUrlQueryState<number>('pageSize', 10, { validValues: [10, 25, 50] });
  const [createOpen, setCreateOpen] = useState(false);
  const [editingBranch, setEditingBranch] = useState<AdminSettingsBranchRecord | null>(null);
  const [confirmDeactivateBranch, setConfirmDeactivateBranch] = useState<AdminSettingsBranchRecord | null>(null);

  const isSubscriptionBlocked = Boolean(
    quota && (quota.subscriptionStatus === 'SUSPENDED' || quota.subscriptionStatus === 'EXPIRED'),
  );
  const isQuotaReached = Boolean(quota && !quota.isUnlimited && quota.limit !== null && quota.remaining !== null && quota.remaining <= 0);
  const isAddBranchBlocked = isSubscriptionBlocked || isQuotaReached;
  const addBranchBlockedReason = isSubscriptionBlocked
    ? tOr('SUBSCRIPTION_BLOCKED_HINT', 'Your subscription is inactive or expired. Renew your plan to add more branches.')
    : isQuotaReached
      ? tOr('QUOTA_REACHED_HINT', 'Branch limit reached for your current plan. Upgrade your plan to add more branches.')
      : '';

  const activeSortField = sortField === 'none' ? null : sortField;

  const toggleSort = (field: AdminBranchSortField) => {
    setPage(0);
    if (activeSortField === field) setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return branches;
    return branches.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        b.code.toLowerCase().includes(q) ||
        b.manager.toLowerCase().includes(q) ||
        (b.address ? b.address.toLowerCase().includes(q) : false) ||
        (b.phone ? b.phone.toLowerCase().includes(q) : false) ||
        (b.timing ? b.timing.toLowerCase().includes(q) : false),
    );
  }, [branches, search]);

  const sortedRows = useMemo(() => {
    if (!activeSortField) return rows;
    return [...rows].sort((a, b) => {
      const aVal = a[activeSortField] || '';
      const bVal = b[activeSortField] || '';
      const cmp = aVal.localeCompare(bVal, undefined, { numeric: true, sensitivity: 'base' });
      return sortDirection === 'asc' ? cmp : -cmp;
    });
  }, [rows, activeSortField, sortDirection]);

  const pageCount = Math.max(1, Math.ceil(sortedRows.length / pageSize));
  const safePage = Math.max(0, Math.min(page, pageCount - 1));
  const visibleRows = useMemo(
    () => sortedRows.slice(safePage * pageSize, (safePage + 1) * pageSize),
    [safePage, pageSize, sortedRows],
  );

  const handleSaveEdit = (branchId: string, values: AdminBranchEditFormValues) =>
    saveBranchEdit(branchId, values, () => setEditingBranch(null));

  const handleCreateBranch = (values: AdminBranchCreateFormValues) =>
    createBranch(values, () => setCreateOpen(false));

  const handleToggleBranchStatus = (branchId: string) => {
    const target = branches.find((b) => b.id === branchId);
    if (target && target.status === 'Active') {
      setConfirmDeactivateBranch(target);
      return;
    }
    toggleBranchStatus(branchId);
  };

  const totalActive = useMemo(() => branches.filter((b) => b.status === 'Active').length, [branches]);
  const totalInactive = useMemo(() => branches.filter((b) => b.status === 'Inactive').length, [branches]);

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
        <div className="p-5 border-b border-border flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl border border-success bg-success-bg text-success-text">
              <Building2 size={20} aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-text-primary">{t('PANEL_TITLE')}</h2>
              <p className="text-xs text-text-secondary">{t('PANEL_SUBTITLE')}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {quota && (
              <span
                data-testid="admin-branch-quota-badge"
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                  isAddBranchBlocked
                    ? 'border-warning bg-warning-bg text-warning-text'
                    : 'border-border-focus bg-primary-subtle text-primary-text'
                }`}
              >
                {tOr('QUOTA_LABEL', 'Plan Quota')}:{' '}
                <strong>
                  {quota.isUnlimited || quota.limit === null
                    ? `${quota.used} / ${tOr('QUOTA_UNLIMITED', 'Unlimited')}`
                    : `${quota.used} / ${quota.limit}`}
                </strong>
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-highlight px-3 py-1.5 text-xs font-semibold text-text-secondary">
              {t('TOTAL_LABEL')}: <strong className="text-text-primary">{branches.length}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-success bg-success-bg px-3 py-1.5 text-xs font-semibold text-success-text">
              {t('ACTIVE_LABEL')}: <strong>{totalActive}</strong>
            </span>
            {totalInactive > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-danger bg-danger-bg px-3 py-1.5 text-xs font-semibold text-danger-text">
                {t('INACTIVE_LABEL')}: <strong>{totalInactive}</strong>
              </span>
            )}
            <button
              type="button"
              data-testid="admin-add-branch-button"
              disabled={isAddBranchBlocked}
              title={addBranchBlockedReason || tOr('ADD_BRANCH', 'Add Branch')}
              onClick={() => {
                clearServerValidationErrors();
                setCreateOpen(true);
              }}
              className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary shadow-card hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus size={15} aria-hidden="true" />
              <span>{tOr('ADD_BRANCH', 'Add Branch')}</span>
            </button>
          </div>
        </div>

        {isAddBranchBlocked && (
          <div
            role="status"
            data-testid="admin-branch-quota-blocked-banner"
            className="mx-4 mt-4 rounded-xl border border-warning bg-warning-bg px-4 py-2.5 text-xs font-medium text-warning-text"
          >
            {addBranchBlockedReason}
          </div>
        )}

        <div className="p-4 border-b border-border flex flex-wrap items-center justify-between gap-3 bg-surface-highlight">
          <div className="relative flex-1 min-w-0 w-full sm:min-w-60 max-w-md">
            <Search size={16} className="absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary" aria-hidden="true" />
            <input
              maxLength={100}
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
              placeholder={t('SEARCH_PLACEHOLDER')}
              aria-label={t('SEARCH_PLACEHOLDER')}
              className="min-h-11 w-full ps-9 pe-3 py-2 text-sm rounded-lg border border-border bg-input text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-2 focus:ring-focus-ring"
            />
          </div>
        </div>

        {isError ? (
          <div role="alert" className="m-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg p-4 text-sm text-danger-text">
            <span>{errorMessage || t('ROUTE_ERROR_TITLE')}</span>
            <button type="button" onClick={() => void refetch()} className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl border border-danger bg-card px-4 py-2 text-xs font-semibold text-danger-text hover:bg-surface-hover">
              {t('RETRY')}
            </button>
          </div>
        ) : isLoading && !rows.length ? (
          <div role="status" className="m-4 flex min-h-40 items-center justify-center rounded-lg border border-border p-8 text-sm text-text-secondary">
            {t('LOADING')}
          </div>
        ) : !rows.length ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border p-12 text-center text-text-secondary m-4">
            <Building2 size={36} className="text-text-disabled mb-2" aria-hidden="true" />
            <p className="font-medium text-text-primary">{t('EMPTY_TITLE')}</p>
            <p className="mt-1 text-sm text-text-secondary">{t('EMPTY_DESC')}</p>
          </div>
        ) : (
          <>
            <AdminSettingsBranchesMobileList rows={visibleRows} isUpdating={isUpdating} onEdit={setEditingBranch} onToggleStatus={handleToggleBranchStatus} />
            <AdminSettingsBranchesTable rows={visibleRows} sortField={activeSortField} sortDirection={sortDirection} isUpdating={isUpdating} onToggleSort={toggleSort} onEdit={setEditingBranch} onToggleStatus={handleToggleBranchStatus} />
            <AdminTablePagination
              page={safePage}
              pageSize={pageSize}
              totalRows={sortedRows.length}
              onPageChange={setPage}
              onPageSizeChange={(sz) => {
                setPageSize(sz);
                setPage(0);
              }}
              labels={{
                showing: tOr('PAGINATION_SHOWING', 'Showing'),
                of: tOr('PAGINATION_OF', 'of'),
                results: tOr('PAGINATION_RESULTS', 'results'),
                rowsPerPage: tOr('PAGINATION_ROWS_PER_PAGE', 'Rows per page:'),
                previous: tOr('PAGINATION_PREVIOUS', 'Previous'),
                next: tOr('PAGINATION_NEXT', 'Next'),
                page: tOr('PAGINATION_PAGE', 'Page'),
              }}
            />
          </>
        )}
      </section>

      <AdminSettingsBranchesCreateModal
        open={createOpen}
        isSaving={isCreating}
        quota={quota}
        serverValidationErrors={serverValidationErrors}
        onClose={() => { clearServerValidationErrors(); setCreateOpen(false); }}
        onCreate={handleCreateBranch}
      />

      <AdminSettingsBranchesEditModal
        branch={editingBranch}
        open={editingBranch !== null}
        isSaving={isUpdating}
        serverValidationErrors={serverValidationErrors}
        onClose={() => { clearServerValidationErrors(); setEditingBranch(null); }}
        onSave={handleSaveEdit}
      />

      {confirmDeactivateBranch && (
        <Dialog open onOpenChange={(nextOpen) => { if (!nextOpen && !isUpdating) setConfirmDeactivateBranch(null); }}>
          <DialogContent className="relative w-full max-w-md rounded-xl border border-border bg-overlay p-6 shadow-dialog">
            <DialogTitle className="text-lg font-bold text-text-primary">{t('DEACTIVATE')} {confirmDeactivateBranch.name}?</DialogTitle>
            <DialogDescription className="mt-1 text-sm text-text-secondary">
              {tOr('DEACTIVATE_BRANCH_DESC', 'Deactivating this branch will suspend branch operations until it is reactivated.')}
            </DialogDescription>
            <DialogFooter className="mt-5 flex justify-end gap-3">
              <button type="button" onClick={() => setConfirmDeactivateBranch(null)} disabled={isUpdating} className="min-h-11 rounded-lg border border-border bg-card px-4 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover">
                {t('CANCEL')}
              </button>
              <button
                type="button"
                disabled={isUpdating}
                data-testid="admin-branch-confirm-deactivate-btn"
                onClick={() => {
                  const id = confirmDeactivateBranch.id;
                  setConfirmDeactivateBranch(null);
                  toggleBranchStatus(id);
                }}
                className="min-h-11 rounded-lg bg-danger px-4 py-2 text-xs font-semibold text-on-danger hover:opacity-90 disabled:opacity-50"
              >
                {t('DEACTIVATE')}
              </button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
