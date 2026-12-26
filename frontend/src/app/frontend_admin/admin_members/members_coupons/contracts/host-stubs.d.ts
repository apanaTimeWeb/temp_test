// Ambient host contracts matching real src/lib/* and shell signatures 1:1 for standalone compilation.
declare module '@/lib/api' {
  import type { ApiResponse } from '@/lib/apiSchema';
  export function apiFetch<T>(
    endpoint: string,
    options?: RequestInit & { idempotencyKey?: string },
  ): Promise<ApiResponse<T>>;
  export function createIdempotencyKey(): string;
}

declare module '@/lib/apiSchema' {
  import type { z } from 'zod';
  export interface ValidationErrorItem {
    field: string;
    message: string;
  }
  export interface ApiSuccess<T> {
    success: true;
    data: T;
    message: string;
    requestId: string;
  }
  export interface ApiFailure {
    success: false;
    data: null;
    message: string;
    errorCode: string;
    statusCode: number;
    requestId: string;
    validationErrors?: ValidationErrorItem[];
  }
  export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;
  export class ApiResponseError extends Error {
    readonly errorCode?: string;
    readonly statusCode?: number;
    readonly requestId?: string;
    readonly validationErrors?: ValidationErrorItem[];
    constructor(
      message: string,
      options?: {
        errorCode?: string;
        statusCode?: number;
        requestId?: string;
        validationErrors?: ValidationErrorItem[];
      },
    );
  }
  export function normalizeArrayEnvelope(payload: unknown): unknown;
  export function parseApiResponseData<T>(payload: unknown, schema: z.ZodType<T>): T;
}

declare module '@/lib/auth' {
  export type AuthRole = 'superadmin' | 'admin' | 'manager';
  export function getCurrentUser(
    role?: AuthRole,
  ): { role?: string; userId?: string; libraryId?: string; [key: string]: unknown } | null;
}

declare module '@/lib/errorMonitoring' {
  export interface AdminErrorMonitoringContext {
    module: string;
    digest?: string;
  }
  export function reportAdminError(error: unknown, context: AdminErrorMonitoringContext): void;
}

declare module '@/app/frontend_admin/admin_navigation/navigation_shell/constants/AdminApplicationRoutes' {
  export const ADMIN_ROUTES: {
    readonly MEMBERS_COUPONS: string;
    readonly [key: string]: string | ((id: string) => string);
  };
}

declare module '@/app/frontend_admin/lib/adminBranchContext' {
  export interface AdminBranchItem {
    id: string;
    name: string;
    code: string;
    city?: string;
    libraryId?: string;
    status: 'Active' | 'Suspended';
    isMain: boolean;
  }
  export interface AdminBranchContextValue {
    branches: readonly AdminBranchItem[];
    selectedBranchId: string;
    selectedBranch: AdminBranchItem | null;
    setSelectedBranchId: (id: string) => void;
    isAllBranches: boolean;
    loading?: boolean;
    error?: string | null;
    refetch?: () => void;
  }
  export function useAdminBranch(): AdminBranchContextValue;
}

declare module '@/lib/toast' {
  import type { FC } from 'react';
  export interface ToastOptions {
    id?: string | number;
    duration?: number;
    description?: string;
  }
  export const toast: {
    success: (message: string, options?: ToastOptions) => void;
    error: (message: string, options?: ToastOptions) => void;
    info: (message: string, options?: ToastOptions) => void;
    warning: (message: string, options?: ToastOptions) => void;
  };
  export const Toaster: FC<{ position?: string; richColors?: boolean; closeButton?: boolean }>;
}

declare module '@/app/frontend_admin/lib/useAdminApplicationInfrastructureUrlQueryState' {
  import type { Dispatch, SetStateAction } from 'react';
  export interface AdminApplicationInfrastructureUrlQueryStateOptions<T extends string | number | null> {
    validValues?: readonly T[];
    enabled?: boolean;
    omitDefault?: boolean;
  }
  export function useAdminApplicationInfrastructureUrlQueryState<T extends string | number | null>(
    queryKey: string,
    defaultValue: T,
    options?: AdminApplicationInfrastructureUrlQueryStateOptions<T>,
  ): [T, Dispatch<SetStateAction<T>>];
}

declare module '@/app/frontend_admin/components/ui/data-grid/DataGrid' {
  import type { ReactNode } from 'react';
  export interface DataGridCellParams<TRow extends object = Record<string, unknown>, TValue = unknown> {
    value: TValue;
    data: TRow;
  }
  export interface DataGridColumn<TRow extends object = Record<string, unknown>> {
    field?: Extract<keyof TRow, string>;
    headerName?: string;
    width?: number;
    flex?: number;
    minWidth?: number;
    sortable?: boolean;
    cellClass?: string;
    valueFormatter?: (params: DataGridCellParams<TRow>) => ReactNode;
    cellRenderer?: (params: DataGridCellParams<TRow>) => ReactNode;
  }
  export type ColDef<TRow extends object> = DataGridColumn<TRow>;
  export type AdminUiDataGridLocale = 'en' | 'hi';
  export interface DataGridProps<TRow extends object> {
    rowData?: readonly TRow[];
    columnDefs?: readonly DataGridColumn<TRow>[];
    className?: string;
    rowHeight?: number;
    pagination?: boolean;
    pageSize?: 10 | 25 | 50;
    page?: number;
    onPageChange?: (page: number) => void;
    getRowId?: (row: TRow, index: number) => string;
    onRowClicked?: (row: TRow) => void;
    emptyMessage?: string;
    tableLabel?: string;
    mobileOpenLabel?: string;
    locale?: AdminUiDataGridLocale;
    paginationLabels?: { showing: string; of: string; previous: string; next: string; rowsPerPage?: string; page?: string; sortBy?: string; currently?: string; ascending?: string; descending?: string };
  }
  export function DataGrid<TRow extends object>(props: DataGridProps<TRow>): ReactNode;
}

declare module '@/app/frontend_admin/components/ui/dialog/Dialog' {
  import type { FC, ReactNode } from 'react';
  const Dialog: FC<{ open?: boolean; onOpenChange?: (open: boolean) => void; children?: ReactNode }>;
  export default Dialog;
}
declare module '@/app/frontend_admin/components/ui/dialog/DialogContent' {
  import type { FC, ReactNode } from 'react';
  const DialogContent: FC<{ className?: string; children?: ReactNode }>;
  export default DialogContent;
}
declare module '@/app/frontend_admin/components/ui/dialog/DialogTitle' {
  import type { FC, ReactNode } from 'react';
  const DialogTitle: FC<{ className?: string; children?: ReactNode }>;
  export default DialogTitle;
}
declare module '@/app/frontend_admin/components/ui/dialog/DialogDescription' {
  import type { FC, ReactNode } from 'react';
  const DialogDescription: FC<{ className?: string; children?: ReactNode }>;
  export default DialogDescription;
}
declare module '@/app/frontend_admin/components/ui/dialog/DialogFooter' {
  import type { FC, ReactNode } from 'react';
  const DialogFooter: FC<{ className?: string; children?: ReactNode }>;
  export default DialogFooter;
}
declare module '@/app/frontend_admin/components/ui/admin-primitives/AdminPrimitiveEmptyState' {
  import type { ComponentType, FC } from 'react';
  export interface AdminEmptyStateProps {
    icon?: ComponentType<{ size?: string | number; strokeWidth?: string | number; className?: string }>;
    title: string;
    description?: string;
    showIcon?: boolean;
  }
  const AdminEmptyState: FC<AdminEmptyStateProps>;
  export default AdminEmptyState;
}
declare module '@/app/frontend_admin/components/ui/admin-primitives/AdminPrimitiveErrorBoundary' {
  import type { Component, ReactNode } from 'react';
  export interface AdminErrorBoundaryProps {
    children: ReactNode;
    title: string;
    description: string;
    retryLabel: string;
    className?: string;
    resetKeys?: readonly unknown[];
    onReset?: () => void;
  }
  export default class AdminErrorBoundary extends Component<AdminErrorBoundaryProps> {}
}
declare module '@/lib/display_value' {
  export function displayValue(value: unknown, fallback?: string): string;
}
