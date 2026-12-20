import type { AdminSupportNavigationItem } from '@/app/frontend_admin/admin_settings/settings_support/types/AdminSettingsSupportTypes';
import { StatusCodes } from 'http-status-codes';
import { BellRing, Ticket } from 'lucide-react';

// RESPONSIBILITY: HTTP status, ticket options, navigation metadata, and structural skeleton constants owned by admin_settings / settings_support.

export const ADMIN_SETTINGS_SUPPORT_HTTP_STATUS = {
  OK: StatusCodes.OK,
  BAD_REQUEST: StatusCodes.BAD_REQUEST,
  UNAUTHORIZED: StatusCodes.UNAUTHORIZED,
  FORBIDDEN: StatusCodes.FORBIDDEN,
  NOT_FOUND: StatusCodes.NOT_FOUND,
  REQUEST_TIMEOUT: StatusCodes.REQUEST_TIMEOUT,
  TOO_MANY_REQUESTS: StatusCodes.TOO_MANY_REQUESTS,
  INTERNAL_SERVER_ERROR: StatusCodes.INTERNAL_SERVER_ERROR,
} as const;

export const ADMIN_SETTINGS_SUPPORT_SKELETON_ROWS = [
  'support-skel-row-1',
  'support-skel-row-2',
  'support-skel-row-3',
  'support-skel-row-4',
] as const;

export const ADMIN_SUPPORT_TICKET_CATEGORIES = ['bug', 'feature', 'billing', 'other'] as const;

export const ADMIN_SUPPORT_TICKET_PRIORITIES = ['low', 'medium', 'high', 'critical'] as const;

export const ADMIN_SUPPORT_NAVIGATION_ITEMS: readonly AdminSupportNavigationItem[] = [
  { id: 'tickets', labelKey: 'NAV_TICKETS', icon: Ticket },
  { id: 'announcements', labelKey: 'NAV_ANNOUNCEMENTS', icon: BellRing },
] as const;

const ADMIN_SUPPORT_CATEGORY_LABEL_KEYS = {
  bug: 'CATEGORY_BUG',
  feature: 'CATEGORY_FEATURE',
  billing: 'CATEGORY_BILLING',
  other: 'CATEGORY_OTHER',
} as const satisfies Record<(typeof ADMIN_SUPPORT_TICKET_CATEGORIES)[number], 'CATEGORY_BUG' | 'CATEGORY_FEATURE' | 'CATEGORY_BILLING' | 'CATEGORY_OTHER'>;

const ADMIN_SUPPORT_PRIORITY_LABEL_KEYS = {
  low: 'PRIORITY_LOW',
  medium: 'PRIORITY_MEDIUM',
  high: 'PRIORITY_HIGH',
  critical: 'PRIORITY_CRITICAL',
} as const satisfies Record<(typeof ADMIN_SUPPORT_TICKET_PRIORITIES)[number], 'PRIORITY_LOW' | 'PRIORITY_MEDIUM' | 'PRIORITY_HIGH' | 'PRIORITY_CRITICAL'>;

/** Option values come from the schema's canonical enum arrays; only locale keys are added here. */
export const ADMIN_SUPPORT_TICKET_CATEGORY_OPTIONS = ADMIN_SUPPORT_TICKET_CATEGORIES.map((value) => ({
  value,
  labelKey: ADMIN_SUPPORT_CATEGORY_LABEL_KEYS[value],
}));

export const ADMIN_SUPPORT_TICKET_PRIORITY_OPTIONS = ADMIN_SUPPORT_TICKET_PRIORITIES.map((value) => ({
  value,
  labelKey: ADMIN_SUPPORT_PRIORITY_LABEL_KEYS[value],
}));
