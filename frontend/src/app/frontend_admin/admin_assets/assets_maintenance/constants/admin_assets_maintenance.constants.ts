// RESPONSIBILITY: Domain constants, filter options, and skeleton IDs for admin assets maintenance viewer.
// FLOW: components/ | hooks/ | schemas/ -> admin_assets_maintenance.constants.ts

export const ADMIN_MAINTENANCE_STATUSES = [
  'PENDING',
  'OPEN',
  'IN_PROGRESS',
  'COMPLETED',
] as const;

export const ADMIN_MAINTENANCE_PRIORITIES = [
  'ROUTINE',
  'URGENT',
  'EMERGENCY',
] as const;

export const ADMIN_MAINTENANCE_TYPES = [
  'PREVENTIVE',
  'BREAKDOWN',
  'INSPECTION',
] as const;

export const ADMIN_ASSETS_MAINTENANCE_PAGE_SIZE_OPTIONS = [10, 25, 50] as const;
export const ADMIN_ASSETS_MAINTENANCE_DEFAULT_PAGE_SIZE = 10 as const;
export const ADMIN_ASSETS_MAINTENANCE_DEBOUNCE_MS = 300 as const;

export const ADMIN_ASSETS_MAINTENANCE_SKELETON_KPIS = ['kpi-1', 'kpi-2', 'kpi-3', 'kpi-4'] as const;
export const ADMIN_ASSETS_MAINTENANCE_SKELETON_ROWS = ['row-1', 'row-2', 'row-3', 'row-4', 'row-5'] as const;
