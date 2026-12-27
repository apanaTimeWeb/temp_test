// RESPONSIBILITY: Pure validation, branch-scope, status, sanitize, and error wrapper for seats history.
// FLOW: ManagerSeatsHistoryService -> manager-seats-history-guard.helper.ts

import { randomUUID } from 'node:crypto';

import { HttpException } from '@nestjs/common';

import {
  MANAGER_SEATS_HISTORY_STATUSES,
  type ManagerSeatHistoryStatusValue,
} from '@/backend-manager/manager-modules/manager-seats/seats-history/history-constants/manager-seats-history.constants.js';
import {
  ManagerSeatsHistoryDatabaseUnavailableException,
  ManagerSeatsHistoryForbiddenException,
  ManagerSeatsHistoryTransactionFailedException,
  ManagerSeatsHistoryValidationException,
} from '@/backend-manager/manager-modules/manager-seats/seats-history/history-exceptions/manager-seats-history.exceptions.js';

import type { DataSource } from 'typeorm';
import type { ManagerSeatsHistoryActorContext } from '@/backend-manager/manager-modules/manager-seats/seats-history/history-types/manager-seats-history.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const STATUS_SET = new Set<string>(MANAGER_SEATS_HISTORY_STATUSES);

export function assertHistUuid(val: string | undefined, field: string): string {
  const trimmed = val?.trim().toLowerCase();
  if (!trimmed || !UUID_RE.test(trimmed)) {
    throw new ManagerSeatsHistoryValidationException(`Valid ${field} UUID is required`);
  }
  return trimmed;
}

export function assertHistDb(dataSource: DataSource | undefined): DataSource {
  if (!dataSource || !dataSource.isInitialized) {
    throw new ManagerSeatsHistoryDatabaseUnavailableException();
  }
  return dataSource;
}

export function resolveScopedHistBranch(
  requestedBranchId: string | undefined,
  actor: ManagerSeatsHistoryActorContext,
): string | undefined {
  const validReq = requestedBranchId?.trim() ? assertHistUuid(requestedBranchId, 'branchId') : undefined;
  const validActor = actor.actorBranchId?.trim() ? assertHistUuid(actor.actorBranchId, 'actorBranchId') : undefined;
  if (validActor && validReq && validActor !== validReq) {
    throw new ManagerSeatsHistoryForbiddenException('Cross-branch access denied');
  }
  return validActor ?? validReq;
}

export function normalizeHistStatus(raw: string | undefined): ManagerSeatHistoryStatusValue | undefined {
  const clean = raw?.trim().toUpperCase();
  if (!clean || clean === 'ALL') return undefined;
  if (!STATUS_SET.has(clean)) {
    throw new ManagerSeatsHistoryValidationException(`Invalid seat history status: ${clean}`);
  }
  return clean as ManagerSeatHistoryStatusValue;
}

export function assertValidHistDate(raw: string | undefined, field: string): string | undefined {
  const trimmed = raw?.trim();
  if (!trimmed) return undefined;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) throw new ManagerSeatsHistoryValidationException(`${field} must be YYYY-MM-DD`);
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (parsed.getUTCFullYear() !== year || parsed.getUTCMonth() !== month - 1 || parsed.getUTCDate() !== day) {
    throw new ManagerSeatsHistoryValidationException(`Invalid calendar date for ${field}`);
  }
  return trimmed;
}

export function sanitizeHistText(raw: string | undefined, maxLen: number): string | undefined {
  if (!raw) return undefined;
  const clean = raw.replaceAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').replaceAll(/<[^>]*>/g, '').trim().slice(0, maxLen);
  return clean.length > 0 ? clean : undefined;
}

export function resolveHistRequestId(actor: ManagerSeatsHistoryActorContext): string {
  return actor.requestId?.trim() || randomUUID();
}

export async function runHistOp<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof HttpException) throw err;
    const code = (err as { code?: string; driverError?: { code?: string } })?.code
      ?? (err as { driverError?: { code?: string } })?.driverError?.code;
    if (code === '22P02') throw new ManagerSeatsHistoryValidationException('Invalid identifier or enum value');
    throw new ManagerSeatsHistoryTransactionFailedException();
  }
}
