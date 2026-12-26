declare module '@/lib/apiSchema' {
  export interface PaginationMeta {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  }

  export interface ValidationErrorItem {
    field: string;
    message: string;
  }

  export type ApiSuccess<T> = {
    success: true;
    message: string;
    data: T;
    meta?: PaginationMeta;
    requestId: string;
  };

  export type ApiFailure = {
    success: false;
    message: string;
    data: null;
    error?: string;
    errorCode: string;
    statusCode: number;
    requestId: string;
    validationErrors?: ValidationErrorItem[];
  };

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
}

declare module '@/lib/api' {
  export interface ApiFetchOptions extends RequestInit {
    idempotencyKey?: string;
    locale?: string;
  }

  export function createIdempotencyKey(): string;
  export function apiFetch<T = unknown>(
    endpoint: string | URL | Request,
    options?: ApiFetchOptions,
  ): Promise<T>;
}

declare module '@/lib/auth' {
  export type AuthRole = 'admin' | 'member' | 'superadmin' | 'staff';
  export function getCurrentUser(role?: AuthRole): { role?: string; [key: string]: unknown } | null;
}

declare module '@/lib/display_value' {
  export function displayValue(value: unknown, fallback?: string): string;
}

declare module '@/lib/errorMonitoring' {
  export interface AdminErrorMonitoringContext {
    module: string;
    digest?: string;
  }
  export function reportAdminError(error: unknown, context: AdminErrorMonitoringContext): void;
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

declare module '@/app/frontend_admin/components/ui/table/AdminTablePagination' {
  export interface AdminTablePaginationProps {
    page: number;
    pageSize: number;
    totalRows?: number;
    totalCount?: number;
    onPageChange: (newPage: number) => void;
    onPageSizeChange?: (newPageSize: number) => void;
    pageSizeOptions?: readonly number[];
    id?: string;
    labels?: {
      showing?: string;
      of?: string;
      results?: string;
      rowsPerPage?: string;
      previous?: string;
      next?: string;
      page?: string;
    };
  }
  export function AdminTablePagination(props: AdminTablePaginationProps): React.ReactElement | null;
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

declare module '@/app/frontend_admin/components/ui/dialog/Dialog' {
  import type { ReactNode } from 'react';
  export interface DialogProps {
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean) => void;
    children?: ReactNode;
  }
  export default function Dialog(props: DialogProps): React.ReactElement | null;
}

declare module '@/app/frontend_admin/components/ui/dialog/DialogContent' {
  import type { HTMLAttributes } from 'react';
  export interface DialogContentProps extends HTMLAttributes<HTMLDivElement> {}
  export default function DialogContent(props: DialogContentProps): React.ReactElement | null;
}

declare module '@/app/frontend_admin/components/ui/dialog/DialogDescription' {
  import type { ReactNode } from 'react';
  export interface DialogDescriptionProps {
    children?: ReactNode;
    className?: string;
  }
  export default function DialogDescription(props: DialogDescriptionProps): React.ReactElement | null;
}

declare module '@/app/frontend_admin/components/ui/dialog/DialogFooter' {
  import type { ReactNode } from 'react';
  export interface DialogFooterProps {
    children?: ReactNode;
    className?: string;
  }
  export default function DialogFooter(props: DialogFooterProps): React.ReactElement | null;
}

declare module '@/app/frontend_admin/components/ui/dialog/DialogHeader' {
  import type { ReactNode } from 'react';
  export interface DialogHeaderProps {
    children?: ReactNode;
    className?: string;
  }
  export default function DialogHeader(props: DialogHeaderProps): React.ReactElement | null;
}

declare module '@/app/frontend_admin/components/ui/dialog/DialogTitle' {
  import type { ReactNode } from 'react';
  export interface DialogTitleProps {
    children?: ReactNode;
    className?: string;
  }
  export default function DialogTitle(props: DialogTitleProps): React.ReactElement | null;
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

export {};
