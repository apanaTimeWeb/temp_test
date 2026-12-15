import type { ReactNode } from 'react';
import type { AdminShellHeaderNotificationItem } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminShellNotificationsMenu';

export interface AdminQueryProviderProps {
  children: ReactNode;
}

export interface AdminShellHeaderProps {
  onMobileOpen?: () => void;
  collapsed?: boolean;
  initialNotifications?: AdminShellHeaderNotificationItem[];
}
