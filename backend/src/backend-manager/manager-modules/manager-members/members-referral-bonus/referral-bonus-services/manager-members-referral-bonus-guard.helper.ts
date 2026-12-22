// RESPONSIBILITY: Pure validation, branch-scope, formula-safe CSV, sanitize, and PG error helpers.
// FLOW: service | repository -> manager-members-referral-bonus-guard.helper.ts

import { randomUUID } from 'node:crypto';

import { HttpException } from '@nestjs/common';

import {
  ManagerMembersReferralBonusConflictException,
  ManagerMembersReferralBonusDatabaseUnavailableException,
  ManagerMembersReferralBonusForbiddenException,
  ManagerMembersReferralBonusTransactionFailedException,
  ManagerMembersReferralBonusValidationException,
} from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-exceptions/manager-members-referral-bonus.exceptions.js';

import type { DataSource } from 'typeorm';
import type { ManagerReferralActorContext } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-types/manager-members-referral-bonus.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function assertRefUuid(val: string | undefined, field: string): string {
  const trimmed = val?.trim().toLowerCase();
  if (!trimmed || !UUID_RE.test(trimmed)) {
    throw new ManagerMembersReferralBonusValidationException(`Valid ${field} UUID is required`);
  }
  return trimmed;
}

export function assertRefDb(dataSource: DataSource | undefined): DataSource {
  if (!dataSource || !dataSource.isInitialized) {
    throw new ManagerMembersReferralBonusDatabaseUnavailableException();
  }
  return dataSource;
}

export function resolveScopedRefBranch(
  requestedBranchId: string | undefined,
  actor: ManagerReferralActorContext,
): string | undefined {
  const validReq = requestedBranchId?.trim() ? assertRefUuid(requestedBranchId, 'branchId') : undefined;
  const validActor = actor.actorBranchId?.trim() ? assertRefUuid(actor.actorBranchId, 'actorBranchId') : undefined;
  if (validActor && validReq && validActor !== validReq) {
    throw new ManagerMembersReferralBonusForbiddenException('Cross-branch access denied');
  }
  return validActor ?? validReq;
}

export function sanitizeRefText(raw: string | undefined, maxLen: number): string | undefined {
  if (!raw) return undefined;
  const clean = raw.replaceAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').replaceAll(/<[^>]*>/g, '').trim().slice(0, maxLen);
  return clean.length > 0 ? clean : undefined;
}

export function escapeRefCsvCell(raw: string): string {
  const safe = /^[\u0000-\u0020\uFEFF]*[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function resolveRefRequestId(actor: ManagerReferralActorContext): string {
  return actor.requestId?.trim() || randomUUID();
}

export async function runRefOp<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof HttpException) throw err;
    const code = (err as { code?: string; driverError?: { code?: string } })?.code
      ?? (err as { driverError?: { code?: string } })?.driverError?.code;
    if (code === '23505') throw new ManagerMembersReferralBonusConflictException('Duplicate referral record');
    if (code === '22P02') throw new ManagerMembersReferralBonusValidationException('Invalid identifier or enum value');
    throw new ManagerMembersReferralBonusTransactionFailedException();
  }
}
