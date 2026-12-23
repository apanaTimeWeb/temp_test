'use client';
// RESPONSIBILITY: Step A of Library Creation Wizard; captures real organization metadata with read-only backend auto-generated library code.
// FLOW: SuperadminLibrariesCreateAccountModal -> SuperadminLibrariesCreateStepOrganization -> onChange(LibraryOrganizationDetails)
import { useMemo } from 'react';
import { Building2, Clock, Globe, Mail, MapPin, Phone, ShieldCheck, Sparkles } from 'lucide-react';
import type {
  LibraryCreateStatus,
  LibraryOrganizationDetails,
} from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/types/SuperadminLibrariesCreateAccountTypes';
import { SUPERADMIN_LIBRARIES_INDIAN_STATES_AND_UTS } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/constants/SuperadminLibrariesOverviewConstants';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';

interface StepOrganizationProps {
  data: LibraryOrganizationDetails;
  onChange: (updated: LibraryOrganizationDetails) => void;
}

const INPUT_CLS =
  'w-full rounded-xl border border-border bg-input px-3.5 py-2 text-xs text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus:ring-2 focus:ring-focus-ring';
const LABEL_CLS = 'block text-xs font-semibold text-text-secondary mb-1';

export default function SuperadminLibrariesCreateStepOrganization({
  data,
  onChange,
}: StepOrganizationProps) {
  const stateOptions = useMemo<ComboboxOption[]>(
    () => SUPERADMIN_LIBRARIES_INDIAN_STATES_AND_UTS.map((s) => ({ value: s, label: s })),
    [],
  );

  const emailInvalid = Boolean(data.emailAddress.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.emailAddress.trim()));
  const websiteInvalid = Boolean(data.website?.trim() && !/^https:\/\/[^\s]+$/i.test(data.website.trim()));

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 pb-2 border-b border-border">
        <Building2 size={18} strokeWidth={2} className="text-primary-text" />
        <h3 className="text-sm font-bold text-text-primary">Section A: Library & Organization Details</h3>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="create-lib-name" className={LABEL_CLS}>
            Library Name <span className="text-danger-text">*</span>
          </label>
          <input
            id="create-lib-name"
            data-testid="superadmin_libraries_overview-create-name-input"
            maxLength={120}
            type="text"
            required
            placeholder="e.g. Apex Knowledge Hub"
            value={data.libraryName}
            onChange={(e) => onChange({ ...data, libraryName: e.target.value })}
            className={INPUT_CLS}
          />
        </div>

        <div>
          <span className={LABEL_CLS}>Unique Library Code</span>
          <div
            data-testid="superadmin_libraries_overview-create-code-auto"
            className="flex items-center gap-2 rounded-xl border border-border bg-surface px-3.5 py-2 text-xs text-text-secondary"
          >
            <Sparkles size={18} strokeWidth={2} className="text-primary-text shrink-0" />
            <span className="font-medium text-text-primary">Auto-generated on create</span>
            <span className="ms-auto font-mono text-text-secondary">LIB-CITY-XXXX</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="create-lib-legal" className={LABEL_CLS}>Legal / Registered Business Name</label>
          <input
            id="create-lib-legal"
            maxLength={200}
            type="text"
            placeholder="e.g. Apex Reading Spaces Pvt Ltd"
            value={data.legalBusinessName}
            onChange={(e) => onChange({ ...data, legalBusinessName: e.target.value })}
            className={INPUT_CLS}
          />
        </div>
        <div>
          <label htmlFor="create-lib-owner" className={LABEL_CLS}>Organization Owner Name</label>
          <input
            id="create-lib-owner"
            maxLength={120}
            type="text"
            placeholder="e.g. Rajesh Kumar Sharma"
            value={data.ownerName}
            onChange={(e) => onChange({ ...data, ownerName: e.target.value })}
            className={INPUT_CLS}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="create-lib-phone" className="flex items-center gap-1.5 text-xs font-semibold text-text-secondary mb-1">
            <Phone size={18} strokeWidth={2} className="text-primary-text" />
            <span>Main Contact Number</span>
          </label>
          <input
            id="create-lib-phone"
            maxLength={15}
            type="tel"
            inputMode="tel"
            placeholder="+91 98765 43210"
            value={data.contactNumber}
            onChange={(e) => onChange({ ...data, contactNumber: e.target.value.replace(/[^0-9+\-\s()]/g, '') })}
            className={INPUT_CLS}
          />
        </div>
        <div>
          <label htmlFor="create-lib-email" className="flex items-center gap-1.5 text-xs font-semibold text-text-secondary mb-1">
            <Mail size={18} strokeWidth={2} className="text-primary-text" />
            <span>Official Email Address</span>
          </label>
          <input
            id="create-lib-email"
            maxLength={254}
            type="email"
            placeholder="admin@apexlibrary.in"
            value={data.emailAddress}
            onChange={(e) => onChange({ ...data, emailAddress: e.target.value })}
            aria-invalid={emailInvalid}
            className={INPUT_CLS}
          />
          {emailInvalid && (
            <p className="text-xs text-danger-text mt-1 font-medium" role="alert">
              Enter a valid email address (e.g. name@domain.com).
            </p>
          )}
        </div>
      </div>

      <div>
        <label htmlFor="create-lib-address" className="flex items-center gap-1.5 text-xs font-semibold text-text-secondary mb-1">
          <MapPin size={18} strokeWidth={2} className="text-primary-text" />
          <span>Registered Office Address</span>
        </label>
        <textarea
          id="create-lib-address"
          maxLength={500}
          rows={2}
          placeholder="Building, street, landmark, commercial area..."
          value={data.address}
          onChange={(e) => onChange({ ...data, address: e.target.value })}
          className={`${INPUT_CLS} resize-none`}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
        <div>
          <label htmlFor="create-lib-city" className={LABEL_CLS}>
            City <span className="text-danger-text">*</span>
          </label>
          <input
            id="create-lib-city"
            data-testid="superadmin_libraries_overview-create-city-input"
            maxLength={120}
            type="text"
            required
            placeholder="e.g. Patna"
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
          <label htmlFor="create-lib-pincode" className={LABEL_CLS}>Postal / PIN Code</label>
          <input
            id="create-lib-pincode"
            maxLength={12}
            type="text"
            inputMode="numeric"
            placeholder="800001"
            value={data.pincode}
            onChange={(e) => onChange({ ...data, pincode: e.target.value.replace(/\D/g, '') })}
            className={INPUT_CLS}
          />
        </div>
        <div>
          <label htmlFor="create-lib-country" className={LABEL_CLS}>Country (ISO)</label>
          <select
            id="create-lib-country"
            value={data.country}
            onChange={(e) => onChange({ ...data, country: e.target.value })}
            className={`${INPUT_CLS} cursor-pointer`}
          >
            <option value="IN">IN — India</option>
            <option value="AE">AE — UAE</option>
            <option value="GB">GB — United Kingdom</option>
            <option value="US">US — United States</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
        <div>
          <label htmlFor="create-lib-gst" className={LABEL_CLS}>GST / Tax Reg. No.</label>
          <input
            id="create-lib-gst"
            maxLength={32}
            type="text"
            placeholder="Optional GSTIN"
            value={data.taxRegistrationNumber ?? ''}
            onChange={(e) => onChange({ ...data, taxRegistrationNumber: e.target.value.toUpperCase() })}
            className={`${INPUT_CLS} font-mono`}
          />
        </div>
        <div>
          <label htmlFor="create-lib-website" className="flex items-center gap-1.5 text-xs font-semibold text-text-secondary mb-1">
            <Globe size={18} strokeWidth={2} className="text-text-secondary" />
            <span>Website (HTTPS)</span>
          </label>
          <input
            id="create-lib-website"
            maxLength={2048}
            type="url"
            placeholder="https://apexlibrary.in"
            value={data.website ?? ''}
            onChange={(e) => onChange({ ...data, website: e.target.value })}
            aria-invalid={websiteInvalid}
            className={INPUT_CLS}
          />
          {websiteInvalid && (
            <p className="text-xs text-danger-text mt-1 font-medium" role="alert">
              Website must start with https://
            </p>
          )}
        </div>
        <div>
          <label htmlFor="create-lib-timezone" className="flex items-center gap-1.5 text-xs font-semibold text-text-secondary mb-1">
            <Clock size={18} strokeWidth={2} className="text-text-secondary" />
            <span>Time Zone</span>
          </label>
          <select
            id="create-lib-timezone"
            value={data.timeZone}
            onChange={(e) => onChange({ ...data, timeZone: e.target.value })}
            className={`${INPUT_CLS} cursor-pointer`}
          >
            <option value="Asia/Kolkata">Asia/Kolkata (IST, UTC+05:30)</option>
            <option value="Asia/Dubai">Asia/Dubai (GST, UTC+04:00)</option>
            <option value="UTC">UTC (UTC+00:00)</option>
          </select>
        </div>
        <div>
          <label htmlFor="create-lib-status" className="flex items-center gap-1.5 text-xs font-semibold text-text-secondary mb-1">
            <ShieldCheck size={18} strokeWidth={2} className="text-success-text" />
            <span>Account Status</span>
          </label>
          <select
            id="create-lib-status"
            data-testid="superadmin_libraries_overview-create-status-select"
            value={data.status}
            onChange={(e) => onChange({ ...data, status: e.target.value as LibraryCreateStatus })}
            className={`${INPUT_CLS} cursor-pointer`}
          >
            <option value="Active">Active (Full Access)</option>
            <option value="Trial">Trial (Evaluation)</option>
            <option value="Maintenance">Maintenance (Setup Hold)</option>
            <option value="Suspended">Suspended (Billing Hold)</option>
          </select>
        </div>
      </div>
    </div>
  );
}
