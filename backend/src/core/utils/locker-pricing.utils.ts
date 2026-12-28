// RESPONSIBILITY: Single canonical locker pricing resolver unifying admin_locker_policies and admin_library_pricing_rules.
// FLOW: lockers-management | admission -> resolveCanonicalLockerPolicy -> PostgreSQL

import type { EntityManager } from 'typeorm';

export interface CanonicalLockerPolicyResult {
  readonly id: string;
  readonly branchId: string | null;
  readonly source: 'branch' | 'library' | 'pricing_rules';
  readonly monthlyRentMinor: number;
  readonly securityDepositMinor: number;
  readonly lostKeyFeeMinor: number;
  readonly lateFeePerDayMinor: number;
  readonly currency: string;
}

function toSafeMinorFromConfig(val: unknown): number {
  if (typeof val === 'number' && Number.isFinite(val) && val >= 0) return Math.round(val);
  if (typeof val === 'string' && /^\d+$/.test(val.trim())) return Number(val.trim());
  return 0;
}

/**
 * Resolves authoritative locker pricing:
 * 1) Branch-scoped row in `public.admin_locker_policies`
 * 2) Library-scoped default row in `public.admin_locker_policies`
 * 3) Fallback to `public.admin_library_pricing_rules.config` if no dedicated policy row exists.
 */
export async function resolveCanonicalLockerPolicy(
  manager: EntityManager,
  libraryId: string,
  branchId?: string | null,
): Promise<CanonicalLockerPolicyResult | null> {
  const rows = (await manager.query(
    `SELECT id, branch_id,
            monthly_rent_minor::bigint::text AS monthly_rent_minor_text,
            security_deposit_minor::bigint::text AS security_deposit_minor_text,
            lost_key_fee_minor::bigint::text AS lost_key_fee_minor_text,
            late_fee_per_day_minor::bigint::text AS late_fee_per_day_minor_text,
            currency
       FROM public.admin_locker_policies
      WHERE library_id = $1::uuid
        AND deleted_at IS NULL
        AND (branch_id = $2::uuid OR branch_id IS NULL)
      ORDER BY CASE WHEN branch_id = $2::uuid THEN 0 ELSE 1 END ASC
      LIMIT 1`,
    [libraryId, branchId ?? null],
  )) as Array<{
    id: string;
    branch_id: string | null;
    monthly_rent_minor_text: string;
    security_deposit_minor_text: string;
    lost_key_fee_minor_text: string;
    late_fee_per_day_minor_text: string;
    currency: string;
  }>;

  if (rows[0]) {
    const r = rows[0];
    return {
      id: r.id,
      branchId: r.branch_id,
      source: r.branch_id ? 'branch' : 'library',
      monthlyRentMinor: toSafeMinorFromConfig(r.monthly_rent_minor_text),
      securityDepositMinor: toSafeMinorFromConfig(r.security_deposit_minor_text),
      lostKeyFeeMinor: toSafeMinorFromConfig(r.lost_key_fee_minor_text),
      lateFeePerDayMinor: toSafeMinorFromConfig(r.late_fee_per_day_minor_text),
      currency: r.currency || 'INR',
    };
  }

  const ruleRows = (await manager.query(
    `SELECT id, config FROM public.admin_library_pricing_rules
      WHERE library_id = $1::uuid AND deleted_at IS NULL
      ORDER BY updated_at DESC NULLS LAST, id ASC
      LIMIT 1`,
    [libraryId],
  )) as Array<{ id: string; config?: Record<string, unknown> | null }>;
  const cfg = ruleRows[0]?.config;
  if (!cfg || typeof cfg !== 'object') return null;
  const lockerCfg = (cfg.locker && typeof cfg.locker === 'object' ? cfg.locker : cfg) as Record<string, unknown>;
  const toMinorFromRupees = (raw: unknown): number => {
    if (raw === null || raw === undefined) return 0;
    const n = typeof raw === 'number' ? raw : typeof raw === 'string' && raw.trim() ? Number(raw) : NaN;
    return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : 0;
  };
  const monthly = toSafeMinorFromConfig(
    lockerCfg.monthlyRentMinor ?? lockerCfg.lockerFeeMinor ?? lockerCfg.monthly_rent_minor,
  ) || toMinorFromRupees(lockerCfg.lockerMonthlyFee);
  const deposit = toSafeMinorFromConfig(
    lockerCfg.securityDepositMinor ?? lockerCfg.lockerDepositMinor ?? lockerCfg.security_deposit_minor,
  ) || toMinorFromRupees(lockerCfg.defaultSecurityDeposit);
  const lostKey = toSafeMinorFromConfig(
    lockerCfg.lostKeyFeeMinor ?? lockerCfg.lost_key_fee_minor,
  ) || toMinorFromRupees(lockerCfg.lostKeyFee);
  const late = toSafeMinorFromConfig(
    lockerCfg.lateFeePerDayMinor ?? lockerCfg.late_fee_per_day_minor,
  ) || toMinorFromRupees(lockerCfg.lateFeePerDay);
  if (monthly === 0 && deposit === 0 && lostKey === 0 && late === 0) return null;
  return {
    id: ruleRows[0].id,
    branchId: null,
    source: 'pricing_rules',
    monthlyRentMinor: monthly,
    securityDepositMinor: deposit,
    lostKeyFeeMinor: lostKey,
    lateFeePerDayMinor: late,
    currency: typeof lockerCfg.currency === 'string' && lockerCfg.currency.trim() ? lockerCfg.currency.trim() : 'INR',
  };
}
