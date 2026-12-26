/**
 * Exact 1:1 ambient host contracts for standalone typechecking of communication_whatsapp_templates.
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
}

declare module '@/lib/auth' {
  export type AuthRole = 'superadmin' | 'admin' | 'manager';
  export function getCurrentUser(
    role?: AuthRole,
  ): { id?: string; role?: string; userId?: string; tenantId?: string | null; libraryId?: string; libraryName?: string; [key: string]: unknown } | null;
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

declare module '@/lib/errorMonitoring' {
  export function reportAdminError(error: unknown, context?: Record<string, unknown>): void;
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
  import type * as React from 'react';
  export interface AdminErrorBoundaryProps {
    children: React.ReactNode;
    title?: string;
    description?: string;
    retryLabel?: string;
  }
  export default function AdminErrorBoundary(props: AdminErrorBoundaryProps): React.ReactElement | null;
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
