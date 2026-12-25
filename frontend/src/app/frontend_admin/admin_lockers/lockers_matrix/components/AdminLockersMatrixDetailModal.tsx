'use client';
// Responsibility: Modal dialog for inspecting, allocating, vacating, and maintaining library lockers.

import { AdminLockersMatrixMemberPreview } from '@/app/frontend_admin/admin_lockers/lockers_matrix/components/AdminLockersMatrixMemberPreview';
import { AdminLockersMatrixOccupiedPanel } from '@/app/frontend_admin/admin_lockers/lockers_matrix/components/AdminLockersMatrixOccupiedPanel';
import type { AdminLockersMemberPreviewItem } from '@/app/frontend_admin/admin_lockers/lockers_matrix/schemas/AdminLockersMatrixApiSchema';
import type { AdminLockersLockerMatrixViewModel } from '@/app/frontend_admin/admin_lockers/lockers_matrix/types/AdminLockersMatrixTypes';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { CheckCircle2, Info, KeyRound, ShieldCheck, Trash2, Wrench, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';

export const ADMIN_LOCKER_MATRIX_STATUS_CLASS = {
  free: 'border-success bg-success-bg text-success-text',
  occupied: 'border-danger bg-danger-bg text-danger-text',
  maintenance: 'border-warning bg-warning-bg text-warning-text',
  unknown: 'border-border bg-surface-highlight text-text-secondary',
} as const;

interface AdminLockersMatrixDetailModalProps {
  locker: AdminLockersLockerMatrixViewModel | null;
  branchName?: string;
  monthlyRent?: number;
  onClose: () => void;
  onAllocate?: (data: {
    allottedMemberId?: string;
    student: string;
    smartId?: string;
    expiry?: string;
  }) => void;
  onVacate?: () => void;
  onSetMaintenance?: (isMaintenance: boolean) => void;
  onDelete?: () => void;
}

function getLocalThirtyDayExpiry(): string {
  const d = new Date();
  d.setDate(d.getDate() + 30);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function AdminLockersMatrixDetailModal({
  locker,
  branchName,
  monthlyRent = 0,
  onClose,
  onAllocate,
  onVacate,
  onSetMaintenance,
  onDelete,
}: AdminLockersMatrixDetailModalProps) {
  const t = useTranslations('ADMIN_LOCKERS');
  const getLabel = (key: string, fallback: string) =>
    typeof t.has === 'function' && t.has(key as Parameters<typeof t.has>[0]) ? t(key as Parameters<typeof t>[0]) : fallback;
  const [studentName, setStudentName] = useState('');
  const [smartId, setSmartId] = useState('');
  const [selectedMember, setSelectedMember] = useState<AdminLockersMemberPreviewItem | null>(null);
  const [expiryDate, setExpiryDate] = useState(getLocalThirtyDayExpiry);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleSelectMember = useCallback((member: AdminLockersMemberPreviewItem | null) => {
    setSelectedMember(member);
    if (member) {
      setStudentName(member.name);
      if (member.smartId) setSmartId(member.smartId);
    }
  }, []);

  useEffect(() => {
    if (locker) {
      setStudentName('');
      setSmartId('');
      setSelectedMember(null);
      setExpiryDate(getLocalThirtyDayExpiry());
      setFormError(null);
      setConfirmDelete(false);
    }
  }, [locker, monthlyRent]);

  const handleAllocateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentName.trim()) {
      setFormError(getLabel('lockerStudentRequiredError', 'Please enter the student full name.'));
      const studentInput = document.getElementById('locker-alloc-student');
      if (studentInput) {
        studentInput.setAttribute('aria-invalid', 'true');
        studentInput.scrollIntoView?.({ behavior: 'smooth', block: 'center', inline: 'nearest' });
        studentInput.focus({ preventScroll: true });
      }
      return;
    }
    onAllocate?.({
      ...(selectedMember?.id ? { allottedMemberId: selectedMember.id } : {}),
      student: studentName.trim(),
      smartId: smartId.trim() || undefined,
      expiry: expiryDate,
    });
  };

  if (!locker) return null;

  return (
    <Dialog open={Boolean(locker)} onOpenChange={(nextOpen) => { if (!nextOpen) onClose(); }}>
      <DialogContent className="relative w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-2xl border border-border bg-overlay p-6 text-text-primary shadow-dialog">
        <div className="flex items-center justify-between border-b border-border pb-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl border border-border-focus bg-primary-subtle p-2.5 text-primary-text">
              <KeyRound size={22} aria-hidden="true" />
            </div>
            <div>
              <span className="inline-flex items-center gap-1 rounded-full border border-border-focus bg-primary-subtle px-2 py-0.5 text-xs font-semibold text-primary-text">
                <ShieldCheck size={11} aria-hidden="true" /> Admin Locker Desk
              </span>
              <DialogTitle className="text-lg font-bold tracking-tight text-text-primary mt-0.5">
                Locker #{locker.id} — {locker.branchName ?? branchName ?? 'Branch Asset'}
              </DialogTitle>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${ADMIN_LOCKER_MATRIX_STATUS_CLASS[locker.status]}`}>
              {locker.status === 'free' ? 'Available Free' : locker.status === 'occupied' ? 'Occupied' : locker.status === 'maintenance' ? 'Maintenance' : 'Unknown'}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl p-1.5 text-text-secondary hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus motion-safe:transition-colors"
              aria-label={t('close')}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="mt-4 space-y-4 text-xs">
          {formError && (
            <p role="alert" className="rounded-xl border border-danger bg-danger-bg p-3 text-xs text-danger-text font-semibold">
              {formError}
            </p>
          )}

          {locker.status === 'free' ? (
            <form onSubmit={handleAllocateSubmit} className="space-y-3.5">
              <div className="rounded-xl border border-success bg-success-bg p-3 text-success-text">
                <div className="flex items-center gap-2 font-bold text-xs">
                  <CheckCircle2 size={15} aria-hidden="true" />
                  <span>Locker #{locker.id} is Vacant &amp; Ready for Allocation</span>
                </div>
                <p className="mt-1 text-xs opacity-90">
                  Assign this locker to a student, issue physical key tag, and record monthly rental fee.
                </p>
              </div>

              <div>
                <label htmlFor="locker-alloc-student" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary mb-1">
                  Student Full Name <span className="text-danger-text">*</span>
                </label>
                <input
                  id="locker-alloc-student"
                  maxLength={100}
                  type="text"
                  required
                  placeholder="e.g. Aarav Sharma"
                  value={studentName}
                  onChange={(e) => { setStudentName(e.target.value); setSelectedMember(null); }}
                  className="w-full rounded-xl border border-border bg-input px-3.5 py-2 text-xs text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none"
                />
              </div>

              <AdminLockersMatrixMemberPreview
                branchId={locker.branchId}
                query={smartId.trim().length >= 2 ? smartId : studentName}
                selectedMember={selectedMember}
                onSelectMember={handleSelectMember}
              />

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="locker-alloc-smartid" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary mb-1">
                    Smart Card / Student ID
                  </label>
                  <input
                    id="locker-alloc-smartid"
                    maxLength={30}
                    type="text"
                    value={smartId}
                    onChange={(e) => { setSmartId(e.target.value); setSelectedMember(null); }}
                    className="w-full rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary font-mono focus:border-border-focus focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="locker-alloc-fee" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary mb-1">
                    Monthly Locker Fee (Policy Rate)
                  </label>
                  <input
                    id="locker-alloc-fee"
                    type="number"
                    readOnly
                    value={monthlyRent}
                    aria-describedby="locker-alloc-fee-hint"
                    className="w-full rounded-xl border border-border bg-surface-highlight px-3 py-2 text-xs text-text-secondary font-mono cursor-not-allowed"
                  />
                  <p id="locker-alloc-fee-hint" className="mt-0.5 text-[11px] text-text-secondary">
                    Synced from Locker Settings.
                  </p>
                </div>
              </div>

              <div>
                <label htmlFor="locker-alloc-expiry" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary mb-1">
                  {getLabel('lockerValidityExpiryLabel', 'Validity Expiry Date')}
                </label>
                <input
                  id="locker-alloc-expiry"
                  type="date"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary font-mono focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 mt-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onSetMaintenance?.(true)}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-warning bg-warning-bg px-3 py-2 text-xs font-semibold text-warning-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus motion-safe:transition-opacity cursor-pointer"
                  >
                    <Wrench size={13} aria-hidden="true" />
                    {getLabel('lockerMarkMaintenance', 'Mark Maintenance')}
                  </button>
                  {onDelete && (
                    confirmDelete ? (
                      <button
                        type="button"
                        data-testid="admin-locker-confirm-delete-btn"
                        onClick={() => { setConfirmDelete(false); onDelete(); }}
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-danger px-3 py-2 text-xs font-semibold text-on-danger hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus cursor-pointer"
                      >
                        {getLabel('lockerConfirmDeleteBtn', 'Confirm Delete')}
                      </button>
                    ) : (
                      <button
                        type="button"
                        data-testid="admin-locker-delete-btn"
                        onClick={() => setConfirmDelete(true)}
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-danger bg-danger-bg px-3 py-2 text-xs font-semibold text-danger-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus cursor-pointer"
                      >
                        <Trash2 size={13} aria-hidden="true" />
                        {getLabel('lockerDeleteBtn', 'Delete')}
                      </button>
                    )
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="min-h-11 rounded-xl border border-border bg-surface-highlight px-4 py-2 text-xs font-semibold text-text-secondary hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus motion-safe:transition-colors"
                  >
                    {t('cancel')}
                  </button>
                  <button
                    type="submit"
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-primary px-5 py-2 text-xs font-semibold text-on-primary shadow-card hover:bg-primary-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus cursor-pointer"
                  >
                    <CheckCircle2 size={15} aria-hidden="true" />
                    {getLabel('lockerAllocateBtn', 'Allocate Locker')}
                  </button>
                </div>
              </div>
            </form>
          ) : (
            <AdminLockersMatrixOccupiedPanel
              locker={locker}
              monthlyRent={monthlyRent}
              onClose={onClose}
              onVacate={onVacate}
              onSetMaintenance={onSetMaintenance}
            />
          )}

          <div className="flex items-start gap-2 rounded-xl border border-border bg-surface-highlight p-3 text-xs text-text-secondary">
            <Info size={14} className="mt-0.5 shrink-0 text-primary-text" aria-hidden="true" />
            <span>
              <strong>Central Key Custody:</strong> Keys are tagged at the branch desk. Central Admin changes sync instantaneously across student audit logs.
            </span>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default AdminLockersMatrixDetailModal;
