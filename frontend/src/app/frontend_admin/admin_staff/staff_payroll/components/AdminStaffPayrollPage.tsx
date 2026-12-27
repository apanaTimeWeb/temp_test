'use client';

import { autoGenerateAdminStaffPayroll } from '@/app/frontend_admin/admin_staff/staff_payroll/api/admin_staff_payroll.api';
import { AdminStaffPayrollCreateButton } from '@/app/frontend_admin/admin_staff/staff_payroll/components/AdminStaffPayrollCreateButton';
import { AdminStaffPayrollDisburseConfirmModal } from '@/app/frontend_admin/admin_staff/staff_payroll/components/AdminStaffPayrollDisburseConfirmModal';
import { AdminStaffPayrollEditModal } from '@/app/frontend_admin/admin_staff/staff_payroll/components/AdminStaffPayrollEditModal';
import { AdminStaffPayrollKpiOverview } from '@/app/frontend_admin/admin_staff/staff_payroll/components/AdminStaffPayrollKpiOverview';
import { AdminStaffPayrollSalarySlipModal } from '@/app/frontend_admin/admin_staff/staff_payroll/components/AdminStaffPayrollSalarySlipModal';
import { AdminStaffPayrollTable } from '@/app/frontend_admin/admin_staff/staff_payroll/components/AdminStaffPayrollTable';
import { useAdminStaffPayroll } from '@/app/frontend_admin/admin_staff/staff_payroll/hooks/useAdminStaffPayroll';
import type { StaffSalaryRecord } from '@/app/frontend_admin/admin_staff/staff_payroll/schemas/AdminStaffPayrollSchema';
import {
  exportStaffPayrollCsv,
  exportStaffPayrollExcel,
} from '@/app/frontend_admin/admin_staff/staff_payroll/utils/adminStaffPayrollExports';
import { toLocalCalendarIsoMonth } from '@/app/frontend_admin/admin_staff/staff_payroll/utils/resolveAdminStaffPayrollErrorMessage';
import { createIdempotencyKey } from '@/lib/api';
import { AlertCircle, CheckCheck, DollarSign, Download, FileSpreadsheet, Loader2, RefreshCw, Sparkles } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast, Toaster } from '@/lib/toast';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogFooter from '@/app/frontend_admin/components/ui/dialog/DialogFooter';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';

export function AdminStaffPayrollPage() {
  const t = useTranslations('ADMIN_STAFF_PAYROLL');
  const tOr = (key: string, fallback: string) => (typeof t.has === 'function' && t.has(key) ? t(key) : fallback);
  const locale = useLocale();
  const model = useAdminStaffPayroll();
  const [confirmBulkOpen, setConfirmBulkOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<StaffSalaryRecord | null>(null);
  const [confirmAutoGenOpen, setConfirmAutoGenOpen] = useState(false);
  const [isAutoGenerating, setIsAutoGenerating] = useState(false);
  const pendingCount = model.kpis.pendingStaffCount;
  const targetAutoGenMonth = model.filters.selectedMonth || toLocalCalendarIsoMonth();

  const handleAutoGenerate = async () => {
    setConfirmAutoGenOpen(false);
    setIsAutoGenerating(true);
    try {
      const branchId = model.filters.selectedBranchId && model.filters.selectedBranchId !== 'all' ? model.filters.selectedBranchId : undefined;
      const res = await autoGenerateAdminStaffPayroll({ payrollMonth: targetAutoGenMonth, ...(branchId ? { branchId } : {}) }, createIdempotencyKey());
      if (!res.success || !res.data) {
        toast.error(res.message || tOr('TOAST_AUTOGEN_ERROR', 'Failed to auto-generate payroll drafts.'), { id: 'admin-staff-payroll-autogen-err' });
        return;
      }
      toast.success(`Generated ${res.data.generatedCount} draft(s) for ${res.data.payrollMonth} (skipped ${res.data.skippedCount} existing).`, { id: 'admin-staff-payroll-autogen-ok' });
      model.refetch();
    } finally {
      setIsAutoGenerating(false);
    }
  };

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
            data-testid="admin-staff-payroll-auto-generate-btn"
            onClick={() => setConfirmAutoGenOpen(true)}
            disabled={isAutoGenerating}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border-focus bg-primary-subtle px-3.5 py-2 text-xs font-semibold text-primary-text hover:opacity-90 cursor-pointer disabled:opacity-40"
          >
            {isAutoGenerating ? <Loader2 size={13} className="motion-safe:animate-spin" aria-hidden="true" /> : <Sparkles size={13} aria-hidden="true" />}
            <span>{tOr('BTN_AUTO_GENERATE', 'Auto-Generate Month')}</span>
          </button>
          <button
            type="button"
            data-testid="admin-staff-payroll-bulk-disburse-btn"
            onClick={() => setConfirmBulkOpen(true)}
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
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors shadow-card"
            title={t('TITLE_EXPORT_CSV')}
          >
            <Download size={13} className="text-text-secondary" />
            <span>{t('BTN_EXPORT_CSV')}</span>
          </button>
          <button
            type="button"
            data-testid="admin-staff-payroll-export-excel-btn"
            onClick={() => exportStaffPayrollExcel(model.records, model.filters.selectedMonth, locale)}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-success bg-success-bg px-3 py-2 text-xs font-semibold text-success-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors shadow-card"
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
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-danger bg-card px-3.5 py-2 text-xs font-semibold text-danger-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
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
          onOpenEdit={setEditingRecord}
          onToggleHoldStatus={model.handleToggleHoldStatus}
        />
      )}

      <AdminStaffPayrollDisburseConfirmModal
        record={model.selectedRecordForDisbursal}
        isOpen={model.selectedRecordForDisbursal !== null}
        isDisbursing={model.isDisbursing}
        onClose={() => model.setSelectedRecordForDisbursal(null)}
        onConfirm={model.handleDisburseConfirm}
      />

      <AdminStaffPayrollSalarySlipModal
        record={model.selectedRecordForSlip}
        isOpen={model.selectedRecordForSlip !== null}
        onClose={() => model.setSelectedRecordForSlip(null)}
      />

      <AdminStaffPayrollEditModal
        record={editingRecord}
        onClose={() => setEditingRecord(null)}
        onSuccess={model.refetch}
      />

      <Dialog open={confirmAutoGenOpen} onOpenChange={(open) => { if (!open && !isAutoGenerating) setConfirmAutoGenOpen(false); }}>
        <DialogContent className="space-y-4 max-w-md">
          <DialogTitle>{tOr('AUTOGEN_DIALOG_TITLE', 'Auto-Generate Monthly Payroll Drafts')}</DialogTitle>
          <DialogDescription>
            {`Generate PENDING payroll drafts for ${targetAutoGenMonth} using each active staff member's base salary? Existing entries for ${targetAutoGenMonth} will be skipped.`}
          </DialogDescription>
          <DialogFooter>
            <button type="button" disabled={isAutoGenerating} onClick={() => setConfirmAutoGenOpen(false)} className="min-h-11 rounded-md border border-border bg-card px-4 py-2 text-sm font-medium text-text-primary cursor-pointer">
              {tOr('BTN_CANCEL', 'Cancel')}
            </button>
            <button
              type="button"
              data-testid="admin-staff-payroll-auto-generate-confirm-btn"
              disabled={isAutoGenerating}
              onClick={() => { void handleAutoGenerate(); }}
              className="min-h-11 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-50 cursor-pointer"
            >
              {tOr('BTN_CONFIRM_AUTO_GENERATE', 'Generate Drafts')}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={confirmBulkOpen} onOpenChange={(open) => { if (!open && !model.isDisbursing) setConfirmBulkOpen(false); }}>
        <DialogContent className="space-y-4 max-w-md">
          <DialogTitle>{t('TITLE_BULK_DISBURSE')}</DialogTitle>
          <DialogDescription>
            {typeof t.has === 'function' && t.has('BULK_DISBURSE_CONFIRM_DESC')
              ? t('BULK_DISBURSE_CONFIRM_DESC', { count: pendingCount })
              : `Confirm disbursing ${pendingCount} pending salary payout(s)? This posts immutable ledger entries.`}
          </DialogDescription>
          <DialogFooter>
            <button type="button" disabled={model.isDisbursing} onClick={() => setConfirmBulkOpen(false)} className="min-h-11 rounded-md border border-border bg-card px-4 py-2 text-sm font-medium text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
              {typeof t.has === 'function' && t.has('BTN_CANCEL') ? t('BTN_CANCEL') : 'Cancel'}
            </button>
            <button
              type="button"
              data-testid="admin-staff-payroll-bulk-disburse-confirm-btn"
              disabled={model.isDisbursing || pendingCount === 0}
              onClick={() => { setConfirmBulkOpen(false); model.handleBulkDisburse(); }}
              className="min-h-11 rounded-md bg-success px-4 py-2 text-sm font-semibold text-on-success hover:opacity-90 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              {model.isDisbursing ? t('BTN_DISBURSING') : t('BTN_BULK_DISBURSE', { count: pendingCount })}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
export default AdminStaffPayrollPage;
