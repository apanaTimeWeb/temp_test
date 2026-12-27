// RESPONSIBILITY: Pure notification mapping and HTTP/ApiResponseError key extraction helpers for manager_navigation/navigation (Rules 1, 14).
// FLOW: useManagerNavigationNotifications -> manager_navigation_navigation.utils

import { StatusCodes } from 'http-status-codes';

import type { ManagerNavigationNotificationRawItem } from '@/app/frontend_manager/manager_navigation/navigation/schemas/manager_navigation_navigation.schemas';
import type { ManagerHeaderNotificationItem } from '@/app/frontend_manager/manager_navigation/navigation/types/ManagerNavigationNavigationComponentTypes';
import { ApiResponseError } from '@/lib/api';

const NOTIFICATION_PRIORITY_VALUES = ['high', 'medium', 'info'] as const;

export class ManagerNavigationHandledError extends Error {}

export function mapManagerNavigationNotificationRow(
  row: ManagerNavigationNotificationRawItem,
): ManagerHeaderNotificationItem {
  const rawPriority = String(row.priority ?? '').toLowerCase();
  const priority = NOTIFICATION_PRIORITY_VALUES.includes(
    rawPriority as (typeof NOTIFICATION_PRIORITY_VALUES)[number],
  )
    ? (rawPriority as ManagerHeaderNotificationItem['priority'])
    : 'info';
  return {
    id: row.id,
    title: row.title ?? '',
    description: row.message ?? row.body ?? row.description ?? '',
    time: row.createdAt ?? row.time ?? '',
    category: row.category ?? '',
    priority,
    read: Boolean(row.isRead ?? row.read),
    branch: row.branchName ?? row.branch ?? '',
  };
}

export function getManagerNavigationErrorKey(status?: number, errorCode?: string) {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return 'network' as const;
  const code = (errorCode ?? '').toUpperCase();
  if (status === StatusCodes.UNAUTHORIZED || code.includes('UNAUTHORIZED')) return 'UNAUTHORIZED' as const;
  if (status === StatusCodes.FORBIDDEN || code.includes('FORBIDDEN')) return 'FORBIDDEN' as const;
  if (status === StatusCodes.NOT_FOUND || code.includes('NOT_FOUND')) return 'NOT_FOUND' as const;
  if (status === StatusCodes.CONFLICT || code.includes('CONFLICT')) return 'CONFLICT' as const;
  if (status === StatusCodes.TOO_MANY_REQUESTS || code.includes('RATE_LIMIT')) return 'RATE_LIMITED' as const;
  if (status === StatusCodes.GATEWAY_TIMEOUT || status === StatusCodes.REQUEST_TIMEOUT || code.includes('TIMEOUT')) {
    return 'timeout' as const;
  }
  return status !== undefined && status >= StatusCodes.INTERNAL_SERVER_ERROR
    ? ('SERVER_ERROR' as const)
    : ('unexpected' as const);
}

export function extractManagerNavigationErrorMeta(err: unknown): { statusCode?: number; errorCode?: string } {
  if (err instanceof ApiResponseError) {
    return { statusCode: err.statusCode, errorCode: err.errorCode };
  }
  if (err && typeof err === 'object') {
    const candidate = err as { statusCode?: unknown; errorCode?: unknown };
    return {
      statusCode: typeof candidate.statusCode === 'number' ? candidate.statusCode : undefined,
      errorCode: typeof candidate.errorCode === 'string' ? candidate.errorCode : undefined,
    };
  }
  return {};
}
