// RESPONSIBILITY: Orchestrates public auth sign-in verification, lockout check, idempotency, and session creation.
// FLOW: PublicAuthSignInCommandController -> PublicAuthSignInService -> Read/SessionRead/Write Repositories -> Master PG
import { randomUUID } from 'node:crypto';
import { HttpException, HttpStatus, Inject, Injectable, Logger, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectDataSource } from '@nestjs/typeorm';
import { CoreAuthorizationContextService } from '@/core/authorization/services/core-authorization-context.service.js';
import { PUBLIC_AUTH_SIGN_IN_EVENTS } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-constants/public-auth-sign-in-events.constants.js';
import {
  PUBLIC_AUTH_ROLE_PRIORITY,
  PUBLIC_AUTH_SIGN_IN_AUDIT_ACTIONS,
  PUBLIC_AUTH_SIGN_IN_LOCKOUT_MAX_ATTEMPTS,
  PUBLIC_AUTH_SIGN_IN_LOCKOUT_WINDOW_MINUTES,
  PublicAuthSignInRole,
  type PublicAuthRole,
} from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-constants/public-auth-sign-in.constants.js';
import {
  hashSignInPasswordSync,
  readSignInRuntimeConfig,
  verifySignInPasswordAsync,
  verifySignInPasswordSync,
} from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-domain/public-auth-sign-in-runtime.helper.js';
import { issueSessionTokenPair } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-domain/public-auth-sign-in-session-pair.helper.js';
import { isIpAllowedByPolicy, maskAttemptedEmail, parseUserAgentMetadata, resolveSafeClientLocation } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-domain/public-auth-sign-in-policy.helper.js';
import {
  hashSessionSecret,
  signMfaChallengeJwt,
  verifyMfaChallengeJwt,
} from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-domain/public-auth-sign-in-token.helper.js';
import { decryptMfaSecret } from '@/core/identity/helpers/core-mfa-cipher.helper.js';
import {
  decryptSecretEnvelope,
  resolveVaultKey,
} from '@/core/security/core-secret-vault.helper.js';
import {
  consumeMfaRecoveryCode,
  verifyTotpCode,
} from '@/core/security/core-totp.helper.js';
import { PublicAuthMfaVerifyRequestDto } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-dto/public-auth-mfa-verify-request.dto.js';
import {
  resolveSignInRequestId,
  sortSignInLockKeys,
  validateSignInDto,
  validateSignInIdempotencyHeader,
} from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-domain/public-auth-sign-in-validation.helper.js';
import { PublicAuthSignInRequestDto } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-dto/public-auth-sign-in-request.dto.js';
import {
  PublicAuthSignInAccountInactiveException,
  PublicAuthSignInAccountLockedException,
  PublicAuthSignInDatabaseUnavailableException,
  PublicAuthSignInIdempotencyConflictException,
  PublicAuthSignInInvalidCredentialsException,
  PublicAuthSignInIpNotAllowedException,
  PublicAuthSignInLibraryInactiveException,
  PublicAuthSignInMfaEnrollmentRequiredException,
  PublicAuthSignInPasswordExpiredException,
  PublicAuthSignInRoleNotAssignedException,
  PublicAuthSignInTransactionFailedException,
  PublicAuthSignInValidationException,
} from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-exceptions/public-auth-sign-in.exceptions.js';
import { PublicAuthSignInMapper } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-mappers/public-auth-sign-in.mapper.js';
import { PublicAuthSignInReadRepository } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-repositories/public-auth-sign-in-read.repository.js';
import { PublicAuthSignInSessionReadRepository } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-repositories/public-auth-sign-in-session-read.repository.js';
import { PublicAuthSignInWriteRepository } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-repositories/public-auth-sign-in-write.repository.js';
import { PublicAuthSignInSessionRefreshService } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-services/public-auth-sign-in-session-refresh.service.js';
import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { PublicAuthSignInResponseDto } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-dto/public-auth-sign-in-response.dto.js';
import type { SignInExecutionOptions } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-types/public-auth-sign-in.types.js';

type WarmCachePayload = { actorId: string; sessionId: string; role: string; expiresAtMs: number; libraryId?: string; branchId?: string; permissions: string[] };
// Pre-computed dummy scrypt hash (random salt + 64-byte digest) for constant-time unknown-user rejection.
const DUMMY_PASSWORD_HASH = '0123456789abcdef0123456789abcdef:' + '0'.repeat(128);

/**
 * Handles password verification, 5-strike lockout enforcement, payload-bound idempotency,
 * authoritative role & active-library verification, signed access+refresh token issuance, and durable outbox events.
 */
@Injectable()
export class PublicAuthSignInService {
  private readonly logger = new Logger(PublicAuthSignInService.name);
  private readonly sessionRefresh: PublicAuthSignInSessionRefreshService;

  constructor(
    @Optional() @InjectDataSource() private readonly dataSource?: DataSource,
    @Optional() private readonly readRepository: PublicAuthSignInReadRepository = new PublicAuthSignInReadRepository(),
    @Optional() private readonly writeRepository: PublicAuthSignInWriteRepository = new PublicAuthSignInWriteRepository(),
    @Optional() private readonly mapper: PublicAuthSignInMapper = new PublicAuthSignInMapper(),
    @Optional() private readonly configService?: ConfigService,
    @Optional() @Inject(CoreAuthorizationContextService) private readonly authContext?: CoreAuthorizationContextService,
    @Optional() sessionRefreshService?: PublicAuthSignInSessionRefreshService,
    @Optional() private readonly sessionReadRepository: PublicAuthSignInSessionReadRepository = new PublicAuthSignInSessionReadRepository(),
  ) {
    this.sessionRefresh =
      sessionRefreshService ??
      new PublicAuthSignInSessionRefreshService(dataSource, readRepository, writeRepository, mapper, configService, authContext, sessionReadRepository);
  }

  /** Hashes a plaintext password using scrypt with a random 16-byte salt (`salt:hex`). */
  static hashPassword(password: string): string {
    return hashSignInPasswordSync(password);
  }

  /** Verifies a plaintext password synchronously against a stored `salt:hex` scrypt digest. */
  static verifyPassword(password: string, storedHash: string): boolean {
    return verifySignInPasswordSync(password, storedHash);
  }

  private validateInput(rawInput: unknown, idempotencyKey?: string): { dto: PublicAuthSignInRequestDto; trimmedKey: string | null } {
    const trimmedKey = validateSignInIdempotencyHeader(idempotencyKey);
    const dto = validateSignInDto(PublicAuthSignInRequestDto, rawInput, 'Invalid sign-in payload');
    if (dto.email.trim().length === 0) {
      throw new PublicAuthSignInValidationException('Email must not be blank', { email: ['Email must not be blank'] });
    }
    return { dto, trimmedKey };
  }

  private async recordFailedAttemptDurably(userId: string | null, failureReason: string, emailSha256: string, requestId: string, libraryId?: string | null, attemptedEmailMasked?: string | null, ipAddress?: string | null, clientMeta?: { device: string; browser: string }, location?: string | null): Promise<void> {
    if (!this.dataSource || !this.dataSource.isInitialized) return;
    try {
      await this.writeRepository.recordAttempt(this.dataSource.manager, { userId, libraryId: libraryId ?? null, attemptedEmailMasked: attemptedEmailMasked ?? null, status: 'FAILED', failureReason, ipAddress: ipAddress ?? null, device: clientMeta?.device ?? null, browser: clientMeta?.browser ?? null, location: location ?? null });
      await this.writeRepository.insertOutboxEvent(this.dataSource.manager, {
        eventType: PUBLIC_AUTH_SIGN_IN_EVENTS.LOGIN_FAILED,
        aggregateId: userId ?? randomUUID(),
        payload: { userId, libraryId: libraryId ?? null, emailSha256, failureReason, requestId },
      });
    } catch (err) {
      this.logger.warn(`SIGN_IN.FAILED_ATTEMPT_PERSIST_ERROR requestId=${requestId} type=${err instanceof Error ? err.name : 'UnknownError'}`);
    }
  }

  private async warmCachePostCommit(payload: WarmCachePayload | null, requestId: string): Promise<void> {
    if (!payload || !this.authContext) return;
    try {
      await this.authContext.warmAfterLogin(payload);
    } catch (err) {
      this.logger.warn(`SIGN_IN.CACHE_WARM_FAILED requestId=${requestId} type=${err instanceof Error ? err.name : 'UnknownError'}`);
    }
  }

  /** Authenticates a user and creates an active session in `public.user_sessions`. */
  async login(rawInput: unknown, idempotencyKey?: string, options?: SignInExecutionOptions): Promise<ApiSuccess<PublicAuthSignInResponseDto>> {
    const { dto, trimmedKey } = this.validateInput(rawInput, idempotencyKey);
    if (!this.dataSource || !this.dataSource.isInitialized) throw new PublicAuthSignInDatabaseUnavailableException();

    const requestId = resolveSignInRequestId(options?.requestId);
    const emailKey = dto.email.trim().toLowerCase();
    const emailSha256 = hashSessionSecret(emailKey);
    const requestFingerprint = hashSessionSecret(JSON.stringify({ email: emailKey, passwordDigest: hashSessionSecret(dto.password), role: dto.role ?? 'AUTO' }));
    const runtimeConfig = readSignInRuntimeConfig(this.configService);

    let failureToRecord: { userId: string | null; libraryId?: string | null; reason: string; error: HttpException } | null = null;
    const maskedEmail = maskAttemptedEmail(emailKey);
    const clientMeta = parseUserAgentMetadata(options?.userAgent);
    const clientLocation = options?.location ?? resolveSafeClientLocation(options?.ipAddress, options?.headers);
    let replayed = false;
    let warmPayload: WarmCachePayload | null = null;
    let result: ApiSuccess<PublicAuthSignInResponseDto>;

    try {
      result = await this.dataSource.transaction(async (manager) => {
        await this.writeRepository.applyTransactionTimeout(manager);
        for (const lockKey of sortSignInLockKeys([...(trimmedKey ? [`auth:login:idem:${trimmedKey}`] : []), `auth:login:email:${emailSha256}`])) {
          await this.writeRepository.acquireAdvisoryLock(manager, lockKey);
        }

        if (trimmedKey) {
          const existing = await this.sessionReadRepository.findIdempotencyRecord(manager, trimmedKey, 'POST:/auth/login');
          if (existing) {
            if (existing.requestFingerprint !== requestFingerprint) throw new PublicAuthSignInIdempotencyConflictException();
            if (existing.responsePayload && typeof existing.responsePayload === 'object') {
              const cached = existing.responsePayload as ApiSuccess<PublicAuthSignInResponseDto>;
              // SEC-08: Never return redacted placeholders as a valid 200 login session.
              if (cached.data?.accessToken === '[REDACTED]' || cached.data?.refreshToken === '[REDACTED]') {
                throw new PublicAuthSignInIdempotencyConflictException();
              }
              replayed = true;
              return cached;
            }
          }
        }

        const platformIpAllowed = typeof this.readRepository.evaluatePlatformIpRules === 'function'
          ? await this.readRepository.evaluatePlatformIpRules(manager, options?.ipAddress)
          : true;
        if (!platformIpAllowed) {
          failureToRecord = { userId: null, reason: 'IP_NOT_ALLOWED', error: new PublicAuthSignInIpNotAllowedException() };
          return null as unknown as ApiSuccess<PublicAuthSignInResponseDto>;
        }
        const platformLoginPolicy = typeof this.readRepository.findPlatformLoginPolicy === 'function'
          ? await this.readRepository.findPlatformLoginPolicy(manager)
          : null;
        const effectiveLockoutWindow = platformLoginPolicy?.lockDurationMinutes ?? PUBLIC_AUTH_SIGN_IN_LOCKOUT_WINDOW_MINUTES;
        const platformMaxAttempts = platformLoginPolicy?.maxFailed ?? PUBLIC_AUTH_SIGN_IN_LOCKOUT_MAX_ATTEMPTS;

        const user = await this.readRepository.findUserByEmail(manager, emailKey);
        if (!user) {
          await verifySignInPasswordAsync(dto.password, DUMMY_PASSWORD_HASH);
          failureToRecord = { userId: null, reason: 'INVALID_CREDENTIALS', error: new PublicAuthSignInInvalidCredentialsException() };
          return null as unknown as ApiSuccess<PublicAuthSignInResponseDto>;
        }
        const recentFailures = await this.readRepository.countRecentFailedAttempts(manager, user.id, effectiveLockoutWindow);
        let preloadedPolicy: Awaited<ReturnType<PublicAuthSignInReadRepository['findSecurityPolicy']>> | undefined;
        let preloadedLibraryId: string | null = null;
        if (recentFailures >= platformMaxAttempts) {
          let effectivePreCheckLimit = platformMaxAttempts;
          if (dto.role && dto.role !== PublicAuthSignInRole.SUPERADMIN && typeof this.readRepository.findAuthorizationClaimsByUserAndRole === 'function' && typeof this.readRepository.findSecurityPolicy === 'function') {
            const preClaims = await this.readRepository.findAuthorizationClaimsByUserAndRole(manager, user.id, dto.role);
            preloadedLibraryId = preClaims.libraryId ?? null;
            if (preClaims.libraryId) {
              try {
                preloadedPolicy = await this.readRepository.findSecurityPolicy(manager, preClaims.libraryId);
                if (preloadedPolicy && preloadedPolicy.maxFailedAttempts >= 1) {
                  effectivePreCheckLimit = Math.min(platformMaxAttempts, Math.max(3, preloadedPolicy.maxFailedAttempts));
                }
              } catch (err) {
                const pgCode = (err as { code?: string; driverError?: { code?: string } } | null)?.code ?? (err as { driverError?: { code?: string } } | null)?.driverError?.code;
                if (pgCode !== '42P01') throw err;
                preloadedPolicy = null;
              }
            }
          }
          if (recentFailures >= effectivePreCheckLimit) {
            failureToRecord = { userId: user.id, libraryId: preloadedLibraryId, reason: 'ACCOUNT_LOCKED', error: new PublicAuthSignInAccountLockedException() };
            return null as unknown as ApiSuccess<PublicAuthSignInResponseDto>;
          }
        }
        if (!(user.passwordHash ? await verifySignInPasswordAsync(dto.password, user.passwordHash) : false)) {
          failureToRecord = { userId: user.id, libraryId: null, reason: 'INVALID_CREDENTIALS', error: new PublicAuthSignInInvalidCredentialsException() };
          return null as unknown as ApiSuccess<PublicAuthSignInResponseDto>;
        }
        if (user.status.toUpperCase() !== 'ACTIVE') {
          failureToRecord = { userId: user.id, libraryId: null, reason: `ACCOUNT_${user.status.toUpperCase()}`, error: new PublicAuthSignInAccountInactiveException(user.status) };
          return null as unknown as ApiSuccess<PublicAuthSignInResponseDto>;
        }
        if (typeof this.readRepository.isUserPasswordExpired === 'function' && (await this.readRepository.isUserPasswordExpired(manager, user.id))) {
          failureToRecord = {
            userId: user.id,
            libraryId: null,
            reason: 'PASSWORD_EXPIRED',
            error: new PublicAuthSignInPasswordExpiredException(),
          };
          return null as unknown as ApiSuccess<PublicAuthSignInResponseDto>;
        }

        const assignedRoles = await this.readRepository.findAssignedRolesByUserId(manager, user.id);
        const effectiveRole: PublicAuthRole | undefined = dto.role
          ? (assignedRoles.includes(dto.role) ? dto.role : undefined)
          : PUBLIC_AUTH_ROLE_PRIORITY.find((candidate) => assignedRoles.includes(candidate));
        if (!effectiveRole) {
          failureToRecord = { userId: user.id, libraryId: null, reason: 'ROLE_NOT_ASSIGNED', error: new PublicAuthSignInRoleNotAssignedException() };
          return null as unknown as ApiSuccess<PublicAuthSignInResponseDto>;
        }
        const authClaims =
          typeof this.readRepository.findAuthorizationClaimsByUserAndRole === 'function'
            ? await this.readRepository.findAuthorizationClaimsByUserAndRole(manager, user.id, effectiveRole)
            : { permissions: [] };
        let policy: Awaited<ReturnType<PublicAuthSignInReadRepository['findSecurityPolicy']>> = preloadedPolicy ?? null;
        if (preloadedPolicy === undefined && effectiveRole !== PublicAuthSignInRole.SUPERADMIN && authClaims.libraryId && typeof this.readRepository.findSecurityPolicy === 'function') {
          try {
            policy = await this.readRepository.findSecurityPolicy(manager, authClaims.libraryId);
          } catch (err) {
            const pgCode = (err as { code?: string; driverError?: { code?: string } } | null)?.code ?? (err as { driverError?: { code?: string } } | null)?.driverError?.code;
            if (pgCode !== '42P01') throw err;
            this.logger.warn(`SIGN_IN.SECURITY_POLICY_TABLE_MISSING libraryId=${authClaims.libraryId} requestId=${requestId}`);
          }
        }
        const maxAttempts = policy && policy.maxFailedAttempts >= 1
          ? Math.min(platformMaxAttempts, Math.max(3, policy.maxFailedAttempts))
          : platformMaxAttempts;
        if (recentFailures >= maxAttempts) {
          failureToRecord = { userId: user.id, libraryId: authClaims.libraryId ?? null, reason: 'ACCOUNT_LOCKED', error: new PublicAuthSignInAccountLockedException() };
          return null as unknown as ApiSuccess<PublicAuthSignInResponseDto>;
        }
        if (policy && !isIpAllowedByPolicy(options?.ipAddress, policy.ipAllowlist)) {
          failureToRecord = { userId: user.id, libraryId: authClaims.libraryId ?? null, reason: 'IP_NOT_ALLOWED', error: new PublicAuthSignInIpNotAllowedException() };
          return null as unknown as ApiSuccess<PublicAuthSignInResponseDto>;
        }
        if (effectiveRole !== PublicAuthSignInRole.SUPERADMIN && authClaims.libraryId && !(await this.readRepository.isLibraryActive(manager, authClaims.libraryId))) {
          failureToRecord = { userId: user.id, libraryId: authClaims.libraryId, reason: 'LIBRARY_INACTIVE', error: new PublicAuthSignInLibraryInactiveException() };
          return null as unknown as ApiSuccess<PublicAuthSignInResponseDto>;
        }
        const platformMfaPolicy = typeof this.readRepository.findPlatformMfaPolicy === 'function'
          ? await this.readRepository.findPlatformMfaPolicy(manager)
          : null;
        if (user.mfaEnabled && user.mfaSecretEncrypted) {
          const mfaChallengeToken = signMfaChallengeJwt(
            { sub: user.id, email: user.email, role: effectiveRole, libraryId: authClaims.libraryId, branchId: authClaims.branchId, ttlMinutes: 5 },
            runtimeConfig.jwtSecret,
          );
          const challengeExpiresAt = new Date(Date.now() + 5 * 60_000).toISOString();
          return {
            success: true,
            message: 'AUTH.MFA_REQUIRED',
            data: this.mapper.toResponseDto({
              sessionId: '00000000-0000-0000-0000-000000000000',
              accessToken: '',
              refreshToken: '',
              userId: user.id,
              email: user.email,
              displayName: user.displayName,
              role: effectiveRole,
              expiresAt: challengeExpiresAt,
              refreshExpiresAt: challengeExpiresAt,
              idempotencyKey: trimmedKey,
              mustChangePassword: Boolean(user.isTemporaryPassword),
              mfaRequired: true,
              mfaChallengeToken,
            }),
            requestId,
            statusCode: HttpStatus.OK,
          };
        }
        let mfaEnrollmentRequired = false;
        const platformMfaForced = Boolean(
          platformMfaPolicy?.enabled &&
          (effectiveRole === PublicAuthSignInRole.SUPERADMIN
            ? (platformMfaPolicy.requireForSuperadmins ?? true)
            : Boolean(platformMfaPolicy.requireForAdmins)),
        );
        if (policy?.mfaRequired || platformMfaForced) {
          if (effectiveRole === PublicAuthSignInRole.ADMIN || effectiveRole === PublicAuthSignInRole.MANAGER) {
            mfaEnrollmentRequired = true;
          } else {
            failureToRecord = {
              userId: user.id,
              libraryId: authClaims.libraryId ?? null,
              reason: 'MFA_ENROLLMENT_REQUIRED',
              error: new PublicAuthSignInMfaEnrollmentRequiredException(),
            };
            return null as unknown as ApiSuccess<PublicAuthSignInResponseDto>;
          }
        }

        const timezone =
          authClaims.libraryId && typeof this.readRepository.findLibraryTimezone === 'function'
            ? await this.readRepository.findLibraryTimezone(manager, authClaims.libraryId)
            : 'Asia/Kolkata';
        const orgNames =
          authClaims.libraryId && typeof this.readRepository.findLibraryAndBranchNames === 'function'
            ? await this.readRepository.findLibraryAndBranchNames(manager, authClaims.libraryId, authClaims.branchId)
            : {};

        const sessionId = randomUUID();
        const issued = issueSessionTokenPair(
          {
            userId: user.id, sessionId, email: user.email, displayName: user.displayName, role: effectiveRole,
            libraryId: authClaims.libraryId, branchId: authClaims.branchId, idempotencyKey: trimmedKey,
            mustChangePassword: Boolean(user.isTemporaryPassword),
            mfaEnrollmentRequired,
            timezone,
            ...orgNames,
          },
          runtimeConfig,
        );
        const tenantTimeoutMin = policy && policy.sessionTimeoutMinutes > 0 ? policy.sessionTimeoutMinutes : Number.POSITIVE_INFINITY;
        const platformTimeoutMin = platformLoginPolicy && platformLoginPolicy.sessionTimeoutMinutes > 0 ? platformLoginPolicy.sessionTimeoutMinutes : Number.POSITIVE_INFINITY;
        const effectiveTimeoutMin = Math.min(tenantTimeoutMin, platformTimeoutMin);
        const policyExpiryMs = Number.isFinite(effectiveTimeoutMin) ? Date.now() + effectiveTimeoutMin * 60_000 : Number.POSITIVE_INFINITY;
        const effectiveExpiryIso = new Date(Math.min(Date.parse(issued.refreshExpiresAt), policyExpiryMs)).toISOString();

        await this.writeRepository.createSession(manager, { sessionId, userId: user.id, expiresAtIso: effectiveExpiryIso, sessionTokenHash: issued.sessionTokenHash, ipAddress: options?.ipAddress ?? null, device: clientMeta.device, browser: clientMeta.browser, location: clientLocation });
        await this.writeRepository.recordAttempt(manager, { userId: user.id, libraryId: authClaims.libraryId ?? null, attemptedEmailMasked: maskedEmail, status: 'SUCCESS', failureReason: null, ipAddress: options?.ipAddress ?? null, device: clientMeta.device, browser: clientMeta.browser, location: clientLocation });
        await this.writeRepository.insertOutboxEvent(manager, { eventType: PUBLIC_AUTH_SIGN_IN_EVENTS.SESSION_CREATED, aggregateId: sessionId, payload: { sessionId, userId: user.id, role: effectiveRole, expiresAt: effectiveExpiryIso } });
        await this.writeRepository.insertAuditLog(manager, { actorId: user.id, actorRole: effectiveRole.toUpperCase(), operation: PUBLIC_AUTH_SIGN_IN_AUDIT_ACTIONS.SESSION_CREATED, resourceType: 'user_session', resourceId: sessionId, requestId, detail: mfaEnrollmentRequired ? 'Restricted MFA-enrollment session issued' : 'Authenticated user session issued', newValue: { sessionId, role: effectiveRole, expiresAt: effectiveExpiryIso, ...(mfaEnrollmentRequired ? { mfaEnrollmentRequired: true } : {}) } });

        const apiSuccess: ApiSuccess<PublicAuthSignInResponseDto> = {
          success: true, message: 'AUTH.SIGN_IN_SUCCESS', data: this.mapper.toResponseDto({ ...issued.sessionDomain, refreshExpiresAt: effectiveExpiryIso }),
          requestId, statusCode: HttpStatus.OK,
        };
        if (trimmedKey) {
          const redactedResponse: ApiSuccess<PublicAuthSignInResponseDto> = { ...apiSuccess, data: { ...apiSuccess.data, accessToken: '[REDACTED]', refreshToken: '[REDACTED]' } };
          await this.writeRepository.saveIdempotencyRecord(manager, { idempotencyKey: trimmedKey, actorId: user.id, requestFingerprint, responseStatus: HttpStatus.OK, responsePayload: redactedResponse, endpointKey: 'POST:/auth/login' });
        }
        warmPayload = { actorId: user.id, sessionId, role: effectiveRole, expiresAtMs: Date.parse(effectiveExpiryIso), libraryId: authClaims.libraryId, branchId: authClaims.branchId, permissions: authClaims.permissions };
        return apiSuccess;
      });
    } catch (err) {
      if (err instanceof HttpException) throw err;
      const pgErr = err as { code?: string; constraint?: string; detail?: string } | null;
      if (pgErr?.code === '23505' && `${pgErr.constraint ?? ''} ${pgErr.detail ?? ''}`.toLowerCase().includes('idempotency')) {
        throw new PublicAuthSignInIdempotencyConflictException();
      }
      this.logger.error(`SIGN_IN.TX_FAILED requestId=${requestId} code=${pgErr?.code ?? 'UNKNOWN'} type=${err instanceof Error ? err.name : 'UnknownError'}`);
      throw new PublicAuthSignInTransactionFailedException();
    }

    if (failureToRecord) {
      const failure = failureToRecord as { userId: string | null; libraryId?: string | null; reason: string; error: HttpException };
      await this.recordFailedAttemptDurably(failure.userId, failure.reason, emailSha256, requestId, failure.libraryId ?? null, maskedEmail, options?.ipAddress ?? null, clientMeta, clientLocation);
      throw failure.error;
    }
    if (replayed) {
      options?.onReplay?.();
      return result;
    }

    await this.warmCachePostCommit(warmPayload, requestId);
    return result;
  }

  /** Completes a TOTP or single-use recovery-code MFA challenge and issues the real session pair (SEC-01). */
  async verifyMfa(
    rawInput: unknown,
    options?: SignInExecutionOptions,
  ): Promise<ApiSuccess<PublicAuthSignInResponseDto>> {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new PublicAuthSignInDatabaseUnavailableException();
    }
    const dto = validateSignInDto(PublicAuthMfaVerifyRequestDto, rawInput, 'Invalid MFA verification payload');
    const requestId = resolveSignInRequestId(options?.requestId);
    const runtimeConfig = readSignInRuntimeConfig(this.configService);
    const verified = verifyMfaChallengeJwt(dto.mfaChallengeToken, runtimeConfig.jwtSecret);
    if (!verified.valid) {
      throw new PublicAuthSignInInvalidCredentialsException();
    }
    const mfaKey = resolveVaultKey(process.env, ['MFA_ENCRYPTION_KEY']);
    if (!mfaKey) {
      throw new PublicAuthSignInTransactionFailedException();
    }
    const clientMeta = parseUserAgentMetadata(options?.userAgent);
    const clientLocation = options?.location?.trim() || resolveSafeClientLocation(options?.ipAddress, options?.headers);
    let warmPayload: WarmCachePayload | null = null;
    let mfaFailureToRecord: { userId: string; libraryId: string | null; maskedEmail: string; reason: string; error: HttpException } | null = null;

    const result = await this.dataSource.transaction(async (manager) => {
      await this.writeRepository.applyTransactionTimeout(manager);
      if (typeof this.readRepository.evaluatePlatformIpRules === 'function' && !(await this.readRepository.evaluatePlatformIpRules(manager, options?.ipAddress))) {
        throw new PublicAuthSignInIpNotAllowedException();
      }
      const user = await this.readRepository.findUserByIdForMfa(manager, verified.sub);
      if (!user || user.status.toUpperCase() !== 'ACTIVE' || !user.mfaEnabled || !user.mfaSecretEncrypted) {
        throw new PublicAuthSignInInvalidCredentialsException();
      }
      const role = verified.role as PublicAuthSignInRole;
      const assignedRoles = typeof this.readRepository.findAssignedRolesByUserId === 'function'
        ? await this.readRepository.findAssignedRolesByUserId(manager, user.id)
        : [role];
      if (!assignedRoles.includes(role)) {
        throw new PublicAuthSignInRoleNotAssignedException();
      }
      const authClaims =
        typeof this.readRepository.findAuthorizationClaimsByUserAndRole === 'function'
          ? await this.readRepository.findAuthorizationClaimsByUserAndRole(manager, user.id, role)
          : { permissions: [] };
      const platformLoginPolicy = typeof this.readRepository.findPlatformLoginPolicy === 'function'
        ? await this.readRepository.findPlatformLoginPolicy(manager) : null;
      const policy = authClaims.libraryId && typeof this.readRepository.findSecurityPolicy === 'function'
        ? await this.readRepository.findSecurityPolicy(manager, authClaims.libraryId) : null;
      const maxAttempts = Math.min(
        platformLoginPolicy?.maxFailed ?? PUBLIC_AUTH_SIGN_IN_LOCKOUT_MAX_ATTEMPTS,
        policy?.maxFailedAttempts && policy.maxFailedAttempts >= 1 ? Math.max(3, policy.maxFailedAttempts) : Number.POSITIVE_INFINITY,
      );
      const lockWindow = platformLoginPolicy?.lockDurationMinutes ?? PUBLIC_AUTH_SIGN_IN_LOCKOUT_WINDOW_MINUTES;
      const recentFailures = typeof this.readRepository.countRecentFailedAttempts === 'function'
        ? await this.readRepository.countRecentFailedAttempts(manager, user.id, lockWindow) : 0;
      if (recentFailures >= maxAttempts) {
        throw new PublicAuthSignInAccountLockedException();
      }
      if (policy && !isIpAllowedByPolicy(options?.ipAddress, policy.ipAllowlist)) {
        throw new PublicAuthSignInIpNotAllowedException();
      }
      if (role !== PublicAuthSignInRole.SUPERADMIN && authClaims.libraryId && typeof this.readRepository.isLibraryActive === 'function'
        && !(await this.readRepository.isLibraryActive(manager, authClaims.libraryId))) {
        throw new PublicAuthSignInLibraryInactiveException();
      }
      let secretBase32: string;
      try {
        // Support hex envelopes written by encryptMfaSecret (primary) and legacy base64 envelopes (decryptSecretEnvelope).
        secretBase32 = decryptMfaSecret(user.mfaSecretEncrypted, mfaKey.toString('hex'));
      } catch {
        try {
          secretBase32 = decryptSecretEnvelope(user.mfaSecretEncrypted, mfaKey);
        } catch {
          throw new PublicAuthSignInTransactionFailedException();
        }
      }

      if (dto.isRecoveryCode) {
        const consumed = consumeMfaRecoveryCode(dto.code, user.mfaRecoveryCodesHashes ?? []);
        let matched = consumed.matched;
        let matchedHash = consumed.matchedHash;
        if (matched) {
          await this.writeRepository.updateMfaRecoveryCodes(manager, user.id, consumed.remainingHashes);
        } else if (typeof this.readRepository.findUnusedMfaBackupCodeHashes === 'function') {
          const tableHashes = await this.readRepository.findUnusedMfaBackupCodeHashes(manager, user.id);
          const tableConsumed = consumeMfaRecoveryCode(dto.code, tableHashes);
          matched = tableConsumed.matched;
          matchedHash = tableConsumed.matchedHash;
        }
        if (!matched) {
          mfaFailureToRecord = { userId: user.id, libraryId: authClaims.libraryId ?? null, maskedEmail: maskAttemptedEmail(user.email), reason: 'MFA_INVALID_RECOVERY_CODE', error: new PublicAuthSignInInvalidCredentialsException() };
          return null as unknown as ApiSuccess<PublicAuthSignInResponseDto>;
        }
        if (matchedHash && typeof this.writeRepository.markMfaBackupCodeUsed === 'function') {
          await this.writeRepository.markMfaBackupCodeUsed(manager, user.id, matchedHash);
        }
      } else if (!verifyTotpCode(secretBase32, dto.code)) {
        mfaFailureToRecord = { userId: user.id, libraryId: authClaims.libraryId ?? null, maskedEmail: maskAttemptedEmail(user.email), reason: 'MFA_INVALID_TOTP', error: new PublicAuthSignInInvalidCredentialsException() };
        return null as unknown as ApiSuccess<PublicAuthSignInResponseDto>;
      }

      const timezone =
        authClaims.libraryId && typeof this.readRepository.findLibraryTimezone === 'function'
          ? await this.readRepository.findLibraryTimezone(manager, authClaims.libraryId)
          : 'Asia/Kolkata';
      const orgNames =
        authClaims.libraryId && typeof this.readRepository.findLibraryAndBranchNames === 'function'
          ? await this.readRepository.findLibraryAndBranchNames(manager, authClaims.libraryId, authClaims.branchId)
          : {};

      const sessionId = randomUUID();
      const issued = issueSessionTokenPair(
        {
          userId: user.id,
          sessionId,
          email: user.email,
          displayName: user.displayName,
          role,
          libraryId: authClaims.libraryId,
          branchId: authClaims.branchId,
          idempotencyKey: null,
          mustChangePassword: Boolean(user.isTemporaryPassword),
          timezone,
          ...orgNames,
        },
        runtimeConfig,
      );
      const tenantTimeoutMin = policy && policy.sessionTimeoutMinutes > 0 ? policy.sessionTimeoutMinutes : Number.POSITIVE_INFINITY;
      const platformTimeoutMin = platformLoginPolicy && platformLoginPolicy.sessionTimeoutMinutes > 0 ? platformLoginPolicy.sessionTimeoutMinutes : Number.POSITIVE_INFINITY;
      const effectiveTimeoutMin = Math.min(tenantTimeoutMin, platformTimeoutMin);
      const policyExpiryMs = Number.isFinite(effectiveTimeoutMin) ? Date.now() + effectiveTimeoutMin * 60_000 : Number.POSITIVE_INFINITY;
      const effectiveExpiryIso = new Date(Math.min(Date.parse(issued.refreshExpiresAt), policyExpiryMs)).toISOString();
      await this.writeRepository.createSession(manager, {
        sessionId,
        userId: user.id,
        expiresAtIso: effectiveExpiryIso,
        sessionTokenHash: issued.sessionTokenHash,
        ipAddress: options?.ipAddress ?? null,
        device: clientMeta.device,
        browser: clientMeta.browser,
        location: clientLocation,
      });
      await this.writeRepository.recordAttempt(manager, {
        userId: user.id,
        libraryId: authClaims.libraryId ?? null,
        attemptedEmailMasked: maskAttemptedEmail(user.email),
        status: 'SUCCESS',
        failureReason: null,
        ipAddress: options?.ipAddress ?? null,
        device: clientMeta.device,
        browser: clientMeta.browser,
        location: clientLocation,
      });
      await this.writeRepository.insertAuditLog(manager, {
        actorId: user.id,
        actorRole: role.toUpperCase(),
        operation: 'MFA_CHALLENGE_VERIFIED',
        resourceType: 'user_session',
        resourceId: sessionId,
        requestId,
        detail: dto.isRecoveryCode ? 'MFA verified via recovery code' : 'MFA verified via TOTP',
        newValue: { sessionId, role, method: dto.isRecoveryCode ? 'RECOVERY_CODE' : 'TOTP' },
      });
      warmPayload = {
        actorId: user.id,
        sessionId,
        role,
        expiresAtMs: Date.parse(effectiveExpiryIso),
        libraryId: authClaims.libraryId,
        branchId: authClaims.branchId,
        permissions: authClaims.permissions,
      };
      return {
        success: true as const,
        message: 'AUTH.SIGN_IN_SUCCESS',
        data: this.mapper.toResponseDto({ ...issued.sessionDomain, refreshExpiresAt: effectiveExpiryIso }),
        requestId,
        statusCode: HttpStatus.OK,
      };
    });

    if (mfaFailureToRecord) {
      const f = mfaFailureToRecord as { userId: string; libraryId: string | null; maskedEmail: string; reason: string; error: HttpException };
      await this.recordFailedAttemptDurably(f.userId, f.reason, '', requestId, f.libraryId, f.maskedEmail, options?.ipAddress ?? null, clientMeta, clientLocation);
      throw f.error;
    }

    await this.warmCachePostCommit(warmPayload, requestId);
    return result;
  }

  /** Rotates a valid refresh token and issues a fresh short-lived access token. */
  refresh(rawInput: unknown, idempotencyKey?: string, options?: SignInExecutionOptions): Promise<ApiSuccess<PublicAuthSignInResponseDto>> {
    return this.sessionRefresh.refresh(rawInput, idempotencyKey, options);
  }

  /** Revokes the database session referenced by the supplied refresh token. */
  logout(rawInput: unknown, options?: SignInExecutionOptions): Promise<ApiSuccess<{ signedOut: true }>> {
    return this.sessionRefresh.logout(rawInput, options);
  }
}
