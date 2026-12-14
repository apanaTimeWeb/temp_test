// utils/superadmin_data_overview_formatters.ts
// Feature-local formatters for Superadmin Data Overview

export function formatGigabytes(gigabytes: number): string {
  if (gigabytes >= 1024) {
    return `${(gigabytes / 1024).toFixed(2)} TB`;
  }
  return `${gigabytes.toFixed(1)} GB`;
}

export function formatDurationSeconds(seconds: number): string {
  if (seconds < 60) {
    return `${seconds}s`;
  }
  const mins = Math.floor(seconds / 60);
  const remSecs = seconds % 60;
  return `${mins}m ${remSecs}s`;
}

export function getStatusBadgeVariant(status: string): { bg: string; text: string; label: string } {
  switch (status) {
    case 'SUCCESS':
    case 'OPTIMAL':
    case 'COMPLIANT':
    case 'VERIFIED_100_PERCENT':
      return { bg: 'bg-success-bg', text: 'text-success-text', label: 'Verified / Compliant' };
    case 'IN_PROGRESS':
      return { bg: 'bg-warning-bg', text: 'text-warning-text', label: 'In Progress' };
    case 'DEGRADED':
    case 'WARNING':
      return { bg: 'bg-warning-bg', text: 'text-warning-text', label: 'Attention' };
    case 'BREACHED':
    case 'FAILED':
    case 'ATTENTION_REQUIRED':
      return { bg: 'bg-danger-bg', text: 'text-danger-text', label: 'Breached / Action Required' };
    default:
      return { bg: 'bg-surface', text: 'text-text-secondary', label: status };
  }
}

const STORAGE_SWATCH_CLASS_BY_HEX: Record<string, string> = {
  '#ec4899': 'sa-swatch-pink',
  '#38bdf8': 'sa-swatch-sky',
  '#facc15': 'sa-swatch-yellow',
  '#a855f7': 'sa-swatch-purple',
  '#6366f1': 'sa-swatch-default',
  '#0ea5e9': 'sa-swatch-sky',
  '#10b981': 'sa-swatch-default',
  '#f59e0b': 'sa-swatch-yellow',
};

export function getStorageSwatchClass(colorHex: string): string {
  return STORAGE_SWATCH_CLASS_BY_HEX[colorHex.toLowerCase()] ?? 'sa-swatch-default';
}
