// RESPONSIBILITY: Ambient host contract stubs for offline compilation of analytics-billing-reports (Gate 10, Rule 90 Gate 7).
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

export interface CoreGuardContractStub {
  canActivate(context: unknown): boolean | Promise<boolean>;
}

export interface CoreInterceptorContractStub {
  intercept(context: unknown, next: unknown): unknown;
}

export interface CorePipeContractStub {
  transform(value: unknown, metadata?: unknown): unknown;
}

export interface CoreHostContractsManifestStub {
  readonly SuperadminJwtAuthGuard: CoreGuardContractStub;
  readonly SuperadminRolesGuard: CoreGuardContractStub;
  readonly SuperadminIdempotencyInterceptor: CoreInterceptorContractStub;
  readonly SuperadminResponseInterceptor: CoreInterceptorContractStub;
  readonly SuperadminValidationPipe: CorePipeContractStub;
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
