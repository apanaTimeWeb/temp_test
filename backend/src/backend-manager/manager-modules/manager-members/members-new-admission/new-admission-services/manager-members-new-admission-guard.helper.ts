// RESPONSIBILITY: Pure validation, branch-scope, BigInt coupon math, date guards, and PG error wrapper.
// FLOW: service | repository -> manager-members-new-admission-guard.helper.ts

import { randomUUID } from 'node:crypto';

import { HttpException } from '@nestjs/common';

import {
  MANAGER_NEW_ADMISSION_PAYMENT_MODES,
  type ManagerNewAdmissionPaymentMode,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-constants/manager-members-new-admission.constants.js';
import {
  ManagerNewAdmissionConflictException,
  ManagerNewAdmissionDatabaseUnavailableException,
  ManagerNewAdmissionForbiddenException,
  ManagerNewAdmissionTransactionFailedException,
  ManagerNewAdmissionValidationException,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-exceptions/manager-members-new-admission.exceptions.js';

import type { DataSource } from 'typeorm';
import type { ManagerAdmissionActorContext } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-types/manager-members-new-admission.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MODE_SET = new Set<string>(MANAGER_NEW_ADMISSION_PAYMENT_MODES);

export function assertAdmUuid(val: string | undefined, field: string): string {
  const trimmed = val?.trim().toLowerCase();
  if (!trimmed || !UUID_RE.test(trimmed)) throw new ManagerNewAdmissionValidationException(`Valid ${field} UUID is required`);
  return trimmed;
}
export function assertAdmDb(dataSource: DataSource | undefined): DataSource {
  if (!dataSource || !dataSource.isInitialized) throw new ManagerNewAdmissionDatabaseUnavailableException();
  return dataSource;
}
export function resolveScopedAdmBranch(requestedBranchId: string | undefined, actor: ManagerAdmissionActorContext): string | undefined {
  const validReq = requestedBranchId?.trim() ? assertAdmUuid(requestedBranchId, 'branchId') : undefined;
  const validActor = actor.actorBranchId?.trim() ? assertAdmUuid(actor.actorBranchId, 'actorBranchId') : undefined;
  if (validActor && validReq && validActor !== validReq) throw new ManagerNewAdmissionForbiddenException('Cross-branch access denied');
  return validActor ?? validReq;
}
export function normalizeAdmPaymentMode(raw: string | undefined): ManagerNewAdmissionPaymentMode {
  const clean = raw?.trim().toUpperCase();
  if (!clean || !MODE_SET.has(clean)) throw new ManagerNewAdmissionValidationException(`Invalid payment mode: ${clean ?? ''}`);
  return clean as ManagerNewAdmissionPaymentMode;
}

export function assertValidAdmDate(raw: string | undefined, field: string): string | undefined {
  if (!raw?.trim()) return undefined;
  const iso = raw.trim().slice(0, 10);
  if (!ISO_DATE_RE.test(iso)) throw new ManagerNewAdmissionValidationException(`Invalid ${field} date format`);
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) {
    throw new ManagerNewAdmissionValidationException(`Invalid calendar date for ${field}`);
  }
  return iso;
}

export function addUtcDaysIso(baseDateIso: string, durationDays: number): string {
  const [y, m, d] = baseDateIso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + Math.max(1, durationDays));
  return dt.toISOString().slice(0, 10);
}

function getAdmCurrencyMinorFactor(currency = 'INR'): bigint {
  const code = /^[A-Z]{3}$/.test(currency.toUpperCase()) ? currency.toUpperCase() : 'INR';
  try {
    const digits = new Intl.NumberFormat('en-US', { style: 'currency', currency: code }).resolvedOptions().maximumFractionDigits ?? 2;
    return 10n ** BigInt(digits);
  } catch {
    return 100n;
  }
}

export function computeCouponDiscountMinorBigInt(
  discountType: 'FLAT' | 'PERCENT',
  discountValue: number,
  amountMinor: number,
  currency = 'INR',
): number {
  const valBig = BigInt(Math.max(0, Math.trunc(discountValue)));
  const amtBig = BigInt(Math.max(0, Math.trunc(amountMinor)));
  const raw = discountType === 'FLAT' ? valBig * getAdmCurrencyMinorFactor(currency) : (amtBig * valBig + 50n) / 100n;
  const capped = amtBig > 0n && raw > amtBig ? amtBig : raw;
  const maxSafe = BigInt(Number.MAX_SAFE_INTEGER);
  return capped > maxSafe ? Number.MAX_SAFE_INTEGER : Number(capped);
}

export function sanitizeAdmText(raw: string | undefined, maxLen: number): string | undefined {
  if (!raw) return undefined;
  const clean = raw.replaceAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').replaceAll(/<[^>]*>/g, '').trim().slice(0, maxLen);
  return clean.length > 0 ? clean : undefined;
}

export function resolveAdmRequestId(actor: ManagerAdmissionActorContext): string { return actor.requestId?.trim() || randomUUID(); }

export async function runAdmOp<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof HttpException) throw err;
    const code = (err as { code?: string; driverError?: { code?: string } })?.code
      ?? (err as { driverError?: { code?: string } })?.driverError?.code;
    if (code === '23505') throw new ManagerNewAdmissionConflictException('Duplicate admission record');
    if (code === '22P02') throw new ManagerNewAdmissionValidationException('Invalid identifier or enum value');
    throw new ManagerNewAdmissionTransactionFailedException();
  }
}
