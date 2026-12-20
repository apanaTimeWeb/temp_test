// RESPONSIBILITY: Ambient host contract stubs for offline compilation of analytics-platform-reports (Gate 10, Rule 90 Gate 7).
// FLOW: Standalone AI repair / offline tsc verification ONLY — never imported by production runtime code.

export interface CoreVerifiedSuperadminActorStub {
  readonly actorId: string;
  readonly sessionId: string;
  readonly roleId: string;
  permissions: string[];
  readonly requestId: string;
  readonly ipAddress: string;
}

export enum CoreUserRoleStub {
  SUPERADMIN = 'SUPERADMIN',
  PLATFORM_ADMIN = 'PLATFORM_ADMIN',
}

export interface CoreApiSuccessEnvelopeStub<T> {
  readonly success: true;
  readonly data: T;
  readonly timestamp: string;
}

export interface CoreApiFailureEnvelopeStub {
  readonly success: false;
  readonly message: string;
  readonly data: null;
  readonly error: string;
  readonly errorCode: string;
  readonly statusCode: number;
  readonly requestId: string;
}

export type CoreApiResponseEnvelopeStub<T> = CoreApiSuccessEnvelopeStub<T> | CoreApiFailureEnvelopeStub;

export interface CoreHostContractsManifestStub {
  readonly SuperadminJwtAuthGuard: { canActivate(context: unknown): boolean | Promise<boolean> };
  readonly SuperadminRolesGuard: { canActivate(context: unknown): boolean | Promise<boolean> };
  readonly SuperadminIdempotencyInterceptor: { intercept(context: unknown, next: unknown): unknown };
  readonly SuperadminResponseInterceptor: { intercept(context: unknown, next: unknown): unknown };
  readonly SuperadminValidationPipe: { transform(value: unknown, metadata?: unknown): unknown };
  readonly resolveVerifiedSuperadminActor: (req?: {
    user?: Record<string, unknown>;
    headers?: Record<string, string | string[] | undefined>;
    ip?: string;
  }) => CoreVerifiedSuperadminActorStub;
  readonly assertSuperadminActor: (
    actor: { actorId?: string; roleId?: string; permissions?: readonly string[] } | undefined,
    requiredPermission?: string,
    errorCode?: string,
  ) => void;
}
