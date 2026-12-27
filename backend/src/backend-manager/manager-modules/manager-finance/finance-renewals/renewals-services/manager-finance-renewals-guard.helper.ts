// RESPONSIBILITY: Pure validation, branch-scope, mode normalization, formula-safe CSV, and error helpers for renewals.
// FLOW: ManagerFinanceRenewalsService -> manager-finance-renewals-guard.helper.ts

import { randomUUID } from 'node:crypto';

import { HttpException } from '@nestjs/common';

import {
  MANAGER_RENEWALS_FILTERS,
  MANAGER_RENEWALS_MODE_ALIASES,
  type ManagerRenewalsPaymentMode,
} from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-constants/manager-finance-renewals.constants.js';
import {
  ManagerFinanceRenewalsConflictException,
  ManagerFinanceRenewalsDatabaseUnavailableException,
  ManagerFinanceRenewalsForbiddenException,
  ManagerFinanceRenewalsTransactionFailedException,
  ManagerFinanceRenewalsValidationException,
} from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-exceptions/manager-finance-renewals.exceptions.js';

import type { DataSource } from 'typeorm';
import type { ManagerRenewalsActorContext } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-types/manager-finance-renewals.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FORMULA_PREFIX_RE = /^[\u0000-\u0020\uFEFF]*[=+\-@\t\r]/;
const FILTER_SET = new Set<string>(MANAGER_RENEWALS_FILTERS);

export function assertRenewalsUuid(val: string | undefined, field: string): string {
  const trimmed = val?.trim().toLowerCase();
  if (!trimmed || !UUID_RE.test(trimmed)) {
    throw new ManagerFinanceRenewalsValidationException(`Valid ${field} UUID is required`);
  }
  return trimmed;
}

export function assertRenewalsDb(dataSource: DataSource | undefined): DataSource {
  if (!dataSource || !dataSource.isInitialized) {
    throw new ManagerFinanceRenewalsDatabaseUnavailableException();
  }
  return dataSource;
}

export function resolveScopedRenewalsBranch(
  requestedBranchId: string | undefined,
  actor: ManagerRenewalsActorContext,
): string | undefined {
  const validRequested = requestedBranchId?.trim() ? assertRenewalsUuid(requestedBranchId, 'branchId') : undefined;
  const validActorBranch = actor.actorBranchId?.trim()
    ? assertRenewalsUuid(actor.actorBranchId, 'actorBranchId')
    : undefined;
  if (validActorBranch && validRequested && validActorBranch !== validRequested) {
    throw new ManagerFinanceRenewalsForbiddenException('Cross-branch access denied');
  }
  return validActorBranch ?? validRequested;
}

export function normalizeRenewalFilter(raw: string | undefined): string | undefined {
  const clean = raw?.trim().toLowerCase();
  if (!clean) return undefined;
  if (!FILTER_SET.has(clean)) {
    throw new ManagerFinanceRenewalsValidationException(`Invalid renewal filter: ${clean}`);
  }
  return clean;
}

export function normalizeRenewalPaymentMode(raw: string | undefined): ManagerRenewalsPaymentMode {
  const key = raw?.trim().toUpperCase() ?? '';
  const mapped = MANAGER_RENEWALS_MODE_ALIASES[key];
  if (!mapped) {
    throw new ManagerFinanceRenewalsValidationException(`Unsupported payment mode: ${raw ?? ''}`);
  }
  return mapped;
}

export function sanitizeRenewalsText(raw: string | undefined, maxLen: number): string | undefined {
  if (!raw) return undefined;
  const clean = raw
    .replaceAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replaceAll(/<[^>]*>/g, '')
    .trim()
    .slice(0, maxLen);
  return clean.length > 0 ? clean : undefined;
}

export function escapeRenewalsCsvCell(value: unknown): string {
  const raw = String(value ?? '');
  const safe = FORMULA_PREFIX_RE.test(raw) ? `'${raw}` : raw;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function resolveRenewalsRequestId(actor: ManagerRenewalsActorContext): string {
  return actor.requestId?.trim() || randomUUID();
}

export function assertValidRenewalDateRange(dateFrom?: string, dateTo?: string): void {
  if (dateFrom && dateTo && dateFrom > dateTo) {
    throw new ManagerFinanceRenewalsValidationException('dateFrom must not be after dateTo');
  }
}

function extractPgErrorCode(err: unknown): string | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const rec = err as { code?: unknown; driverError?: { code?: unknown } };
  if (typeof rec.code === 'string') return rec.code;
  if (rec.driverError && typeof rec.driverError.code === 'string') return rec.driverError.code;
  return undefined;
}

export async function runRenewalsOp<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof HttpException) throw err;
    const pgCode = extractPgErrorCode(err);
    if (pgCode === '23505') {
      throw new ManagerFinanceRenewalsConflictException('Duplicate renewal or payment record');
    }
    if (pgCode === '22P02') {
      throw new ManagerFinanceRenewalsValidationException('Invalid identifier or value');
    }
    throw new ManagerFinanceRenewalsTransactionFailedException();
  }
}
