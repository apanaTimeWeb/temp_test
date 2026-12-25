'use client';
// RESPONSIBILITY: Accessible Hold / Release Hold action button for PENDING / ON_HOLD payroll rows.

import type { StaffSalaryRecord } from '@/app/frontend_admin/admin_staff/staff_payroll/schemas/AdminStaffPayrollSchema';
import { PauseCircle, PlayCircle } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface AdminStaffPayrollHoldButtonProps {
  record: StaffSalaryRecord;
  disabled?: boolean;
  testId: string;
  compact?: boolean;
  onToggleHoldStatus?: (record: StaffSalaryRecord) => void;
}

export function AdminStaffPayrollHoldButton({
  record,
  disabled = false,
  testId,
  compact = false,
  onToggleHoldStatus,
}: AdminStaffPayrollHoldButtonProps) {
  const t = useTranslations('ADMIN_STAFF_PAYROLL');
  if (record.status === 'DISBURSED' || !onToggleHoldStatus) return null;

  const isOnHold = record.status === 'ON_HOLD';
  const label = isOnHold ? t('ACTION_RELEASE_HOLD') : t('ACTION_HOLD');
  const shortLabel = isOnHold ? t('ACTION_RELEASE_SHORT') : t('ACTION_HOLD_SHORT');
  const styleCls = isOnHold
    ? 'border-info bg-info-bg text-info-text hover:opacity-90'
    : 'border-warning bg-warning-bg text-warning-text hover:opacity-90';

  return (
    <button
      type="button"
      data-testid={testId}
      disabled={disabled}
      onClick={() => onToggleHoldStatus(record)}
      title={label}
      aria-label={`${label} — ${record.staffName}`}
      className={`inline-flex min-h-11 items-center gap-1 rounded-xl border px-3 py-2 text-xs font-semibold shadow-card motion-safe:transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${styleCls}`}
    >
      {isOnHold ? <PlayCircle size={compact ? 14 : 13} aria-hidden="true" /> : <PauseCircle size={compact ? 14 : 13} aria-hidden="true" />}
      <span>{shortLabel}</span>
    </button>
  );
}

export default AdminStaffPayrollHoldButton;
