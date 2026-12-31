'use client';
// RESPONSIBILITY: Seat, multi-shift, locker, and floor allocation tab fields inside the member edit modal.

import type { ManagerMembersDirectoryEditSeatOption } from '@/app/frontend_manager/manager_members/members_directory/api/manager_members_directory.api';
import type { ManagerMembersDirectoryRecord } from '@/app/frontend_manager/manager_members/members_directory/types/ManagerMembersDirectoryTypes';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';
import { AlertTriangle, Check } from 'lucide-react';

export interface ManagerMembersDirectoryShiftOption {
  id: string;
  shiftUuid?: string;
  label: string;
  hours: string;
}

export interface ManagerMembersDirectoryEditShiftSeatTabProps {
  formData: ManagerMembersDirectoryRecord;
  liveShifts: ManagerMembersDirectoryShiftOption[];
  liveSeats: string[];
  seatMeta?: ManagerMembersDirectoryEditSeatOption[];
  liveLockers: string[];
  inputClassName: string;
  onChange: (field: keyof ManagerMembersDirectoryRecord, value: string) => void;
}

export function ManagerMembersDirectoryEditShiftSeatTab({
  formData,
  liveShifts,
  liveSeats,
  seatMeta = [],
  liveLockers,
  inputClassName,
  onChange,
}: ManagerMembersDirectoryEditShiftSeatTabProps) {
  const selectedTokens = (formData.shift || '')
    .split('+')
    .map((part) => part.replace(/\(.*\)/, '').trim().toLowerCase())
    .filter(Boolean);
  const isShiftActive = (shiftId: string) => selectedTokens.includes(shiftId.trim().toLowerCase());
  const activeShifts = liveShifts.filter((s) => isShiftActive(s.id));
  const toggleShift = (shiftId: string) => {
    const activeIds = activeShifts.map((s) => s.id);
    const nextIds = activeIds.includes(shiftId)
      ? activeIds.filter((s) => s !== shiftId)
      : [...activeIds, shiftId];
    const formatted = nextIds.map((id) => {
      const opt = liveShifts.find((s) => s.id === id);
      return opt && opt.hours !== 'Configured Shift' && opt.hours !== 'Current Assignment' ? `${opt.label} (${opt.hours})` : id;
    });
    onChange('shift', formatted.join(' + '));
  };

  const selectedShiftIds = new Set(activeShifts.map((s) => s.shiftUuid?.toLowerCase()).filter((x): x is string => Boolean(x)));
  const currentSeatMeta = formData.seat ? seatMeta.find((s) => s.seatCode.toLowerCase() === formData.seat!.toLowerCase()) : undefined;
  const seatConflicts = (currentSeatMeta?.occupants ?? []).filter((occ) => occ.shiftId && selectedShiftIds.has(occ.shiftId.toLowerCase()));
  const vacantSeatsForSelected = selectedShiftIds.size > 0
    ? seatMeta.filter((s) => !(s.occupiedShiftIds ?? []).some((oid) => selectedShiftIds.has(oid.toLowerCase()))).map((s) => s.seatCode)
    : [];

  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <span className="block text-xs font-semibold text-text-secondary">Shift Timing (Select Multiple Shifts) *</span>
          <span className="text-xs text-info font-medium">
            {activeShifts.length >= 2
              ? `Multi-Shift Active (${activeShifts.length})`
              : activeShifts.length === 1
                ? '1 Shift Selected'
                : 'Select at least 1 shift'}
          </span>
        </div>
        {liveShifts.length === 0 ? (
          <p className="text-xs text-text-secondary p-3 rounded-xl border border-border bg-card">
            No active branch shifts loaded yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {liveShifts.map((shift) => {
              const isSelected = isShiftActive(shift.id);
              return (
                <button
                  type="button"
                  key={shift.id}
                  onClick={() => toggleShift(shift.id)}
                  aria-pressed={isSelected}
                  className={`p-2.5 rounded-xl border text-left flex items-center justify-between motion-safe:transition-all focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 outline-none cursor-pointer ${
                    isSelected ? 'border-primary bg-primary-subtle shadow-sm ring-1 ring-focus-ring text-primary-text' : 'border-border bg-card hover:bg-surface-hover text-text-secondary'
                  }`}
                >
                  <div>
                    <p className="text-xs font-bold text-primary-text flex items-center gap-1.5">
                      {isSelected ? <Check size={13} className="text-primary-text" aria-hidden="true" /> : null}
                      {shift.label}
                    </p>
                    <p className="text-xs text-text-secondary mt-0.5">{shift.hours}</p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
        {formData.shift && (
          <p className="text-xs text-text-secondary mt-1.5 bg-surface-highlight p-2 rounded-lg border border-border font-mono">
            Selected: <span className="font-semibold text-primary-text">{formData.shift}</span>
          </p>
        )}
        {seatConflicts.length > 0 && (
          <div role="alert" className="mt-2 rounded-xl border border-danger bg-danger-bg p-3 text-xs text-danger-text space-y-2">
            <div className="flex items-start gap-2 font-semibold">
              <AlertTriangle size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Seat {formData.seat} is already occupied in{' '}
                {seatConflicts.map((c) => `${c.shiftName} (${c.memberName})`).join(', ')}.
              </span>
            </div>
            {vacantSeatsForSelected.length > 0 ? (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-medium text-text-primary">Vacant seats for selected shift(s):</span>
                {vacantSeatsForSelected.slice(0, 12).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => onChange('seat', code)}
                    className="min-h-8 rounded-lg border border-success bg-success-bg px-2.5 py-1 font-mono text-xs font-semibold text-success-text hover:opacity-90 cursor-pointer"
                  >
                    {code}
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-text-secondary">No other seats are vacant across all selected shifts.</p>
            )}
          </div>
        )}
        {formData.seat && seatConflicts.length === 0 && selectedShiftIds.size > 0 && (
          <p className="mt-2 rounded-lg border border-success bg-success-bg px-3 py-1.5 text-xs font-medium text-success-text">
            Seat {formData.seat} is vacant for the selected shift(s). You can assign it.
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label htmlFor="edit-member-seat" className="block text-xs font-semibold text-text-secondary mb-1">Assigned Seat</label>
          <SearchableCombobox
            id="edit-member-seat"
            aria-label="Assigned Seat"
            options={[
              { value: '', label: '-- Unassigned / Floating Seat --' },
              ...liveSeats.map((seat): ComboboxOption => ({
                value: seat,
                label: `${seat} (Desk #${seat.replace('S-', '')})`,
              })),
            ]}
            value={formData.seat || ''}
            onChange={(val) => onChange('seat', val)}
            placeholder="-- Unassigned / Floating Seat --"
            searchPlaceholder="Search seat..."
            clearable={true}
            countLabel="seats"
          />
        </div>
        <div>
          <label htmlFor="edit-member-locker" className="block text-xs font-semibold text-text-secondary mb-1">Assigned Locker</label>
          <SearchableCombobox
            id="edit-member-locker"
            aria-label="Assigned Locker"
            options={[
              { value: '', label: '-- No Locker (Unallocated) --' },
              ...liveLockers.map((locker): ComboboxOption => ({
                value: locker,
                label: `${locker} (Locker #${locker.replace('L-', '')})`,
              })),
            ]}
            value={formData.locker || ''}
            onChange={(val) => onChange('locker', val)}
            placeholder="-- No Locker (Unallocated) --"
            searchPlaceholder="Search locker..."
            clearable={true}
            countLabel="lockers"
          />
        </div>
      </div>

      <div>
        <label htmlFor="edit-member-floor" className="block text-xs font-semibold text-text-secondary mb-1">Floor Allocation</label>
        <input
          id="edit-member-floor"
          name="floor"
          type="text"
          maxLength={120}
          className={inputClassName}
          placeholder="e.g. Ground Floor, Section A"
          value={formData.floor || ''}
          onChange={(e) => onChange('floor', e.target.value)}
        />
      </div>
    </div>
  );
}
