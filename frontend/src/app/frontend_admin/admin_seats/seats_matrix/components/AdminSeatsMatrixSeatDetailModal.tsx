'use client';

import { AdminSeatsMatrixOccupiedPanel } from '@/app/frontend_admin/admin_seats/seats_matrix/components/AdminSeatsMatrixOccupiedPanel';
import { useAdminSeatMatrixOptions } from '@/app/frontend_admin/admin_seats/seats_matrix/hooks/useAdminSeatsMatrixSeatMatrix';
import type { AdminSeatMatrixSeatMatrixViewModel } from '@/app/frontend_admin/admin_seats/seats_matrix/types/AdminSeatsMatrixTypes';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { addDays, format } from 'date-fns';
import { Armchair, Building2, CheckCircle2, X } from 'lucide-react';
import { useEffect, useState } from 'react';

export interface SeatAllocationInput {
  student: string;
  smartId: string;
  phone: string;
  shift: string;
  plan: string;
  locker: string;
  expiry: string;
}

interface AdminSeatsMatrixSeatDetailModalProps {
  selectedSeat: AdminSeatMatrixSeatMatrixViewModel | null;
  isMutating?: boolean;
  onClose: () => void;
  onAllocate: (data: SeatAllocationInput) => void;
  onVacate: () => void;
  onToggleMaintenance: (targetStatus: 'maintenance' | 'free') => void;
  onQuickShiftChange: (nextShift: string) => void;
}

export function AdminSeatsMatrixSeatDetailModal({
  selectedSeat,
  isMutating = false,
  onClose,
  onAllocate,
  onVacate,
  onToggleMaintenance,
  onQuickShiftChange,
}: AdminSeatsMatrixSeatDetailModalProps) {
  const optionsQuery = useAdminSeatMatrixOptions(selectedSeat?.branchId, Boolean(selectedSeat));
  const shiftChoices = (optionsQuery.data?.shifts ?? []).map((s) => s.name);
  const planChoices = (optionsQuery.data?.plans ?? []).map((p) => p.name);
  const lockerChoices = (optionsQuery.data?.lockers ?? []).map((l) => l.lockerCode);

  const [assignStudent, setAssignStudent] = useState('');
  const [assignSmartId, setAssignSmartId] = useState('');
  const [assignPhone, setAssignPhone] = useState('');
  const [assignShift, setAssignShift] = useState<string>('');
  const [assignPlan, setAssignPlan] = useState('');
  const [assignLocker, setAssignLocker] = useState('');
  const [assignExpiry, setAssignExpiry] = useState(() => format(addDays(new Date(), 30), 'yyyy-MM-dd'));

  const selectedSeatStatus = selectedSeat?.status;
  const selectedSeatKey = selectedSeat?.uuid ?? selectedSeat?.id;
  useEffect(() => {
    if (selectedSeatKey && selectedSeatStatus === 'free') {
      setAssignStudent('');
      setAssignSmartId('');
      setAssignPhone('');
      setAssignShift('');
      setAssignPlan('');
      setAssignLocker('');
      setAssignExpiry(format(addDays(new Date(), 30), 'yyyy-MM-dd'));
    }
  }, [selectedSeatKey, selectedSeatStatus]);

  useEffect(() => {
    if (!selectedSeat || selectedSeat.status !== 'free') return;
    if (!assignShift && shiftChoices.length > 0) setAssignShift(shiftChoices[0]);
    if (!assignPlan && planChoices.length > 0) setAssignPlan(planChoices[0]);
  }, [selectedSeat, assignShift, assignPlan, shiftChoices, planChoices]);

  if (!selectedSeat) return null;

  const isBroken = selectedSeat.hardwareStatus === 'BROKEN';
  const statusPillCls =
    selectedSeat.status === 'free'
      ? 'border-success bg-success-bg text-success-text'
      : selectedSeat.status === 'occupied' || isBroken
        ? 'border-danger bg-danger-bg text-danger-text'
        : selectedSeat.status === 'expiring'
          ? 'border-warning bg-warning-bg text-warning-text'
          : 'border-border bg-surface-highlight text-text-secondary';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAllocate({
      student: assignStudent,
      smartId: assignSmartId,
      phone: assignPhone,
      shift: assignShift,
      plan: assignPlan,
      locker: assignLocker,
      expiry: assignExpiry,
    });
  };

  return (
    <Dialog open={Boolean(selectedSeat)} onOpenChange={(nextOpen) => { if (!nextOpen) onClose(); }}>
      <DialogContent className="w-full max-w-lg rounded-2xl border border-border bg-overlay p-6 shadow-dialog text-text-primary space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3.5 border-b border-border">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-primary-subtle border border-border-focus text-primary-text">
              <Armchair size={20} aria-hidden="true" />
            </div>
            <div>
              <DialogTitle className="text-base font-bold text-text-primary">Desk S-{selectedSeat.id}</DialogTitle>
              <p className="text-xs text-text-secondary flex items-center gap-1 mt-0.5">
                <Building2 size={12} className="text-primary-text" aria-hidden="true" />
                {selectedSeat.branchName || '—'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold uppercase ${statusPillCls}`}>
              <span className="size-1.5 rounded-full bg-current" />
              {isBroken ? 'broken' : selectedSeat.status}
            </span>
            <button
              type="button"
              data-testid="admin_seat_matrix-detail-close"
              onClick={onClose}
              aria-label="Close"
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-text-secondary hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        </div>

        {selectedSeat.status === 'free' ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex items-center gap-2 rounded-xl border border-success bg-success-bg p-3 text-xs text-success-text">
              <CheckCircle2 size={14} className="shrink-0" aria-hidden="true" />
              <span><strong>Desk is Available:</strong> Enter student details below to allocate this desk instantly.</span>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-text-secondary" htmlFor="admin-seat-student">
                Student Full Name <span className="text-danger-text">*</span>
              </label>
              <input
                maxLength={120}
                id="admin-seat-student"
                type="text"
                required
                value={assignStudent}
                onChange={(e) => setAssignStudent(e.target.value)}
                placeholder="e.g. Rahul Sharma"
                className="w-full rounded-xl border border-border bg-input px-3.5 py-2.5 text-xs text-text-primary focus:border-border-focus focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-text-secondary" htmlFor="admin-seat-phone">Mobile Number</label>
                <input
                  id="admin-seat-phone"
                  type="tel"
                  maxLength={15}
                  inputMode="tel"
                  pattern="^[0-9+\s\(\)\-]{7,15}$"
                  value={assignPhone}
                  onChange={(e) => setAssignPhone(e.target.value.replace(/[^0-9+\-\s()]/g, ''))}
                  placeholder="9876543210"
                  className="w-full rounded-xl border border-border bg-input px-3.5 py-2.5 text-xs text-text-primary focus:border-border-focus focus:outline-none font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-text-secondary" htmlFor="admin-seat-smartid">Smart ID / Card</label>
                <input
                  maxLength={60}
                  id="admin-seat-smartid"
                  type="text"
                  value={assignSmartId}
                  onChange={(e) => setAssignSmartId(e.target.value)}
                  className="w-full rounded-xl border border-border bg-input px-3.5 py-2.5 text-xs text-text-primary focus:border-border-focus focus:outline-none font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-text-secondary" htmlFor="admin-seat-shift">Shift Timing</label>
                <select
                  id="admin-seat-shift"
                  value={assignShift}
                  onChange={(e) => setAssignShift(e.target.value)}
                  className="w-full rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus:border-border-focus focus:outline-none cursor-pointer"
                >
                  {shiftChoices.map((sh) => (<option key={sh} value={sh}>{sh}</option>))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-text-secondary" htmlFor="admin-seat-plan">Membership Plan</label>
                <select
                  id="admin-seat-plan"
                  value={assignPlan}
                  onChange={(e) => setAssignPlan(e.target.value)}
                  className="w-full rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus:border-border-focus focus:outline-none cursor-pointer"
                >
                  <option value="">{planChoices.length > 0 ? 'Select plan' : 'No active plan (default)'}</option>
                  {planChoices.map((pl) => (<option key={pl} value={pl}>{pl}</option>))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-text-secondary" htmlFor="admin-seat-locker">Locker (Optional)</label>
                {lockerChoices.length > 0 ? (
                  <select
                    id="admin-seat-locker"
                    value={assignLocker}
                    onChange={(e) => setAssignLocker(e.target.value)}
                    className="w-full rounded-xl border border-border bg-input px-3.5 py-2 text-xs text-text-primary focus:border-border-focus focus:outline-none font-mono"
                  >
                    <option value="">None</option>
                    {lockerChoices.map((code) => (<option key={code} value={code}>{code}</option>))}
                  </select>
                ) : (
                  <input
                    maxLength={30}
                    id="admin-seat-locker"
                    type="text"
                    value={assignLocker}
                    onChange={(e) => setAssignLocker(e.target.value)}
                    placeholder="Optional locker code"
                    className="w-full rounded-xl border border-border bg-input px-3.5 py-2 text-xs text-text-primary focus:border-border-focus focus:outline-none font-mono"
                  />
                )}
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-text-secondary" htmlFor="admin-seat-expiry">Valid Until Date</label>
                <input
                  id="admin-seat-expiry"
                  type="date"
                  value={assignExpiry}
                  onChange={(e) => setAssignExpiry(e.target.value)}
                  className="w-full rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus:border-border-focus focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-4 border-t border-border">
              <button
                type="button"
                disabled={isMutating}
                onClick={() => onToggleMaintenance('maintenance')}
                className="min-h-11 rounded-xl border border-warning bg-warning-bg px-3 py-2 text-xs font-semibold text-warning-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-opacity disabled:opacity-50"
              >
                Mark Maintenance
              </button>
              <div className="flex items-center gap-2">
                <button type="button" onClick={onClose} className="min-h-11 rounded-xl border border-border bg-surface-highlight px-4 py-2 text-xs font-semibold text-text-secondary hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
                  Cancel
                </button>
                <button type="submit" disabled={isMutating} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary shadow-card hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors disabled:opacity-50">
                  <CheckCircle2 size={15} aria-hidden="true" />
                  <span>Allocate Seat</span>
                </button>
              </div>
            </div>
          </form>
        ) : (
          <AdminSeatsMatrixOccupiedPanel
            selectedSeat={selectedSeat}
            shiftOptions={shiftChoices}
            isMutating={isMutating}
            onClose={onClose}
            onVacate={onVacate}
            onToggleMaintenance={onToggleMaintenance}
            onQuickShiftChange={onQuickShiftChange}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
