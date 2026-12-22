// contracts/host-stubs.d.ts
// Ambient host contracts aligned 1:1 with host src/lib/* public signatures for standalone compilation.
declare module '@/lib/api' {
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
  export interface ApiSuccess<T> {
    success: true;
    message: string;
    data: T;
    meta?: PaginationMeta;
    requestId: string;
  }
  export interface ApiFailure {
    success: false;
    message: string;
    data: null;
    error?: string;
    errorCode: string;
    statusCode: number;
    requestId: string;
    validationErrors?: ValidationErrorItem[];
  }
  export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;
  export interface ApiFetchOptions extends RequestInit {
    idempotencyKey?: string;
    locale?: string;
  }
  export class ApiResponseError extends Error {
    errorCode?: string;
    statusCode?: number;
    requestId?: string;
    validationErrors?: ValidationErrorItem[];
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
  export function createIdempotencyKey(): string;
  export function apiFetch<T>(endpoint: string | URL | Request, options?: ApiFetchOptions): Promise<ApiResponse<T>>;
}

declare module '@/lib/auth' {
  export type AuthRole = 'superadmin' | 'admin' | 'manager';
  export interface CurrentUserPayload {
    id?: string;
    userId?: string;
    role?: string;
    displayName?: string;
    name?: string;
    libraryId?: string;
    tenantId?: string;
    branchId?: string | null;
    branchName?: string;
    libraryName?: string;
    [key: string]: unknown;
  }
  export function getCurrentUser(role?: AuthRole): CurrentUserPayload | null;
  export function getAuthToken(role?: AuthRole): string | null;
  export function getRefreshToken(role?: AuthRole): string | null;
  export function inferAuthRoleFromContext(requestUrl?: string, explicitRole?: AuthRole): AuthRole | null;
  export function isJwtExpiringSoon(token: string, skewSeconds?: number): boolean;
  export function refreshAuthSession(role?: AuthRole, force?: boolean): Promise<string | null>;
}

declare module '@/lib/logger' {
  export namespace logger {
    export function info(...args: unknown[]): void;
    export function warn(...args: unknown[]): void;
    export function error(...args: unknown[]): void;
  }
}

declare module '@/lib/display_value' {
  export function displayValue(value: unknown, fallback?: string): string;
}

declare module '@/lib/useModalScrollLock' {
  export function useModalScrollLock(isOpen?: boolean): void;
  export default useModalScrollLock;
}

declare module '@/lib/errorMonitoring' {
  export interface AdminErrorMonitoringContext {
    module: string;
    digest?: string;
  }
  export function reportAdminError(error: unknown, context: AdminErrorMonitoringContext): void;
}
