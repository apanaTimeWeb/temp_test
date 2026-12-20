// RESPONSIBILITY: Pure validation, branch-scope, card-number bounding, sanitize, and PG error helpers.
// FLOW: service | repository -> manager-members-id-card-generator-guard.helper.ts

import { randomBytes, randomUUID } from 'node:crypto';

import { HttpException } from '@nestjs/common';

import { MANAGER_ID_CARD_LIMITS } from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-constants/manager-members-id-card-generator.constants.js';
import {
  ManagerMembersIdCardConflictException,
  ManagerMembersIdCardDatabaseUnavailableException,
  ManagerMembersIdCardForbiddenException,
  ManagerMembersIdCardTransactionFailedException,
  ManagerMembersIdCardValidationException,
} from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-exceptions/manager-members-id-card-generator.exceptions.js';

import type { DataSource } from 'typeorm';
import type { ManagerIdCardActorContext } from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-types/manager-members-id-card-generator.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function assertCardUuid(val: string | undefined, field: string): string {
  const trimmed = val?.trim().toLowerCase();
  if (!trimmed || !UUID_RE.test(trimmed)) {
    throw new ManagerMembersIdCardValidationException(`Valid ${field} UUID is required`);
  }
  return trimmed;
}

export function assertCardDb(dataSource: DataSource | undefined): DataSource {
  if (!dataSource || !dataSource.isInitialized) {
    throw new ManagerMembersIdCardDatabaseUnavailableException();
  }
  return dataSource;
}

export function resolveScopedCardBranch(
  requestedBranchId: string | undefined,
  actor: ManagerIdCardActorContext,
): string | undefined {
  const validReq = requestedBranchId?.trim() ? assertCardUuid(requestedBranchId, 'branchId') : undefined;
  const validActor = actor.actorBranchId?.trim() ? assertCardUuid(actor.actorBranchId, 'actorBranchId') : undefined;
  if (validActor && validReq && validActor !== validReq) {
    throw new ManagerMembersIdCardForbiddenException('Cross-branch access denied');
  }
  return validActor ?? validReq;
}

export function sanitizeCardText(raw: string | undefined, maxLen: number): string | undefined {
  if (!raw) return undefined;
  const clean = raw.replaceAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').replaceAll(/<[^>]*>/g, '').trim().slice(0, maxLen);
  return clean.length > 0 ? clean : undefined;
}

export function buildBoundedCardNumber(memberCode: string | null, memberId: string): string {
  const suffix = randomBytes(3).toString('hex').toUpperCase();
  const baseCode = (memberCode?.trim() || memberId.slice(0, 8)).replaceAll(/[^A-Za-z0-9_-]/g, '').toUpperCase();
  const maxCodeLen = Math.max(1, MANAGER_ID_CARD_LIMITS.CARD_NUMBER_MAX - 5 - 1 - suffix.length);
  return `CARD-${baseCode.slice(0, maxCodeLen)}-${suffix}`;
}

export function resolveCardRequestId(actor: ManagerIdCardActorContext): string {
  return actor.requestId?.trim() || randomUUID();
}

export async function runCardOp<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof HttpException) throw err;
    const code = (err as { code?: string; driverError?: { code?: string } })?.code
      ?? (err as { driverError?: { code?: string } })?.driverError?.code;
    if (code === '23505') throw new ManagerMembersIdCardConflictException('Duplicate ID card number');
    if (code === '22P02') throw new ManagerMembersIdCardValidationException('Invalid identifier or enum value');
    throw new ManagerMembersIdCardTransactionFailedException();
  }
}
