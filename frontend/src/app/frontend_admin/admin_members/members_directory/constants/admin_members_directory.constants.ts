// RESPONSIBILITY: Static navigation, status, export options, HTTP status, and skeleton constants for admin_members/members_directory.
import type {
  AdminMembersDetailTab,
  AdminMembersDirectoryTab,
} from '@/app/frontend_admin/admin_members/members_directory/schemas/AdminMembersDirectorySchema';
import type { LucideIcon } from 'lucide-react';
import {
  Activity,
  AlertTriangle,
  Ban,
  BookOpen,
  Calendar,
  CheckCircle,
  CreditCard,
  FileText,
  PauseCircle,
  RotateCcw,
  Users,
} from 'lucide-react';

import { StatusCodes } from 'http-status-codes';

export const ADMIN_MEMBERS_DIRECTORY_HTTP_STATUS = {
  REQUEST_TIMEOUT: StatusCodes.REQUEST_TIMEOUT,
  INTERNAL_SERVER_ERROR: StatusCodes.INTERNAL_SERVER_ERROR,
  GATEWAY_TIMEOUT: StatusCodes.GATEWAY_TIMEOUT,
} as const;

export const ADMIN_MEMBERS_DIRECTORY_SKELETON_KPIS = ['kpi-1', 'kpi-2', 'kpi-3', 'kpi-4'] as const;
export const ADMIN_MEMBERS_DIRECTORY_SKELETON_ROWS = ['row-1', 'row-2', 'row-3', 'row-4', 'row-5', 'row-6'] as const;

export type AdminMembersDirectoryNavigationLabelKey =
  | 'NAV_ALL_MEMBERS'
  | 'NAV_ADD_MEMBER'
  | 'NAV_CATEGORIES'
  | 'NAV_DEPARTMENTS'
  | 'NAV_PLANS'
  | 'NAV_RENEWAL'
  | 'NAV_ACTIVE'
  | 'NAV_EXPIRED'
  | 'NAV_SUSPENDED'
  | 'NAV_BLOCKED'
  | 'NAV_IMPORT'
  | 'NAV_EXPORT'
  | 'NAV_DOCUMENTS';

export type AdminMembersDetailNavigationLabelKey =
  | 'DETAIL_PROFILE'
  | 'DETAIL_ATTENDANCE'
  | 'DETAIL_MEMBERSHIP'
  | 'DETAIL_RENEWAL_HISTORY'
  | 'DETAIL_PAYMENT_HISTORY'
  | 'DETAIL_LOST_HISTORY'
  | 'DETAIL_ACTIVITY_HISTORY'
  | 'DETAIL_DOCUMENTS';

export interface AdminMembersNavigationItem {
  id: AdminMembersDirectoryTab;
  labelKey: AdminMembersDirectoryNavigationLabelKey;
  icon: LucideIcon;
  color: string;
}

export interface AdminMembersDetailNavigationItem {
  id: AdminMembersDetailTab;
  labelKey: AdminMembersDetailNavigationLabelKey;
  icon: LucideIcon;
}

/** Query-state contract includes compatibility deep links that are intentionally not sidebar tabs. */
export const ADMIN_MEMBERS_DIRECTORY_SUPPORTED_VIEWS = [
  'all',
  'add',
  'categories',
  'departments',
  'plans',
  'renewal',
  'active',
  'expired',
  'suspended',
  'blocked',
  'import',
  'export',
  'documents',
] as const satisfies readonly AdminMembersDirectoryTab[];

/** Resolves explicit legacy deep links without exposing compatibility-only views in primary navigation. */
export function resolveAdminMembersDirectoryView(value: string | null): AdminMembersDirectoryTab {
  return ADMIN_MEMBERS_DIRECTORY_SUPPORTED_VIEWS.some((view) => view === value)
    ? (value as AdminMembersDirectoryTab)
    : 'all';
}

export const ADMIN_MEMBERS_DIRECTORY_NAVIGATION: readonly AdminMembersNavigationItem[] = [
  { id: 'all', labelKey: 'NAV_ALL_MEMBERS', icon: Users, color: 'primary' },
  { id: 'active', labelKey: 'NAV_ACTIVE', icon: CheckCircle, color: 'success' },
  { id: 'expired', labelKey: 'NAV_EXPIRED', icon: AlertTriangle, color: 'danger' },
  { id: 'suspended', labelKey: 'NAV_SUSPENDED', icon: PauseCircle, color: 'warning' },
  { id: 'blocked', labelKey: 'NAV_BLOCKED', icon: Ban, color: 'danger' },
];

export const ADMIN_MEMBERS_DETAIL_NAVIGATION: readonly AdminMembersDetailNavigationItem[] = [
  { id: 'profile', labelKey: 'DETAIL_PROFILE', icon: Users },
  { id: 'attendance', labelKey: 'DETAIL_ATTENDANCE', icon: Calendar },
  { id: 'membership', labelKey: 'DETAIL_MEMBERSHIP', icon: BookOpen },
  { id: 'renewalHistory', labelKey: 'DETAIL_RENEWAL_HISTORY', icon: RotateCcw },
  { id: 'paymentHistory', labelKey: 'DETAIL_PAYMENT_HISTORY', icon: CreditCard },
  { id: 'lostHistory', labelKey: 'DETAIL_LOST_HISTORY', icon: AlertTriangle },
  { id: 'activityHistory', labelKey: 'DETAIL_ACTIVITY_HISTORY', icon: Activity },
  { id: 'documents', labelKey: 'DETAIL_DOCUMENTS', icon: FileText },
];

/** Canonical status vocabulary for member records and their UI filters. */
export const ADMIN_MEMBERS_STATUS_VALUES = ['Active', 'Expired', 'Suspended', 'Blocked'] as const;

export type AdminMembersStatus = (typeof ADMIN_MEMBERS_STATUS_VALUES)[number];

export const ADMIN_MEMBERS_EXPORT_STATUS_OPTIONS = [
  { labelKey: 'EXPORT_STATUS_ALL', value: 'all' },
  { labelKey: 'EXPORT_STATUS_ACTIVE', value: ADMIN_MEMBERS_STATUS_VALUES[0] },
  { labelKey: 'EXPORT_STATUS_EXPIRED', value: ADMIN_MEMBERS_STATUS_VALUES[1] },
  { labelKey: 'EXPORT_STATUS_SUSPENDED', value: ADMIN_MEMBERS_STATUS_VALUES[2] },
  { labelKey: 'EXPORT_STATUS_BLOCKED', value: ADMIN_MEMBERS_STATUS_VALUES[3] },
] as const;

export const ADMIN_MEMBERS_EXPORT_PLAN_OPTIONS = [
  { labelKey: 'EXPORT_PLAN_ALL', value: 'all' },
  { labelKey: 'EXPORT_PLAN_PREMIUM', value: 'Premium' },
  { labelKey: 'EXPORT_PLAN_STANDARD', value: 'Standard' },
] as const;
