// RESPONSIBILITY: Pure validation, branch-scope, status/mode normalization, formula-safe CSV, and error helpers.
// FLOW: ManagerFinanceSecurityDepositsService -> manager-finance-security-deposits-guard.helper.ts

import { randomUUID } from 'node:crypto';

import { HttpException } from '@nestjs/common';

import {
  MANAGER_DEPOSIT_MODE_ALIASES,
  MANAGER_DEPOSIT_STATUSES,
  type ManagerDepositLiveStatus,
  type ManagerDepositRefundMode,
} from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-constants/manager-finance-security-deposits.constants.js';
import {
  ManagerFinanceSecurityDepositsConflictException,
  ManagerFinanceSecurityDepositsDatabaseUnavailableException,
  ManagerFinanceSecurityDepositsForbiddenException,
  ManagerFinanceSecurityDepositsTransactionFailedException,
  ManagerFinanceSecurityDepositsValidationException,
} from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-exceptions/manager-finance-security-deposits.exceptions.js';

import type { DataSource } from 'typeorm';
import type { ManagerDepositActorContext } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-types/manager-finance-security-deposits.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FORMULA_PREFIX_RE = /^[\u0000-\u0020\uFEFF]*[=+\-@\t\r]/;
const STATUS_SET = new Set<string>(MANAGER_DEPOSIT_STATUSES);

export function assertDepositsUuid(val: string | undefined, field: string): string {
  const trimmed = val?.trim().toLowerCase();
  if (!trimmed || !UUID_RE.test(trimmed)) {
    throw new ManagerFinanceSecurityDepositsValidationException(`Valid ${field} UUID is required`);
  }
  return trimmed;
}

export function assertDepositsDb(dataSource: DataSource | undefined): DataSource {
  if (!dataSource || !dataSource.isInitialized) {
    throw new ManagerFinanceSecurityDepositsDatabaseUnavailableException();
  }
  return dataSource;
}

export function resolveScopedDepositsBranch(
  requestedBranchId: string | undefined,
  actor: ManagerDepositActorContext,
): string | undefined {
  const validRequested = requestedBranchId?.trim() ? assertDepositsUuid(requestedBranchId, 'branchId') : undefined;
  const validActorBranch = actor.actorBranchId?.trim()
    ? assertDepositsUuid(actor.actorBranchId, 'actorBranchId')
    : undefined;
  if (validActorBranch && validRequested && validActorBranch !== validRequested) {
    throw new ManagerFinanceSecurityDepositsForbiddenException('Cross-branch access denied');
  }
  return validActorBranch ?? validRequested;
}

export function normalizeDepositStatusFilter(raw: string | undefined): ManagerDepositLiveStatus | undefined {
  const clean = raw?.trim().toUpperCase();
  if (!clean || clean === 'ALL') return undefined;
  if (!STATUS_SET.has(clean)) {
    throw new ManagerFinanceSecurityDepositsValidationException(`Invalid security deposit status: ${clean}`);
  }
  return clean as ManagerDepositLiveStatus;
}

export function normalizeDepositRefundMode(raw: string | undefined): ManagerDepositRefundMode {
  const key = raw?.trim().toUpperCase() || 'CASH';
  const mapped = MANAGER_DEPOSIT_MODE_ALIASES[key];
  if (!mapped) {
    throw new ManagerFinanceSecurityDepositsValidationException(`Unsupported refund mode: ${raw ?? ''}`);
  }
  return mapped;
}

export function sanitizeDepositsText(raw: string | undefined, maxLen: number): string | undefined {
  if (!raw) return undefined;
  const clean = raw
    .replaceAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replaceAll(/<[^>]*>/g, '')
    .trim()
    .slice(0, maxLen);
  return clean.length > 0 ? clean : undefined;
}

export function escapeDepositsCsvCell(value: unknown): string {
  const raw = String(value ?? '');
  const safe = FORMULA_PREFIX_RE.test(raw) ? `'${raw}` : raw;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function resolveDepositsRequestId(actor: ManagerDepositActorContext): string {
  return actor.requestId?.trim() || randomUUID();
}

export async function runDepositsOp<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof HttpException) throw err;
    const pgCode = (err as { code?: unknown; driverError?: { code?: unknown } } | null)?.code
      ?? (err as { driverError?: { code?: unknown } } | null)?.driverError?.code;
    if (pgCode === '23505') {
      throw new ManagerFinanceSecurityDepositsConflictException('Duplicate or conflicting security deposit record');
    }
    if (pgCode === '22P02') {
      throw new ManagerFinanceSecurityDepositsValidationException('Invalid input format');
    }
    throw new ManagerFinanceSecurityDepositsTransactionFailedException();
  }
}
