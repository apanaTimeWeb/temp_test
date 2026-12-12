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

export function isDateInTimeHorizon(
  dateStr: string,
  timeHorizon: ManagerFinanceTimeHorizon,
  customStartDate: string,
  customEndDate: string,
): boolean {
  if (timeHorizon === 'all') return true;
  const parsed = Date.parse(dateStr);
  if (Number.isNaN(parsed)) return true;
  const d = new Date(parsed);
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  if (timeHorizon === 'today') return d.getTime() >= startOfToday && d.getTime() < startOfToday + 86400000;
  if (timeHorizon === 'this_week') {
    const startOfWeek = startOfToday - ((now.getDay() || 7) - 1) * 86400000;
    return d.getTime() >= startOfWeek && d.getTime() <= startOfWeek + 7 * 86400000;
  }
  if (timeHorizon === 'this_month') return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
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
  isDemoMode: boolean,
  formatCurrency: (n: number) => string,
): DashboardKpiItem[] {
  const factor = !isDemoMode ? 1 : timeHorizon === 'today' ? 1 : timeHorizon === 'this_week' ? 5.2 : timeHorizon === 'all' ? 28 : 22;
  const sub = timeHorizon === 'today' ? 'Collected today' : timeHorizon === 'this_week' ? 'Collected this week' : timeHorizon === 'all' ? 'All-time collections' : 'Collected this month';
  return [
    { id: 'todaysCollection', labelKey: 'todays_collection', value: formatCurrency(Math.round(base.todaysCollection * factor)), subtitle: sub, icon: IndianRupee, color: 'text-success', bg: 'bg-success-bg border-border', targetTab: 'receipts', filterType: 'all' },
    { id: 'totalPending', labelKey: 'total_pending_fines', value: formatCurrency(base.totalPendingFines), subtitle: 'Pending dues', icon: AlertCircle, color: 'text-danger', bg: 'bg-danger-bg border-border', targetTab: 'pending', filterType: 'all' },
    { id: 'overdueFines', labelKey: 'overdue_fines_kpi', value: formatCurrency(base.overdueFines), subtitle: 'Requires immediate follow-up', icon: Clock, color: 'text-warning', bg: 'bg-warning-bg border-border', targetTab: 'pending', filterType: 'all' },
    { id: 'lostBookCharges', labelKey: 'lost_book_charges_kpi', value: formatCurrency(base.lostBookCharges), subtitle: 'Replacement penalties', icon: FileText, color: 'text-info', bg: 'bg-info-bg border-border', targetTab: 'pending', filterType: 'Lost Book Charge' },
    { id: 'damageCharges', labelKey: 'damage_charges_kpi', value: formatCurrency(base.damageCharges), subtitle: 'Property restitution', icon: AlertTriangle, color: 'text-purple', bg: 'bg-purple-bg border-border', targetTab: 'pending', filterType: 'Damage Charge' },
  ];
}
