// Ambient host contracts matching src/lib/* and shell signatures 1:1 for standalone compilation.
declare module '@/lib/api' {
  import type { ApiFailure, ApiResponse, ApiSuccess, PaginationMeta, ValidationErrorItem } from '@/lib/apiSchema';
  export type { ApiFailure, ApiResponse, ApiSuccess, PaginationMeta, ValidationErrorItem };
  export interface ApiFetchOptions extends RequestInit {
    idempotencyKey?: string;
    locale?: string;
  }
  export function apiFetch<T = unknown>(endpoint: string | URL | Request, options?: ApiFetchOptions): Promise<T>;
  export function createIdempotencyKey(): string;
}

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

declare module '@/lib/auth' {
  export type AuthRole = 'superadmin' | 'admin' | 'manager';
  export function getCurrentUser(role?: AuthRole): { role?: string; userId?: string; libraryId?: string; [key: string]: unknown } | null;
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

declare module '@/app/frontend_admin/admin_navigation/navigation_shell/constants/AdminApplicationRoutes' {
  export const ADMIN_ROUTES: {
    readonly DASHBOARD_OVERVIEW: string;
    readonly MEMBERS_DIRECTORY: string;
    readonly SEATS_MATRIX: string;
    readonly FINANCE_PAYMENTS: string;
    readonly ACCOUNTS_DAILY_SETTLEMENT: string;
    readonly COMMUNICATION_COMPLAINTS: string;
    readonly FINANCE_AUTO_SUSPEND: string;
    readonly STAFF_ATTENDANCE: string;
    readonly [key: string]: string | ((id: string) => string);
  };
}

declare module '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider' {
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
  }
  export function useAdminBranch(): AdminBranchContextValue;
}
