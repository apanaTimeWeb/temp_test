// RESPONSIBILITY: Pure mapping, error typing, and phone normalization helpers for manager fee collection.

import type { ManagerFinanceCollectFeeStudent } from '@/app/frontend_manager/manager_finance/finance_collect_fee/types/ManagerFinanceCollectFeeTypes';

const DEFAULT_COUNTRY_CODE = '91';
const LOCAL_PHONE_LEN = 10;
const LEADING_ZERO_LEN = 11;

export class CollectFeeRequestError extends Error {
  constructor(readonly statusCode: number, readonly errorCode: string) {
    super(errorCode);
    this.name = 'CollectFeeRequestError';
  }
}

export const KNOWN_COLLECT_FEE_ERROR_CODES = new Set([
  'UNAUTHORIZED', 'FORBIDDEN', 'NOT_FOUND', 'CONFLICT', 'RATE_LIMITED',
  'SERVER_ERROR', 'INVALID_RESPONSE_SCHEMA', 'LOAD_FAILED', 'SUBMIT_FAILED',
]);

export function normalizeCollectFeePhone(rawPhone: string | null | undefined): string | null {
  let clean = (rawPhone || '').replace(/\D/g, '');
  if (clean.length === LEADING_ZERO_LEN && clean.startsWith('0')) clean = clean.slice(1);
  if (clean.length < LOCAL_PHONE_LEN) return null;
  return clean.length === LOCAL_PHONE_LEN ? `${DEFAULT_COUNTRY_CODE}${clean}` : clean;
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
