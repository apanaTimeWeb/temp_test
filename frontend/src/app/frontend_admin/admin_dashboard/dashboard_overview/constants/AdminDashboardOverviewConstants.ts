import { ADMIN_DASHBOARD_OVERVIEW_ROUTES } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/config/admin_dashboard_overview.url_config';
import {
Armchair,
Users,
WalletCards,
} from 'lucide-react';

export const ADMIN_DASHBOARD_DESTINATIONS = [
  {
    key: 'MEMBERS',
    Icon: Users,
    href: ADMIN_DASHBOARD_OVERVIEW_ROUTES.MEMBERS_DIRECTORY,
  },
  {
    key: 'SEATS',
    Icon: Armchair,
    href: ADMIN_DASHBOARD_OVERVIEW_ROUTES.SEATS_MATRIX,
  },
  {
    key: 'FINANCE',
    Icon: WalletCards,
    href: ADMIN_DASHBOARD_OVERVIEW_ROUTES.FINANCE_PAYMENTS,
  },
] as const;

export function getAdminDashboardTimeMultiplier(
  timeRange: 'today' | 'this_week' | 'this_month' | 'custom',
  customStartDate?: string,
  customEndDate?: string,
): number {
  if (timeRange === 'today') return 0.04;
  if (timeRange === 'this_week') return 0.26;
  if (timeRange === 'custom' && customStartDate && customEndDate) {
    const startMs = Date.parse(customStartDate);
    const endMs = Date.parse(customEndDate);
    if (Number.isFinite(startMs) && Number.isFinite(endMs) && endMs >= startMs) {
      const diffDays = Math.floor((endMs - startMs) / 86_400_000) + 1;
      return Math.min(12, Math.max(0.03, diffDays / 30));
    }
  }
  return 1;
}

