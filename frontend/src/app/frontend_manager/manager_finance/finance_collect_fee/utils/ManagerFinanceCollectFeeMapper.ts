// RESPONSIBILITY: Pure mapping, error typing, and phone normalization helpers for manager fee collection.

import { StatusCodes } from 'http-status-codes';

import type { ManagerFinanceCollectFeeStudent } from '@/app/frontend_manager/manager_finance/finance_collect_fee/types/ManagerFinanceCollectFeeTypes';

const LOCAL_PHONE_LEN = 10;
const LEADING_ZERO_LEN = 11;

export class CollectFeeRequestError extends Error {
  constructor(readonly statusCode: number, readonly errorCode: string, readonly serverMessage?: string) {
    super(serverMessage || errorCode);
    this.name = 'CollectFeeRequestError';
  }
}

const COLLECT_FEE_ERROR_MAP: Readonly<Record<string, string>> = {
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  'MANAGER.COLLECT_FEE.FORBIDDEN': 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  'MANAGER.COLLECT_FEE.NOT_FOUND': 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  'MANAGER.COLLECT_FEE.CONFLICT': 'CONFLICT',
  'IDEMPOTENCY.KEY_CONFLICT': 'CONFLICT',
  'IDEMPOTENCY.REQUEST_IN_PROGRESS': 'CONFLICT',
  RATE_LIMITED: 'RATE_LIMITED',
  SERVER_ERROR: 'SERVER_ERROR',
  'MANAGER.COLLECT_FEE.DATABASE_UNAVAILABLE': 'SERVER_ERROR',
  'MANAGER.COLLECT_FEE.TRANSACTION_FAILED': 'SERVER_ERROR',
  INVALID_RESPONSE_SCHEMA: 'INVALID_RESPONSE_SCHEMA',
  LOAD_FAILED: 'LOAD_FAILED',
  SUBMIT_FAILED: 'SUBMIT_FAILED',
};

export const KNOWN_COLLECT_FEE_ERROR_CODES = new Set(Object.keys(COLLECT_FEE_ERROR_MAP));

export function resolveCollectFeeErrorKey(err: unknown, fallback: 'LOAD_FAILED' | 'SUBMIT_FAILED'): string {
  if (!(err instanceof CollectFeeRequestError)) return fallback;
  const code = err.errorCode.toUpperCase();
  if (code in COLLECT_FEE_ERROR_MAP) return COLLECT_FEE_ERROR_MAP[code];
  if (err.statusCode === StatusCodes.UNAUTHORIZED) return 'UNAUTHORIZED';
  if (err.statusCode === StatusCodes.FORBIDDEN) return 'FORBIDDEN';
  if (err.statusCode === StatusCodes.NOT_FOUND) return 'NOT_FOUND';
  if (err.statusCode === StatusCodes.CONFLICT) return 'CONFLICT';
  if (err.statusCode === StatusCodes.TOO_MANY_REQUESTS) return 'RATE_LIMITED';
  if (err.statusCode >= StatusCodes.INTERNAL_SERVER_ERROR) return 'SERVER_ERROR';
  return fallback;
}

export function normalizeCollectFeePhone(rawPhone: string | null | undefined, defaultCountryCode?: string): string | null {
  let clean = (rawPhone || '').replace(/\D/g, '');
  if (clean.length === LEADING_ZERO_LEN && clean.startsWith('0')) clean = clean.slice(1);
  if (clean.length < LOCAL_PHONE_LEN) return null;
  const cc = (defaultCountryCode ?? '').replace(/\D/g, '');
  return clean.length === LOCAL_PHONE_LEN && cc ? `${cc}${clean}` : clean;
}

export function normalizeMemberStatus(raw: unknown): ManagerFinanceCollectFeeStudent['status'] {
  const val = String(raw ?? 'active').trim().toLowerCase();
  if (val === 'suspended') return 'suspended';
  if (val === 'expired' || val === 'overdue' || val === 'inactive') return 'expired';
  return 'active';
}

export function mapCollectFeeStudentRows(
  raw: Array<Record<string, unknown>>,
  fallbackDate: string,
): ManagerFinanceCollectFeeStudent[] {
  return raw.map((row) => ({
    id: (row.id ?? row.memberId ?? '') as string | number,
    name: String(row.name ?? row.fullName ?? row.studentName ?? ''),
    smartId: String(row.smartId ?? ''),
    phone: String(row.phone ?? ''),
    status: normalizeMemberStatus(row.status),
    dueAmount: Number(row.dueFeeMinor ?? row.dueAmountMinor ?? row.dueAmount ?? 0),
    plan: String(row.plan ?? row.planName ?? 'Regular Seat Plan'),
    shift: String(row.shift ?? row.shiftName ?? 'General'),
    seat: String(row.seat ?? row.seatNumber ?? 'N/A'),
    validUpto: String(row.validUpto ?? row.expiryDate ?? fallbackDate),
  }));
}
