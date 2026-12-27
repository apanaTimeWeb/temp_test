// RESPONSIBILITY: Pure validation, branch-scope, live status/date helpers, and error wrapper for lockers.
// FLOW: ManagerLockersManagementService -> manager-lockers-management-guard.helper.ts

import { randomUUID } from 'node:crypto';

import { HttpException } from '@nestjs/common';

import {
  MANAGER_LOCKER_STATUSES,
  type ManagerLockerLiveStatus,
} from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-constants/manager-lockers-management.constants.js';
import {
  ManagerLockersManagementConflictException,
  ManagerLockersManagementDatabaseUnavailableException,
  ManagerLockersManagementForbiddenException,
  ManagerLockersManagementTransactionFailedException,
  ManagerLockersManagementValidationException,
} from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-exceptions/manager-lockers-management.exceptions.js';

import type { DataSource } from 'typeorm';
import type { ManagerLockerActorContext } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-types/manager-lockers-management.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const STATUS_SET = new Set<string>(MANAGER_LOCKER_STATUSES);

export function assertLockerUuid(val: string | undefined, field: string): string {
  const trimmed = val?.trim().toLowerCase();
  if (!trimmed || !UUID_RE.test(trimmed)) {
    throw new ManagerLockersManagementValidationException(`Valid ${field} UUID is required`);
  }
  return trimmed;
}

export function assertLockerDb(dataSource: DataSource | undefined): DataSource {
  if (!dataSource || !dataSource.isInitialized) {
    throw new ManagerLockersManagementDatabaseUnavailableException();
  }
  return dataSource;
}

export function resolveScopedLockerBranch(
  requestedBranchId: string | undefined,
  actor: ManagerLockerActorContext,
): string | undefined {
  const validRequested = requestedBranchId?.trim() ? assertLockerUuid(requestedBranchId, 'branchId') : undefined;
  const validActorBranch = actor.actorBranchId?.trim()
    ? assertLockerUuid(actor.actorBranchId, 'actorBranchId')
    : undefined;
  if (validActorBranch && validRequested && validActorBranch !== validRequested) {
    throw new ManagerLockersManagementForbiddenException('Cross-branch access denied');
  }
  return validActorBranch ?? validRequested;
}

export function normalizeLockerStatusFilter(raw: string | undefined): ManagerLockerLiveStatus | undefined {
  const clean = raw?.trim().toUpperCase();
  if (!clean || clean === 'ALL') return undefined;
  if (!STATUS_SET.has(clean)) {
    throw new ManagerLockersManagementValidationException(`Invalid locker status: ${clean}`);
  }
  return clean as ManagerLockerLiveStatus;
}

export function assertValidLockerDate(raw: string | undefined, field: string): string | null {
  if (!raw?.trim()) return null;
  const iso = raw.trim().slice(0, 10);
  if (!ISO_DATE_RE.test(iso)) {
    throw new ManagerLockersManagementValidationException(`Invalid ${field} date format`);
  }
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) {
    throw new ManagerLockersManagementValidationException(`Invalid calendar date for ${field}`);
  }
  return iso;
}

export function sanitizeLockerText(raw: string | undefined, maxLen: number): string | undefined {
  if (!raw) return undefined;
  const clean = raw
    .replaceAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replaceAll(/<[^>]*>/g, '')
    .trim()
    .slice(0, maxLen);
  return clean.length > 0 ? clean : undefined;
}

export function resolveLockerRequestId(actor: ManagerLockerActorContext): string {
  return actor.requestId?.trim() || randomUUID();
}

export async function runLockerOp<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof HttpException) throw err;
    const code = (err as { code?: string; driverError?: { code?: string } })?.code
      ?? (err as { driverError?: { code?: string } })?.driverError?.code;
    if (code === '23505') throw new ManagerLockersManagementConflictException('Duplicate locker record');
    if (code === '22P02' || code === '22001' || code === '23503') {
      throw new ManagerLockersManagementValidationException('Invalid identifier or input value');
    }
    throw new ManagerLockersManagementTransactionFailedException();
  }
}
