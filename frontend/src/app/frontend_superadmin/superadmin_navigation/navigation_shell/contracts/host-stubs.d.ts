// RESPONSIBILITY: Declare host boundary contracts for navigation shell; ambient stubs provide no runtime implementation or authorization.
// FLOW: TypeScript/static validation -> superadmin_navigation/navigation_shell/contracts/host-stubs.d.ts -> compile-time host boundary -> feature source.
/** Leaf-local host boundary declarations for standalone ZIP tooling. */
// Declarations mirror only host imports actually consumed by this leaf; they do not implement runtime behavior.
declare module '@/components/ThemeToggle' { export function ThemeToggle(): import('react').ReactElement; }
declare module '@/lib/auth' {
  export type AuthRole = 'superadmin' | 'admin' | 'manager';
  export interface AuthSessionPayload {
    accessToken?: string;
    refreshToken?: string;
    expiresAt?: string;
    refreshExpiresAt?: string;
    mustChangePassword?: boolean;
    role?: string;
    userId?: string;
    sessionId?: string;
    email?: string;
    displayName?: string;
    name?: string;
    libraryId?: string;
    tenantId?: string;
    branchId?: string | null;
    branchName?: string;
    libraryName?: string;
  }
  export function normalizeAuthRole(value: unknown): AuthRole | null;
  export function inferAuthRoleFromPathOrUrl(pathOrUrl?: string): AuthRole | null;
  export function inferAuthRoleFromContext(requestUrl?: string, explicitRole?: AuthRole): AuthRole | null;
  export function decodeJwtClaims(token: string): Record<string, unknown> | null;
  export function isJwtExpiringSoon(token: string, skewSeconds?: number): boolean;
  export function getRoleStorageKeys(role: AuthRole): {
    readonly authToken: string;
    readonly refreshToken: string;
    readonly user: string;
    readonly mustChangePassword: string;
  };
  export function persistAuthSession(sessionData: AuthSessionPayload): void;
  export function clearAuthState(role?: AuthRole): void;
  export function clearMustChangePassword(role?: AuthRole): void;
  export function getCurrentUser(role?: AuthRole): { role?: string; [key: string]: unknown } | null;
  export function getAuthToken(role?: AuthRole): string | null;
  export function getRefreshToken(role?: AuthRole): string | null;
  export function refreshAuthSession(role?: AuthRole, force?: boolean): Promise<string | null>;
  export function revokeSessionBestEffort(role?: AuthRole): Promise<void>;
}

declare module '@/lib/api' {
  export function apiFetch<T = unknown>(endpoint: string, options?: RequestInit): Promise<import("@/app/frontend_superadmin/superadmin_navigation/navigation_shell/contracts/SuperadminNavigationShellApiResponse").ApiResponse<T>>;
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
