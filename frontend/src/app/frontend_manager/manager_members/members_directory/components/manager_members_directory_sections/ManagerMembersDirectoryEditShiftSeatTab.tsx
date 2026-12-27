'use client';
// RESPONSIBILITY: Seat, multi-shift, locker, and floor allocation tab fields inside the member edit modal.

import type { ManagerMembersDirectoryRecord } from '@/app/frontend_manager/manager_members/members_directory/types/ManagerMembersDirectoryTypes';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';
import { Check } from 'lucide-react';

export interface ManagerMembersDirectoryShiftOption {
  id: string;
  label: string;
  hours: string;
}

export interface ManagerMembersDirectoryEditShiftSeatTabProps {
  formData: ManagerMembersDirectoryRecord;
  liveShifts: ManagerMembersDirectoryShiftOption[];
  liveSeats: string[];
  liveLockers: string[];
  inputClassName: string;
  onChange: (field: keyof ManagerMembersDirectoryRecord, value: string) => void;
}

export function ManagerMembersDirectoryEditShiftSeatTab({
  formData,
  liveShifts,
  liveSeats,
  liveLockers,
  inputClassName,
  onChange,
}: ManagerMembersDirectoryEditShiftSeatTabProps) {
  const currentShiftStr = formData.shift || '';
  const isShiftActive = (shiftId: string) => currentShiftStr.toLowerCase().includes(shiftId.toLowerCase());
  const toggleShift = (shiftId: string) => {
    const activeIds = liveShifts.filter((s) => isShiftActive(s.id)).map((s) => s.id);
    const nextShifts = activeIds.includes(shiftId)
      ? activeIds.filter((s) => s !== shiftId)
      : [...activeIds, shiftId];
    onChange('shift', nextShifts.join(' + '));
  };

  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <span className="block text-xs font-semibold text-text-secondary">Shift Timing (Select Multiple Shifts) *</span>
          <span className="text-xs text-info font-medium">{formData.shift ? 'Multi-Shift Active' : 'Select at least 1 shift'}</span>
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
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label htmlFor="edit-member-seat" className="block text-xs font-semibold text-text-secondary mb-1">Assigned Seat</label>
          <SearchableCombobox
            id="edit-member-seat"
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
