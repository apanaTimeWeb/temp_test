// RESPONSIBILITY: Pure validation, branch-scope, badge allowlist, formula-safe CSV, and error helpers.
// FLOW: ManagerFinanceTrustScoresService -> manager-finance-trust-scores-guard.helper.ts

import { randomUUID } from 'node:crypto';

import { HttpException } from '@nestjs/common';

import {
  MANAGER_TRUST_BADGES,
  type ManagerTrustBadgeValue,
} from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-constants/manager-finance-trust-scores.constants.js';
import {
  ManagerFinanceTrustScoresDatabaseUnavailableException,
  ManagerFinanceTrustScoresForbiddenException,
  ManagerFinanceTrustScoresTransactionFailedException,
  ManagerFinanceTrustScoresValidationException,
} from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-exceptions/manager-finance-trust-scores.exceptions.js';

import type { DataSource } from 'typeorm';
import type { ManagerTrustScoreActorContext } from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-types/manager-finance-trust-scores.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FORMULA_PREFIX_RE = /^[\u0000-\u0020\uFEFF]*[=+\-@\t\r]/;
const BADGE_SET = new Set<string>(MANAGER_TRUST_BADGES);

export function assertTrustUuid(val: string | undefined, field: string): string {
  const trimmed = val?.trim().toLowerCase();
  if (!trimmed || !UUID_RE.test(trimmed)) {
    throw new ManagerFinanceTrustScoresValidationException(`Valid ${field} UUID is required`);
  }
  return trimmed;
}

export function assertTrustDb(dataSource: DataSource | undefined): DataSource {
  if (!dataSource || !dataSource.isInitialized) {
    throw new ManagerFinanceTrustScoresDatabaseUnavailableException();
  }
  return dataSource;
}

export function resolveScopedTrustBranch(
  requestedBranchId: string | undefined,
  actor: ManagerTrustScoreActorContext,
): string | undefined {
  const validRequested = requestedBranchId?.trim() ? assertTrustUuid(requestedBranchId, 'branchId') : undefined;
  const validActorBranch = actor.actorBranchId?.trim()
    ? assertTrustUuid(actor.actorBranchId, 'actorBranchId')
    : undefined;
  if (validActorBranch && validRequested && validActorBranch !== validRequested) {
    throw new ManagerFinanceTrustScoresForbiddenException('Cross-branch access denied');
  }
  return validActorBranch ?? validRequested;
}

export function normalizeTrustBadgeFilter(raw: string | undefined): ManagerTrustBadgeValue | undefined {
  const clean = raw?.trim().toUpperCase();
  if (!clean || clean === 'ALL') return undefined;
  if (!BADGE_SET.has(clean)) {
    throw new ManagerFinanceTrustScoresValidationException(`Invalid trust badge: ${clean}`);
  }
  return clean as ManagerTrustBadgeValue;
}

export function sanitizeTrustText(raw: string | undefined, maxLen: number): string | undefined {
  if (!raw) return undefined;
  const clean = raw
    .replaceAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replaceAll(/<[^>]*>/g, '')
    .trim()
    .slice(0, maxLen);
  return clean.length > 0 ? clean : undefined;
}

export function escapeTrustCsvCell(value: unknown): string {
  const raw = String(value ?? '');
  const safe = FORMULA_PREFIX_RE.test(raw) ? `'${raw}` : raw;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function resolveTrustRequestId(actor: ManagerTrustScoreActorContext): string {
  return actor.requestId?.trim() || randomUUID();
}

export async function runTrustOp<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof HttpException) throw err;
    const pgCode = (err as { code?: unknown; driverError?: { code?: unknown } } | null)?.code
      ?? (err as { driverError?: { code?: unknown } } | null)?.driverError?.code;
    if (pgCode === '22P02') {
      throw new ManagerFinanceTrustScoresValidationException('Invalid input format');
    }
    throw new ManagerFinanceTrustScoresTransactionFailedException();
  }
}
