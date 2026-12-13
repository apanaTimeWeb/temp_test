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
