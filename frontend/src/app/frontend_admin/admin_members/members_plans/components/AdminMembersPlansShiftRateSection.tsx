'use client';

import type { AdminPlansFormValues } from '@/app/frontend_admin/admin_members/members_plans/schemas/AdminMembersPlansSchema';
import { getAdminMembersPlansCurrencySymbol } from '@/app/frontend_admin/admin_members/members_plans/utils/formatAdminMembersPlansInr';
import { Layers, Percent } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import type { UseFormRegister } from 'react-hook-form';

interface AdminMembersPlansShiftRateSectionProps {
  register: UseFormRegister<AdminPlansFormValues>;
}

const SHIFT_RATE_FIELDS: Array<{ name: keyof AdminPlansFormValues; key: string; label: string; sample: string }> = [
  { name: 'morningRate', key: 'SHIFT_MORNING_LABEL', label: 'Morning (6A-12P)', sample: '800' },
  { name: 'afternoonRate', key: 'SHIFT_AFTERNOON_LABEL', label: 'Afternoon (12P-5P)', sample: '700' },
  { name: 'eveningRate', key: 'SHIFT_EVENING_LABEL', label: 'Evening (5P-10P)', sample: '900' },
  { name: 'nightRate', key: 'SHIFT_NIGHT_LABEL', label: 'Night (10P-6A)', sample: '1000' },
  { name: 'fullDayRate', key: 'SHIFT_FULL_DAY_LABEL', label: 'Full Day (24/7)', sample: '2000' },
];

export function AdminMembersPlansShiftRateSection({ register }: AdminMembersPlansShiftRateSectionProps) {
  const t = useTranslations('ADMIN_PLANS');
  const tOr = (key: string, fallback: string) => (typeof t.has === 'function' && t.has(key) ? t(key) : fallback);
  const currencySymbol = getAdminMembersPlansCurrencySymbol(useLocale());
  return (
    <div className="rounded-xl border border-border bg-surface-highlight p-4">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-bold uppercase tracking-wider text-text-primary flex items-center gap-1.5">
          <Layers size={14} className="text-info-text" aria-hidden="true" />
          {tOr('SHIFT_ENGINE_TITLE', 'Shift-Specific Pricing Engine')}
        </span>
        <span className="text-xs text-text-secondary">{tOr('SHIFT_ENGINE_SUBTITLE', 'Used by Manager Admission workflow')}</span>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
        {SHIFT_RATE_FIELDS.map((field) => (
          <div key={field.name}>
            <label className="text-xs text-text-secondary block mb-1">{tOr(field.key, field.label)}</label>
            <input
              maxLength={100}
              type="number"
              placeholder={`${currencySymbol}${field.sample}`}
              className="w-full rounded-lg border border-border bg-input px-2.5 py-1.5 text-xs text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none"
              min="0"
              {...register(field.name)}
            />
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-2 text-xs border-t border-border pt-2.5">
        <Percent size={13} className="text-warning-text" aria-hidden="true" />
        <span className="text-text-secondary">{tOr('SHIFT_MULTI_DISCOUNT_LABEL', 'Multi-Shift Discount (% off for 2+ shifts):')}</span>
        <input
          maxLength={100}
          type="number"
          max="50"
          min="0"
          placeholder="10"
          className="w-20 rounded-lg border border-border bg-input px-2 py-1 text-xs text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none"
          {...register('multiShiftDiscount')}
        />
      </div>
    </div>
  );
}
