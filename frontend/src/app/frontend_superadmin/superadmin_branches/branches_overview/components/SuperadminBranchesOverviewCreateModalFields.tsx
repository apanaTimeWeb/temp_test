'use client';
// RESPONSIBILITY: Render form fields for branch location, help desk contact, and operational schedule.
import { MapPin } from 'lucide-react';
import { SUPERADMIN_BRANCHES_INDIAN_STATES_AND_UTS } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/constants/SuperadminBranchesOverviewData';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';
import SuperadminBranchesOverviewScheduleFields from '@/app/frontend_superadmin/superadmin_branches/branches_overview/components/SuperadminBranchesOverviewScheduleFields';
import { useMemo } from 'react';

interface SuperadminBranchesOverviewCreateModalFieldsProps {
  city: string;
  onCityChange: (val: string) => void;
  state: string;
  setState: (val: string) => void;
  pinCode: string;
  setPinCode: (val: string) => void;
  address: string;
  setAddress: (val: string) => void;
  phone: string;
  setPhone: (val: string) => void;
  email: string;
  setEmail: (val: string) => void;
  workingHours: string;
  setWorkingHours: (val: string) => void;
  weeklyHolidays: string;
  setWeeklyHolidays: (val: string) => void;
}

export default function SuperadminBranchesOverviewCreateModalFields({
  city,
  onCityChange,
  state,
  setState,
  pinCode,
  setPinCode,
  address,
  setAddress,
  phone,
  setPhone,
  email,
  setEmail,
  workingHours,
  setWorkingHours,
  weeklyHolidays,
  setWeeklyHolidays,
}: SuperadminBranchesOverviewCreateModalFieldsProps) {
  // Transform Indian states to ComboboxOption for SearchableCombobox (37 states/UTs > 20, Rule 20 requires SearchableCombobox)
  const stateOptions = useMemo<ComboboxOption[]>(() =>
    SUPERADMIN_BRANCHES_INDIAN_STATES_AND_UTS.map((s) => ({
      value: s,
      label: s,
    })), []);

  return (
    <>
      {/* Location & Address */}
      <div className="p-3.5 rounded-xl border border-border bg-card space-y-3">
        <p className="text-xs font-bold text-text-primary flex items-center gap-1.5">
          <MapPin size={13} /> Location & Address Details
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor="sa-branch-create-city" className="block text-xs font-semibold text-text-secondary mb-1">City *</label>
            <input
              id="sa-branch-create-city"
              name="city"
              maxLength={100}
              type="text"
              required
              placeholder="e.g. New Delhi"
              value={city}
              onChange={(e) => onCityChange(e.target.value)}
              className="w-full rounded-xl border border-border bg-input p-2 text-xs text-text-primary focus:border-border-focus outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-text-secondary mb-1">State / UT</label>
            <SearchableCombobox
              options={stateOptions}
              value={state}
              onChange={setState}
              placeholder="Select State / UT"
              searchPlaceholder="Search state..."
              aria-invalid={false}
              data-testid="superadmin-branch-create-state-select"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-text-secondary mb-1">PIN Code</label>
            <input id="sup-branches-overview-create-modal-fields-pin-code" name="sup-branches-overview-create-modal-fields-pin-code"
              maxLength={6}
              type="text"
              inputMode="numeric"
              pattern="^[0-9]{6}$"
              placeholder="e.g. 110001"
              value={pinCode}
              onChange={(e) => setPinCode(e.target.value.replace(/\D/g, ''))}
              className="w-full rounded-xl border border-border bg-input p-2 text-xs text-text-primary font-mono focus:border-border-focus outline-none"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-text-secondary mb-1">Premises / Street Address</label>
          <input id="sup-branches-overview-create-modal-fields-address" name="sup-branches-overview-create-modal-fields-address"
            maxLength={300}
            type="text"
            placeholder="Plot/Floor, Road or Landmark..."
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="w-full rounded-xl border border-border bg-input p-2 text-xs text-text-primary focus:border-border-focus outline-none"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-text-secondary mb-1">Branch Help Desk Phone</label>
            <input id="sup-branches-overview-create-modal-fields-phone" name="sup-branches-overview-create-modal-fields-phone"
              maxLength={24}
              type="tel"
              inputMode="tel"
              pattern="^[0-9+\s()-]{7,24}$"
              placeholder="+91 98765 43210"
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/[^0-9+\-\s()]/g, ''))}
              className="w-full rounded-xl border border-border bg-input p-2 text-xs text-text-primary focus:border-border-focus outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-text-secondary mb-1">Branch Help Desk Email</label>
            <input id="sup-branches-overview-create-modal-fields-email" name="sup-branches-overview-create-modal-fields-email"
              maxLength={254}
              type="email"
              placeholder="branch@library.org"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-border bg-input p-2 text-xs text-text-primary focus:border-border-focus outline-none"
            />
          </div>
        </div>
      </div>

      {/* Operational Schedule & Governance Note */}
      <div className="space-y-3">
        <p className="rounded-xl border border-border bg-surface px-3.5 py-2.5 text-xs text-text-secondary">
          Seat &amp; locker limits come automatically from the Parent Library Plan quotas shown above. Branch managers are created and assigned by the Library Admin.
        </p>
        <SuperadminBranchesOverviewScheduleFields
          idPrefix="create"
          workingHours={workingHours}
          setWorkingHours={setWorkingHours}
          weeklyHolidays={weeklyHolidays}
          setWeeklyHolidays={setWeeklyHolidays}
        />
      </div>
    </>
  );
}
