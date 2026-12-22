// contracts/host-stubs.d.ts
// Ambient host contracts enabling standalone compilation and mock testing (<= 7 approved infra contracts).

declare module '@/lib/apiSchema' {
  import type { z } from 'zod';
  export interface ValidationErrorItem { field: string; message: string; }
  export interface PaginationMeta {
    total: number; page: number; limit: number; totalPages: number; hasNextPage: boolean; hasPrevPage: boolean;
  }
  export type ApiMeta = PaginationMeta;
  export const ApiResponseEnvelopeSchema: z.ZodTypeAny;
  export function nonEmptyApiMessage(message: unknown, statusCode?: number, errorCode?: string): string;
  export function normalizeArrayEnvelope<T = unknown>(response: unknown): { data: T[] };
  export interface ApiSuccess<T> { success: true; message: string; data: T; meta?: PaginationMeta; requestId: string; }
  export interface ApiFailure {
    success: false; message: string; data: null; error?: string; errorCode: string; statusCode: number; requestId: string;
    validationErrors?: ValidationErrorItem[];
  }
  export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;
  export class ApiResponseError extends Error {
    public readonly errorCode?: string; public readonly statusCode?: number; public readonly requestId?: string;
    public readonly validationErrors?: ValidationErrorItem[];
    constructor(message: string, options?: { errorCode?: string; statusCode?: number; requestId?: string; validationErrors?: ValidationErrorItem[] });
  }
}

declare module '@/lib/api' {
  import type { ApiFailure, ApiResponse, ApiSuccess } from '@/lib/apiSchema';
  export type ApiFetchOptions = RequestInit & { idempotencyKey?: string };
  export type { ApiFailure, ApiResponse, ApiSuccess };
  export function apiFetch<T>(endpoint: string, options?: ApiFetchOptions): Promise<ApiResponse<T>>;
  export function createIdempotencyKey(): string;
}

declare module '@/lib/auth' {
  export type AuthRole = 'admin' | 'manager' | 'staff' | 'student' | 'parent' | string;
  export interface AuthUser {
    id: string; role: string; tenantId?: string; libraryId?: string; branchId?: string;
    displayName?: string; name?: string; email?: string;
  }
  export function getCurrentUser(role?: AuthRole): AuthUser | null;
  export function getAuthToken(role?: AuthRole): string | null;
  export function getRefreshToken(role?: AuthRole): string | null;
  export function inferAuthRoleFromContext(pathOrUrl?: string, explicitRole?: AuthRole): AuthRole;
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

declare module '@/lib/browserStorage' {
  export type BrowserStorageReadResult =
    | { available: true; value: string | null }
    | { available: false; value: null };
  export function readBrowserStorageItem(key: string): BrowserStorageReadResult;
  export function writeBrowserStorageItem(key: string, value: string): void;
  export function readBrowserSessionStorageItem(key: string): BrowserStorageReadResult;
  export function writeBrowserSessionStorageItem(key: string, value: string): void;
  export function removeBrowserStorageItem(key: string): void;
  export function clearBrowserSessionStorage(): void;
  export function expireBrowserCookie(name: string): void;
}

declare module '@/lib/formValidationFocus' {
  export function focusFirstInvalidFieldInForm(form: HTMLFormElement): void;
}
