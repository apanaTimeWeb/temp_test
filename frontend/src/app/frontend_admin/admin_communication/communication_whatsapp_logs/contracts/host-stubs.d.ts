/**
 * Exact 1:1 ambient host contracts for standalone typechecking of communication_whatsapp_logs.
 * Real host modules take precedence inside the full Next.js application.
 */
declare module '@/lib/api' {
  export interface ApiFetchOptions extends RequestInit {
    idempotencyKey?: string;
    skipAuth?: boolean;
  }
  export interface ApiSuccessResult<T> {
    success: true;
    data: T;
    message?: string;
    statusCode?: number;
    requestId?: string;
  }
  export interface ApiFailureResult {
    success: false;
    message?: string;
    errorCode?: string;
    statusCode?: number;
    requestId?: string;
    validationErrors?: unknown;
  }
  export type ApiFetchResult<T> = ApiSuccessResult<T> | ApiFailureResult;
  export interface CurrentUserInfo {
    id: string;
    role?: string;
    tenantId?: string | null;
    email?: string;
  }
  export function apiFetch<T = unknown>(path: string, options?: ApiFetchOptions): Promise<ApiFetchResult<T>>;
  export function createIdempotencyKey(): string;
  export function getCurrentUser(portal?: string): CurrentUserInfo | null;
}

declare module '@/lib/apiSchema' {
  export interface ApiFailure {
    success: false;
    message?: string;
    errorCode?: string;
    statusCode?: number;
    requestId?: string;
    validationErrors?: unknown;
  }
  export class ApiResponseError extends Error {
    errorCode?: string;
    statusCode?: number;
    requestId?: string;
    validationErrors?: unknown;
    constructor(
      message: string,
      options?: {
        errorCode?: string;
        statusCode?: number;
        requestId?: string;
        validationErrors?: unknown;
      },
    );
  }
}

declare module '@/lib/display_value' {
  export function displayValue(value: unknown, fallback?: string): string;
}

declare module '@/lib/errorMonitoring' {
  export function reportAdminError(error: unknown, context?: Record<string, unknown>): void;
}

declare module '@/app/frontend_admin/lib/useAdminApplicationInfrastructureUrlQueryState' {
  export function useAdminApplicationInfrastructureUrlQueryState<T extends string>(
    key: string,
    defaultValue: T,
  ): readonly [T, (next: T) => void];
}

declare module '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider' {
  export interface AdminBranchSummary {
    id: string;
    name: string;
    libraryId?: string;
  }
  export function useAdminBranch(): {
    selectedBranch: AdminBranchSummary | null;
    selectedBranchId: string | null;
    isAllBranches: boolean;
  };
}

declare module '@/app/frontend_admin/components/ui/admin-primitives/AdminPrimitiveErrorBoundary' {
  import type * as React from 'react';
  export interface AdminErrorBoundaryProps {
    children: React.ReactNode;
    title?: string;
    description?: string;
    retryLabel?: string;
  }
  export default function AdminErrorBoundary(props: AdminErrorBoundaryProps): React.ReactElement | null;
}

declare module '@/app/frontend_admin/components/ui/data-grid/DataGrid' {
  import type * as React from 'react';
  export interface DataGridCellParams<TRow extends object = Record<string, unknown>> {
    data: TRow;
    value: unknown;
    rowIndex?: number;
  }
  export interface DataGridColumn<TRow extends object = Record<string, unknown>> {
    field?: keyof TRow | string;
    headerName?: string;
    width?: number;
    minWidth?: number;
    maxWidth?: number;
    flex?: number;
    sortable?: boolean;
    cellClass?: string;
    headerClass?: string;
    cellRenderer?: (params: DataGridCellParams<TRow>) => React.ReactNode;
    valueGetter?: (params: { data: TRow }) => unknown;
  }
  export interface DataGridProps<TRow extends object = Record<string, unknown>> {
    rowData: readonly TRow[];
    columnDefs: readonly DataGridColumn<TRow>[];
    rowHeight?: number;
    pagination?: boolean;
    pageSize?: number;
    page?: number;
    onPageChange?: (nextPage: number) => void;
    className?: string;
  }
  export function DataGrid<TRow extends object = Record<string, unknown>>(
    props: DataGridProps<TRow>,
  ): React.ReactElement | null;
}

declare module '@/app/frontend_admin/components/ui/dialog/Dialog' {
  import type * as React from 'react';
  export interface DialogProps {
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    children?: React.ReactNode;
  }
  export default function Dialog(props: DialogProps): React.ReactElement | null;
}

declare module '@/app/frontend_admin/components/ui/dialog/DialogContent' {
  import type * as React from 'react';
  export interface DialogContentProps extends React.HTMLAttributes<HTMLDivElement> {
    children?: React.ReactNode;
  }
  export default function DialogContent(props: DialogContentProps): React.ReactElement | null;
}

declare module '@/app/frontend_admin/components/ui/dialog/DialogDescription' {
  import type * as React from 'react';
  export interface DialogDescriptionProps extends React.HTMLAttributes<HTMLParagraphElement> {
    children?: React.ReactNode;
  }
  export default function DialogDescription(props: DialogDescriptionProps): React.ReactElement | null;
}

declare module '@/app/frontend_admin/components/ui/dialog/DialogTitle' {
  import type * as React from 'react';
  export interface DialogTitleProps extends React.HTMLAttributes<HTMLHeadingElement> {
    children?: React.ReactNode;
  }
  export default function DialogTitle(props: DialogTitleProps): React.ReactElement | null;
}
