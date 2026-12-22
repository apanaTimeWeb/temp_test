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
