// RESPONSIBILITY: Owner-local constants for Manual / Without Plan admission mode and duration quick presets.
// FLOW: AdmissionForm | PlanSelectorSection | PayloadBuilder | LivePricing -> ManagerMembersNewAdmissionManualMode.ts

export const MANUAL_PLAN_VALUE = '__MANUAL__';
export const MANUAL_DURATION_DEFAULT_DAYS = 30;
export const MANUAL_DURATION_QUICK_PRESETS = [
  { days: 15, label: '15d' },
  { days: 30, label: '30d (1m)' },
  { days: 60, label: '60d (2m)' },
  { days: 90, label: '90d (3m)' },
  { days: 180, label: '180d (6m)' },
  { days: 365, label: '365d (1y)' },
] as const;

export type AdmissionShiftSelectionMode = 'ALL_SHIFTS' | 'ANY_ONE' | 'ALL_COMBO' | 'ANY_SUBSET';

export function isShiftBoundAdmissionPlan(plan?: {
  applicableShiftIds?: string[];
  shiftSelectionMode?: string;
} | null): boolean {
  if (!plan) return false;
  const ids = Array.isArray(plan.applicableShiftIds) ? plan.applicableShiftIds.filter(Boolean) : [];
  const mode = String(plan.shiftSelectionMode ?? 'ALL_SHIFTS').toUpperCase();
  return ids.length > 0 && mode !== 'ALL_SHIFTS';
}

export function parseAdmissionDurationDays(raw: string | undefined, fallback = MANUAL_DURATION_DEFAULT_DAYS): number {
  if (!raw || !raw.trim()) return fallback;
  const n = Number(raw.trim());
  if (!Number.isFinite(n) || n < 1) return fallback;
  return Math.min(730, Math.max(1, Math.trunc(n)));
}
