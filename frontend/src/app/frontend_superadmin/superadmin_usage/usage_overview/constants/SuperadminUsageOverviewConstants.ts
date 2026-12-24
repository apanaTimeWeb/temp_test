// constants/SuperadminUsageOverviewConstants.ts

export const USAGE_SEVERITY_LEVELS = {
  NORMAL: 'NORMAL',
  WARNING_80: 'WARNING_80',
  CRITICAL_90: 'CRITICAL_90',
  EXCEEDED_100: 'EXCEEDED_100',
} as const;

export const OVERAGE_POLICIES = {
  HARD_STOP: {
    label: 'Hard Block on Limit',
    description: 'Creation disabled upon reaching cap. Zero silent extra billing.',
    badgeClass: 'bg-danger-bg text-danger-text border-danger-border',
  },
  UPGRADE_REQUIRED: {
    label: 'Upgrade Required',
    description: 'Current plan maxed. Must upgrade tier to unlock more capacity.',
    badgeClass: 'bg-warning-bg text-warning-text border-warning-border',
  },
  ADDON_ACTIVE: {
    label: 'Addon Allocation',
    description: 'Supplemental branch/quota granted via SuperAdmin approval.',
    badgeClass: 'bg-info-bg text-info-text border-info-border',
  },
} as const;

export const USAGE_CATEGORY_TABS = [
  { id: 'all', label: 'All Resources' },
  { id: 'branches', label: 'Branches, Seats & Users' },
  { id: 'storage', label: 'Storage & Files' },
  { id: 'communication', label: 'SMS, WhatsApp & Email' },
  { id: 'system', label: 'APIs, Exports & Backups' },
] as const;

export const USAGE_TABLE_COLUMNS = [
  { id: 'library', label: 'Library Account' },
  { id: 'plan', label: 'Plan Tier' },
  { id: 'branches', label: 'Branches (Cur / Max)' },
  { id: 'users', label: 'Admins & Staff' },
  { id: 'members', label: 'Members' },
  { id: 'seats_lockers', label: 'Seats & Lockers' },
  { id: 'storage', label: 'Storage Quota' },
  { id: 'communication', label: 'SMS & WA Quota' },
  { id: 'overage', label: 'Quota Status' },
  { id: 'actions', label: 'Actions' },
] as const;
