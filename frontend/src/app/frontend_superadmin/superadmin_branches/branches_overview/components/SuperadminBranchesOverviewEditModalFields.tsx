'use client';
// RESPONSIBILITY: Render form fields for editing branch location, help desk contact, schedule, and Plan/Feature Overrides governance link.
import { useMemo } from 'react';
import Link from 'next/link';
import { MapPin, ShieldCheck, ArrowUpRight } from 'lucide-react';
import { SUPERADMIN_BRANCHES_INDIAN_STATES_AND_UTS } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/constants/SuperadminBranchesOverviewData';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';
import SuperadminBranchesOverviewScheduleFields from '@/app/frontend_superadmin/superadmin_branches/branches_overview/components/SuperadminBranchesOverviewScheduleFields';

interface SuperadminBranchesOverviewEditModalFieldsProps {
  city: string;
  setCity: (val: string) => void;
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

export default function SuperadminBranchesOverviewEditModalFields({
  city,
  setCity,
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
}: SuperadminBranchesOverviewEditModalFieldsProps) {
  // 37 states/UTs > 20 -> Rule 20 requires SearchableCombobox
  const stateOptions = useMemo<ComboboxOption[]>(
    () => SUPERADMIN_BRANCHES_INDIAN_STATES_AND_UTS.map((s) => ({ value: s, label: s })),
    [],
  );

  return (
    <>
      {/* Location & Help Desk Contact */}
      <div className="p-3.5 rounded-xl border border-border bg-card space-y-3">
        <p className="text-xs font-bold text-text-primary flex items-center gap-1.5">
          <MapPin size={18} strokeWidth={2} />
          <span>Location &amp; Address Details</span>
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor="superadmin-branch-edit-city" className="block text-xs font-semibold text-text-secondary mb-1">
              City *
            </label>
            <input
              id="superadmin-branch-edit-city"
              maxLength={80}
              type="text"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full rounded-xl border border-border bg-input p-2 text-xs text-text-primary focus-visible:ring-2 focus-visible:ring-focus-ring focus:border-border-focus outline-none"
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
              data-testid="superadmin-branch-edit-state-select"
            />
          </div>
          <div>
            <label htmlFor="superadmin-branch-edit-pincode" className="block text-xs font-semibold text-text-secondary mb-1">
              PIN Code
            </label>
            <input
              id="superadmin-branch-edit-pincode"
              maxLength={6}
              type="text"
              inputMode="numeric"
              pattern="^[0-9]{6}$"
              value={pinCode}
              onChange={(e) => setPinCode(e.target.value.replace(/\D/g, ''))}
              className="w-full rounded-xl border border-border bg-input p-2 text-xs text-text-primary font-mono focus-visible:ring-2 focus-visible:ring-focus-ring focus:border-border-focus outline-none"
            />
          </div>
        </div>
        <div>
          <label htmlFor="superadmin-branch-edit-address" className="block text-xs font-semibold text-text-secondary mb-1">
            Premises Address
          </label>
          <input
            id="superadmin-branch-edit-address"
            maxLength={300}
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="w-full rounded-xl border border-border bg-input p-2 text-xs text-text-primary focus-visible:ring-2 focus-visible:ring-focus-ring focus:border-border-focus outline-none"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="superadmin-branch-edit-phone" className="block text-xs font-semibold text-text-secondary mb-1">
              Branch Help Desk Phone
            </label>
            <input
              id="superadmin-branch-edit-phone"
              maxLength={24}
              type="tel"
              inputMode="tel"
              pattern="^[0-9+\s()-]{7,24}$"
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/[^0-9+\-\s()]/g, ''))}
              className="w-full rounded-xl border border-border bg-input p-2 text-xs text-text-primary focus-visible:ring-2 focus-visible:ring-focus-ring focus:border-border-focus outline-none"
            />
          </div>
          <div>
            <label htmlFor="superadmin-branch-edit-email" className="block text-xs font-semibold text-text-secondary mb-1">
              Branch Help Desk Email
            </label>
            <input
              id="superadmin-branch-edit-email"
              maxLength={254}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-border bg-input p-2 text-xs text-text-primary focus-visible:ring-2 focus-visible:ring-focus-ring focus:border-border-focus outline-none"
            />
          </div>
        </div>
      </div>

      {/* Operational Schedule */}
      <SuperadminBranchesOverviewScheduleFields
        idPrefix="edit"
        workingHours={workingHours}
        setWorkingHours={setWorkingHours}
        weeklyHolidays={weeklyHolidays}
        setWeeklyHolidays={setWeeklyHolidays}
      />

      {/* Single Source of Truth Governance Notice */}
      <div
        data-testid="superadmin_branches_overview-edit-governance-notice"
        className="p-3.5 rounded-xl border border-border bg-surface flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
      >
        <div className="flex items-start gap-2 text-text-secondary">
          <ShieldCheck size={18} strokeWidth={2} className="text-success-text shrink-0 mt-0.5" />
          <p>
            Seat &amp; locker limits are controlled by the Parent Library Plan, branch managers are managed in the Library Admin Portal, and per-branch module toggles live in Features Overview.
          </p>
        </div>
        <Link
          href="/superadmin/superadmin_features/features_overview"
          data-testid="superadmin_branches_overview-edit-features-link"
          className="inline-flex items-center gap-1 font-bold text-primary-text hover:underline shrink-0"
        >
          <span>Manage Feature Overrides</span>
          <ArrowUpRight size={14} strokeWidth={2} />
        </Link>
      </div>
    </>
  );
}
