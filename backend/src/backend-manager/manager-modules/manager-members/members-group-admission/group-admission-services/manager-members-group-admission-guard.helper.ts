// RESPONSIBILITY: Pure validation, branch-scope, BigInt split, UTC date math, and PG error mapper.
// FLOW: service | repository -> manager-members-group-admission-guard.helper.ts

import { randomUUID } from 'node:crypto';

import { HttpException } from '@nestjs/common';

import {
  MANAGER_GROUP_ADMISSION_PAYMENT_MODES,
  type ManagerGroupPaymentMode,
} from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-constants/manager-members-group-admission.constants.js';
import {
  ManagerGroupAdmissionConflictException,
  ManagerGroupAdmissionDatabaseUnavailableException,
  ManagerGroupAdmissionForbiddenException,
  ManagerGroupAdmissionTransactionFailedException,
  ManagerGroupAdmissionValidationException,
} from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-exceptions/manager-members-group-admission.exceptions.js';

import type { DataSource } from 'typeorm';
import type { ManagerGroupActorContext } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-types/manager-members-group-admission.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const PAYMENT_MODE_SET = new Set<string>(MANAGER_GROUP_ADMISSION_PAYMENT_MODES);

export function assertValidGrpDate(raw: string | undefined, field: string): string | undefined {
  if (!raw?.trim()) return undefined;
  const iso = raw.trim().slice(0, 10);
  if (!ISO_DATE_RE.test(iso)) {
    throw new ManagerGroupAdmissionValidationException(`Invalid ${field} date format`);
  }
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) {
    throw new ManagerGroupAdmissionValidationException(`Invalid calendar date for ${field}`);
  }
  return iso;
}

export function assertGrpUuid(val: string | undefined, field: string): string {
  const trimmed = val?.trim().toLowerCase();
  if (!trimmed || !UUID_RE.test(trimmed)) {
    throw new ManagerGroupAdmissionValidationException(`Valid ${field} UUID is required`);
  }
  return trimmed;
}

export function assertGrpDb(dataSource: DataSource | undefined): DataSource {
  if (!dataSource || !dataSource.isInitialized) {
    throw new ManagerGroupAdmissionDatabaseUnavailableException();
  }
  return dataSource;
}

export function resolveScopedGrpBranch(
  requestedBranchId: string | undefined,
  actor: ManagerGroupActorContext,
): string | undefined {
  const validReq = requestedBranchId?.trim() ? assertGrpUuid(requestedBranchId, 'branchId') : undefined;
  const validActor = actor.actorBranchId?.trim() ? assertGrpUuid(actor.actorBranchId, 'actorBranchId') : undefined;
  if (validActor && validReq && validActor !== validReq) {
    throw new ManagerGroupAdmissionForbiddenException('Cross-branch access denied');
  }
  return validActor ?? validReq;
}

export function normalizeGrpPaymentMode(raw: string | undefined): ManagerGroupPaymentMode {
  const clean = raw?.trim().toUpperCase();
  if (!clean || !PAYMENT_MODE_SET.has(clean)) {
    throw new ManagerGroupAdmissionValidationException(`Invalid payment mode: ${clean ?? ''}`);
  }
  return clean as ManagerGroupPaymentMode;
}

export function sanitizeGrpText(raw: string | undefined, maxLen: number): string | undefined {
  if (!raw) return undefined;
  const clean = raw.replaceAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').replaceAll(/<[^>]*>/g, '').trim().slice(0, maxLen);
  return clean.length > 0 ? clean : undefined;
}

export function addUtcDaysIso(baseDateIso: string, durationDays: number): string {
  const [y, m, d] = baseDateIso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + Math.max(1, durationDays));
  return dt.toISOString().slice(0, 10);
}

export function splitAmountMinorBigInt(totalMinor: number | bigint, count: number): bigint[] {
  const total = typeof totalMinor === 'bigint' ? totalMinor : BigInt(totalMinor);
  const n = BigInt(count);
  const share = total / n;
  const remainder = total % n;
  return Array.from({ length: count }, (_, idx) => (idx === 0 ? share + remainder : share));
}

export function resolveGrpRequestId(actor: ManagerGroupActorContext): string {
  return actor.requestId?.trim() || randomUUID();
}

export async function runGrpOp<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof HttpException) throw err;
    const code = (err as { code?: string; driverError?: { code?: string } })?.code
      ?? (err as { driverError?: { code?: string } })?.driverError?.code;
    if (code === '23505') throw new ManagerGroupAdmissionConflictException('Duplicate group admission record');
    if (code === '22P02') throw new ManagerGroupAdmissionValidationException('Invalid identifier or enum value');
    throw new ManagerGroupAdmissionTransactionFailedException();
  }
}
