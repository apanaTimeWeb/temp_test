// contracts/host-stubs.d.ts
// Ambient host contracts matching approved host signatures for standalone compilation and mock testing.
declare module '@/lib/api' {
  export interface ValidationErrorItem { field: string; message: string; }
  export interface PaginationMeta {
    total: number; page: number; limit: number; totalPages: number; hasNextPage: boolean; hasPrevPage: boolean;
  }
  export interface ApiSuccess<T> {
    success: true; message: string; data: T; meta?: PaginationMeta; requestId: string;
  }
  export interface ApiFailure {
    success: false; message: string; data: null; error?: string; errorCode: string; statusCode: number; requestId: string; validationErrors?: ValidationErrorItem[];
  }
  export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;
  export interface ApiFetchOptions extends RequestInit { idempotencyKey?: string; locale?: string; }
  export class ApiResponseError extends Error {
    readonly errorCode?: string; readonly statusCode?: number; readonly requestId?: string; readonly validationErrors?: ValidationErrorItem[];
    constructor(message: string, options?: { errorCode?: string; statusCode?: number; requestId?: string; validationErrors?: ValidationErrorItem[] });
  }
  export function createIdempotencyKey(): string;
  export function apiFetch<T>(endpoint: string | URL | Request, options?: ApiFetchOptions): Promise<ApiResponse<T>>;
}

declare module '@/lib/auth' {
  export type AuthRole = 'superadmin' | 'admin' | 'manager';
  export interface CurrentUserPayload {
    id?: string; userId?: string; email?: string; displayName?: string; name?: string; role?: string;
    libraryId?: string; tenantId?: string; branchId?: string | null; permissions?: string[]; [key: string]: unknown;
  }
  export function getCurrentUser(role?: AuthRole): CurrentUserPayload | null;
  export function getAuthToken(role?: AuthRole): string | null;
  export function getRefreshToken(role?: AuthRole): string | null;
  export function inferAuthRoleFromContext(pathOrUrl?: string, explicitRole?: AuthRole): AuthRole | null;
  export function isJwtExpiringSoon(token: string, skewSeconds?: number): boolean;
  export function refreshAuthSession(role?: AuthRole, force?: boolean): Promise<string | null>;
}

declare module '@/lib/logger' {
  export const logger: {
    info: (message: string, ...args: unknown[]) => void;
    error: (message: string, ...args: unknown[]) => void;
    warn: (message: string, ...args: unknown[]) => void;
    debug: (message: string, ...args: unknown[]) => void;
  };
}

declare module '@/lib/display_value' {
  export function displayValue(value: unknown): string;
}

declare module '@/lib/useModalScrollLock' {
  export function useModalScrollLock(isLocked: boolean): void;
}

declare module '@/lib/errorMonitoring' {
  export function reportAdminError(error: unknown, context?: Record<string, unknown>): void;
}

declare module '@/components/ui/combobox/SearchableCombobox' {
  import type React from 'react';
  export interface ComboboxOption { value: string; label: string; subLabel?: string; badge?: string; disabled?: boolean; }
  export interface SearchableComboboxProps {
    options: ComboboxOption[]; value?: string; onChange: (value: string) => void;
    placeholder?: string; searchPlaceholder?: string; disabled?: boolean; clearable?: boolean; className?: string; id?: string;
    'aria-label'?: string; 'aria-invalid'?: boolean; 'aria-describedby'?: string; 'data-testid'?: string;
    countLabel?: string; search?: string; onSearchChange?: (search: string) => void;
  }
  export const SearchableCombobox: React.FC<SearchableComboboxProps>;
}
