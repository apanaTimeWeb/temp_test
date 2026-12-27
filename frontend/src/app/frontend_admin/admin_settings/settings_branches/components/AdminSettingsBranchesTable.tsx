'use client';

import type {
  AdminBranchSortField,
  AdminSettingsBranchRecord,
} from '@/app/frontend_admin/admin_settings/settings_branches/types/AdminSettingsBranchesTypes';
import { ArrowDown, ArrowUp, ArrowUpDown, Clock, Edit3, KeyRound, Phone, Power, Users } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface AdminSettingsBranchesTableProps {
  rows: AdminSettingsBranchRecord[];
  sortField: AdminBranchSortField | null;
  sortDirection: 'asc' | 'desc';
  isUpdating?: boolean;
  onToggleSort: (field: AdminBranchSortField) => void;
  onEdit: (branch: AdminSettingsBranchRecord) => void;
  onToggleStatus: (branchId: string) => void;
}

export function AdminSettingsBranchesTable({
  rows,
  sortField,
  sortDirection,
  isUpdating = false,
  onToggleSort,
  onEdit,
  onToggleStatus,
}: AdminSettingsBranchesTableProps) {
  const t = useTranslations('ADMIN_BRANCHES');
  const tOr = (key: string, fallback: string, values?: Record<string, string>) =>
    typeof t.has === 'function' && t.has(key) ? t(key, values) : fallback;
  const renderSortableHeader = (field: AdminBranchSortField, label: string) => {
    const isActive = sortField === field;
    const sortAria = isActive && sortDirection === 'asc'
      ? tOr('SORT_DESC_ARIA', `${label}, sort descending`, { label })
      : tOr('SORT_ASC_ARIA', `${label}, sort ascending`, { label });
    return (
      <th scope="col" aria-sort={isActive ? (sortDirection === 'asc' ? 'ascending' : 'descending') : undefined} className="px-4 py-3 whitespace-nowrap text-start">
        <button
          type="button"
          onClick={() => onToggleSort(field)}
          className="group inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded px-1 -mx-1"
          aria-label={sortAria}
        >
          <span>{label}</span>
          {isActive ? (
            sortDirection === 'asc' ? (
              <ArrowUp className="text-primary-text font-bold shrink-0" size={14} aria-hidden="true" />
            ) : (
              <ArrowDown className="text-primary-text font-bold shrink-0" size={14} aria-hidden="true" />
            )
          ) : (
            <ArrowUpDown className="text-text-secondary opacity-40 group-hover:opacity-100 motion-safe:transition-opacity shrink-0" size={14} aria-hidden="true" />
          )}
        </button>
      </th>
    );
  };

  return (
    <div className="w-full hidden overflow-x-auto md:block">
      <table className="w-full text-sm text-start">
        <thead>
          <tr className="h-12 bg-surface-highlight uppercase text-xs text-text-secondary font-semibold border-b border-border">
            {renderSortableHeader('name', t('COL_BRANCH'))}
            {renderSortableHeader('manager', t('COL_MANAGER'))}
            <th scope="col" className="px-4 py-3 whitespace-nowrap text-start text-xs uppercase tracking-wider text-text-secondary font-semibold">
              {t('COL_ADDRESS_TIMINGS')}
            </th>
            <th scope="col" className="px-4 py-3 whitespace-nowrap text-start text-xs uppercase tracking-wider text-text-secondary font-semibold">
              {t('COL_CAPACITY_CONTACT')}
            </th>
            {renderSortableHeader('status', t('COL_STATUS'))}
            <th scope="col" className="px-4 py-3 whitespace-nowrap text-end text-xs uppercase tracking-wider text-text-secondary font-semibold">
              {t('COL_ACTIONS')}
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((branch) => {
            const isActive = branch.status === 'Active';
            return (
              <tr key={branch.id} className="h-16 border-b border-border text-text-primary motion-safe:transition-colors hover:bg-surface-hover">
                <td className="px-4 py-3">
                  <div>
                    <span className="font-semibold text-text-primary text-sm">{branch.name}</span>
                    <span className="block text-xs font-mono text-text-secondary">{branch.code}</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-text-secondary font-medium">
                  <div>
                    <span>{branch.manager}</span>
                    <span className="block text-xs text-text-secondary">{branch.email}</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-text-secondary">
                  <div className="max-w-xs">
                    <span className="block text-xs text-text-primary line-clamp-1">{branch.address}</span>
                    <span className="inline-flex items-center gap-1 text-xs text-text-secondary mt-0.5">
                      <Clock size={12} className="text-text-secondary shrink-0" aria-hidden="true" />
                      {branch.timing || '—'}
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="space-y-1">
                    <span className="inline-flex items-center gap-1 text-xs text-text-secondary">
                      <Phone size={12} className="text-text-secondary shrink-0" aria-hidden="true" />
                      {branch.phone}
                    </span>
                    {branch.totalCapacity !== undefined && branch.totalCapacity !== null ? (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-primary-subtle text-primary-text border border-border-focus">
                          <Users size={11} aria-hidden="true" />{' '}
                          {branch.activeSeatCount !== undefined ? `${branch.activeSeatCount} / ${branch.totalCapacity}` : branch.totalCapacity} {t('SEATS_SUFFIX')}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-info-bg text-info-text border border-info">
                          <KeyRound size={11} aria-hidden="true" />{' '}
                          {branch.lockerCapacity && branch.lockerCapacity > 0
                            ? `${branch.activeLockerCount ?? 0} / ${branch.lockerCapacity} Lockers`
                            : `${branch.activeLockerCount ?? 0} Lockers`}
                        </span>
                      </div>
                    ) : null}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold inline-flex items-center gap-1.5 border ${isActive ? 'bg-success-bg text-success-text border-success' : 'bg-danger-bg text-danger-text border-danger'}`}>
                    <span className={`h-1.5 w-1.5 rounded-full ${isActive ? 'bg-success motion-safe:animate-pulse' : 'bg-danger'}`} />
                    {isActive ? t('ACTIVE_LABEL') : t('INACTIVE_LABEL')}
                  </span>
                </td>
                <td className="px-4 py-3 text-end">
                  <div className="inline-flex items-center justify-end gap-2">
                    <button
                      type="button"
                      disabled={isUpdating}
                      onClick={() => onEdit(branch)}
                      data-testid={`admin-branch-edit-${branch.id}`}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring shadow-card disabled:opacity-50"
                      title={t('EDIT_DETAILS')}
                    >
                      <Edit3 size={13} className="text-primary-text" aria-hidden="true" />
                      <span>{t('EDIT')}</span>
                    </button>
                    <button
                      type="button"
                      disabled={isUpdating}
                      onClick={() => onToggleStatus(branch.id)}
                      data-testid={`admin-branch-toggle-${branch.id}`}
                      className={`inline-flex min-h-11 items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 shadow-card disabled:opacity-50 ${
                        isActive ? 'border-danger bg-danger-bg text-danger-text hover:opacity-90 focus-visible:ring-focus-ring' : 'border-success bg-success-bg text-success-text hover:opacity-90 focus-visible:ring-focus-ring'
                      }`}
                      title={isActive ? t('DEACTIVATE') : t('ACTIVATE')}
                    >
                      <Power size={13} aria-hidden="true" />
                      <span>{isActive ? t('DEACTIVATE') : t('ACTIVATE')}</span>
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
