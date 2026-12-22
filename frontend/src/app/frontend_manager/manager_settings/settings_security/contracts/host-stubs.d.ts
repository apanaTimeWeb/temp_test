// contracts/host-stubs.d.ts
// Ambient host contracts enabling standalone compilation and mock testing.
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
  export const ApiResponseEnvelopeSchema: {
    parse: (value: unknown) => ApiResponse<unknown>;
    safeParse: (value: unknown) => { success: true; data: ApiResponse<unknown> } | { success: false; error: unknown };
  };
  export class ApiResponseError extends Error {
    readonly errorCode?: string;
    readonly statusCode?: number;
    readonly requestId?: string;
    readonly validationErrors?: ValidationErrorItem[];
    constructor(message: string, options?: { errorCode?: string; statusCode?: number; requestId?: string; validationErrors?: ValidationErrorItem[] });
  }
  export function nonEmptyApiMessage(message: unknown, statusCode?: number, errorCode?: string): string;
}

declare module '@/lib/api' {
  import type { ApiResponse } from '@/lib/apiSchema';
  export type { ApiResponse };
  export interface ApiFetchOptions extends RequestInit {
    idempotencyKey?: string;
  }
  export function apiFetch<T>(endpoint: string, options?: ApiFetchOptions): Promise<ApiResponse<T>>;
  export function createIdempotencyKey(): string;
}

declare module '@/lib/auth' {
  export type AuthRole = 'superadmin' | 'admin' | 'manager' | 'staff' | 'student';
  export interface CurrentUserPayload {
    displayName?: string;
    name?: string;
    email?: string;
    branchName?: string;
    libraryName?: string;
    [key: string]: unknown;
  }
  export function getCurrentUser(role?: AuthRole): CurrentUserPayload | null;
  export function clearMustChangePassword(role?: AuthRole): void;
  export function inferAuthRoleFromContext(requestUrl?: string, explicitRole?: AuthRole): AuthRole | null;
  export function isJwtExpiringSoon(token: string, skewSeconds?: number): boolean;
  export function getAuthToken(role?: AuthRole): string | null;
  export function getRefreshToken(role?: AuthRole): string | null;
  export function refreshAuthSession(role?: AuthRole, force?: boolean): Promise<string | null>;
}

declare module '@/lib/formValidationFocus' {
  export function scrollAndFocusElement(element: HTMLElement | null): void;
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
