'use client';

import { useModalScrollLock } from '@/lib/useModalScrollLock';
import type { SeatData } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/types/ManagerSeatsMatrixTypes';
import { CheckCircle, Zap } from 'lucide-react';
import { useEffect, useState } from 'react';

interface ManagerSeatsMatrixAddModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddSeat: (seat: SeatData) => Promise<boolean> | void;
}

export function ManagerSeatsMatrixAddModal({ isOpen, onClose, onAddSeat }: ManagerSeatsMatrixAddModalProps) {
  const [newSeatLabel, setNewSeatLabel] = useState('');
  const [newSeatWing, setNewSeatWing] = useState('');
  const [socketAvailable, setSocketAvailable] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [addFeedback, setAddFeedback] = useState<string | null>(null);
  const [addError, setAddError] = useState<string | null>(null);

  useModalScrollLock(isOpen);

  useEffect(() => {
    if (!isOpen) {
      setAddError(null);
      setAddFeedback(null);
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, submitting, onClose]);

  if (!isOpen) return null;

  const handleCreateSeat = async (e: React.FormEvent) => {
    e.preventDefault();
    const label = newSeatLabel.trim().toUpperCase();
    if (!label || submitting) return;
    setSubmitting(true);
    setAddError(null);
    setAddFeedback(null);
    const newSeat: SeatData = {
      id: label,
      status: 'free',
      wing: newSeatWing.trim() || undefined,
      socketAvailable,
    };
    const ok = await Promise.resolve(onAddSeat(newSeat));
    setSubmitting(false);
    if (ok === false) {
      setAddError('Unable to create seat. Please check the error message and try again.');
      return;
    }
    setAddFeedback(`Seat ${newSeat.id} created successfully.`);
    setNewSeatLabel('');
    setNewSeatWing('');
    setSocketAvailable(false);
    setAddFeedback(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-page/80 p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-seat-modal-title"
      onClick={() => { if (!submitting) onClose(); }}
    >
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-2xl space-y-4" onClick={(e) => e.stopPropagation()}>
        <h3 id="add-seat-modal-title" className="text-base sm:text-lg font-bold text-text-primary">Add New Library Desk / Seat</h3>
        {addFeedback && (
          <div className="p-3 bg-success-bg border border-success text-success-text text-xs font-semibold rounded-xl flex items-center gap-2" role="status">
            <CheckCircle size={16} className="text-success-text shrink-0" />
            <span>{addFeedback}</span>
          </div>
        )}
        {addError && (
          <div className="p-3 bg-danger-bg border border-danger text-danger-text text-xs font-semibold rounded-xl" role="alert">
            {addError}
          </div>
        )}
        <form onSubmit={(e) => { void handleCreateSeat(e); }} className="space-y-4 text-xs">
          <div>
            <label htmlFor="new-seat-id" className="text-xs font-semibold text-text-secondary uppercase block mb-1">Seat Number / Code</label>
            <input
              id="new-seat-id"
              name="seatCode"
              type="text"
              maxLength={32}
              required
              placeholder="e.g. A-21, B-05"
              value={newSeatLabel}
              onChange={(e) => setNewSeatLabel(e.target.value)}
              className="mgr-input text-xs w-full min-h-11 rounded-xl border border-border bg-surface px-3 text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-1 focus:ring-primary"
              autoFocus
            />
          </div>
          <div>
            <label htmlFor="new-seat-wing" className="text-xs font-semibold text-text-secondary uppercase block mb-1">Floor / Reading Hall / Zone</label>
            <input
              id="new-seat-wing"
              name="wing"
              type="text"
              maxLength={64}
              value={newSeatWing}
              onChange={(e) => setNewSeatWing(e.target.value)}
              placeholder="e.g. Ground Floor, Section A"
              className="mgr-input text-xs w-full min-h-11 rounded-xl border border-border bg-surface px-3 text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>
          <label htmlFor="new-seat-socket" className="flex items-center gap-3 p-3 rounded-xl bg-surface border border-border cursor-pointer min-h-11">
            <input
              id="new-seat-socket"
              name="socketAvailable"
              type="checkbox"
              checked={socketAvailable}
              onChange={(e) => setSocketAvailable(e.target.checked)}
              className="rounded border-border text-text-primary focus:ring-primary h-4 w-4 cursor-pointer"
            />
            <span className="text-xs font-medium text-text-primary flex items-center gap-2">
              <Zap size={14} className="text-warning shrink-0" />
              Power Socket Available
            </span>
          </label>
          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              disabled={submitting}
              className="mgr-btn-ghost flex-1 min-h-11 text-xs font-semibold rounded-xl border border-danger bg-danger-bg text-danger-text hover:opacity-90 motion-safe:transition-opacity cursor-pointer"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="mgr-btn-primary flex-1 min-h-11 text-xs font-bold rounded-xl motion-safe:transition-colors cursor-pointer disabled:opacity-50"
            >
              {submitting ? 'Creating…' : 'Create Seat'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
