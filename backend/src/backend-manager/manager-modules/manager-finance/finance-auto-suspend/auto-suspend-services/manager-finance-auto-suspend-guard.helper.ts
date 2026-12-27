// RESPONSIBILITY: Pure validation, branch-scope, status normalization, formula-safe CSV, and error helpers for auto-suspend.
// FLOW: ManagerFinanceAutoSuspendService -> manager-finance-auto-suspend-guard.helper.ts

import { randomUUID } from 'node:crypto';

import { HttpException } from '@nestjs/common';

import {
  MANAGER_AUTO_SUSPEND_MEMBER_STATUSES,
  type ManagerAutoSuspendMemberStatus,
} from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-constants/manager-finance-auto-suspend.constants.js';
import {
  ManagerFinanceAutoSuspendConflictException,
  ManagerFinanceAutoSuspendDatabaseUnavailableException,
  ManagerFinanceAutoSuspendForbiddenException,
  ManagerFinanceAutoSuspendTransactionFailedException,
  ManagerFinanceAutoSuspendValidationException,
} from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-exceptions/manager-finance-auto-suspend.exceptions.js';

import type { DataSource } from 'typeorm';
import type { ManagerAutoSuspendActorContext } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-types/manager-finance-auto-suspend.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FORMULA_PREFIX_RE = /^[\u0000-\u0020]*[=+\-@]/;
const STATUS_SET = new Set<string>(MANAGER_AUTO_SUSPEND_MEMBER_STATUSES);

export function assertAutoSuspendUuid(val: string | undefined, field: string): string {
  const trimmed = val?.trim().toLowerCase();
  if (!trimmed || !UUID_RE.test(trimmed)) {
    throw new ManagerFinanceAutoSuspendValidationException(`Valid ${field} UUID is required`);
  }
  return trimmed;
}

export function assertAutoSuspendDb(dataSource: DataSource | undefined): DataSource {
  if (!dataSource || !dataSource.isInitialized) {
    throw new ManagerFinanceAutoSuspendDatabaseUnavailableException();
  }
  return dataSource;
}

export function resolveScopedAutoSuspendBranch(
  requestedBranchId: string | undefined,
  actor: ManagerAutoSuspendActorContext,
): string | undefined {
  const validRequested = requestedBranchId?.trim() ? assertAutoSuspendUuid(requestedBranchId, 'branchId') : undefined;
  const validActorBranch = actor.actorBranchId?.trim()
    ? assertAutoSuspendUuid(actor.actorBranchId, 'actorBranchId')
    : undefined;
  if (validActorBranch && validRequested && validActorBranch !== validRequested) {
    throw new ManagerFinanceAutoSuspendForbiddenException('Cross-branch access denied');
  }
  return validActorBranch ?? validRequested;
}

export function normalizeAutoSuspendStatus(raw: string | undefined): ManagerAutoSuspendMemberStatus | undefined {
  const trimmed = raw?.trim().toUpperCase();
  if (!trimmed || trimmed === 'ALL') return undefined;
  if (!STATUS_SET.has(trimmed)) {
    throw new ManagerFinanceAutoSuspendValidationException(`Invalid member status: ${trimmed}`);
  }
  return trimmed as ManagerAutoSuspendMemberStatus;
}

export function sanitizeAutoSuspendText(raw: string | undefined, maxLen: number): string | undefined {
  if (!raw) return undefined;
  const clean = raw
    .replaceAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replaceAll(/<[^>]*>/g, '')
    .trim()
    .slice(0, maxLen);
  return clean.length > 0 ? clean : undefined;
}

export function escapeAutoSuspendCsvCell(value: unknown): string {
  const raw = String(value ?? '');
  const safe = FORMULA_PREFIX_RE.test(raw) ? `'${raw}` : raw;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function resolveAutoSuspendRequestId(actor: ManagerAutoSuspendActorContext): string {
  return actor.requestId?.trim() || randomUUID();
}

export async function runAutoSuspendOp<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof HttpException) throw err;
    const pgCode = (err as { code?: unknown; driverError?: { code?: unknown } } | null)?.code
      ?? (err as { driverError?: { code?: unknown } } | null)?.driverError?.code;
    if (pgCode === '23505') {
      throw new ManagerFinanceAutoSuspendConflictException('Duplicate or conflicting auto-suspend record');
    }
    if (pgCode === '22P02') {
      throw new ManagerFinanceAutoSuspendValidationException('Invalid input format');
    }
    throw new ManagerFinanceAutoSuspendTransactionFailedException();
  }
}
