'use client';

import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';
import { CheckCircle, UserPlus, Wrench } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useMemo, useState } from 'react';
import { MANAGER_SEATS_MATRIX_ROUTES } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/config/manager_seats_matrix.url_config';
import type { RegisteredStudentCandidate, SeatData, SeatMatrixBranchShift, ShiftType } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/types/ManagerSeatsMatrixTypes';

export interface ManagerSeatsMatrixFreeSeatPanelProps {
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
  onClose: () => void;
  router: { push: (url: string) => void };
}

/** Vacant seat status banner, quick allocation workflow, and maintenance toggle actions. */
export function ManagerSeatsMatrixFreeSeatPanel({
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
  onClose,
  router,
}: ManagerSeatsMatrixFreeSeatPanelProps) {
  const tManagerUi = useTranslations('manager.manager_seat_matrix.ui');
  const [allocationMode, setAllocationMode] = useState<'registered' | 'custom'>('registered');
  const [validationError, setValidationError] = useState<string | null>(null);

  const studentOptions: ComboboxOption[] = useMemo(
    () =>
      candidates.map((student) => ({
        value: student.name,
        label: student.name,
        subLabel: `${student.smartId} · ${student.exam}`,
        badge: `${student.preferredShift} Shift`,
      })),
    [candidates]
  );

  const selectedCandidate = useMemo(
    () => candidates.find((s) => s.name === studentName),
    [candidates, studentName]
  );

  const handleSelectCandidate = (val: string) => {
    setStudentName(val);
    setValidationError(null);
    const found = candidates.find((s) => s.name === val);
    if (found) {
      setStudentShift(found.preferredShift);
    }
  };

  const handleSubmitQuickAssign = (e: React.FormEvent<HTMLFormElement>) => {
    if (!studentName.trim()) {
      e.preventDefault();
      setValidationError(
        allocationMode === 'registered'
          ? 'Please select a student before confirming allocation.'
          : 'Please enter the walk-in student name.',
      );
      return;
    }
    setValidationError(null);
    handleQuickAssign(e);
  };

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-xl bg-surface border border-border flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-success-bg text-success flex items-center justify-center shrink-0">
          <CheckCircle size={20} className="text-success" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-text-primary">Seat Available for Allocation</h3>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-success-bg text-success border border-success shrink-0">
              {tManagerUi('free')}
            </span>
          </div>
          <p className="text-xs text-text-secondary mt-1">
            {tManagerUi('this_seat_is_available_for_assignment')}
          </p>
        </div>
      </div>

      {isAssigning ? (
        <form onSubmit={handleSubmitQuickAssign} noValidate className="p-4 rounded-xl bg-surface border border-border space-y-3.5">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-text-primary uppercase tracking-wider">Quick Allocate Student</h4>
            <div className="flex items-center gap-1 p-0.5 rounded-lg bg-card border border-border text-xs">
              <button
                type="button"
                onClick={() => setAllocationMode('registered')}
                className={`px-2 py-0.5 rounded font-semibold motion-safe:transition-colors cursor-pointer ${
                  allocationMode === 'registered' ? 'bg-primary-subtle text-text-primary font-bold' : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                Student List
              </button>
              <button
                type="button"
                onClick={() => setAllocationMode('custom')}
                className={`px-2 py-0.5 rounded font-semibold motion-safe:transition-colors cursor-pointer ${
                  allocationMode === 'custom' ? 'bg-primary-subtle text-text-primary font-bold' : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                + New Walk-in
              </button>
            </div>
          </div>

          {allocationMode === 'registered' ? (
            <div>
              <label htmlFor="free-seat-student-select" className="text-xs font-semibold text-text-secondary uppercase block mb-1">
                Select Registered Student (Searchable)
              </label>
              <SearchableCombobox
                id="free-seat-student-select"
                options={studentOptions}
                value={studentName}
                onChange={handleSelectCandidate}
                placeholder="Select student from directory..."
                searchPlaceholder="Type student name, smart ID, or exam..."
                countLabel="students"
                aria-invalid={Boolean(validationError)}
                aria-describedby={validationError ? 'free-seat-student-error' : undefined}
              />
              {validationError && (
                <p id="free-seat-student-error" role="alert" className="text-danger text-xs mt-1">
                  {validationError}
                </p>
              )}

              {selectedCandidate && (
                <div className="mt-2.5 p-2.5 rounded-xl bg-card border border-border flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-primary-subtle text-text-primary font-bold flex items-center justify-center text-xs">
                      {selectedCandidate.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
                    </div>
                    <div>
                      <p className="font-bold text-text-primary">{selectedCandidate.name}</p>
                      <p className="text-xs text-text-secondary font-mono">{selectedCandidate.smartId} · {selectedCandidate.exam}</p>
                    </div>
                  </div>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-success-bg text-success border border-success">
                    {selectedCandidate.gender}
                  </span>
                </div>
              )}
            </div>
          ) : (
            <div>
              <label htmlFor="quick-student-name" className="text-xs font-semibold text-text-secondary uppercase block mb-1">
                New / Walk-in Student Full Name
              </label>
              <input
                maxLength={100}
                id="quick-student-name"
                type="text"
                required
                value={studentName}
                onChange={(e) => {
                  setStudentName(e.target.value);
                  if (validationError) setValidationError(null);
                }}
                placeholder="Enter full name (e.g. Vikram Malhotra)"
                aria-invalid={Boolean(validationError)}
                aria-describedby={validationError ? 'quick-student-name-error' : undefined}
                className="mgr-input text-xs w-full h-10 rounded-xl border border-border bg-card px-3 text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-1 focus:ring-primary"
                autoFocus
              />
              {validationError && (
                <p id="quick-student-name-error" role="alert" className="text-danger text-xs mt-1">
                  {validationError}
                </p>
              )}
            </div>
          )}

          <div>
            <label htmlFor="quick-student-shift" className="text-xs font-semibold text-text-secondary uppercase block mb-1">
              Preferred Shift Slot
            </label>
            <select
              id="quick-student-shift"
              value={studentShift}
              onChange={(e) => setStudentShift(e.target.value as ShiftType)}
              className="mgr-select text-xs w-full h-9 rounded-xl border border-border bg-card px-3 text-text-primary cursor-pointer focus:outline-none focus:ring-1 focus:ring-primary"
            >
              {shifts.length === 0 ? (
                <option value="">No branch shifts configured</option>
              ) : (
                <>
                  <option value="">Select shift...</option>
                  {shifts.map((shift) => (
                    <option key={shift.id} value={shift.name}>
                      {shift.name}
                      {shift.startTime && shift.endTime ? ` (${shift.startTime} – ${shift.endTime})` : ''}
                    </option>
                  ))}
                  {studentShift && !shifts.some((s) => s.name === studentShift) && (
                    <option value={studentShift}>{studentShift}</option>
                  )}
                </>
              )}
            </select>
          </div>

          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              className="mgr-btn-ghost flex-1 h-9 text-xs font-semibold rounded-xl border border-border text-text-secondary hover:text-text-primary motion-safe:transition-colors cursor-pointer"
              onClick={() => {
                setIsAssigning(false);
                setStudentName('');
              }}
            >
              {tManagerUi('close')}
            </button>
            <button
              type="submit"
              className="mgr-btn-primary flex-1 h-9 text-xs font-bold rounded-xl motion-safe:transition-colors cursor-pointer disabled:opacity-40"
            >
              Confirm Allocation
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-3">
          <div className="flex gap-2.5">
            <button
              type="button"
              className="mgr-btn-primary flex-1 h-9 text-xs font-semibold flex items-center justify-center gap-1.5 rounded-xl motion-safe:transition-colors cursor-pointer"
              onClick={() => setIsAssigning(true)}
            >
              <UserPlus size={15} /> Quick Allocate
            </button>
            <button
              type="button"
              className="mgr-btn-ghost text-xs font-semibold px-4 h-9 rounded-xl border border-border text-text-secondary hover:text-text-primary motion-safe:transition-colors cursor-pointer"
              onClick={onClose}
            >
              {tManagerUi('close')}
            </button>
          </div>
          <div className="flex gap-2.5 pt-2 border-t border-border">
            <button
              type="button"
              className="flex-1 inline-flex items-center justify-center gap-1.5 text-xs font-semibold h-9 px-3 rounded-xl border border-border bg-surface text-text-secondary hover:text-text-primary hover:border-primary motion-safe:transition-colors cursor-pointer"
              onClick={() =>
                router.push(
                  `${MANAGER_SEATS_MATRIX_ROUTES.ASSIGN_STUDENT}?seat=${encodeURIComponent(selectedSeat.id)}`
                )
              }
            >
              <UserPlus size={13} /> {tManagerUi('assign_student')} (Form)
            </button>
            <button
              type="button"
              className="flex-1 inline-flex items-center justify-center gap-1.5 text-xs font-semibold h-9 px-3 rounded-xl border border-warning bg-warning-bg text-warning hover:opacity-90 motion-safe:transition-opacity cursor-pointer"
              onClick={handleToggleMaintenance}
            >
              <Wrench size={13} /> Mark Maintenance
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
