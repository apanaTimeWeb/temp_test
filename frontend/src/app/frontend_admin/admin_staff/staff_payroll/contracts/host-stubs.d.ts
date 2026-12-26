/**
 * Exact 1:1 ambient host contracts for standalone typechecking of staff_payroll.
 * Real host modules take precedence inside the full Next.js application.
 */
declare module '*.css';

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

declare module '@/lib/auth' {
  export interface AuthenticatedUser {
    id?: string;
    userId?: string;
    role?: string;
    tenantId?: string | null;
    email?: string;
  }
  export function getCurrentUser(portal?: string): AuthenticatedUser | null;
}

declare module '@/lib/toast' {
  import type * as React from 'react';
  export interface ToastOptions {
    id?: string;
    duration?: number;
  }
  export const toast: {
    success(message: string, options?: ToastOptions): string | number;
    error(message: string, options?: ToastOptions): string | number;
    info(message: string, options?: ToastOptions): string | number;
    warning(message: string, options?: ToastOptions): string | number;
  };
  export function Toaster(props?: Record<string, unknown>): React.ReactElement | null;
}

declare module '@/app/frontend_admin/lib/adminBranchContext' {
  export interface AdminBranchSummary {
    id: string;
    name: string;
    libraryId?: string;
  }
  export function useAdminBranch(): {
    selectedBranch: AdminBranchSummary | null;
    selectedBranchId: string;
    isAllBranches: boolean;
    branches?: AdminBranchSummary[];
  };
}

declare module '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider' {
  export interface AdminBranchSummary {
    id: string;
    name: string;
    libraryId?: string;
  }
  export function useAdminBranch(): {
    selectedBranch: AdminBranchSummary | null;
    selectedBranchId: string;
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

declare module '@/app/frontend_admin/components/ui/table/AdminTablePagination' {
  import type * as React from 'react';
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

declare module '@/app/frontend_admin/components/ui/dialog/DialogFooter' {
  import type * as React from 'react';
  export interface DialogFooterProps extends React.HTMLAttributes<HTMLDivElement> {
    children?: React.ReactNode;
  }
  export default function DialogFooter(props: DialogFooterProps): React.ReactElement | null;
}

declare module '@/app/frontend_admin/components/ui/dialog/DialogHeader' {
  import type * as React from 'react';
  export interface DialogHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
    children?: React.ReactNode;
  }
  export default function DialogHeader(props: DialogHeaderProps): React.ReactElement | null;
}

declare module '@/app/frontend_admin/components/ui/dialog/DialogTitle' {
  import type * as React from 'react';
  export interface DialogTitleProps extends React.HTMLAttributes<HTMLHeadingElement> {
    children?: React.ReactNode;
  }
  export default function DialogTitle(props: DialogTitleProps): React.ReactElement | null;
}
