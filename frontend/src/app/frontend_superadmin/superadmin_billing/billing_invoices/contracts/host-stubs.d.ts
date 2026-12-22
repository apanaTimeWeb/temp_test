// RESPONSIBILITY: Declare host boundary contracts for billing invoices compatible with repo-wide TypeScript checking.
// FLOW: TypeScript/static validation -> contracts/host-stubs.d.ts -> compile-time host boundary -> feature source.

declare module '@/lib/thermalPrint' { export function printThermal(payload: Record<string, unknown>): void; }

declare module '@/lib/api' {
  type HostApiSuccess<T> = { success: true; message: string; data: T; requestId: string; meta?: { total: number; page: number; limit: number; totalPages: number; hasNextPage: boolean; hasPrevPage: boolean } };
  type HostApiFailure = { success: false; message: string; data: null; error?: string; errorCode: string; statusCode: number; requestId: string; validationErrors?: Array<{ field: string; message: string }> };
  export function createIdempotencyKey(): string;
  export function apiFetch<T = unknown>(endpoint: string, options?: RequestInit): Promise<HostApiSuccess<T> | HostApiFailure>;
}

declare module '@/lib/auth' {
  export type AuthRole = 'superadmin' | 'admin' | 'manager';
  export function getCurrentUser(role?: AuthRole): { role?: string; [key: string]: unknown } | null;
}

declare module '@/lib/logger' {
  export type LogContext = Readonly<Record<string, unknown>>;
  export interface Logger {
    debug(message: string, context?: LogContext): void;
    info(message: string, context?: LogContext): void;
    warn(message: string, context?: LogContext): void;
    error(message: string, context?: LogContext): void;
  }
  export const logger: Logger;
  export function logError(error: unknown, context?: LogContext): void;
  export function logInfo(message: string, context?: LogContext): void;
  export function logWarn(message: string, context?: LogContext): void;
  export function logDebug(message: string, context?: LogContext): void;
}

declare module '@/components/ui/*' {
  import type { ComponentType } from 'react';
  const HostUiComponent: ComponentType<Record<string, unknown>>;
  export default HostUiComponent;
}

declare module '@/lib/socket' {
  export interface SocketLike {
    readonly connected: boolean;
    on(event: string, listener: (payload: unknown) => void): SocketLike;
    off(event: string, listener?: (payload: unknown) => void): SocketLike;
    emit(event: string, payload?: unknown): SocketLike;
    disconnect(): SocketLike;
  }
  export const socket: SocketLike;
  export function getSocket(): SocketLike;
}

declare module '@/lib/display_value' {
  export function displayValue<T extends string | number | boolean>(value: T | null | undefined): T | '—';
  export default displayValue;
}
