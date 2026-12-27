'use client';
// RESPONSIBILITY: Responsive assets table (desktop sticky thead table + mobile card stack) with sorting and pagination.

import { ManagerAssetsRegisterEmptyState } from '@/app/frontend_manager/manager_accounts_assets/assets_register/components/manager_assets_register_empty_states/ManagerAssetsRegisterEmptyState';
import { ManagerAssetsRegisterTablePagination } from '@/app/frontend_manager/manager_accounts_assets/assets_register/components/manager_assets_register_views/ManagerAssetsRegisterTablePagination';
import { ManagerAssetsRegisterTableRow } from '@/app/frontend_manager/manager_accounts_assets/assets_register/components/manager_assets_register_views/ManagerAssetsRegisterTableRow';
import type {
  ManagerAssetsRegisterAsset,
  ManagerAssetsRegisterSortField,
} from '@/app/frontend_manager/manager_accounts_assets/assets_register/types/ManagerAssetsRegisterComponentTypes';
import { displayValue } from '@/lib/display_value';
import {
  Archive,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CheckCircle2,
  Eye,
  Package,
  Pencil,
  Trash2,
  Wrench,
} from 'lucide-react';
import { useTranslations } from 'next-intl';

export type AssetSortField = ManagerAssetsRegisterSortField;

interface ManagerAssetsRegisterTableProps {
  paginated: ManagerAssetsRegisterAsset[];
  totalRows: number;
  filteredCount: number;
  searchQuery: string;
  sortField: AssetSortField | null;
  sortDirection: 'asc' | 'desc';
  onToggleSort: (field: AssetSortField) => void;
  formatCurrency: (val: number) => string;
  categoryLabel: (category: string) => string;
  statusLabel: (status: ManagerAssetsRegisterAsset['status']) => string;
  onViewDetails?: (asset: ManagerAssetsRegisterAsset) => void;
  onEditAsset?: (asset: ManagerAssetsRegisterAsset) => void;
  onToggleStatus?: (asset: ManagerAssetsRegisterAsset) => void;
  onDeleteAsset?: (id: number) => void;
  isBusy?: boolean;
  page: number;
  pageSize: number;
  pageCount: number;
  onPageChange: (newPage: number) => void;
  onPageSizeChange?: (newSize: number) => void;
}

export function ManagerAssetsRegisterTable({
  paginated,
  totalRows,
  filteredCount,
  searchQuery,
  sortField,
  sortDirection,
  onToggleSort,
  formatCurrency,
  categoryLabel,
  statusLabel,
  onViewDetails,
  onEditAsset,
  onToggleStatus,
  onDeleteAsset,
  isBusy = false,
  page,
  pageSize,
  pageCount,
  onPageChange,
  onPageSizeChange,
}: ManagerAssetsRegisterTableProps) {
  const tUi = useTranslations('manager.manager_assets_register.ui');
  const effectivePage = Math.min(page, Math.max(0, pageCount - 1));
  const startItem = totalRows === 0 ? 0 : effectivePage * pageSize + 1;
  const endItem = Math.min((effectivePage + 1) * pageSize, totalRows);

  const renderSortableHeader = (
    field: AssetSortField,
    label: string,
    align: 'left' | 'right' = 'left',
  ) => {
    const isActive = sortField === field;
    const nextDir = isActive && sortDirection === 'asc' ? 'descending' : 'ascending';
    return (
      <th
        scope="col"
        aria-sort={isActive ? (sortDirection === 'asc' ? 'ascending' : 'descending') : undefined}
        className={`py-3 px-4 ${align === 'right' ? 'text-right' : 'text-left'}`}
      >
        <button
          type="button"
          onClick={() => onToggleSort(field)}
          aria-pressed={isActive}
          className={`group inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus rounded px-1 -mx-1 cursor-pointer ${
            align === 'right' ? 'ml-auto' : ''
          }`}
          aria-label={tUi('sort_aria', { label, direction: nextDir })}
        >
          <span>{label}</span>
          {isActive ? (
            sortDirection === 'asc' ? (
              <ArrowUp size={14} strokeWidth={2} className="text-text-primary shrink-0" aria-hidden="true" />
            ) : (
              <ArrowDown size={14} strokeWidth={2} className="text-text-primary shrink-0" aria-hidden="true" />
            )
          ) : (
            <ArrowUpDown
              size={14}
              strokeWidth={2}
              className="text-text-secondary opacity-50 group-hover:opacity-100 motion-safe:transition-opacity shrink-0"
              aria-hidden="true"
            />
          )}
        </button>
      </th>
    );
  };

  return (
    <div className="rounded-2xl border border-border bg-card shadow-card overflow-hidden">
      {/* Mobile card stack */}
      <div className="md:hidden divide-y divide-border">
        {filteredCount === 0 ? (
          <div className="p-6">
            <ManagerAssetsRegisterEmptyState>
              <Package size={32} strokeWidth={1.75} className="text-text-secondary" aria-hidden="true" />
              <p className="text-xs font-medium text-text-secondary">
                {searchQuery ? tUi('empty_filtered') : tUi('empty_default')}
              </p>
            </ManagerAssetsRegisterEmptyState>
          </div>
        ) : (
          paginated.map((a) => (
            <div key={a.id} className="p-4 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-text-primary truncate">{displayValue(a.name)}</p>
                  <p className="text-xs text-text-secondary">
                    {categoryLabel(a.category)} · {displayValue(a.location)}
                  </p>
                </div>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold shrink-0 ${
                    a.status === 'active'
                      ? 'bg-success-bg text-success-text border border-success'
                      : a.status === 'maintenance'
                        ? 'bg-warning-bg text-warning-text border border-warning'
                        : 'bg-surface-highlight text-text-secondary border border-border'
                  }`}
                >
                  {a.status === 'active' ? (
                    <CheckCircle2 size={12} strokeWidth={2} aria-hidden="true" />
                  ) : a.status === 'maintenance' ? (
                    <Wrench size={12} strokeWidth={2} aria-hidden="true" />
                  ) : (
                    <Archive size={12} strokeWidth={2} aria-hidden="true" />
                  )}
                  <span>{statusLabel(a.status)}</span>
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-text-secondary gap-2">
                <span className="font-mono">{a.assetCode ? a.assetCode : displayValue(a.purchaseDate)}</span>
                <span className="font-mono font-semibold text-success-text">
                  {formatCurrency(a.purchaseValue)}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-text-secondary">
                <span>{tUi('field_serial')}: <span className="font-mono text-text-primary">{displayValue(a.serialNumber)}</span></span>
                <span>{tUi('details_book_value')}: <span className="font-mono text-text-primary">{formatCurrency(a.currentValue)}</span></span>
                <span>{tUi('col_purchase_date')}: <span className="text-text-primary">{displayValue(a.purchaseDate)}</span></span>
                <span>{tUi('field_warranty_expiry')}: <span className="font-mono text-text-primary">{displayValue(a.warrantyExpiryDate)}</span></span>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                {onViewDetails && (
                  <button
                    type="button"
                    onClick={() => onViewDetails(a)}
                    className="inline-flex min-h-11 items-center gap-1 px-3 rounded-lg border border-border text-xs font-semibold text-info-text"
                    aria-label={tUi('view_details_aria', { name: a.name })}
                  >
                    <Eye size={14} strokeWidth={2} aria-hidden="true" />
                    <span>{tUi('action_view')}</span>
                  </button>
                )}
                {onToggleStatus && a.status !== 'disposed' && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onToggleStatus(a)}
                    className="inline-flex min-h-11 items-center gap-1 px-3 rounded-lg border border-border text-xs font-semibold text-warning-text disabled:opacity-50"
                  >
                    {a.status === 'active' ? (
                      <>
                        <Wrench size={14} strokeWidth={2} aria-hidden="true" />
                        <span>{tUi('action_service')}</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 size={14} strokeWidth={2} aria-hidden="true" />
                        <span>{tUi('action_restore')}</span>
                      </>
                    )}
                  </button>
                )}
                {onEditAsset && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onEditAsset(a)}
                    className="inline-flex min-h-11 items-center gap-1 px-3 rounded-lg border border-border text-xs font-semibold text-text-primary disabled:opacity-50"
                    aria-label={tUi('edit_aria', { name: a.name })}
                  >
                    <Pencil size={14} strokeWidth={2} aria-hidden="true" />
                    <span>{tUi('action_edit')}</span>
                  </button>
                )}
                {onDeleteAsset && (
                  <button
                    type="button"
                    disabled={isBusy || a.status !== 'disposed'}
                    title={a.status !== 'disposed' ? tUi('delete_requires_disposed') : undefined}
                    onClick={() => onDeleteAsset(a.id)}
                    className="inline-flex min-h-11 items-center gap-1 px-3 rounded-lg border border-danger text-xs font-semibold text-danger-text disabled:opacity-40 disabled:cursor-not-allowed"
                    aria-label={tUi('delete_aria', { name: a.name })}
                  >
                    <Trash2 size={14} strokeWidth={2} aria-hidden="true" />
                    <span>{tUi('action_delete')}</span>
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Desktop table */}
      <div className="hidden md:block w-full overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead className="sticky top-0 z-10 whitespace-nowrap bg-surface-highlight">
            <tr className="border-b border-border text-xs uppercase text-text-secondary font-semibold">
              {renderSortableHeader('name', tUi('col_asset_name'), 'left')}
              {renderSortableHeader('category', tUi('col_category'), 'left')}
              {renderSortableHeader('purchaseDate', tUi('col_purchase_date'), 'left')}
              {renderSortableHeader('purchaseValue', tUi('col_purchase_value'), 'right')}
              {renderSortableHeader('location', tUi('col_location'), 'left')}
              {renderSortableHeader('status', tUi('col_status'), 'left')}
              <th scope="col" className="text-right py-3 px-4">
                {tUi('col_action')}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filteredCount === 0 ? (
              <tr>
                <td colSpan={7} className="p-8 text-center">
                  <ManagerAssetsRegisterEmptyState>
                    <Package size={36} strokeWidth={1.75} className="text-text-secondary" aria-hidden="true" />
                    <p className="text-xs font-medium text-text-secondary">
                      {searchQuery ? tUi('empty_filtered') : tUi('empty_default')}
                    </p>
                  </ManagerAssetsRegisterEmptyState>
                </td>
              </tr>
            ) : (
              paginated.map((a) => (
                <ManagerAssetsRegisterTableRow
                  key={a.id}
                  asset={a}
                  formatCurrency={formatCurrency}
                  categoryLabel={categoryLabel}
                  statusLabel={statusLabel}
                  onViewDetails={onViewDetails}
                  onEditAsset={onEditAsset}
                  onToggleStatus={onToggleStatus}
                  onDeleteAsset={onDeleteAsset}
                  isBusy={isBusy}
                />
              ))
            )}
          </tbody>
        </table>
      </div>

      <ManagerAssetsRegisterTablePagination
        totalRows={totalRows}
        startItem={startItem}
        endItem={endItem}
        effectivePage={effectivePage}
        pageCount={pageCount}
        pageSize={pageSize}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
      />
    </div>
  );
}

export default ManagerAssetsRegisterTable;
