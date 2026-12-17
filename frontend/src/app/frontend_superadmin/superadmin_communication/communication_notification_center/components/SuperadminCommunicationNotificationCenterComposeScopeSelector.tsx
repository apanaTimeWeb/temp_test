'use client';
// RESPONSIBILITY: Audience scope selection (Global vs Account-Specific) and account picker for notification compose in Cyber-Luxury styling.
// FLOW: ComposeModal -> ComposeScopeSelector -> form registration.

import { Globe, Building2 } from 'lucide-react';
import type { UseFormRegister } from 'react-hook-form';
import type { DispatchNotificationSchema } from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/schemas/SuperadminCommunicationNotificationCenterSchemas';
import type {
  NotificationTargetAccount,
  NotificationTargetScope,
} from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/types/SuperadminCommunicationNotificationCenterNotificationTypes';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';

interface ComposeScopeSelectorProps {
  selectedTargetScope: NotificationTargetScope;
  accounts?: NotificationTargetAccount[];
  register: UseFormRegister<DispatchNotificationSchema>;
  targetAccountId?: string;
  onTargetAccountChange?: (accountId: string) => void;
  targetAccountError?: string;
}

export function SuperadminCommunicationNotificationCenterComposeScopeSelector({
  selectedTargetScope,
  accounts,
  register,
  targetAccountId = '',
  onTargetAccountChange,
  targetAccountError,
}: ComposeScopeSelectorProps) {
  return (
    <div className="space-y-3">
      {/* Target Scope Selection */}
      <div className="space-y-1.5">
        <label className="text-xs font-bold text-text-secondary">Target Audience Scope</label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label
            className={`p-3.5 rounded-xl border flex items-center gap-2.5 cursor-pointer motion-safe:transition-all ${
              selectedTargetScope === 'GLOBAL'
                ? 'border-border-focus bg-primary-subtle text-primary-text font-semibold'
                : 'border-border bg-surface hover:bg-surface-hover text-text-secondary'
            }`}
          >
            <input
              type="radio"
              value="GLOBAL"
              {...register('targetScope')}
              className="sr-only"
            />
            <Globe className="w-4 h-4 text-info-text shrink-0" />
            <div className="min-w-0">
              <span className="text-xs block">Global Broadcast</span>
              <span className="text-xs text-text-secondary block font-normal">All Libraries, Admins & Staff</span>
            </div>
          </label>

          <label
            className={`p-3.5 rounded-xl border flex items-center gap-2.5 cursor-pointer motion-safe:transition-all ${
              selectedTargetScope === 'ACCOUNT_SPECIFIC'
                ? 'border-border-focus bg-primary-subtle text-primary-text font-semibold'
                : 'border-border bg-surface hover:bg-surface-hover text-text-secondary'
            }`}
          >
            <input
              type="radio"
              value="ACCOUNT_SPECIFIC"
              {...register('targetScope')}
              className="sr-only"
            />
            <Building2 className="w-4 h-4 text-purple-text shrink-0" />
            <div className="min-w-0">
              <span className="text-xs block">Account-Specific</span>
              <span className="text-xs text-text-secondary block font-normal">Target a single library entity</span>
            </div>
          </label>
        </div>
      </div>

      {/* Account-Specific Dropdown if applicable */}
      {selectedTargetScope === 'ACCOUNT_SPECIFIC' && (
        <div className="space-y-1.5">
          <label htmlFor="compose-target-account" className="text-xs font-bold text-text-secondary">Select Target Library Account</label>
          <SearchableCombobox
            id="compose-target-account"
            options={[
              { value: '', label: 'Choose a library account…' },
              ...(accounts ?? []).map((acc): ComboboxOption => ({
                value: acc.id,
                label: acc.name,
                subLabel: `${acc.code} — ${acc.planName}`,
              })),
            ]}
            value={targetAccountId}
            onChange={(val) => onTargetAccountChange?.(val)}
            aria-invalid={Boolean(targetAccountError)}
            aria-describedby={targetAccountError ? 'compose-target-account-error' : undefined}
            placeholder="Choose a library account…"
            searchPlaceholder="Search library by name, code, or plan..."
            clearable={true}
            countLabel="libraries"
          />
          {targetAccountError && (
            <p id="compose-target-account-error" className="text-xs text-danger-text font-semibold" role="alert">
              {targetAccountError}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
