// constants/SuperadminUsageQuotaRequestsConstants.ts
import type { QuotaRequestResourceType, QuotaRequestStatus } from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/types/SuperadminUsageQuotaRequestsTypes';

export const QUOTA_RESOURCE_TYPE_LABELS: Record<QuotaRequestResourceType, { label: string; badgeClass: string; icon: string }> = {
  BRANCH: {
    label: 'Branch Expansion (4th Branch)',
    badgeClass: 'bg-primary-subtle text-primary-text border-primary-border',
    icon: 'Building2',
  },
  STORAGE: {
    label: 'Cloud Storage (GB)',
    badgeClass: 'bg-primary-subtle text-primary-text border-primary-border',
    icon: 'HardDrive',
  },
  ADMIN: {
    label: 'Admin Accounts',
    badgeClass: 'bg-info-bg text-info-text border-info-border',
    icon: 'ShieldCheck',
  },
  STAFF: {
    label: 'Staff Accounts',
    badgeClass: 'bg-info-bg text-info-text border-info-border',
    icon: 'Users',
  },
  MEMBER: {
    label: 'Member Limit',
    badgeClass: 'bg-success-bg text-success-text border-success-border',
    icon: 'Users',
  },
  SMS: {
    label: 'SMS Credits Pack',
    badgeClass: 'bg-warning-bg text-warning-text border-warning-border',
    icon: 'MessageSquare',
  },
  WHATSAPP: {
    label: 'WhatsApp Messages Pack',
    badgeClass: 'bg-success-bg text-success-text border-success-border',
    icon: 'MessageSquare',
  },
  API: {
    label: 'API Request Rate Limit',
    badgeClass: 'bg-info-bg text-info-text border-info-border',
    icon: 'Zap',
  },
};

export const QUOTA_STATUS_BADGES: Record<QuotaRequestStatus, { label: string; badgeClass: string }> = {
  PENDING: {
    label: 'Pending SuperAdmin Review',
    badgeClass: 'bg-warning-bg text-warning-text border-warning-border',
  },
  APPROVED: {
    label: 'Approved (Upgrade Plan to Apply)',
    badgeClass: 'bg-success-bg text-success-text border-success-border',
  },
  REJECTED: {
    label: 'Rejected',
    badgeClass: 'bg-danger-bg text-danger-text border-danger-border',
  },
};

export const QUOTA_FILTER_STATUS_OPTIONS = [
  { value: 'ALL', label: 'All Statuses' },
  { value: 'PENDING', label: 'Pending Review' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Rejected' },
] as const;

export const QUOTA_FILTER_RESOURCE_OPTIONS = [
  { value: 'ALL', label: 'All Resources' },
  { value: 'BRANCH', label: 'Branch Expansions' },
  { value: 'STORAGE', label: 'Cloud Storage' },
  { value: 'SMS', label: 'SMS & WhatsApp' },
  { value: 'ADMIN', label: 'Admin & Staff' },
] as const;
