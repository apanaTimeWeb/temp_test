'use client';
// RESPONSIBILITY: Tab field views for editing member profile attributes with multi-shift support and seat/locker dropdowns.

import { useMemo } from 'react';
import { useManagerMembersDirectoryAllEditOptions } from '@/app/frontend_manager/manager_members/members_directory/hooks/useManagerMembersDirectoryEditOptions';
import type { ManagerMembersDirectoryRecord } from '@/app/frontend_manager/manager_members/members_directory/types/ManagerMembersDirectoryTypes';
import { Check } from 'lucide-react';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';

export type EditTab = 'personal' | 'seat_locker' | 'guardian_goal' | 'plan_status';

export interface ManagerMembersDirectoryEditFormTabsProps {
  activeTab: EditTab;
  formData: ManagerMembersDirectoryRecord;
  onChange: (field: keyof ManagerMembersDirectoryRecord, value: string) => void;
  errorId?: string;
}

const GOALS = ['UPSC Civil Services', 'State PSC', 'SSC CGL / CHSL', 'Banking / IBPS / SBI', 'NEET (Medical)', 'JEE (Engineering)', 'CA / CS / Commerce', 'General Studies & Research'];
const INPUT_CLS = 'mgr-input w-full focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 outline-none';

function formatShiftTimeLabel(startTime?: string | null, endTime?: string | null): string {
  const s = (startTime ?? '').trim().slice(0, 5);
  const e = (endTime ?? '').trim().slice(0, 5);
  if (s && e) return `${s} – ${e}`;
  return 'Configured Shift';
}

export function ManagerMembersDirectoryEditFormTabs({ activeTab, formData, onChange, errorId }: ManagerMembersDirectoryEditFormTabsProps) {
  const editOptions = useManagerMembersDirectoryAllEditOptions();
  const planOptions = editOptions.plans;
  const liveShifts = useMemo(() => {
    const dbShifts = (editOptions.shifts ?? [])
      .filter((s) => Boolean(s?.name?.trim()))
      .map((s) => ({
        id: s.name.trim(),
        label: s.name.trim(),
        hours: formatShiftTimeLabel(s.startTime, s.endTime),
      }));
    const existingNames = (formData.shift ?? '')
      .split('+')
      .map((part) => part.replace(/\(.*\)/, '').trim())
      .filter(Boolean);
    const seen = new Set(dbShifts.map((s) => s.id.toLowerCase()));
    const merged = [...dbShifts];
    for (const name of existingNames) {
      if (!seen.has(name.toLowerCase())) {
        seen.add(name.toLowerCase());
        merged.push({ id: name, label: name, hours: 'Current Assignment' });
      }
    }
    return merged;
  }, [editOptions.shifts, formData.shift]);
  const livePlans = useMemo(
    () => Array.from(new Set(planOptions.map((p) => String(p?.name ?? '').trim()).filter(Boolean))),
    [planOptions],
  );
  const liveSeats = useMemo(() => {
    const dbSeats = (editOptions.availableSeats ?? []).map((s) => s.seatCode).filter(Boolean);
    return Array.from(new Set([...(formData.seat && formData.seat !== 'Unassigned' ? [formData.seat] : []), ...dbSeats]));
  }, [editOptions.availableSeats, formData.seat]);
  const liveLockers = useMemo(() => {
    const dbLockers = (editOptions.availableLockers ?? []).map((l) => l.lockerCode).filter(Boolean);
    return Array.from(
      new Set([
        ...(formData.locker && formData.locker !== 'None' ? [formData.locker] : []),
        ...dbLockers,
      ]),
    );
  }, [editOptions.availableLockers, formData.locker]);

  if (activeTab === 'personal') {
    return (
      <div className="space-y-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="edit-member-name" className="block text-xs font-semibold text-text-secondary mb-1">Student Full Name *</label>
            <input maxLength={100} id="edit-member-name" type="text" required aria-required="true" aria-describedby={errorId} className={INPUT_CLS} value={formData.name} onChange={(e) => onChange('name', e.target.value)} />
          </div>
          <div>
            <label htmlFor="edit-member-phone" className="block text-xs font-semibold text-text-secondary mb-1">Phone Number (10 Digits) *</label>
            <input
              id="edit-member-phone"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              required
              aria-required="true"
              aria-describedby={errorId}
              className={`${INPUT_CLS} font-mono`}
              value={formData.phone}
              onChange={(e) => onChange('phone', e.target.value.replace(/\D/g, '').slice(0, 10))}
            />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="edit-member-email" className="block text-xs font-semibold text-text-secondary mb-1">Email Address</label>
            <input maxLength={160} id="edit-member-email" type="email" className={INPUT_CLS} value={formData.email || ''} onChange={(e) => onChange('email', e.target.value)} />
          </div>
          <div>
            <label htmlFor="edit-member-gender" className="block text-xs font-semibold text-text-secondary mb-1">Gender</label>
            <select id="edit-member-gender" className={INPUT_CLS} value={formData.gender || 'Male'} onChange={(e) => onChange('gender', e.target.value)}>
              <option value="Male">Male</option><option value="Female">Female</option><option value="Other">Other</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="edit-member-dob" className="block text-xs font-semibold text-text-secondary mb-1">Date of Birth</label>
            <input id="edit-member-dob" type="date" className={INPUT_CLS} value={formData.dob || ''} onChange={(e) => onChange('dob', e.target.value)} />
          </div>
          <div>
            <label htmlFor="edit-member-address" className="block text-xs font-semibold text-text-secondary mb-1">Residential Address</label>
            <input maxLength={250} id="edit-member-address" type="text" className={INPUT_CLS} value={formData.address || ''} onChange={(e) => onChange('address', e.target.value)} />
          </div>
        </div>
      </div>
    );
  }

  if (activeTab === 'seat_locker') {
    const currentShiftStr = formData.shift || '';
    const isShiftActive = (shiftId: string) => currentShiftStr.toLowerCase().includes(shiftId.toLowerCase());
    const toggleShift = (shiftId: string) => {
      const activeIds = liveShifts.filter((s) => isShiftActive(s.id)).map((s) => s.id);
      const nextShifts = activeIds.includes(shiftId)
        ? activeIds.filter((s) => s !== shiftId)
        : [...activeIds, shiftId];
      onChange('shift', nextShifts.join(' + '));
    };

    const allSeats = liveSeats;
    const allLockers = liveLockers;

    return (
      <div className="space-y-4">
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-semibold text-text-secondary">Shift Timing (Select Multiple Shifts) *</label>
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
                      isSelected ? 'border-primary bg-primary-subtle shadow-sm ring-1 ring-focus-ring text-primary' : 'border-border bg-card hover:bg-surface-hover text-text-secondary'
                    }`}
                  >
                    <div>
                      <p className="text-xs font-bold text-primary flex items-center gap-1.5">
                        {isSelected ? <Check size={13} className="text-primary" /> : null}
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
              Selected: <span className="font-semibold text-primary">{formData.shift}</span>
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
                ...allSeats.map((seat): ComboboxOption => ({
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
                ...allLockers.map((locker): ComboboxOption => ({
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
            type="text"
            maxLength={120}
            className={INPUT_CLS}
            placeholder="e.g. Ground Floor, Section A"
            value={formData.floor || ''}
            onChange={(e) => onChange('floor', e.target.value)}
          />
        </div>
      </div>
    );
  }

  if (activeTab === 'guardian_goal') {
    return (
      <div className="space-y-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="edit-member-guardian" className="block text-xs font-semibold text-text-secondary mb-1">Parent / Guardian Name</label>
            <input maxLength={100} id="edit-member-guardian" type="text" placeholder="Guardian Full Name" className={INPUT_CLS} value={formData.guardian || ''} onChange={(e) => onChange('guardian', e.target.value)} />
          </div>
          <div>
            <label htmlFor="edit-member-emergency" className="block text-xs font-semibold text-text-secondary mb-1">Guardian Emergency Contact (Optional)</label>
            <input
              id="edit-member-emergency"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              placeholder="10-digit mobile number"
              className={`${INPUT_CLS} font-mono`}
              value={formData.emergencyContact || ''}
              onChange={(e) => onChange('emergencyContact', e.target.value.replace(/\D/g, '').slice(0, 10))}
            />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="edit-member-preparation" className="block text-xs font-semibold text-text-secondary mb-1">Target Exam / Goal</label>
            <select id="edit-member-preparation" className={INPUT_CLS} value={formData.preparationFor || ''} onChange={(e) => onChange('preparationFor', e.target.value)}>
              <option value="">-- Select Target Exam / Goal --</option>
              {GOALS.map((prep) => <option key={prep} value={prep}>{prep}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="edit-member-department" className="block text-xs font-semibold text-text-secondary mb-1">Course / College / Department</label>
            <input maxLength={120} id="edit-member-department" type="text" placeholder="B.Tech / General Studies" className={INPUT_CLS} value={formData.department || ''} onChange={(e) => onChange('department', e.target.value)} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3.5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div>
          <label htmlFor="edit-member-plan" className="block text-xs font-semibold text-text-secondary mb-1">Membership Plan</label>
          <select id="edit-member-plan" className={INPUT_CLS} value={formData.type} onChange={(e) => onChange('type', e.target.value)}>
            {formData.type && !livePlans.includes(formData.type) && (
              <option value={formData.type}>{formData.type}</option>
            )}
            {livePlans.map((planName) => (
              <option key={planName} value={planName}>{planName}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="edit-member-status" className="block text-xs font-semibold text-text-secondary mb-1">Account Status</label>
          <select id="edit-member-status" className={INPUT_CLS} value={formData.status} onChange={(e) => onChange('status', e.target.value as 'Active' | 'Expired' | 'Suspended' | 'Blocked')}>
            <option value="Active">Active</option><option value="Expired">Expired</option><option value="Suspended">Suspended</option><option value="Blocked">Blocked</option>
          </select>
        </div>
        <div>
          <label htmlFor="edit-member-expiry" className="block text-xs font-semibold text-text-secondary mb-1">Plan Expiry Date *</label>
          <input id="edit-member-expiry" type="date" required aria-required="true" aria-describedby={errorId} className={INPUT_CLS} value={formData.expiryDate} onChange={(e) => onChange('expiryDate', e.target.value)} />
        </div>
      </div>
    </div>
  );
}
