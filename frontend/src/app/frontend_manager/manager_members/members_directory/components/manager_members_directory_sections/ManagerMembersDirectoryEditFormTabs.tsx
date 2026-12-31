'use client';
// RESPONSIBILITY: Tab field views for editing member profile attributes with tenant-scoped live edit options.

import { ManagerMembersDirectoryEditShiftSeatTab } from '@/app/frontend_manager/manager_members/members_directory/components/manager_members_directory_sections/ManagerMembersDirectoryEditShiftSeatTab';
import { useManagerMembersDirectoryAllEditOptions } from '@/app/frontend_manager/manager_members/members_directory/hooks/useManagerMembersDirectoryEditOptions';
import type {
  ManagerMembersDirectoryRecord,
  ManagerMembersDirectoryTenantScope,
} from '@/app/frontend_manager/manager_members/members_directory/types/ManagerMembersDirectoryTypes';
import { formatTime12h } from '@/lib/format_time_12h';
import { useMemo, useRef } from 'react';

export type EditTab = 'personal' | 'seat_locker' | 'guardian_goal' | 'plan_status';

export interface ManagerMembersDirectoryEditFormTabsProps {
  activeTab: EditTab;
  formData: ManagerMembersDirectoryRecord;
  memberId?: string;
  originalSeat?: string;
  originalLocker?: string;
  tenantScope?: ManagerMembersDirectoryTenantScope;
  onChange: (field: keyof ManagerMembersDirectoryRecord, value: string) => void;
  errorId?: string;
}

const GOALS = ['UPSC Civil Services', 'State PSC', 'SSC CGL / CHSL', 'Banking / IBPS / SBI', 'NEET (Medical)', 'JEE (Engineering)', 'CA / CS / Commerce', 'General Studies & Research'];
const INPUT_CLS = 'mgr-input w-full focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 outline-none';

function formatShiftTimeLabel(startTime?: string | null, endTime?: string | null): string {
  const s = (startTime ?? '').trim();
  const e = (endTime ?? '').trim();
  if (s && e) return `${formatTime12h(s)} – ${formatTime12h(e)}`;
  return 'Configured Shift';
}

export function ManagerMembersDirectoryEditFormTabs({
  activeTab,
  formData,
  memberId,
  originalSeat,
  originalLocker,
  tenantScope,
  onChange,
  errorId,
}: ManagerMembersDirectoryEditFormTabsProps) {
  const editOptions = useManagerMembersDirectoryAllEditOptions(tenantScope, memberId);
  const planOptions = editOptions.plans;
  const initialShiftRef = useRef<{ memberId?: string; shift: string }>({ memberId, shift: formData.shift ?? '' });
  if (initialShiftRef.current.memberId !== memberId) {
    initialShiftRef.current = { memberId, shift: formData.shift ?? '' };
  }
  const originalShiftNames = initialShiftRef.current.shift;
  const liveShifts = useMemo(() => {
    const dbShifts = (editOptions.shifts ?? [])
      .filter((s) => Boolean(s?.name?.trim()))
      .map((s) => ({
        id: s.name.trim(),
        shiftUuid: s.id ?? undefined,
        label: s.name.trim(),
        hours: formatShiftTimeLabel(s.startTime, s.endTime),
      }));
    const existingNames = originalShiftNames
      .split('+')
      .map((part) => part.replace(/\(.*\)/, '').trim())
      .filter(Boolean);
    const seen = new Set(dbShifts.map((s) => s.id.toLowerCase()));
    const merged = [...dbShifts];
    for (const name of existingNames) {
      if (!seen.has(name.toLowerCase())) {
        seen.add(name.toLowerCase());
        merged.push({ id: name, shiftUuid: undefined, label: name, hours: 'Current Assignment' });
      }
    }
    return merged;
  }, [editOptions.shifts, originalShiftNames]);
  const livePlans = useMemo(
    () => Array.from(new Set(planOptions.map((p) => String(p?.name ?? '').trim()).filter(Boolean))),
    [planOptions],
  );
  const liveSeats = useMemo(() => {
    const dbSeats = (editOptions.availableSeats ?? []).map((s) => s.seatCode).filter(Boolean);
    const keep = [originalSeat, formData.seat].filter((s): s is string => Boolean(s && s !== 'Unassigned'));
    return Array.from(new Set([...keep, ...dbSeats]));
  }, [editOptions.availableSeats, originalSeat, formData.seat]);
  const liveLockers = useMemo(() => {
    const dbLockers = (editOptions.availableLockers ?? []).map((l) => l.lockerCode).filter(Boolean);
    const keep = [originalLocker, formData.locker].filter((l): l is string => Boolean(l && l !== 'None'));
    return Array.from(new Set([...keep, ...dbLockers]));
  }, [editOptions.availableLockers, originalLocker, formData.locker]);

  if (activeTab === 'personal') {
    return (
      <div className="space-y-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="edit-member-name" className="block text-xs font-semibold text-text-secondary mb-1">Student Full Name *</label>
            <input maxLength={120} id="edit-member-name" name="name" type="text" required aria-required="true" aria-describedby={errorId} className={INPUT_CLS} value={formData.name} onChange={(e) => onChange('name', e.target.value)} />
          </div>
          <div>
            <label htmlFor="edit-member-phone" className="block text-xs font-semibold text-text-secondary mb-1">Phone Number (10 Digits) *</label>
            <input
              id="edit-member-phone"
              name="phone"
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
            <input maxLength={254} id="edit-member-email" name="email" type="email" className={INPUT_CLS} value={formData.email || ''} onChange={(e) => onChange('email', e.target.value)} />
          </div>
          <div>
            <label htmlFor="edit-member-gender" className="block text-xs font-semibold text-text-secondary mb-1">Gender</label>
            <select id="edit-member-gender" name="gender" className={INPUT_CLS} value={formData.gender || 'Male'} onChange={(e) => onChange('gender', e.target.value)}>
              <option value="Male">Male</option><option value="Female">Female</option><option value="Other">Other</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="edit-member-dob" className="block text-xs font-semibold text-text-secondary mb-1">Date of Birth</label>
            <input id="edit-member-dob" name="dob" type="date" className={INPUT_CLS} value={formData.dob || ''} onChange={(e) => onChange('dob', e.target.value)} />
          </div>
          <div>
            <label htmlFor="edit-member-address" className="block text-xs font-semibold text-text-secondary mb-1">Residential Address</label>
            <input maxLength={250} id="edit-member-address" name="address" type="text" className={INPUT_CLS} value={formData.address || ''} onChange={(e) => onChange('address', e.target.value)} />
          </div>
        </div>
      </div>
    );
  }

  if (activeTab === 'seat_locker') {
    return (
      <ManagerMembersDirectoryEditShiftSeatTab
        formData={formData}
        liveShifts={liveShifts}
        liveSeats={liveSeats}
        seatMeta={editOptions.availableSeats}
        liveLockers={liveLockers}
        inputClassName={INPUT_CLS}
        onChange={onChange}
      />
    );
  }

  if (activeTab === 'guardian_goal') {
    return (
      <div className="space-y-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="edit-member-guardian" className="block text-xs font-semibold text-text-secondary mb-1">Parent / Guardian Email</label>
            <input maxLength={254} id="edit-member-guardian" name="guardian" type="email" placeholder="guardian@example.com" className={INPUT_CLS} value={formData.guardian || ''} onChange={(e) => onChange('guardian', e.target.value)} />
          </div>
          <div>
            <label htmlFor="edit-member-emergency" className="block text-xs font-semibold text-text-secondary mb-1">Guardian Emergency Contact (Optional)</label>
            <input
              id="edit-member-emergency"
              name="emergencyContact"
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
            <select id="edit-member-preparation" name="preparationFor" className={INPUT_CLS} value={formData.preparationFor || ''} onChange={(e) => onChange('preparationFor', e.target.value)}>
              <option value="">-- Select Target Exam / Goal --</option>
              {GOALS.map((prep) => <option key={prep} value={prep}>{prep}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="edit-member-department" className="block text-xs font-semibold text-text-secondary mb-1">Course / College / Department</label>
            <input maxLength={120} id="edit-member-department" name="department" type="text" placeholder="B.Tech / General Studies" className={INPUT_CLS} value={formData.department || ''} onChange={(e) => onChange('department', e.target.value)} />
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
          <select id="edit-member-plan" name="type" className={INPUT_CLS} value={formData.type} onChange={(e) => onChange('type', e.target.value)}>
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
          <select id="edit-member-status" name="status" className={INPUT_CLS} value={formData.status} onChange={(e) => onChange('status', e.target.value as ManagerMembersDirectoryRecord['status'])}>
            <option value="Active">Active</option>
            <option value="Pending">Pending</option>
            <option value="Expired">Expired</option>
            <option value="Suspended">Suspended</option>
            <option value="Blocked">Blocked</option>
          </select>
        </div>
        <div>
          <label htmlFor="edit-member-expiry" className="block text-xs font-semibold text-text-secondary mb-1">Plan Expiry Date *</label>
          <input id="edit-member-expiry" name="expiryDate" type="date" min={formData.joinDate ? formData.joinDate.slice(0, 10) : undefined} required aria-required="true" aria-describedby={errorId} className={INPUT_CLS} value={formData.expiryDate} onChange={(e) => onChange('expiryDate', e.target.value)} />
        </div>
      </div>
    </div>
  );
}
