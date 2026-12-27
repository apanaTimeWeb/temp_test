// RESPONSIBILITY: Pure validation, branch-scope, date/status guards, formula-safe CSV, and error helpers for PTPs.
// FLOW: ManagerFinancePaymentPromisesService -> manager-finance-payment-promises-guard.helper.ts

import { randomUUID } from 'node:crypto';

import { HttpException } from '@nestjs/common';

import {
  MANAGER_PAYMENT_PROMISE_MODE_ALIASES,
  MANAGER_PAYMENT_PROMISE_STATUSES,
  MANAGER_PAYMENT_PROMISES_LIMITS,
  type ManagerPaymentPromiseLiveStatus,
  type ManagerPaymentPromiseMode,
} from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-constants/manager-finance-payment-promises.constants.js';
import {
  ManagerFinancePaymentPromisesConflictException,
  ManagerFinancePaymentPromisesDatabaseUnavailableException,
  ManagerFinancePaymentPromisesForbiddenException,
  ManagerFinancePaymentPromisesTransactionFailedException,
  ManagerFinancePaymentPromisesValidationException,
} from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-exceptions/manager-finance-payment-promises.exceptions.js';

import type { DataSource } from 'typeorm';
import type { ManagerPtpActorContext } from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-types/manager-finance-payment-promises.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const FORMULA_PREFIX_RE = /^[\u0000-\u0020\uFEFF]*[=+\-@\t\r]/;
const STATUS_SET = new Set<string>(MANAGER_PAYMENT_PROMISE_STATUSES);

export function assertPtpUuid(val: string | undefined, field: string): string {
  const trimmed = val?.trim().toLowerCase();
  if (!trimmed || !UUID_RE.test(trimmed)) {
    throw new ManagerFinancePaymentPromisesValidationException(`Valid ${field} UUID is required`);
  }
  return trimmed;
}

export function assertPtpDb(dataSource: DataSource | undefined): DataSource {
  if (!dataSource || !dataSource.isInitialized) {
    throw new ManagerFinancePaymentPromisesDatabaseUnavailableException();
  }
  return dataSource;
}

export function resolveScopedPtpBranch(
  requestedBranchId: string | undefined,
  actor: ManagerPtpActorContext,
): string | undefined {
  const validRequested = requestedBranchId?.trim() ? assertPtpUuid(requestedBranchId, 'branchId') : undefined;
  const validActorBranch = actor.actorBranchId?.trim()
    ? assertPtpUuid(actor.actorBranchId, 'actorBranchId')
    : undefined;
  if (validActorBranch && validRequested && validActorBranch !== validRequested) {
    throw new ManagerFinancePaymentPromisesForbiddenException('Cross-branch access denied');
  }
  return validActorBranch ?? validRequested;
}

export function assertValidPtpDate(raw: string | undefined, field: string): string {
  const match = raw?.trim().match(DATE_RE);
  if (!match) throw new ManagerFinancePaymentPromisesValidationException(`Valid YYYY-MM-DD ${field} is required`);
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (dt.getUTCFullYear() !== year || dt.getUTCMonth() !== month - 1 || dt.getUTCDate() !== day) {
    throw new ManagerFinancePaymentPromisesValidationException(`Invalid calendar date for ${field}`);
  }
  return `${match[1]}-${match[2]}-${match[3]}`;
}

export function normalizePtpStatusFilter(raw: string | undefined): ManagerPaymentPromiseLiveStatus | undefined {
  const clean = raw?.trim().toUpperCase();
  if (!clean || clean === 'ALL') return undefined;
  if (!STATUS_SET.has(clean)) {
    throw new ManagerFinancePaymentPromisesValidationException(`Invalid payment promise status: ${clean}`);
  }
  return clean as ManagerPaymentPromiseLiveStatus;
}

export function normalizePtpPaymentMode(raw: string | undefined): ManagerPaymentPromiseMode {
  const key = raw?.trim().toUpperCase() || 'CASH';
  const mapped = MANAGER_PAYMENT_PROMISE_MODE_ALIASES[key];
  if (!mapped) {
    throw new ManagerFinancePaymentPromisesValidationException(`Unsupported payment mode: ${raw ?? ''}`);
  }
  return mapped;
}

export function assertPtpHorizon(expectedDate: string, businessDate: string): void {
  const expMs = Date.parse(`${expectedDate}T00:00:00.000Z`);
  const bizMs = Date.parse(`${businessDate}T00:00:00.000Z`);
  const diffDays = Math.round((expMs - bizMs) / 86400000);
  if (diffDays < 0) {
    throw new ManagerFinancePaymentPromisesValidationException('Expected date cannot be in the past');
  }
  if (diffDays > MANAGER_PAYMENT_PROMISES_LIMITS.MAX_HORIZON_DAYS) {
    throw new ManagerFinancePaymentPromisesValidationException(
      `Expected date cannot exceed ${MANAGER_PAYMENT_PROMISES_LIMITS.MAX_HORIZON_DAYS} days from today`,
    );
  }
}

export function sanitizePtpText(raw: string | undefined, maxLen: number): string | undefined {
  if (!raw) return undefined;
  const clean = raw
    .replaceAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replaceAll(/<[^>]*>/g, '')
    .trim()
    .slice(0, maxLen);
  return clean.length > 0 ? clean : undefined;
}

export function escapePtpCsvCell(value: unknown): string {
  const raw = String(value ?? '');
  const safe = FORMULA_PREFIX_RE.test(raw) ? `'${raw}` : raw;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function resolvePtpRequestId(actor: ManagerPtpActorContext): string {
  return actor.requestId?.trim() || randomUUID();
}

export async function runPtpOp<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof HttpException) throw err;
    const pgCode = (err as { code?: unknown; driverError?: { code?: unknown } } | null)?.code
      ?? (err as { driverError?: { code?: unknown } } | null)?.driverError?.code;
    if (pgCode === '23505') {
      throw new ManagerFinancePaymentPromisesConflictException('Duplicate or conflicting payment promise record');
    }
    if (pgCode === '22P02') {
      throw new ManagerFinancePaymentPromisesValidationException('Invalid input format');
    }
    throw new ManagerFinancePaymentPromisesTransactionFailedException();
  }
}
