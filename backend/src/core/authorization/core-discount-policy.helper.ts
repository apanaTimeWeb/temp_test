// RESPONSIBILITY: Configurable role-based & branch-overridable max manual discount % policy helper (U07-B01, U08-B01).
// FLOW: Admission / Collect-Fee services -> core-discount-policy.helper.ts -> ForbiddenException on policy breach

import { ForbiddenException, HttpStatus } from '@nestjs/common';

const DEFAULT_ROLE_MAX_DISCOUNT_PCT: Readonly<Record<string, number>> = Object.freeze({
  OWNER: 100,
  SUPERADMIN: 100,
  SUPER_ADMIN: 100,
  ADMIN: 100,
  MANAGER: 20,
  BRANCH_MANAGER: 20,
  STAFF: 5,
  RECEPTIONIST: 5,
});

function parseEnvPct(envKey: string, fallback: number): number {
  const raw = process.env[envKey];
  if (raw === undefined || raw.trim() === '') return fallback;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100) return fallback;
  return parsed;
}

export function resolveMaxManualDiscountPercent(
  actorRole: string | undefined,
  branchOverridePct?: number | null,
): number {
  const roleKey = String(actorRole ?? 'STAFF').trim().toUpperCase();
  const baseDefault = DEFAULT_ROLE_MAX_DISCOUNT_PCT[roleKey] ?? 0;
  const envPct =
    roleKey === 'MANAGER' || roleKey === 'BRANCH_MANAGER'
      ? parseEnvPct('DISCOUNT_MAX_PCT_MANAGER', baseDefault)
      : roleKey === 'STAFF' || roleKey === 'RECEPTIONIST'
        ? parseEnvPct('DISCOUNT_MAX_PCT_STAFF', baseDefault)
        : roleKey === 'ADMIN' || roleKey === 'OWNER' || roleKey === 'SUPERADMIN' || roleKey === 'SUPER_ADMIN'
          ? parseEnvPct('DISCOUNT_MAX_PCT_ADMIN', baseDefault)
          : 0;
  if (typeof branchOverridePct === 'number' && Number.isFinite(branchOverridePct) && branchOverridePct >= 0 && branchOverridePct <= 100) {
    return roleKey === 'ADMIN' || roleKey === 'OWNER' || roleKey === 'SUPERADMIN' || roleKey === 'SUPER_ADMIN'
      ? Math.max(envPct, branchOverridePct)
      : Math.min(envPct, branchOverridePct);
  }
  return envPct;
}

export function assertManualDiscountWithinPolicy(input: {
  readonly baseAmountMinor: bigint;
  readonly manualDiscountMinor: bigint;
  readonly actorRole: string | undefined;
  readonly branchOverridePct?: number | null;
}): { readonly maxAllowedPct: number; readonly appliedPct: number } {
  if (input.manualDiscountMinor <= 0n) {
    return { maxAllowedPct: resolveMaxManualDiscountPercent(input.actorRole, input.branchOverridePct), appliedPct: 0 };
  }
  const maxAllowedPct = resolveMaxManualDiscountPercent(input.actorRole, input.branchOverridePct);
  if (input.baseAmountMinor <= 0n) {
    throw new ForbiddenException({
      success: false,
      message: 'Manual discount is not permitted when base amount is zero.',
      data: null,
      error: 'DISCOUNT.POLICY.EXCEEDED',
      errorCode: 'DISCOUNT.POLICY.EXCEEDED',
      statusCode: HttpStatus.FORBIDDEN,
    });
  }
  const maxAllowedMinor = (input.baseAmountMinor * BigInt(Math.round(maxAllowedPct * 100))) / 10000n;
  const appliedPct = Number((input.manualDiscountMinor * 10000n) / input.baseAmountMinor) / 100;
  if (input.manualDiscountMinor > maxAllowedMinor) {
    throw new ForbiddenException({
      success: false,
      message: `Manual discount (${appliedPct}%) exceeds your role limit (${maxAllowedPct}%).`,
      data: null,
      error: 'DISCOUNT.POLICY.EXCEEDED',
      errorCode: 'DISCOUNT.POLICY.EXCEEDED',
      statusCode: HttpStatus.FORBIDDEN,
    });
  }
  return { maxAllowedPct, appliedPct };
}
