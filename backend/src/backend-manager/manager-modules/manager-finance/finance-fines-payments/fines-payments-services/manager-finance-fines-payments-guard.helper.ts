// RESPONSIBILITY: Pure validation, branch-scope, enum normalization, formula-safe CSV, and error helpers for fines.
// FLOW: ManagerFinanceFinesPaymentsService -> manager-finance-fines-payments-guard.helper.ts

import { randomUUID } from 'node:crypto';

import { HttpException } from '@nestjs/common';

import {
  MANAGER_FINES_MODE_ALIASES,
  MANAGER_FINES_STATUSES,
  MANAGER_FINES_TYPES,
  type ManagerFineLiveStatus,
  type ManagerFinePaymentMode,
  type ManagerFineType,
} from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-constants/manager-finance-fines-payments.constants.js';
import {
  ManagerFinanceFinesPaymentsConflictException,
  ManagerFinanceFinesPaymentsDatabaseUnavailableException,
  ManagerFinanceFinesPaymentsForbiddenException,
  ManagerFinanceFinesPaymentsTransactionFailedException,
  ManagerFinanceFinesPaymentsValidationException,
} from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-exceptions/manager-finance-fines-payments.exceptions.js';

import type { DataSource } from 'typeorm';
import type { ManagerFinesActorContext } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-types/manager-finance-fines-payments.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FORMULA_PREFIX_RE = /^[\u0000-\u0020]*[=+\-@\t\r]/;
const STATUS_SET = new Set<string>(MANAGER_FINES_STATUSES);
const FINE_TYPE_SET = new Set<string>(MANAGER_FINES_TYPES);

export function assertFinesUuid(val: string | undefined, field: string): string {
  const trimmed = val?.trim().toLowerCase();
  if (!trimmed || !UUID_RE.test(trimmed)) {
    throw new ManagerFinanceFinesPaymentsValidationException(`Valid ${field} UUID is required`);
  }
  return trimmed;
}

export function assertFinesDb(dataSource: DataSource | undefined): DataSource {
  if (!dataSource || !dataSource.isInitialized) {
    throw new ManagerFinanceFinesPaymentsDatabaseUnavailableException();
  }
  return dataSource;
}

export function resolveScopedFinesBranch(
  requestedBranchId: string | undefined,
  actor: ManagerFinesActorContext,
): string | undefined {
  const validRequested = requestedBranchId?.trim() ? assertFinesUuid(requestedBranchId, 'branchId') : undefined;
  const validActorBranch = actor.actorBranchId?.trim()
    ? assertFinesUuid(actor.actorBranchId, 'actorBranchId')
    : undefined;
  if (validActorBranch && validRequested && validActorBranch !== validRequested) {
    throw new ManagerFinanceFinesPaymentsForbiddenException('Cross-branch access denied');
  }
  return validActorBranch ?? validRequested;
}

export function normalizeFineStatusFilter(raw: string | undefined): ManagerFineLiveStatus | undefined {
  const clean = raw?.trim().toUpperCase();
  if (!clean || clean === 'ALL') return undefined;
  if (!STATUS_SET.has(clean)) {
    throw new ManagerFinanceFinesPaymentsValidationException(`Invalid fine status: ${clean}`);
  }
  return clean as ManagerFineLiveStatus;
}

export function normalizeFineTypeFilter(raw: string | undefined): ManagerFineType | undefined {
  const clean = raw?.trim().toUpperCase();
  if (!clean || clean === 'ALL') return undefined;
  if (!FINE_TYPE_SET.has(clean)) {
    throw new ManagerFinanceFinesPaymentsValidationException(`Invalid fine type: ${clean}`);
  }
  return clean as ManagerFineType;
}

export function normalizeFinePaymentMode(raw: string | undefined): ManagerFinePaymentMode {
  const key = raw?.trim().toUpperCase() ?? '';
  const mapped = MANAGER_FINES_MODE_ALIASES[key];
  if (!mapped) {
    throw new ManagerFinanceFinesPaymentsValidationException(`Unsupported payment mode: ${raw ?? ''}`);
  }
  return mapped;
}

export function sanitizeFinesText(raw: string | undefined, maxLen: number): string | undefined {
  if (!raw) return undefined;
  const clean = raw
    .replaceAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replaceAll(/<[^>]*>/g, '')
    .trim()
    .slice(0, maxLen);
  return clean.length > 0 ? clean : undefined;
}

export function escapeFinesCsvCell(value: unknown): string {
  const raw = String(value ?? '');
  const safe = FORMULA_PREFIX_RE.test(raw) ? `'${raw}` : raw;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function resolveFinesRequestId(actor: ManagerFinesActorContext): string {
  return actor.requestId?.trim() || randomUUID();
}

function extractPgErrorCode(err: unknown): string | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const rec = err as { code?: unknown; driverError?: { code?: unknown } };
  if (typeof rec.code === 'string') return rec.code;
  if (rec.driverError && typeof rec.driverError.code === 'string') return rec.driverError.code;
  return undefined;
}

export async function runFinesOp<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof HttpException) throw err;
    const pgCode = extractPgErrorCode(err);
    if (pgCode === '23505') {
      throw new ManagerFinanceFinesPaymentsConflictException('Duplicate fine or payment record');
    }
    if (pgCode === '22P02') {
      throw new ManagerFinanceFinesPaymentsValidationException('Invalid identifier or value');
    }
    throw new ManagerFinanceFinesPaymentsTransactionFailedException();
  }
}
