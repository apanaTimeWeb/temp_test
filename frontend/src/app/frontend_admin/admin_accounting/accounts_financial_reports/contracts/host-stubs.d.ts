// Ambient host contracts matching real src/lib/* and shell signatures 1:1 for standalone compilation.
declare module '@/lib/api' {
  import type { ApiResponse } from '@/lib/apiSchema';
  export function apiFetch<T>(
    endpoint: string,
    options?: RequestInit & { idempotencyKey?: string },
  ): Promise<ApiResponse<T>>;
}

declare module '@/lib/apiSchema' {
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
