// Ambient host contracts matching real src/lib/* and shell signatures 1:1 for standalone compilation.
declare module '*.css' {
  const stylesheet: string;
  export default stylesheet;
}

declare module '@/app/frontend_admin/lib/api' {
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

declare module '@/app/frontend_admin/lib/adminBranchContext' {
  import type { Context } from 'react';
  export interface AdminBranchItem {
    id: string;
    libraryId?: string;
    name: string;
    code: string;
    city?: string;
    status: 'Active' | 'Suspended';
    isMain?: boolean;
  }
  export interface AdminBranchContextValue {
    branches: readonly AdminBranchItem[];
    selectedBranchId: string;
    selectedBranch: AdminBranchItem | null;
    setSelectedBranchId: (id: string) => void;
    isAllBranches: boolean;
    branchesError?: string | null;
    hasResolvedBranches?: boolean;
    refreshBranches?: () => Promise<void>;
  }
  export const AdminBranchContext: Context<AdminBranchContextValue>;
  export function useAdminBranch(): AdminBranchContextValue;
}

declare module '@/lib/toast' {
  export interface ToastOptions {
    id?: string | number;
    duration?: number;
    description?: string;
  }
  export const toast: {
    (message: string, options?: ToastOptions): string | number;
    success: (message: string, options?: ToastOptions) => string | number;
    error: (message: string, options?: ToastOptions) => string | number;
    info: (message: string, options?: ToastOptions) => string | number;
    warning: (message: string, options?: ToastOptions) => string | number;
    loading: (message: string, options?: ToastOptions) => string | number;
    message: (message: string, options?: ToastOptions) => string | number;
    dismiss: (toastId?: string | number) => string | number;
  };
  export function showSuccessToast(message: string, options?: ToastOptions): string | number;
  export function showErrorToast(message: string, options?: ToastOptions): string | number;
  export function showInfoToast(message: string, options?: ToastOptions): string | number;
  export function showWarningToast(message: string, options?: ToastOptions): string | number;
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
declare module '@/components/ui/combobox/SearchableCombobox' {
  import type { ReactNode } from 'react';
  export interface ComboboxOption {
    value: string;
    label: string;
    subLabel?: string;
    badge?: string;
    disabled?: boolean;
  }
  export interface SearchableComboboxProps {
    options: ComboboxOption[];
    value?: string;
    onChange: (value: string) => void;
    placeholder?: string;
    searchPlaceholder?: string;
    disabled?: boolean;
    clearable?: boolean;
    className?: string;
    id?: string;
    'aria-label'?: string;
    'aria-invalid'?: boolean;
    'aria-describedby'?: string;
    'data-testid'?: string;
    countLabel?: string;
    search?: string;
    onSearchChange?: (search: string) => void;
  }
  export function SearchableCombobox(props: SearchableComboboxProps): ReactNode;
}
