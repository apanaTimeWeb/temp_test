// Ambient host contracts matching real src/lib/* and shell signatures 1:1 for standalone compilation.
declare module '@/lib/api' {
  import type { ApiResponse } from '@/lib/apiSchema';
  export function createIdempotencyKey(): string;
  export function apiFetch<T>(
    endpoint: string,
    options?: RequestInit & { idempotencyKey?: string },
  ): Promise<ApiResponse<T>>;
}

declare module '@/lib/apiSchema' {
  import type { z } from 'zod';
  export interface ValidationErrorItem {
    field: string;
    message: string;
  }
  export interface ApiPaginationMeta {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
    hasNextPage?: boolean;
    hasPrevPage?: boolean;
  }
  export interface ApiSuccess<T> {
    success: true;
    data: T;
    message: string;
    requestId: string;
    meta?: ApiPaginationMeta;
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

declare module '@/app/frontend_admin/lib/adminBranchContext' {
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
  export function useAdminBranch(): AdminBranchContextValue;
}

declare module '@/app/frontend_admin/components/ui/table/AdminTablePagination' {
  import type { FC } from 'react';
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
  export const AdminTablePagination: FC<AdminTablePaginationProps>;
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

declare module '@/app/frontend_admin/components/ui/dialog/DialogHeader' {
  import type { FC, ReactNode } from 'react';
  const DialogHeader: FC<{ className?: string; children?: ReactNode }>;
  export default DialogHeader;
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

declare module '@/app/frontend_admin/components/ui/admin-primitives/AdminPrimitiveEmptyState' {
  import type { LucideIcon } from 'lucide-react';
  import type { ReactElement, ReactNode } from 'react';
  export interface AdminEmptyStateProps {
    title: string;
    description: string;
    icon?: LucideIcon;
    action?: ReactNode;
    className?: string;
    showIcon?: boolean;
    testId?: string;
    iconTestId?: string;
    titleTestId?: string;
  }
  export default function AdminEmptyState(props: AdminEmptyStateProps): ReactElement;
}

declare module '@/components/ui/combobox/SearchableCombobox' {
  import type { FC } from 'react';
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
  export const SearchableCombobox: FC<SearchableComboboxProps>;
}
