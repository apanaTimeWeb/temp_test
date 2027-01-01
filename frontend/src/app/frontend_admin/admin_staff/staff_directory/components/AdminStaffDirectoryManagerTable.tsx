'use client';

import { getCurrentUser } from '@/lib/auth';
import { ADMIN_STAFF_DIRECTORY_STATUS_BADGE_CLASSES } from '@/app/frontend_admin/admin_staff/staff_directory/constants/admin_staff_directory.constants';
import type { AdminStaffDirectoryManager } from '@/app/frontend_admin/admin_staff/staff_directory/schemas/AdminStaffDirectorySchema';
import type { AdminStaffDirectoryManagerTableProps } from '@/app/frontend_admin/admin_staff/staff_directory/types/AdminStaffDirectoryComponentTypes';
import {
  buildAdminStaffMailtoUrl,
  buildAdminStaffWhatsappUrl,
  getAdminStaffDirectoryLastActiveLabel,
  maskAdminStaffDirectoryEmail,
  maskAdminStaffDirectoryPhone,
} from '@/app/frontend_admin/admin_staff/staff_directory/utils/AdminStaffDirectoryDisplayUtils';
import { exportStaffDirectoryCsv, exportStaffDirectoryExcel, printStaffDirectoryRoster } from '@/app/frontend_admin/admin_staff/staff_directory/utils/adminStaffDirectoryExports';
import { AdminStaffDirectoryAvatar } from '@/app/frontend_admin/admin_staff/staff_directory/components/AdminStaffDirectoryAvatar';
import { AdminStaffDirectoryEditDialog } from '@/app/frontend_admin/admin_staff/staff_directory/components/AdminStaffDirectoryEditDialog';
import { AdminStaffDirectoryResetPasswordDialog } from '@/app/frontend_admin/admin_staff/staff_directory/components/AdminStaffDirectoryResetPasswordDialog';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogFooter from '@/app/frontend_admin/components/ui/dialog/DialogFooter';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { useAdminApplicationInfrastructureUrlQueryState } from '@/app/frontend_admin/lib/useAdminApplicationInfrastructureUrlQueryState';
import { AdminTablePagination } from '@/app/frontend_admin/components/ui/table/AdminTablePagination';
import { AlertCircle, ArrowDown, ArrowUp, ArrowUpDown, Download, Eye, FileSpreadsheet, KeyRound, Mail, MessageSquare, Pencil, Printer, Search, Trash2, UserCheck, UserX } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { recordAdminManualWhatsappDispatch } from '@/lib/whatsapp-log';

type ManagerSortField = 'name' | 'email' | 'branch' | 'lastActive' | 'status';

export function AdminStaffDirectoryManagerTable({ managers, filterStatus, tab, onSelectManager, onUpdateStatus, onEditProfile, onUploadPhoto, dateFrom = '', dateTo = '', onDateFromChange, onDateToChange, isSavingProfile, onResetPassword, isResettingPassword, onDelete, isDeleting }: AdminStaffDirectoryManagerTableProps) {
  const t = useTranslations('ADMIN_STAFF_DIRECTORY');
  const [sortField, setSortField] = useAdminApplicationInfrastructureUrlQueryState<ManagerSortField | 'none'>('sort', 'none', { validValues: ['none', 'name', 'email', 'branch', 'lastActive', 'status'] });
  const [sortDirection, setSortDirection] = useAdminApplicationInfrastructureUrlQueryState<'asc' | 'desc'>('dir', 'asc', { validValues: ['asc', 'desc'] });
  const [page, setPage] = useAdminApplicationInfrastructureUrlQueryState<number>('page', 0);
  const [pageSize, setPageSize] = useAdminApplicationInfrastructureUrlQueryState<number>('pageSize', 10, { validValues: [10, 25, 50] });
  const [search, setSearch] = useAdminApplicationInfrastructureUrlQueryState<string>('q', '');
  const [pendingDelete, setPendingDelete] = useState<AdminStaffDirectoryManager | null>(null);
  const [pendingResetPassword, setPendingResetPassword] = useState<AdminStaffDirectoryManager | null>(null);
  const [pendingEdit, setPendingEdit] = useState<AdminStaffDirectoryManager | null>(null);

  const activeSortField = sortField === 'none' ? null : sortField;

  const toggleSort = (field: ManagerSortField) => {
    setPage(0);
    if (activeSortField === field) setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    else { setSortField(field); setSortDirection('asc'); }
  };

  const tabTitleKey = { all: 'PANEL_ALL', staff: 'PANEL_STAFF', active: 'PANEL_ACTIVE', suspended: 'PANEL_SUSPENDED', deactivated: 'PANEL_DEACTIVATED' } as const;
  const tabFilterStatus: Partial<Record<NonNullable<typeof tab>, AdminStaffDirectoryManager['status']>> = { active: 'Active', suspended: 'Suspended', deactivated: 'Deactivated' };
  const effectiveFilterStatus = filterStatus ?? (tab ? tabFilterStatus[tab] : undefined);

  const filteredManagers = useMemo(() => {
    const isStaffRow = (m: AdminStaffDirectoryManager) => m.id.startsWith('STF') || Boolean(m.role && m.role.trim() !== '' && m.role.trim().toLowerCase() !== 'branch manager' && m.role.trim().toLowerCase() !== 'manager');
    let result = managers;
    if (tab === 'all') result = result.filter((m) => !isStaffRow(m));
    else if (tab === 'staff') result = result.filter(isStaffRow);
    if (effectiveFilterStatus) result = result.filter((m) => m.status === effectiveFilterStatus);
    const q = search.trim().toLowerCase();
    if (!q) return result;
    return result.filter((m) =>
      m.name.toLowerCase().includes(q) || m.username.toLowerCase().includes(q) || m.email.toLowerCase().includes(q) ||
      m.phone.toLowerCase().includes(q) || m.branch.toLowerCase().includes(q) || Boolean(m.role && m.role.toLowerCase().includes(q))
    );
  }, [effectiveFilterStatus, managers, tab, search]);

  const sortedManagers = useMemo(() => {
    if (!activeSortField) return filteredManagers;
    return [...filteredManagers].sort((a, b) => {
      const aVal = a[activeSortField]; const bVal = b[activeSortField];
      if (typeof aVal === 'string' && typeof bVal === 'string') {
        const cmp = aVal.localeCompare(bVal, undefined, { numeric: true, sensitivity: 'base' });
        return sortDirection === 'asc' ? cmp : -cmp;
      }
      return 0;
    });
  }, [filteredManagers, activeSortField, sortDirection]);

  const pageCount = Math.max(1, Math.ceil(sortedManagers.length / pageSize));
  const currentPage = Math.min(page, pageCount - 1);
  const visibleManagers = sortedManagers.slice(currentPage * pageSize, (currentPage + 1) * pageSize);

  const renderSortableHeader = (field: ManagerSortField, label: string) => {
    const isActive = activeSortField === field;
    return (
      <th scope="col" aria-sort={isActive ? (sortDirection === 'asc' ? 'ascending' : 'descending') : undefined} className="px-2.5 py-3 whitespace-nowrap">
        <button
          type="button" onClick={() => toggleSort(field)}
          className="group inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded px-1 -mx-1"
          aria-label={`${label}, sort ${isActive ? (sortDirection === 'asc' ? 'descending' : 'ascending') : 'ascending'}`}
        >
          <span>{label}</span>
          {isActive ? (sortDirection === 'asc' ? <ArrowUp className="text-primary-text font-bold shrink-0" size={14} aria-hidden="true" /> : <ArrowDown className="text-primary-text font-bold shrink-0" size={14} aria-hidden="true" />) : (
            <ArrowUpDown className="text-text-secondary opacity-40 group-hover:opacity-100 motion-safe:transition-opacity shrink-0" size={14} aria-hidden="true" />
          )}
        </button>
      </th>
    );
  };

  const renderStatusActionButtons = (manager: AdminStaffDirectoryManager, compact = false) => {
    const base = compact
      ? 'inline-flex min-h-11 items-center gap-1 rounded-lg border px-2.5 py-2 text-xs font-semibold motion-safe:transition-colors'
      : 'inline-flex min-h-11 px-3 items-center gap-1 rounded-md border text-xs font-semibold';
    return (
      <>
        {onUpdateStatus && (manager.status === 'Active' ? (
          <>
            <button type="button" onClick={() => onUpdateStatus(manager.id, 'Suspended')} className={`${base} border-warning bg-warning-bg text-warning-text hover:opacity-90`} title={t('ACTION_SUSPEND')}>
              <AlertCircle size={compact ? 12 : 13} /><span>{t('ACTION_SUSPEND')}</span>
            </button>
            <button type="button" onClick={() => onUpdateStatus(manager.id, 'Deactivated')} className={`${base} border-danger bg-danger-bg text-danger-text hover:opacity-90`} title={t('ACTION_DEACTIVATE')}>
              <UserX size={compact ? 12 : 13} /><span>{t('ACTION_DEACTIVATE')}</span>
            </button>
          </>
        ) : (
          <button type="button" onClick={() => onUpdateStatus(manager.id, 'Active')} className={`${base} border-success bg-success-bg text-success-text hover:opacity-90`} title={manager.status === 'Suspended' ? t('ACTION_ACTIVATE') : t('ACTION_REACTIVATE')}>
            <UserCheck size={compact ? 12 : 13} /><span>{manager.status === 'Suspended' ? t('ACTION_ACTIVATE') : t('ACTION_REACTIVATE')}</span>
          </button>
        ))}
        {onEditProfile && (
          <button type="button" onClick={() => setPendingEdit(manager)} className={`${base} border-border bg-card text-text-primary hover:bg-surface-hover`} aria-label={`Edit ${manager.name}`} title={`Edit ${manager.name}`}>
            <Pencil size={compact ? 12 : 13} />{!compact && <span>Edit</span>}
          </button>
        )}
        {onResetPassword && (
          <button
            type="button"
            disabled={isResettingPassword}
            onClick={() => setPendingResetPassword(manager)}
            className={`${base} border-border bg-card text-text-primary hover:bg-surface-hover disabled:opacity-50 whitespace-nowrap`}
            aria-label={`${t('ACTION_RESET_PASSWORD')} ${manager.name}`}
            title={`${t('ACTION_RESET_PASSWORD')} ${manager.name}`}
          >
            <KeyRound size={compact ? 12 : 13} />
            {!compact && <span>{t('ACTION_RESET_PASSWORD')}</span>}
          </button>
        )}
        {onDelete && (
          <button
            type="button"
            disabled={isDeleting}
            onClick={() => setPendingDelete(manager)}
            className={`${base} border-danger bg-card text-danger-text hover:bg-danger-bg disabled:opacity-50`}
            aria-label={`${t('ACTION_DELETE')} ${manager.name}`}
            title={`${t('ACTION_DELETE')} ${manager.name}`}
          >
            <Trash2 size={compact ? 12 : 13} />
            {!compact && <span>{t('ACTION_DELETE')}</span>}
          </button>
        )}
      </>
    );
  };

  const statusLabels = { Active: t('STATUS_ACTIVE'), Suspended: t('STATUS_SUSPENDED'), Deactivated: t('STATUS_DEACTIVATED') } as const;

  const tableContent = (
    <div>
      <div className="p-4 border-b border-border flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
          <div className="relative flex-1 min-w-0 w-full sm:min-w-52 max-w-md">
            <Search size={16} className="absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary" />
            <input id="adm-staff-directory-manager-table-search" name="adm-staff-directory-manager-table-search" maxLength={100} type="text" value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }} placeholder={t('SEARCH_STAFF_PLACEHOLDER')} aria-label={t('SEARCH_STAFF_ARIA')} className="min-h-11 w-full ps-9 pe-3 py-2 text-sm rounded-lg border border-border bg-input text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-2 focus:ring-focus-ring" />
          </div>
          {onDateFromChange && onDateToChange && (
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 text-xs text-text-secondary">
                <span>From</span>
                <input id="adm-staff-directory-manager-table-date-from" name="adm-staff-directory-manager-table-date-from" type="date" data-testid="admin_staff_directory-date-from" value={dateFrom} onChange={(e) => { onDateFromChange(e.target.value); setPage(0); }} className="min-h-11 rounded-lg border border-border bg-input px-2.5 py-1.5 text-xs font-mono text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring" />
              </label>
              <label className="inline-flex items-center gap-1.5 text-xs text-text-secondary">
                <span>To</span>
                <input id="adm-staff-directory-manager-table-date-to" name="adm-staff-directory-manager-table-date-to" type="date" data-testid="admin_staff_directory-date-to" value={dateTo} onChange={(e) => { onDateToChange(e.target.value); setPage(0); }} className="min-h-11 rounded-lg border border-border bg-input px-2.5 py-1.5 text-xs font-mono text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring" />
              </label>
              {(dateFrom || dateTo) && (
                <button type="button" onClick={() => { onDateFromChange(''); onDateToChange(''); setPage(0); }} className="min-h-11 rounded-lg border border-border bg-surface-highlight px-2.5 py-1.5 text-xs font-semibold text-text-secondary hover:text-text-primary cursor-pointer">Clear Dates</button>
              )}
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => printStaffDirectoryRoster(sortedManagers)} disabled={sortedManagers.length === 0} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover motion-safe:transition-colors disabled:opacity-40" title={t('PRINT_ROSTER')}><Printer size={14} className="text-text-secondary" /><span>{t('PRINT_ROSTER')}</span></button>
          <button type="button" onClick={() => exportStaffDirectoryCsv(sortedManagers)} disabled={sortedManagers.length === 0} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover motion-safe:transition-colors disabled:opacity-40" title={t('EXPORT_CSV')}><Download size={14} className="text-text-secondary" /><span>{t('EXPORT_CSV')}</span></button>
          <button type="button" onClick={() => exportStaffDirectoryExcel(sortedManagers)} disabled={sortedManagers.length === 0} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-success bg-success-bg px-3.5 py-2 text-xs font-semibold text-success-text hover:opacity-90 motion-safe:transition-colors disabled:opacity-40" title={t('EXPORT_EXCEL')}><FileSpreadsheet size={14} /><span>{t('EXPORT_EXCEL')}</span></button>
        </div>
      </div>

      {filteredManagers.length === 0 ? (
        <p className="p-6 text-text-secondary" role="status">{t('NO_RECORDS')}</p>
      ) : (
        <>
          <div className="space-y-3 p-3 md:hidden">
            {visibleManagers.map((manager) => (
              <article key={manager.id} className="rounded-lg border border-border p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <AdminStaffDirectoryAvatar name={manager.name} photoUrl={manager.photoUrl} sizeClass="h-10 w-10 text-xs" />
                    <div className="min-w-0">
                      <button type="button" className="break-words font-semibold text-primary-text underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" onClick={() => onSelectManager(manager)}>{manager.name}</button>
                      <p className="text-xs text-text-secondary">@{manager.username}{manager.role ? ` · ${manager.role}` : ''}</p>
                    </div>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${ADMIN_STAFF_DIRECTORY_STATUS_BADGE_CLASSES[manager.status]}`}>{statusLabels[manager.status]}</span>
                </div>
                <dl className="mt-3 grid grid-cols-1 gap-2 text-sm">
                  <div><dt className="text-text-secondary">{t('TABLE_CONTACT')}</dt><dd className="break-words">{maskAdminStaffDirectoryEmail(manager.email)} · {maskAdminStaffDirectoryPhone(manager.phone)}</dd></div>
                  <div><dt className="text-text-secondary">{t('TABLE_BRANCH')}</dt><dd>{manager.branch}</dd></div>
                  <div><dt className="text-text-secondary">{t('TABLE_LAST_ACTIVE')}</dt><dd>{getAdminStaffDirectoryLastActiveLabel(manager.lastActive, t)}</dd></div>
                </dl>
                <div className="mt-3 flex flex-wrap gap-2 items-center">
                  <button type="button" className="min-h-11 rounded-md border border-border px-3 text-sm font-medium" onClick={() => onSelectManager(manager)}>{t('VIEW_MANAGER', { name: manager.name })}</button>
                  {(() => { const org = getCurrentUser('admin')?.libraryName?.trim() || manager.branch?.trim() || 'Library Administration'; const waMessage = `Hello ${manager.name}, this is regarding ${org}.`; const wa = buildAdminStaffWhatsappUrl(manager.phone, waMessage); return wa ? <a href={wa} data-pii-link="contact" target="_blank" rel="noopener noreferrer" onClick={() => { if (manager.phone) { recordAdminManualWhatsappDispatch({ recipientPhone: manager.phone, messageContent: waMessage, messageType: 'staff_notice', branchId: manager.branchId }); } }} className="inline-flex min-h-11 px-3 items-center gap-1.5 rounded-md border border-success bg-success-bg text-xs font-semibold text-success-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" title={`${t('ACTION_WHATSAPP')} ${manager.name}`} aria-label={`${t('ACTION_WHATSAPP')} ${manager.name}`}><MessageSquare size={14} aria-hidden="true" /><span>{t('ACTION_WHATSAPP')}</span></a> : null; })()}
                  {(() => { const org = getCurrentUser('admin')?.libraryName?.trim() || manager.branch?.trim() || 'Library Administration'; const mail = buildAdminStaffMailtoUrl(manager.email, `Official Communication - ${org}`); return mail ? <a href={mail} data-pii-link="contact" className="inline-flex min-h-11 px-3 items-center gap-1.5 rounded-md border border-info bg-info-bg text-xs font-semibold text-info-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" title={`${t('ACTION_EMAIL')} ${manager.name}`} aria-label={`${t('ACTION_EMAIL')} ${manager.name}`}><Mail size={14} aria-hidden="true" /><span>{t('ACTION_EMAIL')}</span></a> : null; })()}
                  {renderStatusActionButtons(manager, false)}
                </div>
              </article>
            ))}
          </div>

          <div className="w-full hidden overflow-x-auto md:block">
            <table className="w-full text-start text-sm">
              <thead>
                <tr className="h-12 bg-surface uppercase text-xs text-text-secondary font-semibold border-b border-border">
                  {renderSortableHeader('name', t('TABLE_MANAGER'))}
                  {renderSortableHeader('email', t('TABLE_CONTACT'))}
                  {renderSortableHeader('branch', t('TABLE_BRANCH'))}
                  {renderSortableHeader('lastActive', t('TABLE_LAST_ACTIVE'))}
                  {renderSortableHeader('status', t('TABLE_STATUS'))}
                  <th scope="col" className="sticky end-0 z-10 bg-surface px-2.5 py-3 text-end shadow-card">{t('TABLE_ACTIONS')}</th>
                </tr>
              </thead>
              <tbody>
                {visibleManagers.map((manager) => (
                  <tr key={manager.id} className="group h-12 border-b border-border text-text-primary motion-safe:transition-colors hover:bg-surface-hover even:bg-surface-zebra">
                    <th scope="row" className="px-2.5 py-3 font-medium text-text-primary">
                      <div className="flex items-center gap-2.5">
                        <AdminStaffDirectoryAvatar name={manager.name} photoUrl={manager.photoUrl} />
                        <div className="min-w-0">
                          <button type="button" className="underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" onClick={() => onSelectManager(manager)}>{manager.name}</button>
                          <span className="block text-xs font-normal text-text-secondary">@{manager.username}{manager.role ? ` · ${manager.role}` : ''}</span>
                        </div>
                      </div>
                    </th>
                    <td className="px-2.5 py-3"><span className="block">{maskAdminStaffDirectoryEmail(manager.email)}</span><span className="text-text-secondary">{maskAdminStaffDirectoryPhone(manager.phone)}</span></td>
                    <td className="px-2.5 py-3">{manager.branch}</td>
                    <td className="px-2.5 py-3">{getAdminStaffDirectoryLastActiveLabel(manager.lastActive, t)}</td>
                    <td className="px-2.5 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${ADMIN_STAFF_DIRECTORY_STATUS_BADGE_CLASSES[manager.status]}`}>{statusLabels[manager.status]}</span></td>
                    <td className="sticky end-0 z-10 bg-card group-hover:bg-surface-hover px-2.5 py-2.5 shadow-card">
                      <div className="ms-auto flex max-w-60 flex-wrap justify-end items-center gap-1">
                        {(() => { const org = getCurrentUser('admin')?.libraryName?.trim() || manager.branch?.trim() || 'Library Administration'; const waMessage = `Hello ${manager.name}, this is regarding ${org}.`; const wa = buildAdminStaffWhatsappUrl(manager.phone, waMessage); return wa ? <a href={wa} data-pii-link="contact" target="_blank" rel="noopener noreferrer" onClick={() => { if (manager.phone) { recordAdminManualWhatsappDispatch({ recipientPhone: manager.phone, messageContent: waMessage, messageType: 'staff_notice', branchId: manager.branchId }); } }} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-success bg-success-bg text-success-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all shadow-card" title={`${t('ACTION_WHATSAPP')} ${manager.name}`} aria-label={`${t('ACTION_WHATSAPP')} ${manager.name}`}><MessageSquare size={15} aria-hidden="true" /></a> : null; })()}
                        {(() => { const org = getCurrentUser('admin')?.libraryName?.trim() || manager.branch?.trim() || 'Library Administration'; const mail = buildAdminStaffMailtoUrl(manager.email, `Official Communication - ${org}`); return mail ? <a href={mail} data-pii-link="contact" className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-info bg-info-bg text-info-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all shadow-card" title={`${t('ACTION_EMAIL')} ${manager.name}`} aria-label={`${t('ACTION_EMAIL')} ${manager.name}`}><Mail size={15} aria-hidden="true" /></a> : null; })()}
                        <button type="button" aria-label={t('VIEW_MANAGER', { name: manager.name })} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border bg-card text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all" onClick={() => onSelectManager(manager)}><Eye size={16} strokeWidth={2} /></button>
                        {renderStatusActionButtons(manager, true)}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p id="admin-staff-users-row-actions-help" className="sr-only">{t('ROW_ACTIONS_BLOCKED')}</p>
          <AdminTablePagination
            page={currentPage}
            pageSize={pageSize}
            totalCount={filteredManagers.length}
            onPageChange={setPage}
            onPageSizeChange={(newPageSize) => { setPageSize(newPageSize); setPage(0); }}
            labels={{
              showing: t('PAGINATION_SHOWING'),
              of: t('PAGINATION_OF'),
              results: t('PAGINATION_RESULTS'),
              rowsPerPage: t('PAGINATION_ROWS_PER_PAGE'),
              previous: t('PREVIOUS'),
              next: t('NEXT'),
              page: t('PAGINATION_PAGE'),
            }}
          />
        </>
      )}

      <AdminStaffDirectoryResetPasswordDialog manager={pendingResetPassword} onClose={() => setPendingResetPassword(null)} onSubmit={onResetPassword} isPending={isResettingPassword} />
      {onEditProfile && <AdminStaffDirectoryEditDialog manager={pendingEdit} isSaving={Boolean(isSavingProfile)} onClose={() => setPendingEdit(null)} onSave={onEditProfile} onUploadPhoto={onUploadPhoto} />}

      <Dialog open={Boolean(pendingDelete)} onOpenChange={(open) => { if (!open) setPendingDelete(null); }}>
        <DialogContent className="space-y-4">
          <DialogTitle>{t('DELETE_DIALOG_TITLE')}</DialogTitle>
          <DialogDescription>
            {pendingDelete ? t('DELETE_DIALOG_DESC', { name: pendingDelete.name }) : ''}
          </DialogDescription>
          <DialogFooter>
            <button
              type="button"
              onClick={() => setPendingDelete(null)}
              className="min-h-11 rounded-md border border-border bg-card px-4 py-2 text-sm font-medium text-text-primary"
            >
              {t('DELETE_CANCEL')}
            </button>
            <button
              type="button"
              disabled={isDeleting}
              onClick={async () => {
                if (!pendingDelete || !onDelete) return;
                try {
                  await onDelete(pendingDelete.id);
                  setPendingDelete(null);
                } catch {
                  // Caller surfaces error toast; keep dialog safe without unhandled rejection.
                }
              }}
              className="min-h-11 rounded-md bg-danger px-4 py-2 text-sm font-semibold text-on-danger disabled:opacity-50"
            >
              {isDeleting ? t('DELETING') : t('DELETE_CONFIRM')}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );

  return tab ? <section className="admin-card"><h2 className="p-4 text-lg font-semibold text-text-primary">{t(tabTitleKey[tab])}</h2>{tableContent}</section> : tableContent;
}
export type { AdminStaffDirectoryManagerTableProps };
export default AdminStaffDirectoryManagerTable;
