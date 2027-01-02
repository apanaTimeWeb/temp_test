import type { DashboardKpiItem } from '@/app/frontend_manager/manager_finance/finance_fines_payments/components/manager_finance_fines_payments_views/ManagerFinanceFinesPaymentsDashboardTab';
import type { ManagerFinanceTimeHorizon } from '@/app/frontend_manager/manager_finance/finance_fines_payments/components/manager_finance_fines_payments_views/ManagerFinanceFinesPaymentsTimeHorizonBar';
import { AlertCircle, AlertTriangle, Clock, FileText, IndianRupee } from 'lucide-react';

export interface FinesDashboardAmounts {
  todaysCollection: number;
  totalPendingFines: number;
  overdueFines: number;
  lostBookCharges: number;
  damageCharges: number;
}

/** Parses YYYY-MM-DD in local calendar noon to avoid UTC/IST 1-day boundary drift. */
function parseLocalCalendarDate(dateStr: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (m) {
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0, 0);
  }
  const parsed = Date.parse(dateStr);
  return Number.isNaN(parsed) ? null : new Date(parsed);
}

export function isDateInTimeHorizon(
  dateStr: string,
  timeHorizon: ManagerFinanceTimeHorizon,
  customStartDate: string,
  customEndDate: string,
): boolean {
  if (timeHorizon === 'all') return true;
  const d = parseLocalCalendarDate(dateStr);
  if (!d) return false;
  const istParts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()).split('-');
  const nowYear = Number(istParts[0]);
  const nowMonth = Number(istParts[1]) - 1;
  const nowDay = Number(istParts[2]);
  const nowIstDate = new Date(nowYear, nowMonth, nowDay);
  const startOfToday = nowIstDate.getTime();
  if (timeHorizon === 'today') return d.getTime() >= startOfToday && d.getTime() < startOfToday + 86400000;
  if (timeHorizon === 'this_week') {
    const startOfWeek = startOfToday - ((nowIstDate.getDay() || 7) - 1) * 86400000;
    return d.getTime() >= startOfWeek && d.getTime() <= startOfWeek + 7 * 86400000;
  }
  if (timeHorizon === 'this_month') return d.getFullYear() === nowYear && d.getMonth() === nowMonth;
  if (timeHorizon === 'custom') {
    if (customStartDate && d.getTime() < new Date(`${customStartDate}T00:00:00`).getTime()) return false;
    if (customEndDate && d.getTime() > new Date(`${customEndDate}T23:59:59`).getTime()) return false;
  }
  return true;
}

export function getTimeHorizonLabel(
  timeHorizon: ManagerFinanceTimeHorizon,
  customStartDate: string,
  customEndDate: string,
): string {
  if (timeHorizon === 'all') return 'All Time';
  if (timeHorizon === 'today') return 'Today';
  if (timeHorizon === 'this_week') return 'This Week';
  if (timeHorizon === 'custom') return customStartDate && customEndDate ? `${customStartDate} to ${customEndDate}` : 'Custom Range';
  return 'This Month';
}

export function buildFinesDashboardKpis(
  base: FinesDashboardAmounts,
  timeHorizon: ManagerFinanceTimeHorizon,
  formatCurrency: (n: number) => string,
): DashboardKpiItem[] {
  const sub = timeHorizon === 'today' ? 'Collected today' : timeHorizon === 'this_week' ? 'Collected this week' : timeHorizon === 'all' ? 'All-time collections' : 'Collected this month';
  return [
    { id: 'todaysCollection', labelKey: 'todays_collection', value: formatCurrency(Math.round(base.todaysCollection)), subtitle: sub, icon: IndianRupee, color: 'text-success', bg: 'bg-success-bg border-border', targetTab: 'receipts', filterType: 'all' },
    { id: 'totalPending', labelKey: 'total_pending_fines', value: formatCurrency(base.totalPendingFines), subtitle: 'Pending dues', icon: AlertCircle, color: 'text-danger', bg: 'bg-danger-bg border-border', targetTab: 'pending', filterType: 'all' },
    { id: 'overdueFines', labelKey: 'overdue_fines_kpi', value: formatCurrency(base.overdueFines), subtitle: 'Requires immediate follow-up', icon: Clock, color: 'text-warning', bg: 'bg-warning-bg border-border', targetTab: 'pending', filterType: 'LATE_FEE' },
    { id: 'lostBookCharges', labelKey: 'lost_book_charges_kpi', value: formatCurrency(base.lostBookCharges), subtitle: 'Replacement penalties', icon: FileText, color: 'text-info', bg: 'bg-info-bg border-border', targetTab: 'pending', filterType: 'LOST_KEY' },
    { id: 'damageCharges', labelKey: 'damage_charges_kpi', value: formatCurrency(base.damageCharges), subtitle: 'Property restitution', icon: AlertTriangle, color: 'text-primary-text', bg: 'bg-primary-subtle border-border', targetTab: 'pending', filterType: 'DAMAGE' },
  ];
}
