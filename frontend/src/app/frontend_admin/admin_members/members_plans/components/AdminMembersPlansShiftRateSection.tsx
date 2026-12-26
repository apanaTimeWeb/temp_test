'use client';

import type { AdminPlansFormValues } from '@/app/frontend_admin/admin_members/members_plans/schemas/AdminMembersPlansSchema';
import { ArrowRight, Layers, Percent } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import type { UseFormRegister } from 'react-hook-form';

interface AdminMembersPlansShiftRateSectionProps {
  register: UseFormRegister<AdminPlansFormValues>;
}

export function AdminMembersPlansShiftRateSection({ register }: AdminMembersPlansShiftRateSectionProps) {
  const t = useTranslations('ADMIN_PLANS');
  const tOr = (key: string, fallback: string) => (typeof t.has === 'function' && t.has(key) ? t(key) : fallback);
  return (
    <div className="rounded-xl border border-border bg-surface-highlight p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <span className="text-xs font-bold uppercase tracking-wider text-text-primary flex items-center gap-1.5">
          <Layers size={14} className="text-info-text" aria-hidden="true" />
          {tOr('SHIFT_ENGINE_TITLE', 'Shift-Specific Pricing')}
        </span>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card px-3 py-2.5 text-xs">
        <p className="text-text-secondary">
          {tOr(
            'SHIFT_ENGINE_GUIDANCE',
            'Individual shift rates are managed in Shifts Management so admissions always use a single source of truth.',
          )}
        </p>
        <Link
          href="/admin/admin_shifts/shifts_management"
          className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg border border-border-focus bg-primary-subtle px-2.5 py-1 text-xs font-semibold text-primary-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          <span>{tOr('SHIFT_ENGINE_MANAGE_LINK', 'Open Shifts Management')}</span>
          <ArrowRight size={13} aria-hidden="true" />
        </Link>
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
          className="w-20 rounded-lg border border-border bg-input px-2 py-1 text-xs text-text-primary placeholder:text-text-secondary focus:border-border-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          {...register('multiShiftDiscount')}
        />
      </div>
    </div>
  );
}
