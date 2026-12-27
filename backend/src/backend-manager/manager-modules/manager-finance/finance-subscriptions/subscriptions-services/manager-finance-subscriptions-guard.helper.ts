// RESPONSIBILITY: Pure validation, branch-scope, status/mode normalization, formula-safe CSV, and error helpers.
// FLOW: ManagerFinanceSubscriptionsService -> manager-finance-subscriptions-guard.helper.ts

import { randomUUID } from 'node:crypto';

import { HttpException } from '@nestjs/common';

import {
  MANAGER_SUBSCRIPTION_MODE_ALIASES,
  MANAGER_SUBSCRIPTION_STATUSES,
  type ManagerSubscriptionPaymentMode,
  type ManagerSubscriptionStatus,
} from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-constants/manager-finance-subscriptions.constants.js';
import {
  ManagerFinanceSubscriptionsConflictException,
  ManagerFinanceSubscriptionsDatabaseUnavailableException,
  ManagerFinanceSubscriptionsForbiddenException,
  ManagerFinanceSubscriptionsTransactionFailedException,
  ManagerFinanceSubscriptionsValidationException,
} from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-exceptions/manager-finance-subscriptions.exceptions.js';

import type { DataSource } from 'typeorm';
import type { ManagerSubscriptionActorContext } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-types/manager-finance-subscriptions.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FORMULA_PREFIX_RE = /^[\u0000-\u0020\uFEFF]*[=+\-@\t\r]/;
const STATUS_SET = new Set<string>(MANAGER_SUBSCRIPTION_STATUSES);

export function assertSubUuid(val: string | undefined, field: string): string {
  const trimmed = val?.trim().toLowerCase();
  if (!trimmed || !UUID_RE.test(trimmed)) {
    throw new ManagerFinanceSubscriptionsValidationException(`Valid ${field} UUID is required`);
  }
  return trimmed;
}

export function assertSubDb(dataSource: DataSource | undefined): DataSource {
  if (!dataSource || !dataSource.isInitialized) {
    throw new ManagerFinanceSubscriptionsDatabaseUnavailableException();
  }
  return dataSource;
}

export function resolveScopedSubBranch(
  requestedBranchId: string | undefined,
  actor: ManagerSubscriptionActorContext,
): string | undefined {
  const validRequested = requestedBranchId?.trim() ? assertSubUuid(requestedBranchId, 'branchId') : undefined;
  const validActorBranch = actor.actorBranchId?.trim()
    ? assertSubUuid(actor.actorBranchId, 'actorBranchId')
    : undefined;
  if (validActorBranch && validRequested && validActorBranch !== validRequested) {
    throw new ManagerFinanceSubscriptionsForbiddenException('Cross-branch access denied');
  }
  return validActorBranch ?? validRequested;
}

export function normalizeSubStatusFilter(raw: string | undefined): ManagerSubscriptionStatus | undefined {
  const clean = raw?.trim().toUpperCase();
  if (!clean || clean === 'ALL') return undefined;
  if (!STATUS_SET.has(clean)) {
    throw new ManagerFinanceSubscriptionsValidationException(`Invalid subscription status: ${clean}`);
  }
  return clean as ManagerSubscriptionStatus;
}

export function normalizeSubPaymentMode(raw: string | undefined, fallback: ManagerSubscriptionPaymentMode = 'UPI'): ManagerSubscriptionPaymentMode {
  const key = raw?.trim().toUpperCase() || fallback;
  const mapped = MANAGER_SUBSCRIPTION_MODE_ALIASES[key];
  if (!mapped) {
    throw new ManagerFinanceSubscriptionsValidationException(`Unsupported payment mode: ${raw ?? ''}`);
  }
  return mapped;
}

export function sanitizeSubText(raw: string | undefined, maxLen: number): string | undefined {
  if (!raw) return undefined;
  const clean = raw
    .replaceAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replaceAll(/<[^>]*>/g, '')
    .trim()
    .slice(0, maxLen);
  return clean.length > 0 ? clean : undefined;
}

export function escapeSubCsvCell(value: unknown): string {
  const raw = String(value ?? '');
  const safe = FORMULA_PREFIX_RE.test(raw) ? `'${raw}` : raw;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function resolveSubRequestId(actor: ManagerSubscriptionActorContext): string {
  return actor.requestId?.trim() || randomUUID();
}

export async function runSubOp<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof HttpException) throw err;
    const pgCode = (err as { code?: unknown; driverError?: { code?: unknown } } | null)?.code
      ?? (err as { driverError?: { code?: unknown } } | null)?.driverError?.code;
    if (pgCode === '23505') {
      throw new ManagerFinanceSubscriptionsConflictException('Duplicate or conflicting subscription record');
    }
    if (pgCode === '22P02') {
      throw new ManagerFinanceSubscriptionsValidationException('Invalid input format');
    }
    throw new ManagerFinanceSubscriptionsTransactionFailedException();
  }
}
