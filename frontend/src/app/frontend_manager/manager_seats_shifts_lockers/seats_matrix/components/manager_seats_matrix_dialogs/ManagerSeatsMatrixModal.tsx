'use client';

import { splitIndividualFilterTokens } from '@/components/ui/select/MultiSelectDropdown';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { AlertCircle, Armchair, CheckCircle, History, Layers, Settings, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';

import { useManagerSeatMatrixDialogFocus } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/hooks/ManagerSeatsMatrixDialogFocus';
import type { ManagerSeatsMatrixModalProps } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/types/ManagerSeatsMatrixComponentTypes';
import type { ShiftType } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/types/ManagerSeatsMatrixTypes';
import { ManagerSeatsMatrixModalActionsTab } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/components/manager_seats_matrix_dialogs/ManagerSeatsMatrixModalActionsTab';
import { ManagerSeatsMatrixModalConfigTab } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/components/manager_seats_matrix_dialogs/ManagerSeatsMatrixModalConfigTab';
import { ManagerSeatsMatrixModalHistoryTab } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/components/manager_seats_matrix_dialogs/ManagerSeatsMatrixModalHistoryTab';

export function ManagerSeatsMatrixModal({
  selectedSeat,
  candidates = [],
  shifts = [],
  onClose,
  onUpdateSeat,
  onOpenStudentProfile,
  onOpenSwapModal,
}: ManagerSeatsMatrixModalProps) {
  const tManagerUi = useTranslations('manager.manager_seat_matrix.ui');
  const router = useRouter();
  const dialogRef = useRef<HTMLDivElement>(null);
  const [activeModalTab, setActiveModalTab] = useState<'actions' | 'config' | 'history'>('actions');
  const [isAssigning, setIsAssigning] = useState(false);
  const [studentName, setStudentName] = useState('');
  const [studentShift, setStudentShift] = useState<ShiftType>(shifts[0]?.name ?? '');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useModalScrollLock(Boolean(selectedSeat));
  useManagerSeatMatrixDialogFocus(dialogRef, onClose, Boolean(selectedSeat));

  if (!selectedSeat) return null;

  const shiftLabels: Record<string, string> = {
    Morning: tManagerUi('morning'),
    Afternoon: tManagerUi('afternoon'),
    Evening: tManagerUi('evening'),
    Night: tManagerUi('night'),
    'Full Day': tManagerUi('full_day'),
  };
  const shiftLabel = selectedSeat.shift ? (shiftLabels[selectedSeat.shift] ?? selectedSeat.shift) : '—';

  const runUpdate = async (updates: Partial<typeof selectedSeat>, successMsg: string, closeOnSuccess: boolean) => {
    setErrorMsg(null);
    setFeedback(null);
    if (!onUpdateSeat) return false;
    const ok = await Promise.resolve(onUpdateSeat(selectedSeat.id, updates));
    if (ok === false) {
      setErrorMsg('Action failed on server. Please check the error notification and retry.');
      return false;
    }
    setFeedback(successMsg);
    if (closeOnSuccess) {
      setIsAssigning(false);
      onClose();
    }
    return true;
  };

  const handleQuickAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    const candidate = candidates.find((s) => s.name === studentName.trim());
    if (!candidate) {
      setErrorMsg('Please select a registered student from the directory list.');
      return;
    }
    const shiftTokens = splitIndividualFilterTokens([studentShift]);
    const matchedShift =
      shifts.find((sh) => sh.name.toLowerCase() === studentShift.trim().toLowerCase()) ??
      shifts.find((sh) => shiftTokens.some((tok) => tok.toLowerCase() === sh.name.trim().toLowerCase()));
    await runUpdate(
      {
        status: 'occupied',
        student: candidate.name,
        smartId: candidate.smartId,
        memberId: candidate.id,
        studentGender: candidate.gender,
        shift: studentShift || undefined,
        shiftId: matchedShift?.id,
      },
      `Seat ${selectedSeat.id} allocated to ${candidate.name}.`,
      true,
    );
  };

  const handleVacateSeat = async () => {
    await runUpdate(
      { status: 'free', student: '', smartId: '', shift: undefined, expiry: undefined },
      `Seat ${selectedSeat.id} vacated.`,
      true,
    );
  };

  const handleToggleMaintenance = async () => {
    const nextStatus = selectedSeat.status === 'maintenance' || selectedSeat.status === 'broken' ? 'free' : 'maintenance';
    await runUpdate(
      { status: nextStatus },
      nextStatus === 'maintenance' ? `Seat ${selectedSeat.id} marked under maintenance.` : `Seat ${selectedSeat.id} marked available.`,
      true,
    );
  };

  const handleSaveConfiguration = async (wing: string, hasSocket: boolean) => {
    const ok = await runUpdate({ wing, socketAvailable: hasSocket }, `Seat ${selectedSeat.id} configuration updated.`, false);
    if (ok) setActiveModalTab('actions');
  };

  const statusBadgeClass =
    selectedSeat.status === 'free'
      ? 'bg-success-bg text-success-text border border-success'
      : selectedSeat.status === 'occupied'
        ? 'bg-danger-bg text-danger-text border border-danger'
        : selectedSeat.status === 'reserved'
          ? 'bg-info-bg text-info-text border border-info'
          : selectedSeat.status === 'broken'
            ? 'bg-danger-bg text-danger-text border border-danger'
            : selectedSeat.status === 'expiring'
              ? 'bg-warning-bg text-warning-text border border-warning'
              : 'bg-surface text-text-secondary border border-border';

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-page/80 p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ss-seat-modal-title"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-xl rounded-2xl border border-border bg-card p-4 sm:p-6 shadow-2xl space-y-4 max-h-[92vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border pb-3.5 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary-subtle text-text-primary flex items-center justify-center shrink-0">
              <Armchair size={22} className="text-text-primary" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 id="ss-seat-modal-title" className="text-base sm:text-lg font-bold text-text-primary">
                  {tManagerUi('seat_b90b32')} {selectedSeat.id}
                </h2>
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider ${statusBadgeClass}`}>
                  {selectedSeat.status}
                </span>
              </div>
              {selectedSeat.wing?.trim() ? (
                <p className="text-xs text-text-secondary mt-0.5 truncate max-w-xs sm:max-w-sm">{selectedSeat.wing}</p>
              ) : null}
            </div>
          </div>
          <button type="button" onClick={onClose} className="min-w-11 min-h-11 inline-flex items-center justify-center text-text-secondary hover:text-text-primary hover:bg-floating rounded-xl motion-safe:transition-colors cursor-pointer" aria-label="Close dialog"><X size={18} /></button>
        </div>

        <div className="flex items-center p-1 rounded-xl bg-surface border border-border shrink-0">
          {([
            { id: 'actions', label: 'Actions', icon: Layers },
            { id: 'config', label: 'Configure', icon: Settings },
            { id: 'history', label: 'History', icon: History },
          ] as const).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveModalTab(tab.id)}
              className={`flex-1 min-h-11 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 motion-safe:transition-colors cursor-pointer ${
                activeModalTab === tab.id ? 'bg-card text-text-primary font-bold shadow-sm' : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              <tab.icon size={14} /> {tab.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto pr-1 space-y-4">
          {feedback && (
            <div className="p-3 bg-success-bg border border-success text-success-text text-xs font-semibold rounded-xl flex items-center gap-2" role="status">
              <CheckCircle size={16} className="text-success-text shrink-0" /><span>{feedback}</span>
            </div>
          )}
          {errorMsg && (
            <div className="p-3 bg-danger-bg border border-danger text-danger-text text-xs font-semibold rounded-xl flex items-center gap-2" role="alert">
              <AlertCircle size={16} className="text-danger-text shrink-0" /><span>{errorMsg}</span>
            </div>
          )}

          {activeModalTab === 'actions' && (
            <ManagerSeatsMatrixModalActionsTab
              selectedSeat={selectedSeat} candidates={candidates} shifts={shifts} isAssigning={isAssigning} setIsAssigning={setIsAssigning}
              studentName={studentName} setStudentName={setStudentName} studentShift={studentShift} setStudentShift={setStudentShift}
              handleQuickAssign={(e) => { void handleQuickAssign(e); }} handleToggleMaintenance={() => { void handleToggleMaintenance(); }} handleVacateSeat={() => { void handleVacateSeat(); }}
              onClose={onClose} router={router} shiftLabel={shiftLabel}
              onOpenStudentProfile={onOpenStudentProfile} onOpenSwapModal={onOpenSwapModal}
            />
          )}
          {activeModalTab === 'config' && (
            <ManagerSeatsMatrixModalConfigTab selectedSeat={selectedSeat} onSaveConfiguration={handleSaveConfiguration} onBack={() => setActiveModalTab('actions')} />
          )}
          {activeModalTab === 'history' && (
            <ManagerSeatsMatrixModalHistoryTab selectedSeat={selectedSeat} onBack={() => setActiveModalTab('actions')} />
          )}
        </div>
      </div>
    </div>
  );
}
