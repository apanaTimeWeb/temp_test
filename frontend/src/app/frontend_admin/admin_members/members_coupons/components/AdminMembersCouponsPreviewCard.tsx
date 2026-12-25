'use client';
// RESPONSIBILITY: Renders the live coupon voucher preview card inside the create/draft dialog.

import { getAdminMembersCouponsCurrencySymbol } from '@/app/frontend_admin/admin_members/members_coupons/utils/formatAdminMembersCouponsCurrency';
import { Building2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

interface AdminMembersCouponsPreviewCardProps {
  code: string;
  type: 'Flat' | 'Percent';
  discount: string | number;
  branch: string;
  maxUses: string | number;
  expiry: string;
  currencyCode?: string;
}

export function AdminMembersCouponsPreviewCard({
  code,
  type,
  discount,
  branch,
  maxUses,
  expiry,
  currencyCode = 'INR',
}: AdminMembersCouponsPreviewCardProps) {
  const currencySymbol = getAdminMembersCouponsCurrencySymbol(useLocale(), currencyCode);
  const t = useTranslations('ADMIN_COUPONS');
  const getLabel = (key: string, fallback: string) =>
    typeof t.has === 'function' && t.has(key as Parameters<typeof t.has>[0]) ? t(key as Parameters<typeof t>[0]) : fallback;
  return (
    <div className="relative overflow-hidden rounded-2xl border border-dashed border-border-focus bg-primary-subtle p-4 shadow-card">
      <div className="flex items-center justify-between gap-3 px-2">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="font-mono text-base font-extrabold tracking-widest text-primary-text">
              {code ? code.toUpperCase() : 'COUPONCODE'}
            </span>
            <span className="rounded-full bg-card border border-border-focus px-2 py-0.5 text-xs font-bold text-primary-text uppercase">
              {type === 'Percent' ? `${discount || 0}% OFF` : `${currencySymbol}${discount || 0} OFF`}
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs text-text-secondary">
            <span className="flex items-center gap-1">
              <Building2 size={11} className="text-primary-text" aria-hidden="true" /> {branch}
            </span>
            <span>•</span>
            <span>{getLabel('PREVIEW_MAX_USES', 'Max Uses:')} {maxUses || '—'}</span>
          </div>
        </div>
        <div className="text-right">
          <div className="text-xs uppercase tracking-wider text-text-secondary">{getLabel('PREVIEW_EXPIRES', 'Expires')}</div>
          <div className="text-xs font-semibold text-text-primary">{expiry || getLabel('PREVIEW_NO_DATE', 'No Date')}</div>
        </div>
      </div>
    </div>
  );
}
