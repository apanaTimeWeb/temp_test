'use client';

import type { SeatData } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/types/ManagerSeatsMatrixTypes';
import { Zap } from 'lucide-react';
import { useState } from 'react';

interface ManagerSeatsMatrixModalConfigTabProps {
  selectedSeat: SeatData;
  onSaveConfiguration: (wing: string, hasSocket: boolean) => Promise<void> | void;
  onBack: () => void;
}

export function ManagerSeatsMatrixModalConfigTab({
  selectedSeat,
  onSaveConfiguration,
  onBack,
}: ManagerSeatsMatrixModalConfigTabProps) {
  const [configuredWing, setConfiguredWing] = useState(selectedSeat.wing ?? '');
  const [hasSocket, setHasSocket] = useState(selectedSeat.socketAvailable ?? false);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await Promise.resolve(onSaveConfiguration(configuredWing.trim(), hasSocket));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={(e) => { void handleSubmit(e); }} className="space-y-4">
      <div className="space-y-1">
        <label htmlFor="seat-config-wing" className="text-xs font-semibold text-text-secondary uppercase block">
          Floor / Reading Hall / Zone
        </label>
        <input
          id="seat-config-wing"
          name="wing"
          type="text"
          maxLength={64}
          value={configuredWing}
          onChange={(e) => setConfiguredWing(e.target.value)}
          placeholder="e.g. Ground Floor, Section A"
          className="mgr-input text-xs w-full min-h-11 rounded-xl border border-border bg-surface px-3 text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-1 focus:ring-primary"
        />
      </div>

      <label htmlFor="seat-config-socket" className="flex items-center gap-3 p-3.5 rounded-xl bg-surface border border-border cursor-pointer min-h-11">
        <input
          id="seat-config-socket"
          name="socketAvailable"
          type="checkbox"
          checked={hasSocket}
          onChange={(e) => setHasSocket(e.target.checked)}
          className="rounded border-border text-text-primary focus:ring-primary h-4 w-4 cursor-pointer"
        />
        <span className="text-xs font-medium text-text-primary flex items-center gap-2 select-none">
          <Zap size={15} className="text-warning shrink-0" />
          <span>Dedicated Electrical Power Socket Available</span>
        </span>
      </label>

      <div className="p-3.5 rounded-xl bg-surface border border-border text-xs space-y-1.5">
        <p className="font-bold text-text-primary">Physical Desk Specifications</p>
        <p className="text-text-secondary">
          • Seat Numbering: <span className="font-mono font-bold text-text-primary">{selectedSeat.id}</span>
        </p>
        <p className="text-text-secondary">
          • Power Socket: <span className="font-semibold text-text-primary">{hasSocket ? 'Available' : 'Not Available'}</span>
        </p>
        <p className="text-text-secondary">
          • Current Status: <span className="capitalize font-semibold text-text-primary">{selectedSeat.status}</span>
        </p>
      </div>

      <div className="flex gap-2.5 pt-2">
        <button
          type="button"
          disabled={saving}
          className="mgr-btn-ghost flex-1 min-h-11 text-xs font-semibold rounded-xl border border-border text-text-secondary hover:text-text-primary motion-safe:transition-colors cursor-pointer"
          onClick={onBack}
        >
          Back to Actions
        </button>
        <button
          type="submit"
          disabled={saving}
          className="mgr-btn-primary flex-1 min-h-11 text-xs font-bold rounded-xl motion-safe:transition-colors cursor-pointer disabled:opacity-50"
        >
          {saving ? 'Saving…' : 'Save Configuration'}
        </button>
      </div>
    </form>
  );
}
