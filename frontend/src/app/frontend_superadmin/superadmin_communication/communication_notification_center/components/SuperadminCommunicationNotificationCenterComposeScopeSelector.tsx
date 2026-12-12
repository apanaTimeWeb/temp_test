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
}

export function SuperadminCommunicationNotificationCenterComposeScopeSelector({
  selectedTargetScope,
  accounts,
  register,
  targetAccountId = '',
  onTargetAccountChange,
}: ComposeScopeSelectorProps) {
  return (
    <div className="space-y-3">
      {/* Target Scope Selection */}
      <div className="space-y-1.5">
        <label className="text-xs font-bold text-slate-800 dark:text-slate-200">Target Audience Scope</label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label
            className={`p-3.5 rounded-xl border flex items-center gap-2.5 cursor-pointer motion-safe:transition-all ${
              selectedTargetScope === 'GLOBAL'
                ? 'border-indigo-500 bg-indigo-500/15 text-indigo-900 dark:text-white font-semibold shadow-inner shadow-indigo-500/20'
                : 'border-indigo-500/20 bg-slate-50/60 dark:bg-slate-950/60 hover:bg-slate-100 dark:hover:bg-slate-900/60 text-slate-600 dark:text-slate-400'
            }`}
          >
            <input
              type="radio"
              value="GLOBAL"
              {...register('targetScope')}
              className="sr-only"
            />
            <Globe className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
            <div className="min-w-0">
              <span className="text-xs block">Global Broadcast</span>
              <span className="text-2xs text-slate-600 dark:text-slate-400 block">All Libraries, Admins & Staff</span>
            </div>
          </label>

          <label
            className={`p-3.5 rounded-xl border flex items-center gap-2.5 cursor-pointer motion-safe:transition-all ${
              selectedTargetScope === 'ACCOUNT_SPECIFIC'
                ? 'border-indigo-500 bg-indigo-500/15 text-indigo-900 dark:text-white font-semibold shadow-inner shadow-indigo-500/20'
                : 'border-indigo-500/20 bg-slate-50/60 dark:bg-slate-950/60 hover:bg-slate-100 dark:hover:bg-slate-900/60 text-slate-600 dark:text-slate-400'
            }`}
          >
            <input
              type="radio"
              value="ACCOUNT_SPECIFIC"
              {...register('targetScope')}
              className="sr-only"
            />
            <Building2 className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0" />
            <div className="min-w-0">
              <span className="text-xs block">Account-Specific</span>
              <span className="text-2xs text-slate-600 dark:text-slate-400 block">Target a single library entity</span>
            </div>
          </label>
        </div>
      </div>

      {/* Account-Specific Dropdown if applicable */}
      {selectedTargetScope === 'ACCOUNT_SPECIFIC' && (
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-800 dark:text-slate-200">Select Target Library Account</label>
          <SearchableCombobox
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
            placeholder="Choose a library account…"
            searchPlaceholder="Search library by name, code, or plan..."
            clearable={true}
            countLabel="libraries"
          />
        </div>
      )}
    </div>
  );
}
