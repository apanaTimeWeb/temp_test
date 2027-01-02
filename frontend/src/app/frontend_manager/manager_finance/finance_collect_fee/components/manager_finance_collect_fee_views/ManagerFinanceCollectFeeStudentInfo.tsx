'use client';

import type { ManagerFinanceCollectionType } from '@/app/frontend_manager/manager_finance/finance_collect_fee/constants/ManagerFinanceCollectFeeConstants';
import type { ManagerFinanceCollectFeeStudent } from '@/app/frontend_manager/manager_finance/finance_collect_fee/types/ManagerFinanceCollectFeeTypes';
import {
  formatCollectFeeInr,
  maskManagerCollectFeePhone,
  paiseToRupees,
} from '@/app/frontend_manager/manager_finance/finance_collect_fee/utils/ManagerFinanceCollectFeeUtilities';
import { AlertCircle, AlertTriangle, ArrowRight, Check, CheckCircle } from 'lucide-react';

export interface ManagerFinanceCollectFeeStudentInfoProps {
  selectedStudent: ManagerFinanceCollectFeeStudent | null;
  dueAmountText: string;
  formatCurrency: (n: number) => string;
  onAutofillDue?: (dueAmountInMajorUnits: number) => void;
  onSelectCollectionType?: (type: ManagerFinanceCollectionType) => void;
  activeCollectionType?: ManagerFinanceCollectionType;
  monthlyRate?: number;
}

export default function ManagerFinanceCollectFeeStudentInfo({
  selectedStudent,
  dueAmountText,
  formatCurrency,
  onAutofillDue,
  onSelectCollectionType,
  activeCollectionType,
  monthlyRate = 0,
}: ManagerFinanceCollectFeeStudentInfoProps) {
  if (!selectedStudent) return null;

  const isSuspended = selectedStudent.status === 'suspended';
  const isExpired = selectedStudent.status === 'expired';
  const isActive = selectedStudent.status === 'active';
  const dueMajorUnits = paiseToRupees(selectedStudent.dueAmount);

  return (
    <div className="space-y-3 pt-2">
      <div className="fin-student-confirmed flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg border border-border bg-card">
        <div className="flex items-center gap-2">
          <CheckCircle size={16} className="text-success shrink-0" />
          <div>
            <div className="flex items-center gap-2">
              <span className="fin-cell-name font-semibold">{selectedStudent.name}</span>
              <span className="fin-cell-subtext font-mono text-xs text-text-secondary">({selectedStudent.smartId})</span>
              <span
                className={`fin-badge text-xs px-2 py-0.5 rounded-full ${
                  isActive ? 'fin-badge--success' : isSuspended ? 'fin-badge--danger' : 'fin-badge--warning'
                }`}
              >
                {selectedStudent.status.toUpperCase()}
              </span>
            </div>
            <div className="fin-cell-subtext text-xs text-text-secondary mt-0.5">
              {[
                maskManagerCollectFeePhone(selectedStudent.phone),
                selectedStudent.plan || null,
                selectedStudent.shift ? `${selectedStudent.shift} Shift` : null,
                selectedStudent.seat ? `(Seat: ${selectedStudent.seat})` : null,
              ].filter(Boolean).join(' · ')}
            </div>
            <div className="text-xs text-text-secondary mt-0.5">
              Current Validity: <span className="font-medium text-text-primary">{selectedStudent.validUpto}</span>
            </div>
          </div>
        </div>
      </div>

      {isSuspended && (
        <div className="p-3 bg-danger-bg border border-danger rounded-lg flex items-start gap-2.5 text-xs text-danger-text" role="alert">
          <AlertTriangle size={16} className="shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold block">Caution: Student Account is Suspended</span>
            <span>This student account is currently flagged as suspended. Verify administrative approval before recording payments.</span>
          </div>
        </div>
      )}

      {isExpired && (
        <div className="p-3 bg-warning-bg border border-warning rounded-lg flex items-start gap-2.5 text-xs text-warning-text" role="status">
          <AlertCircle size={16} className="shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold block">Membership Expired ({selectedStudent.validUpto})</span>
            <span>Collecting renewal fees will automatically restore seat access for the selected cycle.</span>
          </div>
        </div>
      )}

      {selectedStudent.dueAmount > 0 ? (
        <div className="p-3 rounded-lg border border-danger bg-danger-bg space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-danger-text flex items-center gap-1.5">
              <AlertTriangle size={14} />
              <span>
                {dueAmountText} {formatCurrency(selectedStudent.dueAmount)}
              </span>
            </span>
            <span className="text-xs text-text-secondary">Unpaid backlog</span>
          </div>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {onSelectCollectionType && (
              <>
                <button
                  type="button"
                  onClick={() => onSelectCollectionType('dues')}
                  className={`text-xs px-2.5 py-1 rounded-md font-medium cursor-pointer motion-safe:transition-colors flex items-center gap-1 ${
                    activeCollectionType === 'dues'
                      ? 'bg-danger text-on-danger font-semibold shadow-sm'
                      : 'bg-card border border-border hover:bg-surface-hover text-text-primary'
                  }`}
                  title="Auto-fetch and clear the full pending due amount"
                >
                  {activeCollectionType === 'dues' && <Check size={12} />}
                  <span>Clear Full Due ({formatCollectFeeInr(dueMajorUnits)})</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSelectCollectionType('partial')}
                  className={`text-xs px-2.5 py-1 rounded-md font-medium cursor-pointer motion-safe:transition-colors flex items-center gap-1 ${
                    activeCollectionType === 'partial'
                      ? 'bg-warning text-on-primary font-semibold shadow-sm'
                      : 'bg-card border border-border hover:bg-surface-hover text-text-primary'
                  }`}
                  title="Make a partial payment toward this due"
                >
                  {activeCollectionType === 'partial' && <Check size={12} />}
                  <span>Pay Partial</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSelectCollectionType('monthly')}
                  className={`text-xs px-2.5 py-1 rounded-md font-medium cursor-pointer motion-safe:transition-colors flex items-center gap-1 ${
                    activeCollectionType === 'monthly'
                      ? 'bg-primary text-on-primary font-semibold shadow-sm'
                      : 'bg-card border border-border hover:bg-surface-hover text-text-primary'
                  }`}
                  title={monthlyRate > 0 ? `Pay for next month renewal (${formatCollectFeeInr(monthlyRate)})` : 'Pay for next month renewal'}
                >
                  {activeCollectionType === 'monthly' && <Check size={12} />}
                  <span>{monthlyRate > 0 ? `1-Month Renewal (${formatCollectFeeInr(monthlyRate)})` : '1-Month Renewal'}</span>
                </button>
              </>
            )}
            {!onSelectCollectionType && onAutofillDue && (
              <button
                type="button"
                onClick={() => onAutofillDue(dueMajorUnits)}
                className="text-xs bg-danger text-on-danger hover:opacity-90 px-2.5 py-1 rounded-md font-semibold cursor-pointer inline-flex items-center gap-1 motion-safe:transition-colors"
                title="Click to autofill this outstanding due into the payment amount"
              >
                <span>Pay Full Due ({formatCollectFeeInr(dueMajorUnits)})</span>
                <ArrowRight size={12} />
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="p-2.5 rounded-lg border border-success bg-success-bg flex items-center justify-between text-xs text-success-text">
          <span className="font-medium flex items-center gap-1.5">
            <CheckCircle size={14} />
            <span>All past dues cleared (Dues: {formatCollectFeeInr(0, true)})</span>
          </span>
          {onSelectCollectionType && activeCollectionType !== 'monthly' && (
            <button
              type="button"
              onClick={() => onSelectCollectionType('monthly')}
              className="font-semibold underline cursor-pointer hover:opacity-80"
            >
              Collect Monthly Renewal{monthlyRate > 0 ? ` (${formatCollectFeeInr(monthlyRate)})` : ''}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
