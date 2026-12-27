import { sanitizeManagerSubscriptionsCsvCell } from '@/app/frontend_manager/manager_finance/finance_subscriptions/utils/ManagerFinanceSubscriptionsCsv';
import type { ManagerFinanceSubscriptionOptions } from '@/app/frontend_manager/manager_finance/finance_subscriptions/schemas/ManagerFinanceSubscriptionsApiSchema';

export function lookupPlanShiftRateMinor(
  shiftRatesMinor: Record<string, number> | null | undefined,
  shiftName: string,
): number | null {
  if (!shiftRatesMinor || !shiftName.trim()) return null;
  const norm = shiftName.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  for (const [k, v] of Object.entries(shiftRatesMinor)) {
    if (k.trim().toLowerCase().replace(/[^a-z0-9]/g, '') === norm && Number.isFinite(v) && v >= 0) return Math.round(v);
  }
  return null;
}

export function computeUpgradeProRataSummary(params: {
  planDurationDays?: number; planPriceMinor?: number; total: number; daysLeft: number;
  planName: string; shiftName: string; targetMonthlyRateInput: string;
  selectedTargetPlan?: ManagerFinanceSubscriptionOptions['plans'][number];
  selectedTargetShift?: ManagerFinanceSubscriptionOptions['shifts'][number];
  currentShiftOpt?: ManagerFinanceSubscriptionOptions['shifts'][number];
}) {
  const isSamePlanShiftUpgrade = Boolean(params.selectedTargetPlan && params.selectedTargetShift && params.selectedTargetPlan.name.trim().toLowerCase() === params.planName.trim().toLowerCase());
  const curDurDays = BigInt(Math.max(1, Number(params.planDurationDays) || 30));
  const tgtDurDays = BigInt(Math.max(1, Number(params.selectedTargetPlan?.durationDays) || 30));
  const cycleTotalMinor = params.planPriceMinor && params.planPriceMinor > 0 ? params.planPriceMinor : params.total;
  const remainingDays = Math.max(0, params.daysLeft);
  const remDaysBig = BigInt(remainingDays);
  const [tw, tf = '00'] = Math.max(0, Number(params.targetMonthlyRateInput) || 0).toFixed(2).split('.');
  let curBaseMinorBig = BigInt(Math.max(0, Math.round(cycleTotalMinor))), curDenomDays = curDurDays;
  let targetCycleMinorBig = params.selectedTargetPlan ? BigInt(Math.max(0, Math.round(params.selectedTargetPlan.priceMinor))) : (BigInt(tw) * 100n + BigInt(tf.padEnd(2, '0')));
  let targetEffectiveDurDays = params.selectedTargetPlan ? tgtDurDays : 30n;
  if (isSamePlanShiftUpgrade && params.selectedTargetPlan && params.selectedTargetShift) {
    const curPlanShift = params.currentShiftOpt ? lookupPlanShiftRateMinor(params.selectedTargetPlan.shiftRatesMinor, params.currentShiftOpt.name) : null;
    const tgtPlanShift = lookupPlanShiftRateMinor(params.selectedTargetPlan.shiftRatesMinor, params.selectedTargetShift.name);
    curBaseMinorBig = BigInt(Math.max(0, curPlanShift ?? (params.currentShiftOpt?.monthlyPriceMinor ?? 0)));
    curDenomDays = curPlanShift !== null ? tgtDurDays : 30n;
    targetCycleMinorBig = BigInt(Math.max(0, tgtPlanShift ?? (params.selectedTargetShift.monthlyPriceMinor ?? 0)));
    targetEffectiveDurDays = tgtPlanShift !== null ? tgtDurDays : 30n;
  }
  const currentDailyRate = Number(curDenomDays) > 0 ? Number(curBaseMinorBig) / 100 / Number(curDenomDays) : 0;
  const unusedCreditMinor = remDaysBig === 0n ? 0 : Number((curBaseMinorBig * remDaysBig) / curDenomDays);
  const targetCostMinor = remDaysBig === 0n ? 0 : Number((targetCycleMinorBig * remDaysBig) / targetEffectiveDurDays);
  return {
    isSamePlanShiftUpgrade, remainingDays, currentDailyRate, currentMonthlyRate: currentDailyRate * 30,
    targetDailyRate: Number(targetCycleMinorBig) / 100 / Number(targetEffectiveDurDays),
    unusedCredit: unusedCreditMinor / 100, targetCostForRemainingDays: targetCostMinor / 100,
    netProRataPayable: Math.max(0, targetCostMinor - unusedCreditMinor) / 100,
  };
}

export function formatSubscriptionInr(amountMajor: number, decimals = 0): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(amountMajor);
}

export function downloadServerSubscriptionsCsv(filename: string, csv: string): void {
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportSubscriptionsCsv(
  rows: Array<{
    studentName: string;
    smartId: string;
    plan: string;
    shift: string;
    startDate: string;
    endDate: string;
    daysLeft: number;
    base: number;
    discount: number;
    total: number;
    paid: number;
    due: number;
    status: string;
  }>
): void {
  const headers = ['Student', 'Smart ID', 'Plan', 'Shift', 'Start Date', 'End Date', 'Days Left', 'Base', 'Discount', 'Total', 'Paid', 'Due', 'Status'];
  const csvLines = [headers.join(',')];
  for (const row of rows) {
    csvLines.push(
      [
        sanitizeManagerSubscriptionsCsvCell(row.studentName),
        sanitizeManagerSubscriptionsCsvCell(row.smartId),
        sanitizeManagerSubscriptionsCsvCell(row.plan),
        sanitizeManagerSubscriptionsCsvCell(row.shift),
        sanitizeManagerSubscriptionsCsvCell(row.startDate),
        sanitizeManagerSubscriptionsCsvCell(row.endDate),
        sanitizeManagerSubscriptionsCsvCell(String(row.daysLeft)),
        sanitizeManagerSubscriptionsCsvCell(String(row.base)),
        sanitizeManagerSubscriptionsCsvCell(String(row.discount)),
        sanitizeManagerSubscriptionsCsvCell(String(row.total)),
        sanitizeManagerSubscriptionsCsvCell(String(row.paid)),
        sanitizeManagerSubscriptionsCsvCell(String(row.due)),
        sanitizeManagerSubscriptionsCsvCell(row.status),
      ].join(',')
    );
  }
  const blob = new Blob([`\uFEFF${csvLines.join('\n')}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `manager_subscriptions_${Date.now()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
