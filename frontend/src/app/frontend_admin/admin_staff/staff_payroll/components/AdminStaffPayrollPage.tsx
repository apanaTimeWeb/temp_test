'use client';

import { AdminStaffPayrollCreateButton } from '@/app/frontend_admin/admin_staff/staff_payroll/components/AdminStaffPayrollCreateButton';
import { AdminStaffPayrollDisburseConfirmModal } from '@/app/frontend_admin/admin_staff/staff_payroll/components/AdminStaffPayrollDisburseConfirmModal';
import { AdminStaffPayrollKpiOverview } from '@/app/frontend_admin/admin_staff/staff_payroll/components/AdminStaffPayrollKpiOverview';
import { AdminStaffPayrollSalarySlipModal } from '@/app/frontend_admin/admin_staff/staff_payroll/components/AdminStaffPayrollSalarySlipModal';
import { AdminStaffPayrollTable } from '@/app/frontend_admin/admin_staff/staff_payroll/components/AdminStaffPayrollTable';
import { useAdminStaffPayroll } from '@/app/frontend_admin/admin_staff/staff_payroll/hooks/useAdminStaffPayroll';
import {
  exportStaffPayrollCsv,
  exportStaffPayrollExcel,
} from '@/app/frontend_admin/admin_staff/staff_payroll/utils/adminStaffPayrollExports';
import { AlertCircle, CheckCheck, DollarSign, Download, FileSpreadsheet, RefreshCw } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Toaster } from '@/lib/toast';

export function AdminStaffPayrollPage() {
  const t = useTranslations('ADMIN_STAFF_PAYROLL');
  const locale = useLocale();
  const model = useAdminStaffPayroll();
  const pendingCount = model.records.filter((r) => r.status === 'PENDING').length;

  return (
    <div className="space-y-6">
      <Toaster position="bottom-right" richColors closeButton />

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border pb-4">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold text-text-secondary">
              <DollarSign className="h-3.5 w-3.5 text-primary-text" />
              {t('BADGE_COMPENSATION')}
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">{t('PAGE_TITLE')}</h1>
          <p className="text-sm text-text-secondary">{t('PAGE_SUBTITLE')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <AdminStaffPayrollCreateButton onSuccess={model.refetch} />
          <button
            type="button"
            data-testid="admin-staff-payroll-bulk-disburse-btn"
            onClick={model.handleBulkDisburse}
            disabled={pendingCount === 0 || model.isDisbursing}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-success px-3.5 py-2 text-xs font-semibold text-on-success shadow-md hover:opacity-90 motion-safe:transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            title={t('TITLE_BULK_DISBURSE')}
          >
            <CheckCheck size={14} />
            <span>{model.isDisbursing ? t('BTN_DISBURSING') : t('BTN_BULK_DISBURSE', { count: pendingCount })}</span>
          </button>
          <button
            type="button"
            data-testid="admin-staff-payroll-export-csv-btn"
            onClick={() => exportStaffPayrollCsv(model.records, model.filters.selectedMonth)}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus motion-safe:transition-colors shadow-card"
            title={t('TITLE_EXPORT_CSV')}
          >
            <Download size={13} className="text-text-secondary" />
            <span>{t('BTN_EXPORT_CSV')}</span>
          </button>
          <button
            type="button"
            data-testid="admin-staff-payroll-export-excel-btn"
            onClick={() => exportStaffPayrollExcel(model.records, model.filters.selectedMonth, locale)}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-success bg-success-bg px-3 py-2 text-xs font-semibold text-success-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus motion-safe:transition-colors shadow-card"
            title={typeof t.has === 'function' && t.has('TITLE_EXPORT_EXCEL_CSV') ? t('TITLE_EXPORT_EXCEL_CSV') : 'Export Payroll Register as Excel-compatible CSV'}
          >
            <FileSpreadsheet size={13} />
            <span>{t('BTN_EXPORT_EXCEL')}</span>
          </button>
        </div>
      </div>

      {model.isError && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-danger bg-danger-bg p-4 text-sm text-danger-text sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{model.errorMessage || t('TOAST_LOAD_ERROR')}</span>
          </div>
          <button
            type="button"
            data-testid="admin-staff-payroll-retry-btn"
            onClick={model.refetch}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-danger bg-card px-3.5 py-2 text-xs font-semibold text-danger-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            <RefreshCw size={13} />
            <span>{t('ERR_RETRY')}</span>
          </button>
        </div>
      )}

      <AdminStaffPayrollKpiOverview model={model} />

      {model.isLoading ? (
        <div
          aria-busy="true"
          className="space-y-3 rounded-2xl border border-border bg-card p-6"
        >
          <div className="h-5 w-48 motion-safe:animate-pulse rounded bg-surface" />
          <div className="h-12 w-full motion-safe:animate-pulse rounded bg-surface" />
          <div className="h-12 w-full motion-safe:animate-pulse rounded bg-surface" />
          <div className="h-12 w-full motion-safe:animate-pulse rounded bg-surface" />
        </div>
      ) : (
        <AdminStaffPayrollTable
          records={model.records}
          isUpdatingStatus={model.isUpdatingStatus}
          onOpenSlip={model.setSelectedRecordForSlip}
          onOpenDisburse={model.setSelectedRecordForDisbursal}
          onToggleHoldStatus={model.handleToggleHoldStatus}
        />
      )}

      <AdminStaffPayrollDisburseConfirmModal
        record={model.selectedRecordForDisbursal}
        isOpen={model.selectedRecordForDisbursal !== null}
        onClose={() => model.setSelectedRecordForDisbursal(null)}
        onConfirm={model.handleDisburseConfirm}
      />

      <AdminStaffPayrollSalarySlipModal
        record={model.selectedRecordForSlip}
        isOpen={model.selectedRecordForSlip !== null}
        onClose={() => model.setSelectedRecordForSlip(null)}
      />
    </div>
  );
}
export default AdminStaffPayrollPage;
