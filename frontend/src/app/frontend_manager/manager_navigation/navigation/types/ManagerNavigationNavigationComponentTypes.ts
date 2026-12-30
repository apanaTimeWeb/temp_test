/** Module-local component props, DTOs, and UI/state types extracted from component and API files (Rule 7). */
import type { ReactNode, RefObject } from 'react';

export type ManagerHeaderNotificationPriority = 'high' | 'medium' | 'info';

export interface ManagerNavigationTenantScope {
  tenantId: string;
  branchId?: string | null;
  userId?: string;
}

export interface ManagerNavigationProfileDto {
  userName?: string;
  userEmail?: string;
  libraryName?: string;
  branchLabel?: string;
  tenantId?: string;
  branchId?: string | null;
  userId?: string;
  photoUrl?: string | null;
}

export interface ManagerNavigationSessionProfile {
  userName: string;
  userEmail: string;
  libraryName: string;
  branchLabel: string;
  tenantId: string;
  branchId: string | null;
  userId: string;
  photoUrl: string | null;
  isReady: boolean;
}

export interface ManagerHeaderNotificationItem {
  id: string;
  title: string;
  description: string;
  time: string;
  category: string;
  priority: ManagerHeaderNotificationPriority;
  read: boolean;
  branch: string;
}

export interface ManagerNavigationHeaderProps {
  collapsed: boolean;
  onMobileOpen: () => void;
}

export interface ManagerNavigationRouteProps {
  children: ReactNode;
}

export interface ManagerNavigationShellFrameProps {
  readonly collapsed: boolean;
  readonly onToggle: () => void;
  readonly mobileOpen: boolean;
  readonly onMobileOpen: () => void;
  readonly onMobileClose: () => void;
  readonly lockedHrefs: readonly string[];
  readonly hiddenHrefs: readonly string[];
  readonly content: ReactNode;
}

export interface ManagerNavigationSidebarProps {
  collapsed: boolean;
  onToggle: () => void;
  mobileOpen: boolean;
  onMobileClose: () => void;
  lockedHrefs?: readonly string[];
  hiddenHrefs?: readonly string[];
}

export interface ManagerNavigationSidebarSearchProps {
  collapsed: boolean;
  mobileOpen: boolean;
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  searchInputRef: RefObject<HTMLInputElement>;
  onToggle: () => void;
}

export interface ManagerNavigationFeatureFallbackProps {
  readonly mode: 'LOCKED' | 'HIDDEN';
  readonly planTier?: string | null;
  readonly reason?: string | null;
}

export interface ManagerNavigationErrorBoundaryProps {
  readonly children: ReactNode;
  readonly title: string;
  readonly description: string;
  readonly reloadLabel: string;
}

export interface ManagerNavigationErrorBoundaryState {
  readonly hasError: boolean;
}

export interface ManagerNavigationNotificationsPopoverProps {
  menuRef: RefObject<HTMLDivElement>;
  isOpen: boolean;
  notifications: ManagerHeaderNotificationItem[];
  unreadCount: number;
  isPending?: boolean;
  isError?: boolean;
  isMarkingAllRead?: boolean;
  onToggleOpen: () => void;
  onClose: () => void;
  onMarkAllAsRead: () => void;
  onMarkAsRead: (id: string) => void;
  onRetry?: () => void;
}

export interface ManagerNavigationSidebarLogoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  userName?: string;
  userEmail?: string;
}

export type ManagerNavigationNavigationScenarioId =
  | 'ACTIVE_RECORDS'
  | 'EMPTY_DATA'
  | 'SERVER_500_ERROR'
  | 'NETWORK_TIMEOUT'
  | 'UNAUTHORIZED_401';
