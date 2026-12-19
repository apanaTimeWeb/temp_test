/** Ambient host infrastructure declarations matched 1:1 with real host src/lib/* signatures. */
declare module '@/lib/api' {
  export interface ApiFetchOptions extends RequestInit {
    idempotencyKey?: string;
    locale?: string;
  }
  export function apiFetch(input: string | URL | Request, init?: ApiFetchOptions): Promise<Response>;
}

declare module '@/lib/auth' {
  export interface AuthSessionPayload {
    sessionId?: string;
    accessToken?: string;
    refreshToken?: string;
    userId?: string;
    email?: string;
    displayName?: string;
    role?: string;
    expiresAt?: string;
    refreshExpiresAt?: string;
    mustChangePassword?: boolean;
    [key: string]: unknown;
  }
  export function persistAuthSession(payload: AuthSessionPayload): void;
}

declare module '@/lib/env' {
  export interface PublicAuthRuntimeConfig {
    NODE_ENV: 'development' | 'test' | 'production';
    NEXT_PUBLIC_AUTH_LOGIN_PATH: string;
    NEXT_PUBLIC_AUTH_REFRESH_PATH: string;
    NEXT_PUBLIC_AUTH_LOGOUT_PATH: string;
    NEXT_PUBLIC_AUTH_SIGNUP_PATH: string;
    NEXT_PUBLIC_AUTH_FORGOT_PASSWORD_PATH: string;
    NEXT_PUBLIC_AUTH_RESET_PASSWORD_PATH: string;
  }
  export function getPublicAuthRuntimeConfig(): PublicAuthRuntimeConfig;
}

declare module '@/lib/formValidationFocus' {
  export function focusFirstInvalidFieldInForm(form: HTMLFormElement | null): HTMLElement | null;
}

declare module '@/lib/logger' {
  export namespace logger {
    function info(...args: unknown[]): void;
    function warn(...args: unknown[]): void;
    function error(...args: unknown[]): void;
  }
}

declare module '@/lib/socket' {
  export namespace socket {
    function on(event: string, handler: (...args: unknown[]) => void): unknown;
    function off(event: string, handler?: (...args: unknown[]) => void): unknown;
    function emit(event: string, ...args: unknown[]): unknown;
  }
}

declare module '@/lib/display_value' {
  export function displayValue(value: unknown, fallback?: string): string;
}

declare module '@/components/ui/*' {
  export default function Component(props: Record<string, unknown>): import('react').ReactElement;
}

declare module '@/infrastructure/msw/browser' {
  export const worker: { use: (...handlers: unknown[]) => void };
}
