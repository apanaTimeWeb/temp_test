// RESPONSIBILITY: Module-local component props, scope, error keys, and WhatsApp log types.

import type { ManagerCommunicationWhatsappLogsSearchParams } from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/types/ManagerCommunicationWhatsappLogsMainTypes';
import type { ReactNode } from 'react';

export interface WaLog {
  id: string;
  dateTime: string;
  student: string;
  phone: string;
  type: 'welcome' | 'fee_reminder' | 'receipt' | 'notice' | 'renewal';
  channelType?: string;
  message: string;
  status: 'Delivered' | 'Sent' | 'Pending' | 'Failed';
  error?: string;
}

export interface ManagerCommunicationWhatsappLogsWhatsappLogDetailsDialogProps {
  log: WaLog | null;
  typeLabel: string;
  statusLabel: string;
  typeClassName: string;
  statusClassName: string;
  onClose: () => void;
  labels: {
    close: string;
    messageDetails: string;
    logRecordId: string;
    to: string;
    student: string;
    sentAt: string;
    messageContent: string;
    error: string;
    copy: string;
    copyTitle: string;
    copiedToast: string;
    copyFailedToast: string;
    printMessage: string;
    printTitle: string;
  };
}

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

export interface ManagerCommunicationWhatsappLogsTableLabels {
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

export interface ManagerCommunicationWhatsappLogsNativeTableProps<T extends object> {
  rows: T[];
  columns: NativeColumn<T>[];
  getRowKey: (row: T) => string;
  labels?: ManagerCommunicationWhatsappLogsTableLabels;
}

export type ManagerCommunicationWhatsappLogsRouteQueryProps = {
  view?: string;
  id?: string;
  name?: string;
  phone?: string;
  smartId?: string;
};

export type ManagerCommunicationWhatsappLogsPageProps = {
  searchParams?: Promise<ManagerCommunicationWhatsappLogsSearchParams>;
};

export type ManagerCommunicationWhatsappLogsSortDirection = 'asc' | 'desc';

export interface ManagerWhatsappLogsTenantScope {
  tenantId?: string;
  branchId?: string;
  userId?: string;
}

export interface ManagerWhatsappLogsKeyFilters {
  status?: string;
  search?: string;
}

export type ManagerWhatsappLogsErrorKey =
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'SERVER_ERROR'
  | 'LOAD_FAILED'
  | 'RESEND_FAILED'
  | 'REFRESH_FAILED'
  | 'INVALID_RESPONSE_SCHEMA';
