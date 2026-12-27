// RESPONSIBILITY: Module-local component props, notification item types, scope, and error key types.

import type { ManagerCommunicationNotificationCenterSearchParams } from '@/app/frontend_manager/manager_communication/communication_notification_center/types/ManagerCommunicationNotificationCenterMainTypes';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

export interface NativeCellParams<T = object> {
  data?: T;
  value?: string | number | boolean | null;
}

export interface NativeColumn<T = object> {
  field?: string;
  headerName?: string;
  sortable?: boolean;
  cellClass?: string | ((params: NativeCellParams<T>) => string);
  cellRenderer?: (params: NativeCellParams<T>) => ReactNode;
  valueFormatter?: (params: NativeCellParams<T>) => ReactNode;
  [key: string]: unknown;
}

export interface ManagerCommunicationNotificationCenterTableLabels {
  previous: string;
  next: string;
  rowsPerPage?: string;
  pageOf?: (page: number, total: number) => string;
  range?: (start: number, end: number, total: number) => string;
  sortBy?: (label: string, direction: string) => string;
  sortedAsc?: string;
  sortedDesc?: string;
  unsorted?: string;
}

export interface ManagerCommunicationNotificationCenterNativeTableProps<T extends object> {
  rows: T[];
  columns: NativeColumn<T>[];
  getRowKey: (row: T) => string;
  labels?: ManagerCommunicationNotificationCenterTableLabels;
}

export type ManagerCommunicationNotificationCenterPageProps = {
  searchParams?: Promise<ManagerCommunicationNotificationCenterSearchParams>;
};

export type ManagerCommunicationNotificationCenterSortDirection = 'asc' | 'desc';

export type NotificationCenterChannel = 'SMS' | 'Email' | 'WhatsApp';
export type NotificationCenterDisplayChannel = NotificationCenterChannel | 'In-App';
export type NotificationCenterDeliveryStatus = 'Queued' | 'Delivered' | 'Failed' | 'Not Configured';

export interface ManagerCommunicationNotificationCenterNotificationHistoryRow {
  id: string;
  branchId?: string | null;
  recipient: string;
  type: string;
  date: string;
  status: NotificationCenterDeliveryStatus;
  channel: NotificationCenterDisplayChannel;
  message?: string;
}

export interface ManagerCommunicationNotificationCenterMemberOption {
  id: string;
  memberCode?: string;
  name: string;
  phone: string;
  email?: string;
  hasPhone?: boolean;
  hasEmail?: boolean;
  seat?: string;
  status: string;
}

export interface SystemNotificationItem {
  id: string;
  title: string;
  desc: string;
  time: string;
  icon: LucideIcon;
  borderClass: string;
  badgeClass: string;
  iconBox: string;
  activeFill: string;
  activeGlowClass?: string;
  tag: string;
  category: 'admissions' | 'maintenance' | 'security' | 'general';
  isRead: boolean;
}

export interface NotificationQuickTemplate {
  id: string;
  name: string;
  iconKey?: 'fee' | 'renewal' | 'announcement';
  type: 'Due reminder' | 'Membership expiry reminder' | 'Manual member notification';
  channel: NotificationCenterChannel;
  text: string;
  badgeStyle: string;
}

export interface ManagerNotificationCenterTenantScope {
  tenantId?: string;
  branchId?: string;
  userId?: string;
}

export interface ManagerNotificationCenterKeyFilters {
  category?: string;
  search?: string;
}

export type ManagerNotificationCenterErrorKey =
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'SERVER_ERROR'
  | 'LOAD_FAILED'
  | 'SEND_FAILED'
  | 'UPDATE_FAILED'
  | 'CLEAR_FAILED'
  | 'DISMISS_FAILED'
  | 'MEMBERS_LOAD_FAILED'
  | 'TEMPLATES_LOAD_FAILED'
  | 'INVALID_RESPONSE_SCHEMA';
