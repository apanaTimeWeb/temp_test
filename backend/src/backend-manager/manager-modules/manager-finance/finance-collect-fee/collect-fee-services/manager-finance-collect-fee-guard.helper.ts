// RESPONSIBILITY: Pure validation, branch-scope, mode normalization, text sanitization, and error helpers for fee collection.
// FLOW: ManagerFinanceCollectFeeService -> manager-finance-collect-fee-guard.helper.ts

import { randomUUID } from 'node:crypto';

import { HttpException } from '@nestjs/common';

import {
  MANAGER_COLLECT_FEE_MODE_ALIASES,
  type ManagerCollectFeePaymentMode,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-constants/manager-finance-collect-fee.constants.js';
import {
  ManagerFinanceCollectFeeConflictException,
  ManagerFinanceCollectFeeDatabaseUnavailableException,
  ManagerFinanceCollectFeeForbiddenException,
  ManagerFinanceCollectFeeTransactionFailedException,
  ManagerFinanceCollectFeeValidationException,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-exceptions/manager-finance-collect-fee.exceptions.js';

import type { DataSource } from 'typeorm';
import type { ManagerCollectFeeActorContext } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-types/manager-finance-collect-fee.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function assertCollectFeeUuid(val: string | undefined, field: string): string {
  const trimmed = val?.trim().toLowerCase();
  if (!trimmed || !UUID_RE.test(trimmed)) {
    throw new ManagerFinanceCollectFeeValidationException(`Valid ${field} UUID is required`);
  }
  return trimmed;
}

export function assertCollectFeeDb(dataSource: DataSource | undefined): DataSource {
  if (!dataSource || !dataSource.isInitialized) {
    throw new ManagerFinanceCollectFeeDatabaseUnavailableException();
  }
  return dataSource;
}

export function resolveScopedCollectFeeBranch(
  requestedBranchId: string | undefined,
  actor: ManagerCollectFeeActorContext,
): string | undefined {
  const validRequested = requestedBranchId?.trim() ? assertCollectFeeUuid(requestedBranchId, 'branchId') : undefined;
  const validActorBranch = actor.actorBranchId?.trim()
    ? assertCollectFeeUuid(actor.actorBranchId, 'actorBranchId')
    : undefined;
  if (validActorBranch && validRequested && validActorBranch !== validRequested) {
    throw new ManagerFinanceCollectFeeForbiddenException('Cross-branch access denied');
  }
  return validActorBranch ?? validRequested;
}

export function sanitizeCollectFeeText(raw: string | undefined, maxLen: number): string | undefined {
  if (!raw) return undefined;
  const clean = raw
    .replaceAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replaceAll(/<[^>]*>/g, '')
    .trim()
    .slice(0, maxLen);
  return clean.length > 0 ? clean : undefined;
}

export function normalizeCollectFeeMode(raw: string | undefined): ManagerCollectFeePaymentMode {
  const key = raw?.trim().toUpperCase() ?? '';
  const mapped = MANAGER_COLLECT_FEE_MODE_ALIASES[key];
  if (!mapped) {
    throw new ManagerFinanceCollectFeeValidationException(`Unsupported payment mode: ${raw ?? ''}`);
  }
  return mapped;
}

export function resolveCollectFeeRequestId(actor: ManagerCollectFeeActorContext): string {
  return actor.requestId?.trim() || randomUUID();
}

function extractPgErrorCode(err: unknown): string | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const rec = err as { code?: unknown; driverError?: { code?: unknown } };
  if (typeof rec.code === 'string') return rec.code;
  if (rec.driverError && typeof rec.driverError.code === 'string') return rec.driverError.code;
  return undefined;
}

export async function runCollectFeeOp<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof HttpException) throw err;
    const pgCode = extractPgErrorCode(err);
    if (pgCode === '23505') {
      throw new ManagerFinanceCollectFeeConflictException('Duplicate payment or receipt record');
    }
    if (pgCode === '22P02') {
      throw new ManagerFinanceCollectFeeValidationException('Invalid identifier or value');
    }
    throw new ManagerFinanceCollectFeeTransactionFailedException();
  }
}
