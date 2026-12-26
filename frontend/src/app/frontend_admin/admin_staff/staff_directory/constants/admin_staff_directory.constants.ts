// RESPONSIBILITY: HTTP status, status options, badge classes, navigation metadata, and skeleton constants owned by admin_staff / staff_directory.

import type { AdminStaffDirectoryNavigationItemLabelKey } from '@/app/frontend_admin/admin_staff/staff_directory/types/AdminStaffDirectoryComponentTypes';
import { StatusCodes } from 'http-status-codes';
import {
  Activity, Ban, CheckCircle2, Clock3, History, UserCheck, UserRound, UserRoundPlus, Users,
} from 'lucide-react';

export const ADMIN_STAFF_DIRECTORY_HTTP_STATUS = {
  OK: StatusCodes.OK,
  BAD_REQUEST: StatusCodes.BAD_REQUEST,
  UNAUTHORIZED: StatusCodes.UNAUTHORIZED,
  FORBIDDEN: StatusCodes.FORBIDDEN,
  NOT_FOUND: StatusCodes.NOT_FOUND,
  REQUEST_TIMEOUT: StatusCodes.REQUEST_TIMEOUT,
  GATEWAY_TIMEOUT: StatusCodes.GATEWAY_TIMEOUT,
  CONFLICT: StatusCodes.CONFLICT,
  TOO_MANY_REQUESTS: StatusCodes.TOO_MANY_REQUESTS,
  INTERNAL_SERVER_ERROR: StatusCodes.INTERNAL_SERVER_ERROR,
} as const;

export const ADMIN_STAFF_DIRECTORY_SKELETON_KPIS = [
  'staff-dir-skel-kpi-1',
  'staff-dir-skel-kpi-2',
  'staff-dir-skel-kpi-3',
  'staff-dir-skel-kpi-4',
] as const;

export const ADMIN_STAFF_DIRECTORY_SKELETON_ROWS = [
  'staff-dir-skel-row-1',
  'staff-dir-skel-row-2',
  'staff-dir-skel-row-3',
  'staff-dir-skel-row-4',
  'staff-dir-skel-row-5',
] as const;

export const ADMIN_STAFF_DIRECTORY_MANAGER_STATUS_OPTIONS = ['Active', 'Suspended', 'Deactivated'] as const;

export const ADMIN_STAFF_DIRECTORY_INITIAL_STATUS_OPTIONS = ['Active', 'Suspended'] as const;

export const ADMIN_STAFF_DIRECTORY_STATUS_BADGE_CLASSES = {
  Active: 'bg-success-bg text-success-text',
  Suspended: 'bg-warning-bg text-warning-text',
  Deactivated: 'bg-danger-bg text-danger-text',
} as const;

export interface AdminStaffDirectoryNavigationItem {
  id: 'all' | 'staff' | 'add' | 'active' | 'suspended' | 'deactivated' | 'sessions' | 'history' | 'activity';
  labelKey: AdminStaffDirectoryNavigationItemLabelKey;
  icon: typeof Users;
}

export const ADMIN_STAFF_DIRECTORY_NAVIGATION: readonly AdminStaffDirectoryNavigationItem[] = [
  { id: 'all', labelKey: 'NAV_ALL', icon: Users },
  { id: 'staff', labelKey: 'NAV_STAFF', icon: UserCheck },
  { id: 'add', labelKey: 'NAV_ADD', icon: UserRoundPlus },
  { id: 'active', labelKey: 'NAV_ACTIVE', icon: CheckCircle2 },
  { id: 'suspended', labelKey: 'NAV_SUSPENDED', icon: Ban },
  { id: 'deactivated', labelKey: 'NAV_DEACTIVATED', icon: UserRound },
  { id: 'sessions', labelKey: 'NAV_SESSIONS', icon: Clock3 },
  { id: 'history', labelKey: 'NAV_HISTORY', icon: History },
  { id: 'activity', labelKey: 'NAV_ACTIVITY', icon: Activity },
];
