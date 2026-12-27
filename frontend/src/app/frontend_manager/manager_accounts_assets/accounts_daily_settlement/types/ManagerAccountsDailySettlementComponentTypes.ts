/** Module-local component props, API filter shapes, and UI state types. */
import type { ManagerAccountsDailySettlementSearchParams } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/types/ManagerAccountsDailySettlementMainTypes';
import type {
  SETTLEMENT_STATUS_VALUES,
  SETTLEMENT_TIME_HORIZONS,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/constants/ManagerAccountsDailySettlementConstants';
import type { CSSProperties, ReactNode } from 'react';

export interface NativeCellParams<T = object> {
  data?: T;
  value?: string | number | boolean | null;
}

export interface NativeColumn<T = object> {
  field?: string;
  headerName?: string;
  sortable?: boolean;
  align?: 'left' | 'right' | 'center';
  cellStyle?: CSSProperties;
  cellClass?: string | ((params: NativeCellParams<T>) => string);
  cellRenderer?: (params: NativeCellParams<T>) => ReactNode;
  valueFormatter?: (params: NativeCellParams<T>) => ReactNode;
  mobilePrimary?: boolean;
  mobileStatus?: boolean;
  mobileAction?: boolean;
}

export interface ManagerAccountsDailySettlementTableLabels {
  previous: string;
  next: string;
  rowsPerPage?: string;
  pageOf?: (current: number, total: number) => string;
  range?: (start: number, end: number, total: number) => string;
  sortBy?: (column: string, direction: string) => string;
  unsorted?: string;
  ascending?: string;
  descending?: string;
}

export interface ManagerAccountsDailySettlementNativeTableProps<T extends object> {
  rows: T[];
  columns: NativeColumn<T>[];
  getRowKey: (row: T) => string;
  labels?: ManagerAccountsDailySettlementTableLabels;
}

export type ManagerAccountsDailySettlementPageProps = {
  searchParams?: Promise<ManagerAccountsDailySettlementSearchParams>;
};

export type ManagerAccountsDailySettlementSortDirection = 'asc' | 'desc';

export type ManagerAccountsDailySettlementCategoryTone =
  | 'primary'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'purple';

export type ManagerDailySettlementTimeHorizon = (typeof SETTLEMENT_TIME_HORIZONS)[number];

export type ManagerDailySettlementStatusBucket = 'pending' | 'settled' | 'variance';

export type ManagerDailySettlementBackendStatus = (typeof SETTLEMENT_STATUS_VALUES)[number];

export interface ManagerDailySettlementQueryScope {
  tenantId: string;
  branchId?: string | null;
  userId?: string;
}

export interface ManagerDailySettlementListParams {
  date?: string;
  allDates?: boolean;
  branchId?: string;
  status?: ManagerDailySettlementBackendStatus;
  page?: number;
  limit?: number;
}

export interface SettleShiftPayload {
  branchId?: string;
  settlementDate: string;
  actualHandoverCashMinor: number;
  retainedFloatMinor?: number;
  openingCashMinor?: number;
  managerName?: string;
  managerNotes?: string;
  bankReferenceNumber?: string;
}

export interface HandoverConfirmationData {
  totalCounted: number;
  handoverToOwner: number;
  retainedFloat: number;
  discrepancy: number;
  ownerName: string;
  managerName: string;
  shiftName?: string;
  settlementDate?: string;
  bankReferenceNumber?: string;
  managerNotes?: string;
}

export type Entry = {
  id: string | number;
  branchId?: string;
  settlementDate?: string;
  shift: string;
  openingBalance: number;
  cashCollected: number;
  upiCollected: number;
  cardCollected?: number;
  bankCollected?: number;
  expenses: number;
  closingBalance: number;
  actualHandoverCashMinor?: number;
  retainedFloatMinor?: number;
  differenceMinor?: number;
  currency?: string;
  bankDepositSlipUrl?: string | null;
  bankReferenceNumber?: string | null;
  managerNotes?: string | null;
  settledBy: string;
  status: ManagerDailySettlementStatusBucket;
  rawStatus?: string;
};
