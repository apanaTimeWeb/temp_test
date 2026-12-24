// utils/superadmin_data_overview_formatters.ts
// Feature-local formatters for Superadmin Data Overview

export function formatGigabytes(gigabytes: number, megabytes?: number): string {
  if (!Number.isFinite(gigabytes) || gigabytes < 0) return '0 MB';
  if (gigabytes >= 1024) return `${(gigabytes / 1024).toFixed(2)} TB`;
  if (gigabytes < 1) {
    const mb = typeof megabytes === 'number' && Number.isFinite(megabytes) ? megabytes : gigabytes * 1024;
    return `${mb.toFixed(mb < 10 ? 2 : 1)} MB`;
  }
  return `${gigabytes.toFixed(2)} GB`;
}

export function formatDurationSeconds(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0s';
  if (seconds < 60) return `${seconds}s`;
  const mins = Math.floor(seconds / 60);
  const remSecs = seconds % 60;
  return `${mins}m ${remSecs}s`;
}

export function formatTimestamp(value: string | null | undefined): string {
  if (!value) return 'Never recorded';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString('en-IN', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export function getStatusBadgeVariant(status: string): { bg: string; text: string; dot: string; label: string } {
  switch (status) {
    case 'SUCCESS':
    case 'OPTIMAL':
    case 'COMPLIANT':
    case 'VERIFIED':
    case 'VERIFIED_100_PERCENT':
      return { bg: 'bg-success-bg', text: 'text-success-text', dot: 'bg-success', label: 'Verified / Compliant' };
    case 'SINGLE_NODE':
      return { bg: 'bg-warning-bg', text: 'text-warning-text', dot: 'bg-warning', label: 'Single-Node PG' };
    case 'NO_BACKUP':
      return { bg: 'bg-warning-bg', text: 'text-warning-text', dot: 'bg-warning', label: 'No Backup Yet' };
    case 'NOT_TESTED':
    case 'NOT_VERIFIED':
      return { bg: 'bg-warning-bg', text: 'text-warning-text', dot: 'bg-warning', label: 'Not Verified Yet' };
    case 'IN_PROGRESS':
      return { bg: 'bg-info-bg', text: 'text-info-text', dot: 'bg-info', label: 'Queued / In Progress' };
    case 'DEGRADED':
    case 'WARNING':
      return { bg: 'bg-warning-bg', text: 'text-warning-text', dot: 'bg-warning', label: 'Attention' };
    case 'BREACHED':
    case 'FAILED':
    case 'ATTENTION_REQUIRED':
      return { bg: 'bg-danger-bg', text: 'text-danger-text', dot: 'bg-danger', label: 'Failed / Action Required' };
    default:
      return { bg: 'bg-surface', text: 'text-text-secondary', dot: 'bg-border', label: status };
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
