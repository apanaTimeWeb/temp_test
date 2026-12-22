'use client';
/** Responsibility: Step A of Library Creation Wizard; captures organization identity, unique code, contact details, and location. */
import { useMemo } from 'react';
import { Building2, CheckCircle2, Globe, MapPin, Phone, Mail, Clock, ShieldCheck } from 'lucide-react';
import type { LibraryOrganizationDetails } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/types/SuperadminLibrariesCreateAccountTypes';
import { SUPERADMIN_LIBRARIES_INDIAN_STATES_AND_UTS } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/constants/SuperadminLibrariesOverviewConstants';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';

interface StepOrganizationProps {
  data: LibraryOrganizationDetails;
  onChange: (updated: LibraryOrganizationDetails) => void;
  existingCodes: string[];
}

const INPUT_CLS =
  'w-full rounded-xl border border-border bg-input px-3.5 py-2 text-xs text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus:ring-1 focus:ring-focus-ring';
const LABEL_CLS = 'block text-xs font-semibold text-text-secondary mb-1';

export default function SuperadminLibrariesCreateStepOrganization({
  data,
  onChange,
  existingCodes,
}: StepOrganizationProps) {
  const generateUniqueCode = () => {
    const cityPrefix = data.city ? data.city.slice(0, 3).toUpperCase() : 'LIB';
    const suffix =
      globalThis.crypto?.randomUUID?.().replace(/-/g, '').slice(0, 4).toUpperCase() ??
      String(Date.now()).slice(-4);
    const candidate = `${cityPrefix}-${suffix}`;
    onChange({ ...data, libraryCode: candidate });
  };

  const stateOptions = useMemo<ComboboxOption[]>(() =>
    SUPERADMIN_LIBRARIES_INDIAN_STATES_AND_UTS.map((s) => ({
      value: s,
      label: s,
    })), []);

  const isDuplicateCode = Boolean(
    data.libraryCode && existingCodes.includes(data.libraryCode.trim().toUpperCase())
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 pb-2 border-b border-border">
        <Building2 size={18} className="text-primary-text" />
        <h3 className="text-sm font-bold text-text-primary">Section A: Library & Organization Details</h3>
      </div>

      {/* Row 1: Name and Code */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="create-lib-name" className={LABEL_CLS}>
            Library Name <span className="text-danger-text">*</span>
          </label>
          <input id="create-lib-name" maxLength={100}
            type="text"
            required
            placeholder="e.g. Apex Knowledge Hub"
            value={data.libraryName}
            onChange={(e) => onChange({ ...data, libraryName: e.target.value })}
            className={INPUT_CLS}
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label htmlFor="create-lib-code" className="text-xs font-semibold text-text-secondary">
              Unique Library Code <span className="text-danger-text">*</span>
            </label>
            <button
              type="button"
              onClick={generateUniqueCode}
              className="text-xs font-bold text-primary-text hover:underline flex items-center gap-1 cursor-pointer"
            >
              <CheckCircle2 size={11} className="text-success-text" />
              <span>Auto-Generate</span>
            </button>
          </div>
          <input id="create-lib-code" maxLength={30}
            type="text"
            required
            placeholder="e.g. APX-DEL-101"
            value={data.libraryCode}
            onChange={(e) => onChange({ ...data, libraryCode: e.target.value.toUpperCase() })}
            className={`w-full rounded-xl border px-3.5 py-2 text-xs font-mono font-bold focus:outline-none focus:ring-1 ${
              isDuplicateCode
                ? 'border-danger-border bg-danger-bg text-danger-text focus:ring-focus-ring'
                : 'border-border bg-input text-primary-text focus:border-border-focus focus:ring-focus-ring'
            }`}
          />
          {isDuplicateCode && (
            <p className="text-xs text-danger-text mt-1 font-semibold">
              Warning: This library code is already assigned. Please choose or auto-generate a unique code.
            </p>
          )}
        </div>
      </div>

      {/* Row 2: Legal Name and Owner */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className={LABEL_CLS}>
            Legal / Business Registered Name <span className="text-danger-text">*</span>
          </label>
          <input maxLength={100}
            type="text"
            required
            placeholder="e.g. Apex Reading Spaces Pvt Ltd"
            value={data.legalBusinessName}
            onChange={(e) => onChange({ ...data, legalBusinessName: e.target.value })}
            className={INPUT_CLS}
          />
        </div>

        <div>
          <label className={LABEL_CLS}>
            Organization Owner Name <span className="text-danger-text">*</span>
          </label>
          <input maxLength={100}
            type="text"
            required
            placeholder="e.g. Rajesh Kumar Sharma"
            value={data.ownerName}
            onChange={(e) => onChange({ ...data, ownerName: e.target.value })}
            className={INPUT_CLS}
          />
        </div>
      </div>

      {/* Row 3: Contact Number and Email Address */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="flex items-center gap-1 text-xs font-semibold text-text-secondary mb-1">
            <Phone size={11} className="text-primary-text" />
            <span>Main Contact Number</span> <span className="text-danger-text">*</span>
          </label>
          <input maxLength={15}
            type="tel"
            inputMode="tel"
            pattern="^[0-9+\-\s()]{7,15}$"
            required
            placeholder="+91 98765 43210"
            value={data.contactNumber}
            onChange={(e) => onChange({ ...data, contactNumber: e.target.value.replace(/[^0-9+\-\s()]/g, '') })}
            className={INPUT_CLS}
          />
        </div>

        <div>
          <label htmlFor="create-lib-email" className="flex items-center gap-1 text-xs font-semibold text-text-secondary mb-1">
            <Mail size={11} className="text-primary-text" />
            <span>Official Email Address</span> <span className="text-danger-text">*</span>
          </label>
          <input id="create-lib-email" maxLength={250}
            type="email"
            required
            placeholder="admin@apexlibrary.in"
            value={data.emailAddress}
            onChange={(e) => onChange({ ...data, emailAddress: e.target.value })}
            aria-invalid={Boolean(data.emailAddress.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.emailAddress.trim()))}
            className={INPUT_CLS}
          />
          {data.emailAddress.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.emailAddress.trim()) && (
            <p className="text-xs text-danger-text mt-1 font-medium" role="alert">
              Enter a valid email address (e.g. name@domain.com).
            </p>
          )}
        </div>
      </div>

      {/* Row 4: Registered Address */}
      <div>
        <label className="flex items-center gap-1 text-xs font-semibold text-text-secondary mb-1">
          <MapPin size={11} className="text-primary-text" />
          <span>Registered Office Address</span> <span className="text-danger-text">*</span>
        </label>
        <textarea maxLength={1000}
          rows={2}
          required
          placeholder="Building, street, landmark, commercial area..."
          value={data.address}
          onChange={(e) => onChange({ ...data, address: e.target.value })}
          className={`${INPUT_CLS} resize-none`}
        />
      </div>

      {/* Row 5: City, State, PIN, Country */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
        <div>
          <label className={LABEL_CLS}>City</label>
          <input maxLength={100}
            type="text"
            required
            placeholder="New Delhi"
            value={data.city}
            onChange={(e) => onChange({ ...data, city: e.target.value })}
            className={INPUT_CLS}
          />
        </div>
        <div>
          <label className={LABEL_CLS}>State / UT</label>
          <SearchableCombobox
            options={stateOptions}
            value={data.state}
            onChange={(val) => onChange({ ...data, state: val })}
            placeholder="Select State / UT"
            searchPlaceholder="Search state..."
            clearable={false}
            countLabel="states"
            data-testid="superadmin-library-create-state-select"
          />
        </div>
        <div>
          <label className={LABEL_CLS}>PIN Code</label>
          <input maxLength={6}
            type="text"
            inputMode="numeric"
            pattern="^[0-9]{6}$"
            placeholder="110001"
            value={data.pincode}
            onChange={(e) => onChange({ ...data, pincode: e.target.value.replace(/\D/g, '') })}
            className={INPUT_CLS}
          />
        </div>
        <div>
          <label className={LABEL_CLS}>Country</label>
          <input maxLength={100}
            type="text"
            value={data.country}
            onChange={(e) => onChange({ ...data, country: e.target.value })}
            className={INPUT_CLS}
          />
        </div>
      </div>

      {/* Row 6: Website, Timezone, Status */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div>
          <label className="flex items-center gap-1 text-xs font-semibold text-text-secondary mb-1">
            <Globe size={11} className="text-text-secondary" />
            <span>Website (Optional)</span>
          </label>
          <input maxLength={100}
            type="url"
            placeholder="https://apexlibrary.in"
            value={data.website || ''}
            onChange={(e) => onChange({ ...data, website: e.target.value })}
            className={INPUT_CLS}
          />
        </div>

        <div>
          <label className="flex items-center gap-1 text-xs font-semibold text-text-secondary mb-1">
            <Clock size={11} className="text-text-secondary" />
            <span>Time Zone</span>
          </label>
          <select
            value={data.timeZone}
            onChange={(e) => onChange({ ...data, timeZone: e.target.value })}
            className={`${INPUT_CLS} cursor-pointer`}
          >
            <option value="Asia/Kolkata (IST, UTC+05:30)">Asia/Kolkata (IST, UTC+05:30)</option>
            <option value="Asia/Dubai (GST, UTC+04:00)">Asia/Dubai (GST, UTC+04:00)</option>
            <option value="UTC (UTC+00:00)">UTC (UTC+00:00)</option>
          </select>
        </div>

        <div>
          <label className="flex items-center gap-1 text-xs font-semibold text-text-secondary mb-1">
            <ShieldCheck size={11} className="text-success-text" />
            <span>Account Status</span>
          </label>
          <select
            value={data.status}
            onChange={(e) => onChange({ ...data, status: e.target.value as 'Active' | 'Trial' | 'Suspended' })}
            className={`${INPUT_CLS} cursor-pointer`}
          >
            <option value="Active">Active (Full Access)</option>
            <option value="Trial">Trial (14-Day Evaluation)</option>
            <option value="Suspended">Suspended (Pre-Hold)</option>
          </select>
        </div>
      </div>
    </div>
  );
}
