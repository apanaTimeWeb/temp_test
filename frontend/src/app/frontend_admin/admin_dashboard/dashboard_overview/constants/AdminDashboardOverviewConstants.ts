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

