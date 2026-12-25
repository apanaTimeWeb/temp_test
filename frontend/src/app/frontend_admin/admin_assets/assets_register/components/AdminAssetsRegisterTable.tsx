'use client';

import AdminAssetsRegisterEmptyState from '@/app/frontend_admin/admin_assets/assets_register/components/AdminAssetsRegisterEmptyState';
import type { AdminAssetRecord } from '@/app/frontend_admin/admin_assets/assets_register/types/AdminAssetsRegisterTypes';
import {
  formatAssetDate,
  formatPaiseToRupees,
  getDaysUntilExpiry,
  isExpiringSoon,
} from '@/app/frontend_admin/admin_assets/assets_register/utils/AdminAssetsRegisterFormatters';
import { AdminTablePagination } from '@/app/frontend_admin/components/ui/table/AdminTablePagination';
import { displayValue } from '@/lib/display_value';
import {
  AlertTriangle, ArrowDown, ArrowUp, ArrowUpDown, Building2, CalendarDays,
  CheckCircle2, Clock, Cpu, Eye, MapPin, ShieldCheck, Tag, Wrench,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useState } from 'react';

interface Props {
  records: AdminAssetRecord[];
  onManageAmc: (asset: AdminAssetRecord) => void;
  onViewDetail?: (asset: AdminAssetRecord) => void;
  onResetFilters: () => void;
}

type AssetSortField = 'name' | 'branchName' | 'category' | 'purchaseCost' | 'warrantyExpiryDate' | 'amcStatus' | 'vendorName' | 'status';

const STATUS_BADGE: Record<string, string> = {
  OPERATIONAL: 'border-success bg-success-bg text-success-text',
  MAINTENANCE_REQUIRED: 'border-warning bg-warning-bg text-warning-text',
  UNDER_REPAIR: 'border-warning bg-warning-bg text-warning-text',
};

export function AdminAssetsRegisterTable({ records, onManageAmc, onViewDetail, onResetFilters }: Props) {
  const t = useTranslations('ADMIN_ASSETS_REGISTER');
  const [sortField, setSortField] = useState<AssetSortField | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    if (page > 0 && page * pageSize >= records.length) {
      setPage(0);
    }
  }, [page, pageSize, records.length]);

  const toggleSort = (field: AssetSortField) => {
    setPage(0);
    if (sortField === field) setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    else { setSortField(field); setSortDirection('asc'); }
  };

  const sortedRecords = useMemo(() => {
    if (!sortField) return records;
    return [...records].sort((a, b) => {
      const aVal = a[sortField];
      const bVal = b[sortField];
      if (typeof aVal === 'string' && typeof bVal === 'string') {
        const cmp = aVal.localeCompare(bVal, undefined, { numeric: true, sensitivity: 'base' });
        return sortDirection === 'asc' ? cmp : -cmp;
      }
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return sortDirection === 'asc' ? aVal - bVal : bVal - aVal;
      }
      return 0;
    });
  }, [records, sortField, sortDirection]);

  const paginatedRecords = useMemo(
    () => sortedRecords.slice(page * pageSize, (page + 1) * pageSize),
    [sortedRecords, page, pageSize]
  );

  const renderSortableHeader = (field: AssetSortField, label: string, align: 'left' | 'right' | 'center' = 'left') => {
    const isActive = sortField === field;
    return (
      <th scope="col" aria-sort={isActive ? (sortDirection === 'asc' ? 'ascending' : 'descending') : undefined} className={`px-4 py-3.5 whitespace-nowrap ${align === 'right' ? 'text-right' : align === 'center' ? 'text-center' : 'text-left'}`}>
        <button
          type="button"
          onClick={() => toggleSort(field)}
          className={`group inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus rounded px-1 -mx-1 ${align === 'right' ? 'ml-auto' : align === 'center' ? 'mx-auto' : ''}`}
          aria-label={
            typeof t.has === 'function' && t.has((isActive && sortDirection === 'asc' ? 'TABLE_SORT.DESC' : 'TABLE_SORT.ASC') as Parameters<typeof t.has>[0])
              ? t((isActive && sortDirection === 'asc' ? 'TABLE_SORT.DESC' : 'TABLE_SORT.ASC') as Parameters<typeof t>[0], { label })
              : `${label}, sort ${isActive ? (sortDirection === 'asc' ? 'descending' : 'ascending') : 'ascending'}`
          }
        >
          <span>{label}</span>
          {isActive ? (
            sortDirection === 'asc' ? <ArrowUp className="text-primary-text font-bold shrink-0" size={14} aria-hidden="true" /> : <ArrowDown className="text-primary-text font-bold shrink-0" size={14} aria-hidden="true" />
          ) : (
            <ArrowUpDown className="text-text-secondary opacity-40 group-hover:opacity-100 motion-safe:transition-opacity shrink-0" size={14} aria-hidden="true" />
          )}
        </button>
      </th>
    );
  };

  if (records.length === 0) return <AdminAssetsRegisterEmptyState onResetFilters={onResetFilters} />;

  return (
    <div className="rounded-2xl border border-border bg-card shadow-card overflow-hidden">
      <div className="space-y-3 p-4 md:hidden" aria-label={t('TABLE.MOBILE_CARD_LIST_ARIA')}>
        {paginatedRecords.map((asset) => {
          const expiringSoon = isExpiringSoon(asset.warrantyExpiryDate);
          const daysLeft = getDaysUntilExpiry(asset.warrantyExpiryDate);
          return (
            <article
              key={asset.id}
              className="rounded-xl border border-border bg-surface-highlight p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-text-primary break-words">{asset.name}</p>
                  <p className="mt-0.5 text-xs text-text-secondary">
                    <span className="font-mono font-semibold text-primary-text">{asset.assetCode}</span> · {displayValue(asset.branchName)}
                  </p>
                  <p className="text-xs text-text-secondary">{displayValue(asset.locationWithinBranch)}</p>
                </div>
                <div className="text-right shrink-0">
                  <span className="font-mono text-sm font-bold text-text-primary">{formatPaiseToRupees(asset.purchaseCost)}</span>
                  <p className="text-xs text-text-secondary">{formatAssetDate(asset.warrantyExpiryDate)}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2 py-0.5 font-medium text-text-primary">
                  {t(`CATEGORIES.${asset.category}`)}
                </span>
                <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold border ${STATUS_BADGE[asset.status] ?? 'border-border bg-surface-highlight text-text-secondary'}`}>
                  {t(`STATUS.${asset.status}`)}
                </span>
                {expiringSoon ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-warning bg-warning-bg px-2 py-0.5 font-bold text-warning-text">
                    {t('TABLE.EXPIRES_IN', { days: daysLeft ?? 0 })}
                  </span>
                ) : daysLeft === null ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-border bg-surface-highlight px-2 py-0.5 font-medium text-text-secondary">—</span>
                ) : daysLeft < 0 ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-danger bg-danger-bg px-2 py-0.5 font-semibold text-danger-text">
                    {t('TABLE.EXPIRED')}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full border border-success bg-success-bg px-2 py-0.5 font-semibold text-success-text">
                    {t('TABLE.VALID')}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5 text-xs">
                <span className="text-text-secondary truncate">
                  {t('TABLE.VENDOR')}: <strong className="text-text-primary">{displayValue(asset.vendorName)}</strong>
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onViewDetail && onViewDetail(asset)}
                    aria-label={`${t('ACTIONS.VIEW_CARD')} ${asset.name}`}
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border bg-card px-2.5 text-primary-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                  >
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onManageAmc(asset)}
                    aria-label={`${t('ACTIONS.MANAGE_AMC')} for ${asset.name}`}
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border bg-card px-2.5 text-warning-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                  >
                    <Wrench size={16} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
      <div className="hidden md:block w-full overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse" aria-label={t('TITLE')}>
          <thead>
            <tr className="border-b border-border bg-surface-highlight text-xs font-semibold text-text-secondary uppercase tracking-wider">
              {renderSortableHeader('name', t('TABLE.ASSET'))}
              {renderSortableHeader('branchName', t('TABLE.BRANCH'))}
              {renderSortableHeader('category', t('TABLE.CATEGORY'))}
              {renderSortableHeader('purchaseCost', t('TABLE.PURCHASE'), 'right')}
              {renderSortableHeader('warrantyExpiryDate', t('TABLE.WARRANTY_EXPIRY'))}
              {renderSortableHeader('amcStatus', t('TABLE.AMC_STATUS'), 'center')}
              {renderSortableHeader('vendorName', t('TABLE.VENDOR'))}
              {renderSortableHeader('status', t('TABLE.STATUS'), 'center')}
              <th scope="col" className="px-4 py-3.5 text-center whitespace-nowrap">{t('TABLE.ACTIONS')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-text-primary">
            {paginatedRecords.map((asset) => {
              const expiringSoon = isExpiringSoon(asset.warrantyExpiryDate);
              const daysLeft = getDaysUntilExpiry(asset.warrantyExpiryDate);
              return (
                <tr key={asset.id} className="hover:bg-surface-hover even:bg-surface-zebra motion-safe:transition-colors group">
                  <td className="px-4 py-3.5 min-w-56">
                    <div className="flex items-start gap-2.5">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-border-focus bg-primary-subtle text-primary-text shrink-0 mt-0.5">
                        <Cpu className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-text-primary text-sm leading-snug">{asset.name}</p>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                          <span className="font-mono px-2 py-0.5 rounded-md border border-border-focus bg-primary-subtle text-primary-text font-semibold">{asset.assetCode}</span>
                          {asset.serialNumber && <span className="font-mono text-text-secondary text-xs">SN: {asset.serialNumber}</span>}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap min-w-44">
                    <div className="flex items-center gap-1.5">
                      <Building2 size={14} className="text-success-text shrink-0" aria-hidden="true" />
                      <span className="font-bold text-text-primary text-xs">{asset.branchName}</span>
                    </div>
                    <div className="mt-1 inline-flex items-center gap-1 text-xs text-text-secondary">
                      <MapPin size={11} className="text-text-secondary shrink-0" aria-hidden="true" />
                      <span className="truncate max-w-40" title={asset.locationWithinBranch}>{asset.locationWithinBranch}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-highlight px-2.5 py-1 text-xs font-semibold text-text-primary shadow-card">
                      <Tag size={12} className="text-primary-text shrink-0" aria-hidden="true" />
                      {t(`CATEGORIES.${asset.category}`)}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right whitespace-nowrap">
                    <p className="font-mono font-bold text-text-primary text-sm">{formatPaiseToRupees(asset.purchaseCost)}</p>
                    <p className="text-xs text-text-secondary mt-0.5">{formatAssetDate(asset.purchaseDate)}</p>
                    {asset.currentBookValue > 0 && <p className="text-xs text-text-secondary mt-0.5">Book: {formatPaiseToRupees(asset.currentBookValue)}</p>}
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap min-w-36">
                    <div className="flex items-center gap-1.5">
                      <CalendarDays size={13} className="text-text-secondary" aria-hidden="true" />
                      <span className="font-mono text-xs text-text-primary font-medium">{formatAssetDate(asset.warrantyExpiryDate)}</span>
                    </div>
                    <div className="mt-1">
                      {expiringSoon ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-warning bg-warning-bg px-2 py-0.5 text-xs font-bold text-warning-text">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          {t('TABLE.EXPIRES_IN', { days: daysLeft ?? 0 })}
                        </span>
                      ) : daysLeft === null ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-border bg-surface-highlight px-2 py-0.5 text-xs font-medium text-text-secondary">—</span>
                      ) : daysLeft < 0 ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-danger bg-danger-bg px-2 py-0.5 text-xs font-semibold text-danger-text">{t('TABLE.EXPIRED')}</span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full border border-success bg-success-bg px-2 py-0.5 text-xs font-semibold text-success-text">
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                          {t('TABLE.VALID')}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-center whitespace-nowrap">
                    {asset.amcStatus === 'NOT_APPLICABLE' ? (
                      <span className="text-text-secondary text-xs">—</span>
                    ) : (
                      <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold shadow-card ${asset.amcStatus === 'ACTIVE_AMC' ? 'border-success bg-success-bg text-success-text' : asset.amcStatus === 'UNDER_WARRANTY' ? 'border-info bg-info-bg text-info-text' : 'border-danger bg-danger-bg text-danger-text'}`}>
                        {asset.amcStatus === 'EXPIRED_NO_AMC' ? <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> : <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                        <span>{t(`AMC_STATUS.${asset.amcStatus}`)}</span>
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap min-w-40">
                    <p className="font-bold text-text-primary text-xs">{asset.vendorName}</p>
                    <span className="mt-1 block text-xs font-mono text-text-secondary">{asset.vendorContact}</span>
                  </td>
                  <td className="px-4 py-3.5 text-center whitespace-nowrap">
                    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold border ${STATUS_BADGE[asset.status] ?? 'border-border bg-surface-highlight text-text-secondary'}`}>
                      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
                      {t(`STATUS.${asset.status}`)}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-center whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button type="button" onClick={() => onViewDetail && onViewDetail(asset)} title={t('ACTIONS.VIEW_CARD')} aria-label={`${t('ACTIONS.VIEW_CARD')} for ${asset.name}`} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border bg-card p-1.5 text-primary-text hover:bg-surface-hover hover:border-border-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus motion-safe:transition-colors shadow-card">
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button type="button" onClick={() => onManageAmc(asset)} title={t('ACTIONS.MANAGE_AMC')} aria-label={`${t('ACTIONS.MANAGE_AMC')} for ${asset.name}`} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border bg-card p-1.5 text-warning-text hover:bg-surface-hover hover:border-warning focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus motion-safe:transition-colors shadow-card">
                        <Wrench size={16} aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="border-t border-border p-4 bg-surface-highlight">
        <AdminTablePagination page={page} pageSize={pageSize} totalRows={sortedRecords.length} onPageChange={setPage} onPageSizeChange={setPageSize} />
      </div>
    </div>
  );
}

export default AdminAssetsRegisterTable;
