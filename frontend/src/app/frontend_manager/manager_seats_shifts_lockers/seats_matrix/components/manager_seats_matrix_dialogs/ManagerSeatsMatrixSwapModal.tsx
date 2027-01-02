'use client';
// RESPONSIBILITY: Modal dialog for directly swapping or exchanging seats between students without vacating or losing allocation data.
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { ArrowLeftRight,CheckCircle2,User,X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { SEAT_SWAP_REASONS } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/constants/ManagerSeatsMatrixConstants';
import type { SeatData } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/types/ManagerSeatsMatrixTypes';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';

export interface ManagerSeatsMatrixSwapModalProps {
  isOpen: boolean;
  sourceSeat: SeatData | null;
  allSeats: SeatData[];
  onClose: () => void;
  onConfirmSwap: (sourceSeatId: string, targetSeatId: string, reason?: string) => Promise<boolean> | void;
}

export function ManagerSeatsMatrixSwapModal({
  isOpen,
  sourceSeat,
  allSeats = [],
  onClose,
  onConfirmSwap,
}: ManagerSeatsMatrixSwapModalProps) {
  const [selectedTargetId, setSelectedTargetId] = useState<string>('');
  const [swapReason, setSwapReason] = useState<string>(SEAT_SWAP_REASONS[0]);
  const [targetFilter, setTargetFilter] = useState<'all' | 'free' | 'occupied'>('all');
  const [swapping, setSwapping] = useState(false);

  useModalScrollLock(Boolean(isOpen && sourceSeat));

  useEffect(() => {
    if (!isOpen || !sourceSeat) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !swapping) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, sourceSeat, swapping, onClose]);

  // Available destination seats excluding the source seat, maintenance, broken, and reserved seats
  const candidateSeats = useMemo(() => {
    if (!sourceSeat) return [];
    return allSeats.filter((s) => s.id !== sourceSeat.id && s.status !== 'maintenance' && s.status !== 'broken' && s.status !== 'reserved');
  }, [allSeats, sourceSeat]);

  const filteredCandidates = useMemo(() => {
    return candidateSeats.filter((s) =>
      targetFilter === 'all' ||
      (targetFilter === 'free' && s.status === 'free') ||
      (targetFilter === 'occupied' && (s.status === 'occupied' || s.status === 'expiring'))
    );
  }, [candidateSeats, targetFilter]);

  const targetSeat = useMemo(() => {
    return allSeats.find((s) => s.id === selectedTargetId) || null;
  }, [allSeats, selectedTargetId]);

  if (!isOpen || !sourceSeat) return null;

  const isTargetFree = targetSeat?.status === 'free';
  const isTargetOccupied = targetSeat?.status === 'occupied' || targetSeat?.status === 'expiring';

  const handleConfirm = async () => {
    if (!selectedTargetId || swapping) return;
    setSwapping(true);
    try {
      const ok = await Promise.resolve(onConfirmSwap(sourceSeat.id, selectedTargetId, swapReason));
      if (ok !== false) {
        setSelectedTargetId('');
        onClose();
      }
    } finally {
      setSwapping(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-page/80 p-3 sm:p-4 overflow-y-auto backdrop-blur-sm motion-safe:animate-in fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="manager-seat-swap-modal-title"
      onClick={() => { if (!swapping) onClose(); }}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-primary-subtle text-text-primary flex items-center justify-center shrink-0"><ArrowLeftRight size={20} /></div>
            <div>
              <h2 id="manager-seat-swap-modal-title" className="text-base font-bold text-text-primary">Seat Swap & Exchange Tool</h2>
              <p className="text-xs text-text-secondary mt-0.5">Directly relocate or exchange student seat allocations in one atomic click</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface motion-safe:transition-colors cursor-pointer" aria-label="Close"><X size={18} /></button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 relative">
          <div className="p-3.5 rounded-xl border border-primary bg-primary-subtle space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-text-primary">Source Seat (Current)</span>
              <span className="font-mono text-xs font-black px-2 py-0.5 rounded bg-card text-text-primary border border-border">Seat {sourceSeat.id}</span>
            </div>
            <div className="space-y-1 text-xs">
              <p className="font-bold text-text-primary flex items-center gap-1.5 truncate"><User size={13} className="text-text-primary shrink-0" /><span>{sourceSeat.student || '— No Student Allocated —'}</span></p>
              <p className="text-text-secondary text-xs">Shift: <strong className="text-text-primary">{sourceSeat.shift || '—'}</strong> · Smart ID: <span className="font-mono">{sourceSeat.smartId || '—'}</span></p>
              <p className="text-text-secondary text-xs">Zone: <span className="text-text-primary font-medium">{sourceSeat.wing || '—'}</span></p>
            </div>
          </div>

          <div className="p-3.5 rounded-xl border border-border bg-surface space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-text-secondary">Destination Seat (Target)</span>
              {targetSeat ? (
                <span className="font-mono text-xs font-black px-2 py-0.5 rounded bg-card text-text-primary border border-border">Seat {targetSeat.id}</span>
              ) : (
                <span className="text-xs text-warning font-semibold">Select Target Below</span>
              )}
            </div>
            {targetSeat ? (
              <div className="space-y-1 text-xs">
                <p className="font-bold text-text-primary flex items-center gap-1.5 truncate">
                  <User size={13} className={isTargetOccupied ? 'text-danger shrink-0' : 'text-success shrink-0'} />
                  <span>{isTargetOccupied ? (targetSeat.student || 'Occupied Seat') : '🟢 Available / Free Seat'}</span>
                </p>
                <p className="text-text-secondary text-xs">
                  Status: <span className={isTargetFree ? 'text-success font-bold' : 'text-danger font-bold'}>{isTargetFree ? 'Free for Move' : `Occupied${targetSeat.student ? ` by ${targetSeat.student}` : ''}`}</span>
                </p>
                <p className="text-text-secondary text-xs">Zone: <span className="text-text-primary font-medium">{targetSeat.wing || '—'}</span></p>
              </div>
            ) : (
              <p className="text-xs text-text-secondary italic py-2">Choose a seat from the selector below to swap or move.</p>
            )}
          </div>
        </div>

        {targetSeat && (
          <div className={`p-3 rounded-xl border text-xs flex items-center gap-2.5 ${isTargetFree ? 'bg-success-bg border-success text-success-text' : 'bg-primary-subtle border-primary text-text-primary'}`}>
            <CheckCircle2 size={16} className="shrink-0" />
            <div>
              <span className="font-bold block uppercase tracking-wider text-xs">{isTargetFree ? 'Mode: Direct Relocation (To Free Seat)' : 'Mode: Bilateral Mutual Swap (Exchange)'}</span>
              <p className="text-xs opacity-90 mt-0.5">
                {isTargetFree
                  ? `${sourceSeat.student || 'Student'} will be moved to Seat ${targetSeat.id}. Seat ${sourceSeat.id} will become vacant.`
                  : `${sourceSeat.student} (Seat ${sourceSeat.id}) and ${targetSeat.student} (Seat ${targetSeat.id}) will swap seats instantly with all records preserved.`}
              </p>
            </div>
          </div>
        )}

        <div className="space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <label htmlFor="target-seat-select" className="font-bold text-text-secondary uppercase tracking-wider text-xs">Select Destination Seat</label>
            <div className="flex items-center gap-1 p-0.5 rounded-lg bg-surface border border-border text-xs">
              <button type="button" onClick={() => setTargetFilter('all')} className={`px-2 py-0.5 rounded font-semibold cursor-pointer ${targetFilter === 'all' ? 'bg-primary text-on-primary font-bold' : 'text-text-secondary hover:text-text-primary'}`}>All</button>
              <button type="button" onClick={() => setTargetFilter('free')} className={`px-2 py-0.5 rounded font-semibold cursor-pointer ${targetFilter === 'free' ? 'bg-success text-on-success font-bold' : 'text-text-secondary hover:text-text-primary'}`}>Free Only</button>
              <button type="button" onClick={() => setTargetFilter('occupied')} className={`px-2 py-0.5 rounded font-semibold cursor-pointer ${targetFilter === 'occupied' ? 'bg-danger text-on-danger font-bold' : 'text-text-secondary hover:text-text-primary'}`}>Occupied Only</button>
            </div>
          </div>

          <div className="relative">
            <SearchableCombobox
              id="target-seat-select"
              data-testid="manager-swap-target-seat-select"
              options={[
                { value: '', label: '-- Choose destination seat to swap with --' },
                ...filteredCandidates.map((seat): ComboboxOption => ({
                  value: seat.id,
                  label: `Seat ${seat.id} — ${seat.status === 'free' ? '🟢 Available (Free)' : `🔴 Occupied (${seat.student || 'Unknown'})`}`,
                  subLabel: seat.wing || 'Reading Hall',
                })),
              ]}
              value={selectedTargetId}
              onChange={setSelectedTargetId}
              placeholder="-- Choose destination seat to swap with --"
              searchPlaceholder="Search seat or student..."
              clearable={true}
              countLabel="seats"
            />
          </div>
        </div>

        {/* Reason for Swap */}
        <div className="space-y-1.5 text-xs">
          <label htmlFor="swap-reason-select" className="font-bold text-text-secondary uppercase tracking-wider text-xs">Reason for Swap / Relocation</label>
          <select
            id="swap-reason-select"
            name="swapReason"
            value={swapReason}
            onChange={(e) => setSwapReason(e.target.value)}
            className="w-full min-h-11 px-3 rounded-xl border border-border bg-surface text-text-primary text-xs focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
          >
            {SEAT_SWAP_REASONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border">
          <button
            type="button"
            disabled={swapping}
            onClick={() => { if (!swapping) onClose(); }}
            className="px-4 min-h-11 rounded-xl border border-border text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface motion-safe:transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            data-testid="manager-confirm-seat-swap-btn"
            disabled={!selectedTargetId || swapping}
            onClick={() => { void handleConfirm(); }}
            className="inline-flex items-center gap-1.5 px-4 min-h-11 rounded-xl text-xs font-bold bg-primary text-on-primary hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed shadow-sm motion-safe:transition-all cursor-pointer"
          >
            <ArrowLeftRight size={14} />
            <span>{swapping ? 'Swapping…' : 'Confirm Seat Swap'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
export default ManagerSeatsMatrixSwapModal;
