// RESPONSIBILITY: Pure validation, branch-scope, enum/date normalization, sanitization, and error helpers.
// FLOW: ManagerMembersAlumniService -> manager-members-alumni-guard.helper.ts

import { randomUUID } from 'node:crypto';

import { HttpException } from '@nestjs/common';

import type {
  ManagerAlumniDepositStatusValue,
  ManagerAlumniStatusValue,
} from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-constants/manager-members-alumni.constants.js';
import {
  ManagerMembersAlumniConflictException,
  ManagerMembersAlumniDatabaseUnavailableException,
  ManagerMembersAlumniForbiddenException,
  ManagerMembersAlumniTransactionFailedException,
  ManagerMembersAlumniValidationException,
} from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-exceptions/manager-members-alumni.exceptions.js';

import type { DataSource } from 'typeorm';
import type { ManagerAlumniActorContext } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-types/manager-members-alumni.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function assertAlumniUuid(val: string | undefined, field: string): string {
  const trimmed = val?.trim().toLowerCase();
  if (!trimmed || !UUID_RE.test(trimmed)) {
    throw new ManagerMembersAlumniValidationException(`Valid ${field} UUID is required`);
  }
  return trimmed;
}

export function assertAlumniDb(dataSource: DataSource | undefined): DataSource {
  if (!dataSource || !dataSource.isInitialized) {
    throw new ManagerMembersAlumniDatabaseUnavailableException();
  }
  return dataSource;
}

export function resolveScopedAlumniBranch(
  requestedBranchId: string | undefined,
  actor: ManagerAlumniActorContext,
): string | undefined {
  const validRequested = requestedBranchId?.trim() ? assertAlumniUuid(requestedBranchId, 'branchId') : undefined;
  const validActorBranch = actor.actorBranchId?.trim()
    ? assertAlumniUuid(actor.actorBranchId, 'actorBranchId')
    : undefined;
  if (validActorBranch && validRequested && validActorBranch !== validRequested) {
    throw new ManagerMembersAlumniForbiddenException('Cross-branch access denied');
  }
  return validActorBranch ?? validRequested;
}

export function normalizeAlumniCurrentStatus(raw: string): ManagerAlumniStatusValue {
  const key = raw.trim().toUpperCase().replaceAll(/\s+/g, '_');
  if (key === 'CLEARED_EXAM') return 'CLEARED_EXAM';
  if (key === 'EMPLOYED') return 'EMPLOYED';
  if (key === 'HIGHER_STUDIES') return 'HIGHER_STUDIES';
  return 'OTHER';
}

export function normalizeAlumniDepositStatus(raw?: string): ManagerAlumniDepositStatusValue {
  const key = (raw ?? '').trim().toUpperCase().replaceAll(/\s+/g, '_');
  if (key === 'REFUNDED') return 'REFUNDED';
  if (key === 'SETTLED') return 'SETTLED';
  if (key === 'HELD') return 'HELD';
  return 'NONE';
}

export function assertValidAlumniDate(raw: string, field: string): string {
  const iso = raw.trim().slice(0, 10);
  if (!ISO_DATE_RE.test(iso)) {
    throw new ManagerMembersAlumniValidationException(`Invalid ${field} date format`);
  }
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) {
    throw new ManagerMembersAlumniValidationException(`Invalid calendar date for ${field}`);
  }
  return iso;
}

export function sanitizeAlumniText(raw: string | undefined, maxLen: number): string | undefined {
  if (!raw) return undefined;
  const clean = raw
    .replaceAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replaceAll(/<[^>]*>/g, '')
    .trim()
    .slice(0, maxLen);
  return clean.length > 0 ? clean : undefined;
}

export function resolveAlumniRequestId(actor: ManagerAlumniActorContext): string {
  return actor.requestId?.trim() || randomUUID();
}

function extractPgErrorCode(err: unknown): string | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const rec = err as { code?: unknown; driverError?: { code?: unknown } };
  if (typeof rec.code === 'string') return rec.code;
  if (rec.driverError && typeof rec.driverError.code === 'string') return rec.driverError.code;
  return undefined;
}

export async function runAlumniOp<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof HttpException) throw err;
    const pgCode = extractPgErrorCode(err);
    if (pgCode === '23505') {
      throw new ManagerMembersAlumniConflictException('Duplicate alumni record');
    }
    if (pgCode === '22P02') {
      throw new ManagerMembersAlumniValidationException('Invalid identifier or value');
    }
    throw new ManagerMembersAlumniTransactionFailedException();
  }
}
