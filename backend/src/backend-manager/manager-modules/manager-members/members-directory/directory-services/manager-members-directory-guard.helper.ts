// RESPONSIBILITY: Pure validation, branch-scope, live status/date helpers, formula-safe CSV, and error wrapper.
// FLOW: ManagerMembersDirectoryService -> manager-members-directory-guard.helper.ts

import { randomUUID } from 'node:crypto';

import { HttpException } from '@nestjs/common';

import {
  MANAGER_MEMBERS_LIVE_STATUSES,
  type ManagerMemberLiveStatus,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-constants/manager-members-directory.constants.js';
import {
  ManagerMembersDirectoryDatabaseUnavailableException,
  ManagerMembersDirectoryForbiddenException,
  ManagerMembersDirectoryTransactionFailedException,
  ManagerMembersDirectoryValidationException,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-exceptions/manager-members-directory.exceptions.js';

import type { DataSource } from 'typeorm';
import type { ManagerDirectoryActorContext } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-types/manager-members-directory.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const FORMULA_PREFIX_RE = /^[\u0000-\u0020\uFEFF]*[=+\-@\t\r]/;
const LIVE_STATUS_SET = new Set<string>(MANAGER_MEMBERS_LIVE_STATUSES);

export function assertDirUuid(val: string | undefined, field: string): string {
  const trimmed = val?.trim().toLowerCase();
  if (!trimmed || !UUID_RE.test(trimmed)) {
    throw new ManagerMembersDirectoryValidationException(`Valid ${field} UUID is required`);
  }
  return trimmed;
}

export function assertDirDb(dataSource: DataSource | undefined): DataSource {
  if (!dataSource || !dataSource.isInitialized) {
    throw new ManagerMembersDirectoryDatabaseUnavailableException();
  }
  return dataSource;
}

export function resolveScopedDirBranch(requestedBranchId: string | undefined, actor: ManagerDirectoryActorContext): string | undefined {
  const validReq = requestedBranchId?.trim() ? assertDirUuid(requestedBranchId, 'branchId') : undefined;
  const validActor = actor.actorBranchId?.trim() ? assertDirUuid(actor.actorBranchId, 'actorBranchId') : undefined;
  if (validActor && validReq && validActor !== validReq) {
    throw new ManagerMembersDirectoryForbiddenException('Cross-branch access denied');
  }
  return validActor ?? validReq;
}

export function normalizeDirStatus(raw: string | undefined): ManagerMemberLiveStatus | undefined {
  const clean = raw?.trim().toUpperCase();
  if (!clean || clean === 'ALL') return undefined;
  const mapped = clean === 'ON_LEAVE' ? 'SUSPENDED' : clean;
  if (!LIVE_STATUS_SET.has(mapped)) {
    throw new ManagerMembersDirectoryValidationException(`Invalid member status: ${clean}`);
  }
  return mapped as ManagerMemberLiveStatus;
}

export function assertValidDirDate(raw: string | undefined, field: string): string | null {
  if (!raw?.trim()) return null;
  const iso = raw.trim().slice(0, 10);
  if (!ISO_DATE_RE.test(iso)) throw new ManagerMembersDirectoryValidationException(`Invalid ${field} date format`);
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) {
    throw new ManagerMembersDirectoryValidationException(`Invalid calendar date for ${field}`);
  }
  return iso;
}

export function sanitizeDirText(raw: string | undefined, maxLen: number): string | undefined {
  if (!raw) return undefined;
  const clean = raw.replaceAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').replaceAll(/<[^>]*>/g, '').trim().slice(0, maxLen);
  return clean.length > 0 ? clean : undefined;
}

export function escapeDirCsvCell(value: unknown): string {
  const raw = String(value ?? '');
  return `"${(FORMULA_PREFIX_RE.test(raw) ? `'${raw}` : raw).replaceAll('"', '""')}"`;
}

export function resolveDirRequestId(actor: ManagerDirectoryActorContext): string {
  return actor.requestId?.trim() || randomUUID();
}

export async function runDirOp<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof HttpException) throw err;
    throw new ManagerMembersDirectoryTransactionFailedException();
  }
}
