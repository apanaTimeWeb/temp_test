// RESPONSIBILITY: Pure quota display, note, and CSV export formatters for admin_settings/settings_profile (Rule 75 <= 120L).

import type { AdminProfileQuotaUsage } from '@/app/frontend_admin/admin_settings/settings_profile/types/AdminSettingsProfileTypes';

export function resolveQuotaLimit(quota: AdminProfileQuotaUsage): number | null {
  if (quota.isUnlimited) return null;
  if (quota.limit === null) return null;
  return quota.limit !== undefined ? quota.limit : quota.total;
}

export function resolveQuotaOverBy(quota: AdminProfileQuotaUsage): number {
  const limitVal = resolveQuotaLimit(quota);
  if (limitVal === null || quota.used <= limitVal) return 0;
  return quota.overBy !== undefined && quota.overBy > 0 ? quota.overBy : quota.used - limitVal;
}

export function formatAdminSubscriptionQuotaDisplay(quota: AdminProfileQuotaUsage): string {
  const limitVal = resolveQuotaLimit(quota);
  if (limitVal === null) return `${quota.used.toLocaleString()} / Unlimited`;
  return `${quota.used.toLocaleString()}/${limitVal.toLocaleString()}`;
}

export function formatAdminSubscriptionQuotaNote(
  used: number,
  total: number,
  noun: string,
  isUnlimited?: boolean,
  overBy?: number,
): string {
  if (isUnlimited) return `${used.toLocaleString()} active ${noun} • Unlimited`;
  if (overBy && overBy > 0) return `Over limit by ${overBy.toLocaleString()}`;
  if (total <= 0) return `${used.toLocaleString()} active ${noun}`;
  const remaining = Math.max(0, total - used);
  return remaining > 0 ? `${remaining.toLocaleString()} ${noun} remaining` : 'Allocation fully utilized';
}

export function formatAdminSubscriptionQuotaCsvValue(quota: AdminProfileQuotaUsage): string {
  const limitVal = resolveQuotaLimit(quota);
  if (limitVal === null) return `${quota.used}/Unlimited`;
  const overBy = resolveQuotaOverBy(quota);
  return overBy > 0 ? `${quota.used}/${limitVal} (Over limit by ${overBy})` : `${quota.used}/${limitVal}`;
}
