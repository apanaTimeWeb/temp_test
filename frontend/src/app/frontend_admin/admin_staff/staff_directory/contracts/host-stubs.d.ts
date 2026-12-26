/**
 * Exact 1:1 ambient host contracts for standalone typechecking of staff_directory.
 * Real host modules take precedence inside the full Next.js application.
 */
declare module '*.css';

declare module '@/lib/api' {
  export interface ApiFetchOptions extends RequestInit {
    idempotencyKey?: string;
    skipAuth?: boolean;
  }
  export interface CurrentUserInfo {
    id: string;
    role?: string;
    tenantId?: string | null;
    email?: string;
  }
  export function apiFetch<T = unknown>(path: string, options?: ApiFetchOptions): Promise<T>;
  export function createIdempotencyKey(): string;
  export function getCurrentUser(portal?: string): CurrentUserInfo | null;
}

declare module '@/lib/apiSchema' {
  import type { ZodTypeAny, z } from 'zod';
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
  export function parseApiResponseData<TSchema extends ZodTypeAny>(
    payload: unknown,
    schema: TSchema,
  ): z.infer<TSchema>;
}

declare module '@/lib/toast' {
  export interface ToastOptions { id?: string; duration?: number; description?: string; }
  export const toast: {
    success(message: string, options?: ToastOptions): void;
    error(message: string, options?: ToastOptions): void;
    info(message: string, options?: ToastOptions): void;
    warning(message: string, options?: ToastOptions): void;
  };
}

declare module '@/lib/display_value' {
  export function displayValue(value: unknown, fallback?: string): string;
}

declare module '@/lib/errorMonitoring' {
  export function reportAdminError(error: unknown, context?: Record<string, unknown>): void;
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

declare module '@/app/frontend_admin/lib/adminBranchContext' {
  export interface AdminBranchSummary {
    id: string;
    name: string;
    libraryId?: string;
  }
  export function useAdminBranch(): {
    branches: AdminBranchSummary[];
    selectedBranch: AdminBranchSummary | null;
    selectedBranchId: string | undefined;
    isAllBranches: boolean;
    setSelectedBranchId?: (id: string) => void;
  };
}

declare module '@/components/ui/combobox/SearchableCombobox' {
  import type * as React from 'react';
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
  export function SearchableCombobox(props: SearchableComboboxProps): React.ReactElement | null;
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

declare module '@/app/frontend_admin/components/ui/dialog/DialogTitle' {
  import type * as React from 'react';
  export interface DialogTitleProps extends React.HTMLAttributes<HTMLHeadingElement> {
    children?: React.ReactNode;
  }
  export default function DialogTitle(props: DialogTitleProps): React.ReactElement | null;
}
