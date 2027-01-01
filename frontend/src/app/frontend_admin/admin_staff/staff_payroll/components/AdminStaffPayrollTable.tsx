'use client';

import { AdminStaffPayrollHoldButton } from '@/app/frontend_admin/admin_staff/staff_payroll/components/AdminStaffPayrollHoldButton';
import type { StaffSalaryRecord } from '@/app/frontend_admin/admin_staff/staff_payroll/schemas/AdminStaffPayrollSchema';
import { sharePayrollSlipWhatsApp } from '@/app/frontend_admin/admin_staff/staff_payroll/utils/adminStaffPayrollExports';
import { formatAdminStaffPayrollCurrency } from '@/app/frontend_admin/admin_staff/staff_payroll/utils/formatAdminStaffPayrollCurrency';
import { AdminTablePagination } from '@/app/frontend_admin/components/ui/table/AdminTablePagination';
import { AlertCircle, ArrowDown, ArrowUp, ArrowUpDown, Building2, CheckCircle2, Clock, CreditCard, FileText, MessageSquare, Pencil, Send } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';

interface Props {
  records: StaffSalaryRecord[];
  isUpdatingStatus?: boolean;
  onOpenSlip: (record: StaffSalaryRecord) => void;
  onOpenDisburse: (record: StaffSalaryRecord) => void;
  onOpenEdit?: (record: StaffSalaryRecord) => void;
  onToggleHoldStatus?: (record: StaffSalaryRecord) => void;
}

type PayrollSortField = 'staffName' | 'branchName' | 'baseSalary' | 'allowances' | 'deductions' | 'netPayable' | 'status';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0];
  if (!first) return 'ST';
  const last = parts[parts.length - 1];
  return parts.length === 1 || !last ? first.slice(0, 2).toUpperCase() : `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
}

function getRoleBadge(role: string): string {
  const lower = role.toLowerCase();
  if (lower.includes('manager')) return 'bg-info-bg text-info-text border-info';
  if (lower.includes('supervisor')) return 'bg-purple-bg text-purple-text border-purple-text';
  if (lower.includes('assistant') || lower.includes('attendant')) return 'bg-success-bg text-success-text border-success';
  return 'bg-surface text-text-secondary border-border';
}

const STATUS_CONFIG: Record<'DISBURSED' | 'PENDING' | 'ON_HOLD', { bg: string; text: string; border: string; dot: string }> = {
  DISBURSED: { bg: 'bg-success-bg', text: 'text-success-text', border: 'border-success', dot: 'bg-success shadow-sm' },
  PENDING: { bg: 'bg-warning-bg', text: 'text-warning-text', border: 'border-warning', dot: 'bg-warning motion-safe:animate-pulse' },
  ON_HOLD: { bg: 'bg-info-bg', text: 'text-info-text', border: 'border-info', dot: 'bg-info' },
};

function toLocalIsoDate(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const dt = new Date(trimmed);
  if (Number.isNaN(dt.getTime())) return null;
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

export function AdminStaffPayrollTable({ records, isUpdatingStatus = false, onOpenSlip, onOpenDisburse, onOpenEdit, onToggleHoldStatus }: Props) {
  const t = useTranslations('ADMIN_STAFF_PAYROLL');
  const [sortField, setSortField] = useState<PayrollSortField | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  const toggleSort = (field: PayrollSortField) => {
    setPage(0);
    if (sortField === field) setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    else { setSortField(field); setSortDirection('asc'); }
  };

  const dateFilteredRecords = useMemo(() => {
    if (!dateFrom && !dateTo) return records;
    return records.filter((r) => {
      const d = toLocalIsoDate(r.disbursedAt);
      if (!d) return false;
      if (dateFrom && d < dateFrom) return false;
      if (dateTo && d > dateTo) return false;
      return true;
    });
  }, [records, dateFrom, dateTo]);

  const sortedRecords = useMemo(() => {
    if (!sortField) return dateFilteredRecords;
    return [...dateFilteredRecords].sort((a, b) => {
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
  }, [dateFilteredRecords, sortField, sortDirection]);

  const effectivePageCount = Math.max(1, Math.ceil(sortedRecords.length / pageSize));
  const currentPage = Math.min(page, effectivePageCount - 1);

  const paginatedRecords = useMemo(
    () => sortedRecords.slice(currentPage * pageSize, (currentPage + 1) * pageSize),
    [sortedRecords, currentPage, pageSize]
  );

  const renderSortableHeader = (field: PayrollSortField, label: string, align: 'left' | 'right' = 'left') => {
    const isActive = sortField === field;
    return (
      <th scope="col" aria-sort={isActive ? (sortDirection === 'asc' ? 'ascending' : 'descending') : undefined} className={`px-3.5 py-2.5 whitespace-nowrap ${align === 'right' ? 'text-end' : 'text-start'}`}>
        <button
          type="button"
          onClick={() => toggleSort(field)}
          className={`group inline-flex min-h-11 items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded px-1 -mx-1 cursor-pointer motion-safe:transition-colors ${align === 'right' ? 'ms-auto' : ''}`}
          aria-label={`${label}, sort ${isActive ? (sortDirection === 'asc' ? 'descending' : 'ascending') : 'ascending'}`}
        >
          <span>{label}</span>
          {isActive ? (
            sortDirection === 'asc' ? <ArrowUp className="text-success-text font-bold shrink-0" size={13} aria-hidden="true" /> : <ArrowDown className="text-success-text font-bold shrink-0" size={13} aria-hidden="true" />
          ) : (
            <ArrowUpDown className="text-text-secondary opacity-40 group-hover:opacity-100 motion-safe:transition-opacity shrink-0" size={13} aria-hidden="true" />
          )}
        </button>
      </th>
    );
  };

  if (records.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card p-12 text-center">
        <CreditCard className="h-10 w-10 text-text-secondary" />
        <h3 className="mt-3 text-base font-semibold text-text-primary">{t('TABLE_EMPTY_TITLE')}</h3>
        <p className="mt-1 text-sm text-text-secondary">{t('TABLE_EMPTY_DESC')}</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-xl">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-text-secondary">Disbursed Date:</span>
          <label className="inline-flex items-center gap-1.5 text-xs text-text-secondary">
            <span>From</span>
            <input id="adm-staff-payroll-table-date-from" name="adm-staff-payroll-table-date-from" type="date" data-testid="admin_staff_payroll-date-from" aria-label="Filter disbursed date from" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setPage(0); }} className="min-h-11 rounded-lg border border-border bg-input px-2.5 py-1.5 text-xs font-mono text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring" />
          </label>
          <label className="inline-flex items-center gap-1.5 text-xs text-text-secondary">
            <span>To</span>
            <input id="adm-staff-payroll-table-date-to" name="adm-staff-payroll-table-date-to" type="date" data-testid="admin_staff_payroll-date-to" aria-label="Filter disbursed date to" value={dateTo} onChange={(e) => { setDateTo(e.target.value); setPage(0); }} className="min-h-11 rounded-lg border border-border bg-input px-2.5 py-1.5 text-xs font-mono text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring" />
          </label>
          {(dateFrom || dateTo) && (
            <button type="button" data-testid="admin_staff_payroll-clear-dates" onClick={() => { setDateFrom(''); setDateTo(''); setPage(0); }} className="min-h-11 rounded-lg border border-border bg-surface-highlight px-2.5 py-1.5 text-xs font-semibold text-text-secondary hover:text-text-primary cursor-pointer">
              Clear Dates
            </button>
          )}
        </div>
        {(dateFrom || dateTo) && (
          <span className="text-xs font-semibold text-text-secondary">{sortedRecords.length} / {records.length}</span>
        )}
      </div>
      {sortedRecords.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-10 text-center">
          <CreditCard className="h-8 w-8 text-text-secondary" />
          <p className="mt-2 text-sm font-semibold text-text-primary">{t('TABLE_EMPTY_TITLE')}</p>
        </div>
      ) : (
      <>
      <div className="space-y-3 p-3 md:hidden" aria-label={t('COL_STAFF')}>
        {paginatedRecords.map((r) => {
          const isDisbursed = r.status === 'DISBURSED';
          const statusConf = STATUS_CONFIG[r.status] || STATUS_CONFIG.PENDING;
          return (
            <article key={`m-${r.id}`} data-testid={`admin_staff_payroll-card-${r.id}`} className="rounded-xl border border-border bg-surface-highlight p-4 space-y-3 shadow-card">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="h-9 w-9 rounded-full bg-info-bg border border-info flex items-center justify-center text-info-text font-bold text-xs shrink-0">{getInitials(r.staffName)}</div>
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-text-primary truncate">{r.staffName}</div>
                    <div className="text-xs text-text-secondary truncate">{r.role} · {r.branchName}</div>
                  </div>
                </div>
                <span className={`shrink-0 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold ${statusConf.bg} ${statusConf.text} ${statusConf.border}`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${statusConf.dot}`} />
                  <span>{t(`STATUS_${r.status}`)}</span>
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 rounded-lg border border-border bg-card p-2.5 text-xs">
                <div><span className="text-text-secondary block">{t('COL_BASE_SALARY')}</span><span className="font-mono font-semibold text-text-primary">{formatAdminStaffPayrollCurrency(r.baseSalary, 0, undefined, r.currency)}</span></div>
                <div className="text-end"><span className="text-text-secondary block">{t('COL_NET_PAYABLE')}</span><span className="font-mono font-bold text-success-text">{formatAdminStaffPayrollCurrency(r.netPayable, 0, undefined, r.currency)}</span></div>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-border">
                <button type="button" data-testid={`admin_staff_payroll-m-wa-${r.id}`} onClick={() => sharePayrollSlipWhatsApp(r, r.staffPhone ?? undefined)} aria-label={t('TITLE_WA_SLIP')} className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-success bg-success-bg px-3 py-2 text-xs font-semibold text-success-text hover:opacity-90">
                  <MessageSquare size={14} aria-hidden="true" /><span>{t('ACTION_WA_SHORT')}</span>
                </button>
                <button type="button" data-testid={`admin_staff_payroll-m-slip-${r.id}`} onClick={() => onOpenSlip(r)} aria-label={t('ACTION_SLIP')} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-surface px-3 py-2 text-xs font-semibold text-text-primary hover:bg-card-hover">
                  <FileText size={14} aria-hidden="true" /><span>{t('ACTION_SLIP_SHORT')}</span>
                </button>
                {onOpenEdit && r.status === 'PENDING' && (
                  <button type="button" data-testid={`admin_staff_payroll-m-edit-${r.id}`} onClick={() => onOpenEdit(r)} aria-label={typeof t.has === 'function' && t.has('ACTION_EDIT') ? t('ACTION_EDIT') : 'Edit Payroll'} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover cursor-pointer">
                    <Pencil size={13} aria-hidden="true" /><span>{typeof t.has === 'function' && t.has('ACTION_EDIT_SHORT') ? t('ACTION_EDIT_SHORT') : 'Edit'}</span>
                  </button>
                )}
                <AdminStaffPayrollHoldButton record={r} disabled={isUpdatingStatus} compact testId={`admin_staff_payroll-m-hold-${r.id}`} onToggleHoldStatus={onToggleHoldStatus} />
                <button type="button" data-testid={`admin_staff_payroll-m-disburse-${r.id}`} disabled={r.status !== 'PENDING' || isUpdatingStatus} onClick={() => onOpenDisburse(r)} aria-label={r.status === 'ON_HOLD' ? t('HOLD_DISBURSE_BLOCKED') : t('ACTION_DISBURSE')} title={r.status === 'ON_HOLD' ? t('HOLD_DISBURSE_BLOCKED') : t('ACTION_DISBURSE')} className={`ms-auto inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${r.status !== 'PENDING' || isUpdatingStatus ? 'bg-surface border border-border text-text-disabled cursor-not-allowed' : 'bg-success hover:opacity-90 text-on-success cursor-pointer'}`}>
                  {isDisbursed ? <CheckCircle2 size={14} aria-hidden="true" /> : <Send size={14} aria-hidden="true" />}
                  <span>{isDisbursed ? t('ACTION_PAID') : r.status === 'ON_HOLD' ? t('STATUS_ON_HOLD') : t('ACTION_DISBURSE_SHORT')}</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
      <div className="hidden w-full overflow-x-auto md:block">
        <table className="w-full text-start text-xs border-collapse">
          <thead className="border-b border-border bg-surface text-xs font-bold uppercase tracking-wider text-text-secondary">
            <tr>
              {renderSortableHeader('staffName', t('COL_STAFF'))}
              {renderSortableHeader('branchName', t('COL_BRANCH'))}
              {renderSortableHeader('baseSalary', t('COL_BASE_SALARY'), 'right')}
              {renderSortableHeader('allowances', t('COL_ALLOWANCES'), 'right')}
              {renderSortableHeader('deductions', t('COL_DEDUCTIONS'), 'right')}
              {renderSortableHeader('netPayable', t('COL_NET_PAYABLE'), 'right')}
              {renderSortableHeader('status', t('COL_STATUS'))}
              <th scope="col" className="px-3.5 py-2.5 whitespace-nowrap text-xs font-bold uppercase tracking-wider text-text-secondary">{t('COL_PAYMENT_INFO')}</th>
              <th scope="col" className="px-3.5 py-2.5 text-end whitespace-nowrap text-xs font-bold uppercase tracking-wider text-text-secondary">{t('COL_ACTIONS')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {paginatedRecords.map((r) => {
              const isDisbursed = r.status === 'DISBURSED';
              const statusConf = STATUS_CONFIG[r.status] || STATUS_CONFIG.PENDING;

              return (
                <tr key={r.id} className="motion-safe:transition-colors hover:bg-surface-hover">
                  <td className="px-3.5 py-2.5 font-medium">
                    <div className="flex items-center gap-2.5 min-w-48">
                      <div className="h-8 w-8 rounded-full bg-info-bg border border-info flex items-center justify-center text-info-text font-bold text-xs shrink-0 shadow-inner">
                        {getInitials(r.staffName)}
                      </div>
                      <div className="min-w-0">
                        <span className="font-bold text-xs text-text-primary block truncate">{r.staffName}</span>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="font-mono text-xs text-text-secondary font-medium">{r.staffId}</span>
                          <span className={`text-xs font-medium border px-1.5 py-0.5 rounded-md truncate max-w-32 ${getRoleBadge(r.role)}`}>{r.role}</span>
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-3.5 py-2.5 text-text-secondary whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5 text-xs rounded-lg bg-surface border border-border px-2 py-0.5 font-medium text-text-primary">
                      <Building2 size={12} className="text-info-text shrink-0" /><span>{r.branchName}</span>
                    </span>
                  </td>
                  <td className="px-3.5 py-2.5 text-end font-mono text-xs text-text-primary font-semibold whitespace-nowrap">{formatAdminStaffPayrollCurrency(r.baseSalary, 0, undefined, r.currency)}</td>
                  <td className="px-3.5 py-2.5 text-end font-mono text-xs text-success-text font-bold whitespace-nowrap">+{formatAdminStaffPayrollCurrency(r.allowances, 0, undefined, r.currency)}</td>
                  <td className="px-3.5 py-2.5 text-end font-mono text-xs whitespace-nowrap">
                    {r.deductions > 0 ? <span className="font-bold text-danger-text">-{formatAdminStaffPayrollCurrency(r.deductions, 0, undefined, r.currency)}</span> : <span className="text-text-secondary font-normal">{formatAdminStaffPayrollCurrency(0, 0, undefined, r.currency)}</span>}
                    {r.advanceSalaryDeduction > 0 && <div className="text-xs text-text-secondary font-sans font-normal mt-0.5">({t('ADV_PREFIX').replace(/:+\s*$/, '')}: -{formatAdminStaffPayrollCurrency(r.advanceSalaryDeduction, 0, undefined, r.currency)})</div>}
                  </td>
                  <td className="px-3.5 py-2.5 text-end whitespace-nowrap">
                    <span className="inline-flex items-center justify-end px-2.5 py-1 rounded-lg bg-success-bg border border-success font-mono text-xs font-bold text-success-text shadow-card">{formatAdminStaffPayrollCurrency(r.netPayable, 0, undefined, r.currency)}</span>
                  </td>
                  <td className="px-3.5 py-2.5 whitespace-nowrap">
                    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap shadow-card ${statusConf.bg} ${statusConf.text} ${statusConf.border}`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${statusConf.dot}`} />
                      <span>{t(`STATUS_${r.status}`)}</span>
                    </span>
                  </td>
                  <td className="px-3.5 py-2.5 text-text-secondary whitespace-nowrap">
                    {isDisbursed ? (
                      <div className="text-xs space-y-0.5">
                        <span className="inline-flex items-center gap-1 font-semibold text-text-primary"><CreditCard size={12} className="text-success-text" /><span>{r.paymentMethod?.replace('_', ' ')}</span></span>
                        {r.transactionRef && <span className="block font-mono text-xs text-text-secondary truncate max-w-36">{r.transactionRef}</span>}
                      </div>
                    ) : r.status === 'PENDING' ? (
                      <span className="inline-flex items-center gap-1 text-xs text-warning-text font-medium bg-warning-bg border border-warning px-2 py-0.5 rounded-md"><Clock size={11} /><span>{t('AWAITING_AUTH')}</span></span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs text-info-text font-medium bg-info-bg border border-info px-2 py-0.5 rounded-md" title={t('HOLD_DISBURSE_BLOCKED')}><AlertCircle size={11} aria-hidden="true" /><span>{t('HOLD_REVIEW')}</span></span>
                    )}
                  </td>
                  <td className="px-3.5 py-2.5 text-end whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1.5">
                      <button type="button" data-testid={`admin_staff_payroll-wa-${r.id}`} onClick={() => sharePayrollSlipWhatsApp(r, r.staffPhone ?? undefined)} title={t('TITLE_WA_SLIP')} aria-label={t('TITLE_WA_SLIP')} className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-success bg-success-bg px-2.5 py-2 text-xs font-semibold text-success-text hover:opacity-90 motion-safe:transition-all cursor-pointer shadow-card">
                        <MessageSquare size={13} /><span className="hidden xl:inline">{t('ACTION_WA_SHORT')}</span>
                      </button>
                      <button type="button" data-testid={`admin_staff_payroll-slip-${r.id}`} onClick={() => onOpenSlip(r)} title={t('ACTION_SLIP')} aria-label={t('ACTION_SLIP')} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-surface px-3 py-2 text-xs font-semibold text-text-primary hover:bg-card-hover motion-safe:transition-all cursor-pointer shadow-card">
                        <FileText size={13} /><span className="hidden sm:inline">{t('ACTION_SLIP_SHORT')}</span>
                      </button>
                      {onOpenEdit && r.status === 'PENDING' && (
                        <button type="button" data-testid={`admin_staff_payroll-edit-${r.id}`} onClick={() => onOpenEdit(r)} title={typeof t.has === 'function' && t.has('ACTION_EDIT') ? t('ACTION_EDIT') : 'Edit Payroll'} aria-label={typeof t.has === 'function' && t.has('ACTION_EDIT') ? t('ACTION_EDIT') : 'Edit Payroll'} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-card px-2.5 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover cursor-pointer shadow-card">
                          <Pencil size={13} aria-hidden="true" /><span className="hidden xl:inline">{typeof t.has === 'function' && t.has('ACTION_EDIT_SHORT') ? t('ACTION_EDIT_SHORT') : 'Edit'}</span>
                        </button>
                      )}
                      <AdminStaffPayrollHoldButton record={r} disabled={isUpdatingStatus} testId={`admin_staff_payroll-hold-${r.id}`} onToggleHoldStatus={onToggleHoldStatus} />
                      <button
                        type="button"
                        data-testid={`admin_staff_payroll-disburse-${r.id}`}
                        disabled={r.status !== 'PENDING' || isUpdatingStatus}
                        onClick={() => onOpenDisburse(r)}
                        title={r.status === 'ON_HOLD' ? t('HOLD_DISBURSE_BLOCKED') : t('ACTION_DISBURSE')}
                        aria-label={r.status === 'ON_HOLD' ? t('HOLD_DISBURSE_BLOCKED') : t('ACTION_DISBURSE')}
                        className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold motion-safe:transition-all shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                          r.status !== 'PENDING' || isUpdatingStatus ? 'bg-surface border border-border text-text-disabled cursor-not-allowed' : 'bg-success hover:opacity-90 text-on-success cursor-pointer'
                        }`}
                      >
                        {isDisbursed ? <CheckCircle2 size={13} /> : <Send size={13} />}
                        <span>{isDisbursed ? t('ACTION_PAID') : r.status === 'ON_HOLD' ? t('STATUS_ON_HOLD') : t('ACTION_DISBURSE_SHORT')}</span>
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <AdminTablePagination
        page={currentPage}
        pageSize={pageSize}
        totalCount={sortedRecords.length}
        onPageChange={setPage}
        onPageSizeChange={(newPageSize) => { setPageSize(newPageSize); setPage(0); }}
        labels={{
          showing: t('PAGINATION_SHOWING'),
          of: t('PAGINATION_OF'),
          results: t('PAGINATION_RESULTS'),
          rowsPerPage: t('PAGINATION_ROWS_PER_PAGE'),
          previous: t('PAGINATION_PREVIOUS'),
          next: t('PAGINATION_NEXT'),
          page: t('PAGINATION_PAGE'),
        }}
      />
      </>
      )}
    </div>
  );
}
export default AdminStaffPayrollTable;
