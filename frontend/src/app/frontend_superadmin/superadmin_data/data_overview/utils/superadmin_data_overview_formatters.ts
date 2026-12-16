// utils/superadmin_data_overview_formatters.ts
// Feature-local formatters for Superadmin Data Overview

export function formatGigabytes(gigabytes: number): string {
  if (!Number.isFinite(gigabytes) || gigabytes < 0) return '0.0 GB';
  if (gigabytes >= 1024) {
    return `${(gigabytes / 1024).toFixed(2)} TB`;
  }
  return `${gigabytes.toFixed(1)} GB`;
}

export function formatDurationSeconds(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0s';
  if (seconds < 60) {
    return `${seconds}s`;
  }
  const mins = Math.floor(seconds / 60);
  const remSecs = seconds % 60;
  return `${mins}m ${remSecs}s`;
}

export function formatTimestamp(value: string | null | undefined): string {
  if (!value) return 'Never recorded';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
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

const STORAGE_VARIANT_CLASSES: Record<string, string> = {
  primary: 'bg-primary',
  info: 'bg-info',
  success: 'bg-success',
  warning: 'bg-warning',
};

export function getStorageSwatchClass(variantOrLegacy?: string, index: number = 0): string {
  if (variantOrLegacy && variantOrLegacy in STORAGE_VARIANT_CLASSES) {
    return STORAGE_VARIANT_CLASSES[variantOrLegacy];
  }
  const ordered = ['bg-primary', 'bg-info', 'bg-success', 'bg-warning'];
  return ordered[index % ordered.length];
}
