import type { ManagerNewAdmissionOptionsDomain } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-domain/manager-members-new-admission.domain.js';
import { parseSafeAdmissionMinor } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-mappers/manager-members-new-admission.mapper.js';

export interface RawPlanRow {
  id: string; name: string; priceMinor: string; durationDays: number; durationLabel: string;
  shiftRatesMinor?: Record<string, unknown> | null;
  applicableShiftIds?: unknown;
  shiftSelectionMode?: string | null;
  comparePriceMinor?: string | null;
}

export interface RawShiftRow {
  id: string; name: string; startTime: string; endTime: string; capacity: number; monthlyPriceMinor: string;
}

/** Shapes raw SQL option rows into strict domain options payload (keeps base repo <= 200L). */
export function buildAdmissionOptionsPayload(params: {
  plansRaw: RawPlanRow[];
  shiftsRaw: RawShiftRow[];
  availableSeats: ManagerNewAdmissionOptionsDomain['availableSeats'];
  availableLockers: ManagerNewAdmissionOptionsDomain['availableLockers'];
  referrers: ManagerNewAdmissionOptionsDomain['referrers'];
  policyRaw: Array<{ monthlyRentMinor: string; securityDepositMinor: string }>;
  rawCfg: Record<string, unknown> | null;
}): ManagerNewAdmissionOptionsDomain {
  const { plansRaw, shiftsRaw, availableSeats, availableLockers, referrers, policyRaw, rawCfg } = params;
  const rawTiers = Array.isArray(rawCfg?.durationTiers) ? rawCfg.durationTiers : [];
  return {
    plans: plansRaw.map((p) => {
      const sanitizedRates: Record<string, number> = {};
      if (p.shiftRatesMinor && typeof p.shiftRatesMinor === 'object') {
        for (const [k, v] of Object.entries(p.shiftRatesMinor)) {
          const n = Number(v);
          if (Number.isSafeInteger(n) && n >= 0) sanitizedRates[k] = n;
        }
      }
      const rawMode = typeof p.shiftSelectionMode === 'string' ? p.shiftSelectionMode.toUpperCase() : 'ALL_SHIFTS';
      const shiftSelectionMode = rawMode === 'ANY_ONE' || rawMode === 'ALL_COMBO' || rawMode === 'ANY_SUBSET' ? rawMode : 'ALL_SHIFTS';
      const applicableShiftIds = Array.isArray(p.applicableShiftIds)
        ? p.applicableShiftIds.map((id) => String(id).trim()).filter(Boolean)
        : [];
      const comparePriceMinor = p.comparePriceMinor !== undefined && p.comparePriceMinor !== null && /^\d+$/.test(String(p.comparePriceMinor))
        ? parseSafeAdmissionMinor(String(p.comparePriceMinor))
        : null;
      return {
        id: p.id, name: p.name, priceMinor: parseSafeAdmissionMinor(p.priceMinor),
        comparePriceMinor,
        durationDays: p.durationDays, durationLabel: p.durationLabel,
        shiftRatesMinor: Object.keys(sanitizedRates).length > 0 ? sanitizedRates : null,
        applicableShiftIds,
        shiftSelectionMode,
      };
    }),
    shifts: shiftsRaw.map((s) => ({ ...s, monthlyPriceMinor: parseSafeAdmissionMinor(s.monthlyPriceMinor) })),
    availableSeats, availableLockers, referrers,
    lockerPolicy: policyRaw[0]
      ? { monthlyRentMinor: parseSafeAdmissionMinor(policyRaw[0].monthlyRentMinor), securityDepositMinor: parseSafeAdmissionMinor(policyRaw[0].securityDepositMinor) }
      : null,
    pricingRules: rawCfg ? {
      multiShiftDiscountPercent: Math.min(100, Math.max(0, Number(rawCfg.multiShiftDiscountPercent) || 0)),
      durationTiers: rawTiers.filter((t): t is Record<string, unknown> => Boolean(t && typeof t === 'object')).map((t) => ({
        id: String(t.id ?? ''), name: String(t.name ?? ''), months: Math.max(1, Math.round(Number(t.months) || 1)),
        discountPercent: Math.min(100, Math.max(0, Number(t.discountPercent) || 0)),
      })),
      reservedSeatMonthlyFee: Math.max(0, Number(rawCfg.reservedSeatMonthlyFee) || 0),
      defaultRegistrationFee: Math.max(0, Number(rawCfg.defaultRegistrationFee) || 0),
      defaultSecurityDeposit: Math.max(0, Number(rawCfg.defaultSecurityDeposit) || 0),
      lockerMonthlyFee: Math.max(0, Number(rawCfg.lockerMonthlyFee) || 0),
    } : null,
  };
}
