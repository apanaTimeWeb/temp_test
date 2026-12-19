// Ambient host contracts for standalone compilation of admin_navigation/navigation_shell.
// Signatures MUST stay 1:1 with real host src/lib/* exports to avoid shadowing in monorepo builds.
declare module '@/lib/apiSchema' {
  export interface ApiSuccess<T> {
    success: true;
    message: string;
    data: T;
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
  }
  export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;
}

declare module '@/lib/api' {
  export interface ApiFetchOptions extends RequestInit {
    idempotencyKey?: string;
    locale?: string;
  }
  export function createIdempotencyKey(): string;
  export function apiFetch<T = unknown>(endpoint: string | URL | Request, options?: ApiFetchOptions): Promise<T>;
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
