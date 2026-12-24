// FLOW: Feature source -> superadmin_navigation/navigation_shell/types/SuperadminNavigationShellTypes.ts -> shared local type contract -> component/API/hook consumers.
/** Responsibility: Superadmin Shell Types; defines module-owned type contracts for the named data boundary. */
import type { SuperadminNavigationDensity } from '@/app/frontend_superadmin/superadmin_navigation/navigation_shell/utils/SuperadminNavigationShellDensityStorage';
import type { NavigationShellAlertPayload } from '@/app/frontend_superadmin/superadmin_navigation/navigation_shell/schemas/SuperadminNavigationShellSchema';

/**
 * Defines the public SuperadminNavigationHeaderProps contract for the Superadmin navigation shell. Optionality and nullability follow the declared fields; no additional backend guarantees are implied.
 */
export interface SuperadminNavigationHeaderProps {
  onMenuClick?: () => void;
  menuExpanded: boolean;
  density: SuperadminNavigationDensity;
  onDensityChange: (density: SuperadminNavigationDensity) => void;
  userName?: string;
  userEmail?: string;
  userRole?: string;
  userStatus?: string;
  alerts?: NavigationShellAlertPayload[];
  unreadAlertsCount?: number;
  isLoadingAlerts?: boolean;
  alertsError?: string;
  onRefreshAlerts?: () => Promise<void> | void;
  onMarkAlertRead?: (id: string) => Promise<void> | void;
  onMarkAllAlertsRead?: () => Promise<boolean | void> | boolean | void;
}

/**
 * Defines the public SuperadminNavigationSidebarProps contract for the Superadmin navigation shell. Optionality and nullability follow the declared fields; no additional backend guarantees are implied.
 * @property open Value defined by the existing feature-local contract. Declared type: boolean.
 */
export interface SuperadminNavigationSidebarProps {
  open?: boolean;
  mobileViewport?: boolean;
  collapsed?: boolean;
}
