// contracts/host-stubs.d.ts
// Ambient host contracts enabling standalone compilation and mock testing.
declare module '@/lib/api' {
  export interface ApiSuccess<T> {
    success: true;
    message: string;
    data: T;
    meta?: { total: number; page: number; limit: number; totalPages: number; hasNextPage: boolean; hasPrevPage: boolean };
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
    validationErrors?: Array<{ field: string; message: string }>;
  }
  export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;
  export interface ApiFetchOptions extends RequestInit {
    idempotencyKey?: string;
  }
  export function apiFetch<T>(endpoint: string, options?: ApiFetchOptions): Promise<ApiResponse<T>>;
  export function createIdempotencyKey(): string;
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

declare module '@/lib/auth' {
  export type AuthRole = 'superadmin' | 'admin' | 'manager';
  export interface AuthUserSummary {
    id?: string;
    displayName?: string;
    name?: string;
    email?: string;
    branchName?: string;
    libraryName?: string;
    libraryId?: string;
    tenantId?: string;
    branchId?: string | null;
  }
  export function getCurrentUser(role?: AuthRole): AuthUserSummary | null;
  export function clearAuthState(role?: AuthRole): void;
  export function revokeSessionBestEffort(role?: AuthRole): Promise<void>;
  export function inferAuthRoleFromContext(requestUrl?: string, explicitRole?: AuthRole): AuthRole | null;
  export function isJwtExpiringSoon(token: string, skewSeconds?: number): boolean;
  export function getAuthToken(role?: AuthRole): string | null;
  export function getRefreshToken(role?: AuthRole): string | null;
  export function refreshAuthSession(role?: AuthRole, force?: boolean): Promise<string | null>;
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

// Host-owned theme toggle: the shell renders it without props.
declare module '@/components/ThemeToggle' {
  import type React from 'react';
  export const ThemeToggle: React.FC;
}
