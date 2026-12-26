// Ambient host contracts matching src/lib/* and shell signatures 1:1 for standalone compilation.
declare module '@/lib/api' {
  export function apiFetch<TResponse = unknown>(path: string, options?: RequestInit): Promise<TResponse>;
}

declare module '@/lib/apiSchema' {
  import type { z } from 'zod';
  export interface ValidationErrorItem {
    field: string;
    message: string;
  }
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
  export function parseApiResponseData<T>(payload: unknown, dataSchema: z.ZodType<T>): T;
}

declare module '@/lib/auth' {
  export type AuthRole = 'superadmin' | 'admin' | 'manager';
  export function getCurrentUser(role?: AuthRole): { role?: string; userId?: string; libraryId?: string; [key: string]: unknown } | null;
}

declare module '@/lib/display_value' {
  export function displayValue(value: string | number | boolean | null | undefined, fallback?: string): string;
}

declare module '@/lib/errorMonitoring' {
  export interface AdminErrorMonitoringContext {
    module: string;
    digest?: string;
  }
  export function reportAdminError(error: unknown, context: AdminErrorMonitoringContext): void;
}

declare module '@/app/frontend_admin/components/ui/admin-primitives/AdminPrimitiveEmptyState' {
  import type { FC } from 'react';
  export interface AdminEmptyStateProps {
    title: string;
    description?: string;
  }
  const AdminEmptyState: FC<AdminEmptyStateProps>;
  export default AdminEmptyState;
}

declare module '@/app/frontend_admin/admin_navigation/navigation_shell/constants/AdminApplicationRoutes' {
  export const ADMIN_ROUTES: {
    readonly DASHBOARD_REPORTS: string;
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
