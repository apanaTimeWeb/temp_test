'use client';
// RESPONSIBILITY: Render form fields for editing branch location, contact, manager, and software module entitlements.
import { MapPin, Armchair, Clock, Calendar, ShieldCheck } from 'lucide-react';
import { SUPERADMIN_BRANCHES_INDIAN_STATES_AND_UTS } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/constants/SuperadminBranchesOverviewData';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';
import { useMemo } from 'react';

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
  managerName: string;
  setManagerName: (val: string) => void;
  managerEmail: string;
  setManagerEmail: (val: string) => void;
  managerPhone: string;
  setManagerPhone: (val: string) => void;
  capacity: number;
  setCapacity: (val: number) => void;
  workingHours: string;
  setWorkingHours: (val: string) => void;
  weeklyHolidays: string;
  setWeeklyHolidays: (val: string) => void;
  modules: Record<string, boolean>;
  onToggleModule: (key: string) => void;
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
  managerName,
  setManagerName,
  managerEmail,
  setManagerEmail,
  managerPhone,
  setManagerPhone,
  capacity,
  setCapacity,
  workingHours,
  setWorkingHours,
  weeklyHolidays,
  setWeeklyHolidays,
  modules,
  onToggleModule,
}: SuperadminBranchesOverviewEditModalFieldsProps) {
  // Transform Indian states to ComboboxOption for SearchableCombobox (37 states/UTs > 20, Rule 20 requires SearchableCombobox)
  const stateOptions = useMemo<ComboboxOption[]>(() =>
    SUPERADMIN_BRANCHES_INDIAN_STATES_AND_UTS.map((s) => ({
      value: s,
      label: s,
    })), []);

  return (
    <>
      {/* Location & Contact */}
      <div className="p-3.5 rounded-xl border border-border bg-card space-y-3">
        <p className="text-xs font-bold text-text-primary flex items-center gap-1.5">
          <MapPin size={13} /> Location & Address Details
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-text-secondary mb-1">City *</label>
            <input
              maxLength={100}
              type="text"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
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
              data-testid="superadmin-branch-edit-state-select"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-text-secondary mb-1">PIN Code</label>
            <input
              maxLength={6}
              type="text"
              inputMode="numeric"
              pattern="^[0-9]{6}$"
              value={pinCode}
              onChange={(e) => setPinCode(e.target.value.replace(/\D/g, ''))}
              className="w-full rounded-xl border border-border bg-input p-2 text-xs text-text-primary font-mono focus:border-border-focus outline-none"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-text-secondary mb-1">Premises Address</label>
          <input
            maxLength={250}
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="w-full rounded-xl border border-border bg-input p-2 text-xs text-text-primary focus:border-border-focus outline-none"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-text-secondary mb-1">Branch Help Desk Phone</label>
            <input
              maxLength={15}
              type="tel"
              inputMode="tel"
              pattern="^[0-9+\-\s()]{7,15}$"
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/[^0-9+\-\s()]/g, ''))}
              className="w-full rounded-xl border border-border bg-input p-2 text-xs text-text-primary focus:border-border-focus outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-text-secondary mb-1">Branch Help Desk Email</label>
            <input
              maxLength={254}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-border bg-input p-2 text-xs text-text-primary focus:border-border-focus outline-none"
            />
          </div>
        </div>
      </div>

      {/* Assigned Manager */}
      <div className="p-3.5 rounded-xl border border-border bg-card space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold text-info-text">Branch Manager Assignment</p>
          <span className="text-xs text-text-secondary">Scoped operational desk credentials</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-text-secondary mb-1">Manager Name *</label>
            <input
              maxLength={100}
              type="text"
              required
              value={managerName}
              onChange={(e) => setManagerName(e.target.value)}
              className="w-full rounded-xl border border-border bg-input p-2 text-xs text-text-primary focus:border-border-focus outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-text-secondary mb-1">Manager Email</label>
            <input
              maxLength={254}
              type="email"
              value={managerEmail}
              onChange={(e) => setManagerEmail(e.target.value)}
              className="w-full rounded-xl border border-border bg-input p-2 text-xs text-text-primary focus:border-border-focus outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-text-secondary mb-1">Manager Mobile</label>
            <input
              maxLength={15}
              type="tel"
              inputMode="tel"
              pattern="^[0-9+\-\s()]{7,15}$"
              value={managerPhone}
              onChange={(e) => setManagerPhone(e.target.value.replace(/[^0-9+\-\s()]/g, ''))}
              className="w-full rounded-xl border border-border bg-input p-2 text-xs text-text-primary focus:border-border-focus outline-none"
            />
          </div>
        </div>
      </div>

      {/* Operations & Schedule */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-3 rounded-xl border border-border bg-card">
          <label className="block text-xs font-semibold text-text-secondary mb-1 flex items-center gap-1">
            <Armchair size={13} className="text-warning-text" />
            <span>Seat Capacity</span>
          </label>
          <input
            type="number"
            min={10}
            value={capacity}
            onChange={(e) => setCapacity(Number(e.target.value))}
            className="w-full rounded-xl border border-border bg-input p-2 text-xs text-text-primary font-mono focus:border-border-focus outline-none"
          />
        </div>
        <div className="p-3 rounded-xl border border-border bg-card">
          <label className="block text-xs font-semibold text-text-secondary mb-1 flex items-center gap-1">
            <Clock size={13} className="text-primary-text" />
            <span>Working Hours</span>
          </label>
          <input
            maxLength={100}
            type="text"
            value={workingHours}
            onChange={(e) => setWorkingHours(e.target.value)}
            className="w-full rounded-xl border border-border bg-input p-2 text-xs text-text-primary focus:border-border-focus outline-none"
          />
        </div>
        <div className="p-3 rounded-xl border border-border bg-card">
          <label className="block text-xs font-semibold text-text-secondary mb-1 flex items-center gap-1">
            <Calendar size={13} className="text-warning-text" />
            <span>Weekly Holidays</span>
          </label>
          <input
            maxLength={30}
            type="text"
            value={weeklyHolidays}
            onChange={(e) => setWeeklyHolidays(e.target.value)}
            className="w-full rounded-xl border border-border bg-input p-2 text-xs text-text-primary focus:border-border-focus outline-none"
          />
        </div>
      </div>

      {/* Module Entitlements Control */}
      <div className="p-3.5 rounded-xl border border-border bg-card space-y-2">
        <p className="text-xs font-bold text-text-primary flex items-center gap-1.5">
          <ShieldCheck size={14} className="text-success-text" />
          <span>Branch Operational Modules (SuperAdmin Entitlements)</span>
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
          {Object.entries(modules).map(([key, enabled]) => (
            <button
              type="button"
              key={key}
              onClick={() => onToggleModule(key)}
              className={`p-2.5 rounded-xl border text-xs flex items-center justify-between cursor-pointer motion-safe:transition-all ${
                enabled
                  ? 'border-border bg-success-bg text-success-text'
                  : 'border-border bg-surface text-text-secondary hover:border-border-focus'
              }`}
            >
              <span className="capitalize font-medium">{key.replace('_', ' ')}</span>
              <span
                className={`text-xs font-bold px-1.5 py-0.5 rounded ${
                  enabled ? 'bg-success-bg text-success-text' : 'bg-surface-hover text-text-secondary'
                }`}
              >
                {enabled ? 'Active' : 'Disabled'}
              </span>
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
