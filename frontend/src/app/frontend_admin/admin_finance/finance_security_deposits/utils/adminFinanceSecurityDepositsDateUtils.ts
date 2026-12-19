// RESPONSIBILITY: Date-window calculation and horizon filtering helpers for security deposits.

import type {
  AdminDepositsTimeHorizon,
  AdminFinanceSecurityDeposit,
} from '@/app/frontend_admin/admin_finance/finance_security_deposits/types/AdminFinanceSecurityDepositsTypes';

function toLocalIsoCalendarDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseDepositCalendarDay(rawDate: string | undefined): string | null {
  if (!rawDate) return null;
  const trimmed = rawDate.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;
  return toLocalIsoCalendarDate(parsed);
}

export function computeSecurityDepositTimeWindowBounds(
  timeHorizon: AdminDepositsTimeHorizon,
  customStartDate: string,
  customEndDate: string,
): { dateFrom?: string; dateTo?: string } {
  const now = new Date();
  if (timeHorizon === 'today') {
    const today = toLocalIsoCalendarDate(now);
    return { dateFrom: today, dateTo: today };
  }
  if (timeHorizon === 'this_week') {
    const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6);
    return { dateFrom: toLocalIsoCalendarDate(weekStart), dateTo: toLocalIsoCalendarDate(now) };
  }
  if (timeHorizon === 'this_month') {
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    return { dateFrom: toLocalIsoCalendarDate(monthStart), dateTo: toLocalIsoCalendarDate(now) };
  }
  if (timeHorizon === 'custom') {
    return {
      dateFrom: customStartDate.trim() || undefined,
      dateTo: customEndDate.trim() || undefined,
    };
  }
  return {};
}

export function filterDepositsByTimeHorizon(
  deposits: AdminFinanceSecurityDeposit[],
  timeHorizon: AdminDepositsTimeHorizon,
  customStartDate: string,
  customEndDate: string,
): AdminFinanceSecurityDeposit[] {
  if (timeHorizon === 'all') return deposits;
  const { dateFrom, dateTo } = computeSecurityDepositTimeWindowBounds(timeHorizon, customStartDate, customEndDate);
  return deposits.filter((d) => {
    const day = parseDepositCalendarDay(d.collectedDate);
    if (!day) return false;
    if (dateFrom && day < dateFrom) return false;
    if (dateTo && day > dateTo) return false;
    return true;
  });
}

export function getTimeHorizonLabel(
  timeHorizon: AdminDepositsTimeHorizon,
  customStartDate: string,
  customEndDate: string,
): string {
  switch (timeHorizon) {
    case 'today': return 'Today';
    case 'this_week': return 'This Week';
    case 'this_month': return 'This Month';
    case 'custom': return customStartDate && customEndDate ? `${customStartDate} - ${customEndDate}` : 'Custom Range';
    default: return 'All Time';
  }
}
