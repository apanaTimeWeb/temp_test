'use client';

import { ManagerSeatsMatrixFreeSeatPanel } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/components/manager_seats_matrix_dialogs/ManagerSeatsMatrixFreeSeatPanel';
import { ManagerSeatsMatrixShiftRoster } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/components/manager_seats_matrix_dialogs/ManagerSeatsMatrixShiftRoster';
import { ManagerSeatsMatrixStudentProfileModal } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/components/manager_seats_matrix_dialogs/ManagerSeatsMatrixStudentProfileModal';
import { ManagerSeatsMatrixVacateConfirmCard } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/components/manager_seats_matrix_dialogs/ManagerSeatsMatrixVacateConfirmCard';
import { MANAGER_SEATS_MATRIX_ROUTES } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/config/manager_seats_matrix.url_config';
import type { RegisteredStudentCandidate, SeatData, SeatMatrixBranchShift, ShiftType } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/types/ManagerSeatsMatrixTypes';
import { ArrowLeftRight, CheckCircle, LogOut, User, Wrench } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useState } from 'react';

interface ManagerSeatsMatrixModalActionsTabProps {
  selectedSeat: SeatData;
  candidates?: RegisteredStudentCandidate[];
  shifts?: SeatMatrixBranchShift[];
  isAssigning: boolean;
  setIsAssigning: (val: boolean) => void;
  studentName: string;
  setStudentName: (val: string) => void;
  studentShift: ShiftType;
  setStudentShift: (val: ShiftType) => void;
  handleQuickAssign: (e: React.FormEvent) => void;
  handleToggleMaintenance: () => void;
  handleVacateSeat: () => void;
  onClose: () => void;
  router: { push: (url: string) => void };
  shiftLabel: string;
  onOpenStudentProfile?: (seat: SeatData) => void;
  onOpenSwapModal?: (seat: SeatData) => void;
}

export function ManagerSeatsMatrixModalActionsTab({
  selectedSeat,
  candidates = [],
  shifts = [],
  isAssigning,
  setIsAssigning,
  studentName,
  setStudentName,
  studentShift,
  setStudentShift,
  handleQuickAssign,
  handleToggleMaintenance,
  handleVacateSeat,
  onClose,
  router,
  shiftLabel,
  onOpenStudentProfile,
  onOpenSwapModal,
}: ManagerSeatsMatrixModalActionsTabProps) {
  const tManagerUi = useTranslations('manager.manager_seat_matrix.ui');
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<'vacate' | 'maintenance' | null>(null);
  const [isConfirmBusy, setIsConfirmBusy] = useState(false);

  if (selectedSeat.status === 'free') {
    return (
      <ManagerSeatsMatrixFreeSeatPanel
        selectedSeat={selectedSeat}
        candidates={candidates}
        shifts={shifts}
        isAssigning={isAssigning}
        setIsAssigning={setIsAssigning}
        studentName={studentName}
        setStudentName={setStudentName}
        studentShift={studentShift}
        setStudentShift={setStudentShift}
        handleQuickAssign={handleQuickAssign}
        handleToggleMaintenance={handleToggleMaintenance}
        onClose={onClose}
        router={router}
      />
    );
  }

  if (selectedSeat.status === 'reserved') {
    return (
      <div className="space-y-4">
        <div className="p-4 rounded-xl bg-info-bg border border-info flex items-start justify-between gap-3">
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-info-text">{tManagerUi('reserved')} — {tManagerUi('seat_b90b32')} {selectedSeat.id}</h3>
            <p className="text-xs text-text-primary">{tManagerUi('seat_reserved_unavailable')}</p>
          </div>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-card text-info-text border border-info shrink-0">
            {tManagerUi('reserved')}
          </span>
        </div>
        <button
          type="button"
          className="mgr-btn-ghost w-full min-h-11 text-xs font-semibold rounded-xl border border-border text-text-secondary hover:text-text-primary motion-safe:transition-colors cursor-pointer"
          onClick={onClose}
        >
          {tManagerUi('close')}
        </button>
      </div>
    );
  }

  if (selectedSeat.status === 'unknown') {
    return (
      <div className="space-y-4">
        <div className="p-4 rounded-xl bg-surface border border-border flex items-center justify-between">
          <span className="text-xs font-semibold text-text-secondary">{tManagerUi('unknown_status')}</span>
          <span className="text-xs font-bold text-text-primary">{tManagerUi('seat_b90b32')} {selectedSeat.id}</span>
        </div>
        <button
          type="button"
          className="mgr-btn-ghost w-full min-h-11 text-xs font-semibold rounded-xl border border-border text-text-secondary hover:text-text-primary motion-safe:transition-colors cursor-pointer"
          onClick={onClose}
        >
          {tManagerUi('close')}
        </button>
      </div>
    );
  }

  if (selectedSeat.status === 'maintenance' || selectedSeat.status === 'broken') {
    const isBroken = selectedSeat.status === 'broken';
    return (
      <div className="space-y-4">
        <div className="p-4 rounded-xl bg-surface border border-border flex items-start gap-3">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${isBroken ? 'bg-danger-bg text-danger-text' : 'bg-warning-bg text-warning-text'}`}>
            <Wrench size={20} className={isBroken ? 'text-danger-text' : 'text-warning-text'} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-text-primary">{isBroken ? 'Seat Broken — Needs Repair' : 'Seat Under Maintenance'}</h3>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border shrink-0 ${isBroken ? 'bg-danger-bg text-danger-text border-danger' : 'bg-surface text-text-secondary border-border'}`}>
                {isBroken ? tManagerUi('broken') : tManagerUi('maintenance')}
              </span>
            </div>
            <p className="text-xs text-text-secondary mt-1">
              {selectedSeat.maintenanceNote?.trim() || tManagerUi('this_seat_is_under_maintenance_and_unavailable')}
            </p>
          </div>
        </div>

        <div className="flex gap-2.5 pt-2">
          <button
            type="button"
            className="mgr-btn-primary flex-1 min-h-11 text-xs font-semibold flex items-center justify-center gap-1.5 rounded-xl motion-safe:transition-colors cursor-pointer"
            onClick={handleToggleMaintenance}
          >
            <CheckCircle size={15} /> Mark Available
          </button>
          <button
            type="button"
            className="mgr-btn-ghost text-xs font-semibold px-4 min-h-11 rounded-xl border border-border text-text-secondary hover:text-text-primary motion-safe:transition-colors cursor-pointer"
            onClick={onClose}
          >
            {tManagerUi('close')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-xl bg-surface border border-border space-y-3">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-primary-subtle text-text-primary border border-border flex items-center justify-center shrink-0 font-bold text-sm">
            {selectedSeat.student ? (
              selectedSeat.student
                .split(' ')
                .map((n) => n[0])
                .slice(0, 2)
                .join('')
                .toUpperCase()
            ) : (
              <User size={22} className="text-text-primary" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-sm font-bold text-text-primary truncate">{selectedSeat.student}</h3>
            <p className="text-xs text-text-secondary font-mono flex items-center gap-1.5 mt-0.5">
              <span>Smart ID:</span>
              <strong className="text-text-primary">{selectedSeat.smartId || '—'}</strong>
            </p>
          </div>
          <span
            className={`px-2.5 py-1 rounded-full text-xs font-semibold shrink-0 ${
              selectedSeat.status === 'expiring'
                ? 'bg-warning-bg text-warning-text border border-warning'
                : 'bg-danger-bg text-danger-text border border-danger'
            }`}
          >
            {selectedSeat.status === 'expiring' ? tManagerUi('expiring_soon') : tManagerUi('occupied')}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-border text-xs">
          <div className="p-2.5 rounded-lg bg-card border border-border">
            <span className="text-xs text-text-secondary uppercase font-semibold block mb-0.5">
              {tManagerUi('shift_469d5b')}
            </span>
            <span className="font-semibold text-text-primary">{shiftLabel}</span>
          </div>
          <div className="p-2.5 rounded-lg bg-card border border-border">
            <span className="text-xs text-text-secondary uppercase font-semibold block mb-0.5">
              {tManagerUi('expires')}
            </span>
            <span className={`font-semibold ${selectedSeat.status === 'expiring' ? 'text-danger font-bold' : 'text-text-primary'}`}>
              {selectedSeat.expiry || '—'}
            </span>
          </div>
        </div>
      </div>

      <ManagerSeatsMatrixShiftRoster selectedSeat={selectedSeat} shifts={shifts} />

      <div className="space-y-2.5 pt-1">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="mgr-btn-primary flex-1 min-w-[130px] min-h-11 text-xs font-semibold flex items-center justify-center gap-1.5 rounded-xl motion-safe:transition-colors cursor-pointer disabled:opacity-50"
            disabled={!selectedSeat.student}
            onClick={() => {
              if (onOpenStudentProfile) {
                onOpenStudentProfile(selectedSeat);
              } else {
                setIsProfileModalOpen(true);
              }
            }}
          >
            <User size={14} />
            <span>{tManagerUi('view_full_profile')}</span>
          </button>
          {onOpenSwapModal && (
            <button
              type="button"
              data-testid="manager-seat-swap-action-btn"
              className="inline-flex items-center justify-center gap-1.5 px-3 min-h-11 rounded-xl border border-primary bg-primary-subtle text-text-primary hover:opacity-90 text-xs font-bold motion-safe:transition-colors cursor-pointer"
              onClick={() => onOpenSwapModal(selectedSeat)}
              title="Directly swap or relocate this seat allocation"
            >
              <ArrowLeftRight size={13} />
              <span>Swap / Move</span>
            </button>
          )}
          <button
            type="button"
            className="mgr-btn-ghost text-xs font-semibold px-4 min-h-11 rounded-xl border border-border text-text-secondary hover:text-text-primary motion-safe:transition-colors cursor-pointer"
            onClick={onClose}
          >
            {tManagerUi('close')}
          </button>
        </div>

        {pendingAction ? (
          <ManagerSeatsMatrixVacateConfirmCard
            seat={selectedSeat}
            variant={pendingAction}
            isVacating={isConfirmBusy}
            onCancel={() => setPendingAction(null)}
            onConfirm={() => {
              setIsConfirmBusy(true);
              const fn = pendingAction === 'maintenance' ? handleToggleMaintenance : handleVacateSeat;
              void Promise.resolve(fn()).finally(() => { setIsConfirmBusy(false); setPendingAction(null); });
            }}
          />
        ) : (
          <div className="flex gap-2.5 pt-2 border-t border-border">
            <button type="button" data-testid="manager-seat-vacate-btn" className="flex-1 inline-flex items-center justify-center gap-1.5 text-xs font-semibold min-h-11 px-3 rounded-xl border border-danger bg-danger-bg text-danger-text hover:opacity-90 motion-safe:transition-opacity cursor-pointer" onClick={() => setPendingAction('vacate')}>
              <LogOut size={13} aria-hidden="true" /><span>Vacate Seat</span>
            </button>
            <button type="button" data-testid="manager-seat-maintenance-btn" className="flex-1 inline-flex items-center justify-center gap-1.5 text-xs font-semibold min-h-11 px-3 rounded-xl border border-warning bg-warning-bg text-warning-text hover:opacity-90 motion-safe:transition-opacity cursor-pointer" onClick={() => setPendingAction('maintenance')}>
              <Wrench size={13} aria-hidden="true" /><span>Mark Maintenance</span>
            </button>
          </div>
        )}
      </div>

      {!onOpenStudentProfile && (
        <ManagerSeatsMatrixStudentProfileModal
          isOpen={isProfileModalOpen}
          seat={selectedSeat}
          candidates={candidates}
          shifts={shifts}
          onClose={() => setIsProfileModalOpen(false)}
          onNavigateToDirectory={(smartId) => {
            setIsProfileModalOpen(false);
            router.push(MANAGER_SEATS_MATRIX_ROUTES.STUDENTS_FILTER_BY_SMART_ID(smartId));
          }}
        />
      )}
    </div>
  );
}
