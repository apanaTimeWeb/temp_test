// utils/SuperadminUsageOverviewFormatters.ts
import type { QuotaSeverity } from '@/app/frontend_superadmin/superadmin_usage/usage_overview/types/SuperadminUsageOverviewTypes';

export function calculateUsagePercent(current: number, limit: number): number {
  if (!Number.isFinite(limit) || limit <= 0) return 0;
  return Math.min(100, Math.round((current / limit) * 100));
}

export function determineQuotaSeverity(current: number, limit: number): QuotaSeverity {
  if (!Number.isFinite(limit) || limit <= 0) return 'NORMAL';
  const percent = calculateUsagePercent(current, limit);
  if (percent >= 100) return 'EXCEEDED_100';
  if (percent >= 90) return 'CRITICAL_90';
  if (percent >= 80) return 'WARNING_80';
  return 'NORMAL';
}

export function getQuotaColorClasses(severity: QuotaSeverity): { text: string; bg: string; bar: string } {
  switch (severity) {
    case 'EXCEEDED_100':
      return { text: 'text-danger-text', bg: 'bg-danger-bg border-danger-border', bar: 'bg-danger-text' };
    case 'CRITICAL_90':
      return { text: 'text-warning-text', bg: 'bg-warning-bg border-warning-border', bar: 'bg-warning-text' };
    case 'WARNING_80':
      return { text: 'text-warning-text', bg: 'bg-warning-bg border-warning-border', bar: 'bg-warning-text' };
    case 'NORMAL':
    default:
      return { text: 'text-success-text', bg: 'bg-success-bg border-success-border', bar: 'bg-success-text' };
  }
}

export function formatBytesOrGb(val: number, unit = 'GB'): string {
  if (unit === 'MB' && val >= 1024) {
    return `${(val / 1024).toFixed(1)} GB`;
  }
  return `${(val ?? 0).toLocaleString()} ${unit}`;
}
