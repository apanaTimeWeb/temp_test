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
