// RESPONSIBILITY: Handles refresh-token verification, rotation, replay revocation, and session logout.
// FLOW: PublicAuthSignInCommandController -> PublicAuthSignInSessionRefreshService -> Repositories -> Master PG
import { HttpException, HttpStatus, Inject, Injectable, Logger, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectDataSource } from '@nestjs/typeorm';
import { CoreAuthorizationContextService } from '@/core/authorization/services/core-authorization-context.service.js';
import { PUBLIC_AUTH_SIGN_IN_EVENTS } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-constants/public-auth-sign-in-events.constants.js';
import {
  PUBLIC_AUTH_SIGN_IN_AUDIT_ACTIONS,
  PublicAuthSignInRole,
  type PublicAuthRole,
} from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-constants/public-auth-sign-in.constants.js';
import { isIpAllowedByPolicy } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-domain/public-auth-sign-in-policy.helper.js';
import { readSignInRuntimeConfig } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-domain/public-auth-sign-in-runtime.helper.js';
import { issueSessionTokenPair } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-domain/public-auth-sign-in-session-pair.helper.js';
import { hashSessionSecret, timingSafeEqualHex, verifyRefreshJwt } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-domain/public-auth-sign-in-token.helper.js';
import {
  resolveSignInRequestId,
  sortSignInLockKeys,
  validateSignInDto,
  validateSignInIdempotencyHeader,
} from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-domain/public-auth-sign-in-validation.helper.js';
import {
  PublicAuthLogoutRequestDto,
  PublicAuthRefreshRequestDto,
} from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-dto/public-auth-refresh-request.dto.js';
import {
  PublicAuthSignInAccountInactiveException,
  PublicAuthSignInDatabaseUnavailableException,
  PublicAuthSignInIdempotencyConflictException,
  PublicAuthSignInIpNotAllowedException,
  PublicAuthSignInLibraryInactiveException,
  PublicAuthSignInPasswordExpiredException,
  PublicAuthSignInRefreshTokenExpiredException,
  PublicAuthSignInRefreshTokenInvalidException,
  PublicAuthSignInRefreshTokenReusedException,
  PublicAuthSignInRefreshTokenRevokedException,
  PublicAuthSignInRoleNotAssignedException,
  PublicAuthSignInTransactionFailedException,
} from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-exceptions/public-auth-sign-in.exceptions.js';
import { PublicAuthSignInMapper } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-mappers/public-auth-sign-in.mapper.js';
import { PublicAuthSignInReadRepository } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-repositories/public-auth-sign-in-read.repository.js';
import { PublicAuthSignInSessionReadRepository } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-repositories/public-auth-sign-in-session-read.repository.js';
import { PublicAuthSignInWriteRepository } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-repositories/public-auth-sign-in-write.repository.js';
import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { PublicAuthSignInResponseDto } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-dto/public-auth-sign-in-response.dto.js';
import type { SignInExecutionOptions } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-types/public-auth-sign-in.types.js';

type WarmCachePayload = { actorId: string; sessionId: string; role: string; expiresAtMs: number; libraryId?: string; branchId?: string; permissions: string[] };

/**
 * Verifies refresh tokens, enforces replay detection + live RBAC/tenant checks, and rotates session secrets.
 */
@Injectable()
export class PublicAuthSignInSessionRefreshService {
  private readonly logger = new Logger(PublicAuthSignInSessionRefreshService.name);

  constructor(
    @Optional() @InjectDataSource() private readonly dataSource?: DataSource,
    @Optional() private readonly readRepository: PublicAuthSignInReadRepository = new PublicAuthSignInReadRepository(),
    @Optional() private readonly writeRepository: PublicAuthSignInWriteRepository = new PublicAuthSignInWriteRepository(),
    @Optional() private readonly mapper: PublicAuthSignInMapper = new PublicAuthSignInMapper(),
    @Optional() private readonly configService?: ConfigService,
    @Optional() @Inject(CoreAuthorizationContextService) private readonly authContext?: CoreAuthorizationContextService,
    @Optional() private readonly sessionReadRepository: PublicAuthSignInSessionReadRepository = new PublicAuthSignInSessionReadRepository(),
  ) {}

  private async handleReuseRevocation(sessionId: string, userId: string, role: string, requestId: string): Promise<void> {
    if (!this.dataSource || !this.dataSource.isInitialized) return;
    try {
      await this.dataSource.transaction(async (manager) => {
        await this.writeRepository.applyTransactionTimeout(manager);
        const revoked = await this.writeRepository.revokeSessionById(manager, sessionId, userId);
        if (revoked) {
          await this.writeRepository.insertOutboxEvent(manager, {
            eventType: PUBLIC_AUTH_SIGN_IN_EVENTS.SESSION_REVOKED,
            aggregateId: sessionId,
            payload: { sessionId, userId, reason: 'REFRESH_TOKEN_REUSED', requestId },
          });
        }
        await this.writeRepository.insertAuditLog(manager, {
          actorId: userId, actorRole: role.toUpperCase(), operation: PUBLIC_AUTH_SIGN_IN_AUDIT_ACTIONS.REFRESH_TOKEN_REUSED,
          resourceType: 'user_session', resourceId: sessionId, requestId,
          detail: 'Refresh token reuse detected; session revoked', newValue: { sessionId, reason: 'REFRESH_TOKEN_REUSED', revoked },
        });
      });
      await this.authContext?.invalidateSession(userId, sessionId);
    } catch (err) {
      this.logger.warn(`SIGN_IN.REUSE_REVOCATION_FAILED requestId=${requestId} type=${err instanceof Error ? err.name : 'UnknownError'}`);
    }
  }

  /** Rotates a valid refresh token and returns a fresh short-lived access + refresh token pair. */
  async refresh(rawInput: unknown, idempotencyKey?: string, options?: SignInExecutionOptions): Promise<ApiSuccess<PublicAuthSignInResponseDto>> {
    const trimmedKey = validateSignInIdempotencyHeader(idempotencyKey);
    const dto = validateSignInDto(PublicAuthRefreshRequestDto, rawInput, 'Invalid refresh payload');
    if (!this.dataSource || !this.dataSource.isInitialized) throw new PublicAuthSignInDatabaseUnavailableException();

    const requestId = resolveSignInRequestId(options?.requestId);
    const rawRefreshToken = dto.refreshToken?.trim() ?? '';
    if (!rawRefreshToken) {
      throw new PublicAuthSignInRefreshTokenInvalidException();
    }
    const runtimeConfig = readSignInRuntimeConfig(this.configService);
    const verified = verifyRefreshJwt(rawRefreshToken, runtimeConfig.jwtSecret);
    if (!verified.valid) {
      throw verified.reason === 'EXPIRED' ? new PublicAuthSignInRefreshTokenExpiredException() : new PublicAuthSignInRefreshTokenInvalidException();
    }
    const validRoles = new Set<string>([PublicAuthSignInRole.SUPERADMIN, PublicAuthSignInRole.ADMIN, PublicAuthSignInRole.MANAGER]);
    if (!validRoles.has(verified.role)) throw new PublicAuthSignInRefreshTokenInvalidException();
    const role = verified.role as PublicAuthRole;
    const requestFingerprint = hashSessionSecret(rawRefreshToken);

    let reuseDetected: { sessionId: string; userId: string } | null = null;
    let replayed = false;
    let warmPayload: WarmCachePayload | null = null;

    try {
      const result = await this.dataSource.transaction(async (manager) => {
        await this.writeRepository.applyTransactionTimeout(manager);
        for (const lockKey of sortSignInLockKeys([...(trimmedKey ? [`auth:refresh:idem:${trimmedKey}`] : []), `auth:session:${verified.sid}`])) {
          await this.writeRepository.acquireAdvisoryLock(manager, lockKey);
        }

        if (trimmedKey) {
          const existing = await this.sessionReadRepository.findIdempotencyRecord(manager, trimmedKey, 'POST:/auth/refresh');
          if (existing) {
            if (existing.requestFingerprint !== requestFingerprint) throw new PublicAuthSignInIdempotencyConflictException();
            if (existing.responsePayload && typeof existing.responsePayload === 'object') {
              const cached = existing.responsePayload as ApiSuccess<PublicAuthSignInResponseDto>;
              if (cached.data?.accessToken === '[REDACTED]' || cached.data?.refreshToken === '[REDACTED]') {
                throw new PublicAuthSignInIdempotencyConflictException();
              }
              replayed = true;
              return cached;
            }
          }
        }

        const session = await this.sessionReadRepository.findSessionForRefresh(manager, verified.sid, verified.sub);
        if (!session) throw new PublicAuthSignInRefreshTokenInvalidException();
        if (session.userStatus.toUpperCase() !== 'ACTIVE') throw new PublicAuthSignInAccountInactiveException(session.userStatus);
        if (typeof this.readRepository.isUserPasswordExpired === 'function' && (await this.readRepository.isUserPasswordExpired(manager, session.userId))) {
          throw new PublicAuthSignInPasswordExpiredException();
        }
        if (session.sessionStatus.toUpperCase() !== 'ACTIVE' || (session.revokedAt !== null && session.revokedAt !== undefined)) {
          throw new PublicAuthSignInRefreshTokenRevokedException();
        }
        const sessionExpMs = session.expiresAt instanceof Date ? session.expiresAt.getTime() : typeof session.expiresAt === 'string' ? Date.parse(session.expiresAt) : 0;
        if (!Number.isFinite(sessionExpMs) || sessionExpMs <= Date.now()) throw new PublicAuthSignInRefreshTokenExpiredException();

        if (!session.sessionTokenHash || !timingSafeEqualHex(hashSessionSecret(verified.jti), session.sessionTokenHash)) {
          reuseDetected = { sessionId: session.sessionId, userId: session.userId };
          return null as unknown as ApiSuccess<PublicAuthSignInResponseDto>;
        }

        const platformIpAllowed = typeof this.readRepository.evaluatePlatformIpRules === 'function'
          ? await this.readRepository.evaluatePlatformIpRules(manager, options?.ipAddress)
          : true;
        if (!platformIpAllowed) {
          throw new PublicAuthSignInIpNotAllowedException();
        }
        const platformLoginPolicy = typeof this.readRepository.findPlatformLoginPolicy === 'function'
          ? await this.readRepository.findPlatformLoginPolicy(manager)
          : null;

        const assignedRoles = await this.readRepository.findAssignedRolesByUserId(manager, session.userId);
        if (!assignedRoles.includes(role)) throw new PublicAuthSignInRoleNotAssignedException();

        const authClaims =
          typeof this.readRepository.findAuthorizationClaimsByUserAndRole === 'function'
            ? await this.readRepository.findAuthorizationClaimsByUserAndRole(manager, session.userId, role)
            : { permissions: [] };
        if (role !== PublicAuthSignInRole.SUPERADMIN && authClaims.libraryId && !(await this.readRepository.isLibraryActive(manager, authClaims.libraryId))) {
          throw new PublicAuthSignInLibraryInactiveException();
        }
        let policy: Awaited<ReturnType<PublicAuthSignInReadRepository['findSecurityPolicy']>> = null;
        if (role !== PublicAuthSignInRole.SUPERADMIN && authClaims.libraryId && typeof this.readRepository.findSecurityPolicy === 'function') {
          try {
            policy = await this.readRepository.findSecurityPolicy(manager, authClaims.libraryId);
          } catch (err) {
            const pgCode = (err as { code?: string; driverError?: { code?: string } } | null)?.code ?? (err as { driverError?: { code?: string } } | null)?.driverError?.code;
            if (pgCode !== '42P01') throw err;
            this.logger.warn(`SIGN_IN.SECURITY_POLICY_TABLE_MISSING libraryId=${authClaims.libraryId} requestId=${requestId}`);
          }
        }
        if (policy && !isIpAllowedByPolicy(options?.ipAddress, policy.ipAllowlist)) {
          throw new PublicAuthSignInIpNotAllowedException();
        }
        const tenantTimeoutMin = policy && policy.sessionTimeoutMinutes > 0 ? policy.sessionTimeoutMinutes : Number.POSITIVE_INFINITY;
        const platformTimeoutMin = platformLoginPolicy && platformLoginPolicy.sessionTimeoutMinutes > 0 ? platformLoginPolicy.sessionTimeoutMinutes : Number.POSITIVE_INFINITY;
        const effectiveTimeoutMin = Math.min(tenantTimeoutMin, platformTimeoutMin);
        const startedRaw = session.startedAt ?? session.createdAt;
        const startedMs = startedRaw instanceof Date ? startedRaw.getTime() : typeof startedRaw === 'string' ? Date.parse(startedRaw) : NaN;
        const lastSeenRaw = session.lastSeenAt ?? startedRaw;
        const lastSeenMs = lastSeenRaw instanceof Date ? lastSeenRaw.getTime() : typeof lastSeenRaw === 'string' ? Date.parse(lastSeenRaw) : NaN;
        // Enforce idle timeout against last_seen_at so active users stay logged in up to the absolute refresh TTL cap.
        if (Number.isFinite(effectiveTimeoutMin) && Number.isFinite(lastSeenMs) && Date.now() - lastSeenMs >= effectiveTimeoutMin * 60_000) {
          throw new PublicAuthSignInRefreshTokenExpiredException();
        }
        const absoluteCapMs = Number.isFinite(startedMs) ? startedMs + runtimeConfig.refreshTtlDays * 86_400_000 : Number.POSITIVE_INFINITY;
        if (Date.now() >= absoluteCapMs) {
          throw new PublicAuthSignInRefreshTokenExpiredException();
        }

        const timezone =
          authClaims.libraryId && typeof this.readRepository.findLibraryTimezone === 'function'
            ? await this.readRepository.findLibraryTimezone(manager, authClaims.libraryId)
            : 'Asia/Kolkata';
        const orgNames =
          authClaims.libraryId && typeof this.readRepository.findLibraryAndBranchNames === 'function'
            ? await this.readRepository.findLibraryAndBranchNames(manager, authClaims.libraryId, authClaims.branchId)
            : {};

        const userMfaCheck =
          typeof this.readRepository.findUserByIdForMfa === 'function'
            ? await this.readRepository.findUserByIdForMfa(manager, session.userId)
            : null;
        const platformMfaPolicy =
          typeof this.readRepository.findPlatformMfaPolicy === 'function'
            ? await this.readRepository.findPlatformMfaPolicy(manager)
            : null;
        const platformMfaForced = Boolean(
          platformMfaPolicy?.enabled &&
          (role === PublicAuthSignInRole.SUPERADMIN
            ? (platformMfaPolicy.requireForSuperadmins ?? true)
            : Boolean(platformMfaPolicy.requireForAdmins)),
        );
        const mfaEnrollmentRequired = Boolean((policy?.mfaRequired || platformMfaForced) && !userMfaCheck?.mfaEnabled);

        const issued = issueSessionTokenPair(
          {
            userId: session.userId, sessionId: session.sessionId, email: session.email, displayName: session.displayName, role,
            libraryId: authClaims.libraryId, branchId: authClaims.branchId, idempotencyKey: trimmedKey,
            mustChangePassword: session.isTemporaryPassword,
            mfaEnrollmentRequired,
            timezone,
            ...orgNames,
          },
          runtimeConfig,
        );
        const idleExpiryMs = Number.isFinite(effectiveTimeoutMin) ? Date.now() + effectiveTimeoutMin * 60_000 : Number.POSITIVE_INFINITY;
        const effectiveExpiryIso = new Date(Math.min(Date.parse(issued.refreshExpiresAt), absoluteCapMs, idleExpiryMs)).toISOString();
        const rotated = await this.writeRepository.rotateSessionToken(manager, {
          sessionId: session.sessionId, userId: session.userId, newSessionTokenHash: issued.sessionTokenHash, newExpiresAtIso: effectiveExpiryIso,
        });
        if (!rotated) throw new PublicAuthSignInRefreshTokenRevokedException();

        await this.writeRepository.insertOutboxEvent(manager, {
          eventType: PUBLIC_AUTH_SIGN_IN_EVENTS.SESSION_REFRESHED,
          aggregateId: session.sessionId,
          payload: { sessionId: session.sessionId, userId: session.userId, role, expiresAt: effectiveExpiryIso },
        });
        await this.writeRepository.insertAuditLog(manager, {
          actorId: session.userId, actorRole: role.toUpperCase(), operation: PUBLIC_AUTH_SIGN_IN_AUDIT_ACTIONS.SESSION_REFRESHED,
          resourceType: 'user_session', resourceId: session.sessionId, requestId, detail: 'Session refresh token rotated',
          newValue: { sessionId: session.sessionId, role, expiresAt: effectiveExpiryIso },
        });

        const apiSuccess: ApiSuccess<PublicAuthSignInResponseDto> = {
          success: true, message: 'AUTH.SESSION_REFRESHED', data: this.mapper.toResponseDto({ ...issued.sessionDomain, refreshExpiresAt: effectiveExpiryIso }),
          requestId, statusCode: HttpStatus.OK,
        };
        if (trimmedKey) {
          const redactedResponse: ApiSuccess<PublicAuthSignInResponseDto> = {
            ...apiSuccess,
            data: { ...apiSuccess.data, accessToken: '[REDACTED]', refreshToken: '[REDACTED]' },
          };
          await this.writeRepository.saveIdempotencyRecord(manager, {
            idempotencyKey: trimmedKey, actorId: session.userId, requestFingerprint, responseStatus: HttpStatus.OK,
            responsePayload: redactedResponse, endpointKey: 'POST:/auth/refresh',
          });
        }
        warmPayload = {
          actorId: session.userId, sessionId: session.sessionId, role, expiresAtMs: Date.parse(effectiveExpiryIso),
          libraryId: authClaims.libraryId, branchId: authClaims.branchId, permissions: authClaims.permissions,
        };
        return apiSuccess;
      });

      if (reuseDetected) {
        const target = reuseDetected as { sessionId: string; userId: string };
        await this.handleReuseRevocation(target.sessionId, target.userId, role, requestId);
        throw new PublicAuthSignInRefreshTokenReusedException();
      }
      if (replayed) {
        options?.onReplay?.();
        return result;
      }
      if (warmPayload && this.authContext) {
        try {
          await this.authContext.warmAfterLogin(warmPayload);
        } catch (err) {
          this.logger.warn(`SIGN_IN.REFRESH_CACHE_WARM_FAILED requestId=${requestId} type=${err instanceof Error ? err.name : 'UnknownError'}`);
        }
      }
      return result;
    } catch (err) {
      if (err instanceof HttpException) throw err;
      const pgErr = err as { code?: string; constraint?: string; detail?: string } | null;
      if (pgErr?.code === '23505' && `${pgErr.constraint ?? ''} ${pgErr.detail ?? ''}`.toLowerCase().includes('idempotency')) {
        throw new PublicAuthSignInIdempotencyConflictException();
      }
      this.logger.error(`SIGN_IN.REFRESH_TX_FAILED requestId=${requestId} code=${pgErr?.code ?? 'UNKNOWN'} type=${err instanceof Error ? err.name : 'UnknownError'}`);
      throw new PublicAuthSignInTransactionFailedException();
    }
  }

  /** Revokes the database session referenced by a valid refresh token (idempotent logout with audit + outbox). */
  async logout(rawInput: unknown, options?: SignInExecutionOptions): Promise<ApiSuccess<{ signedOut: true }>> {
    const dto = validateSignInDto(PublicAuthLogoutRequestDto, rawInput ?? {}, 'Invalid logout payload');
    const requestId = resolveSignInRequestId(options?.requestId);
    if (this.dataSource?.isInitialized && dto.refreshToken?.trim()) {
      try {
        const verified = verifyRefreshJwt(dto.refreshToken.trim(), readSignInRuntimeConfig(this.configService).jwtSecret);
        if (verified.valid) {
          const revoked = await this.dataSource.transaction(async (manager) => {
            await this.writeRepository.applyTransactionTimeout(manager);
            await this.writeRepository.acquireAdvisoryLock(manager, `auth:session:${verified.sid}`);
            const changed = await this.writeRepository.revokeSessionById(manager, verified.sid, verified.sub);
            if (changed) {
              await this.writeRepository.insertOutboxEvent(manager, {
                eventType: PUBLIC_AUTH_SIGN_IN_EVENTS.SESSION_REVOKED,
                aggregateId: verified.sid,
                payload: { sessionId: verified.sid, userId: verified.sub, reason: 'LOGOUT', requestId },
              });
              await this.writeRepository.insertAuditLog(manager, {
                actorId: verified.sub, actorRole: verified.role.toUpperCase(), operation: PUBLIC_AUTH_SIGN_IN_AUDIT_ACTIONS.SESSION_REVOKED,
                resourceType: 'user_session', resourceId: verified.sid, requestId, detail: 'User session revoked on logout',
                newValue: { sessionId: verified.sid, reason: 'LOGOUT' },
              });
            }
            return changed;
          });
          if (revoked) await this.authContext?.invalidateSession(verified.sub, verified.sid);
        }
      } catch (err) {
        this.logger.warn(`SIGN_IN.LOGOUT_REVOKE_FAILED requestId=${requestId} type=${err instanceof Error ? err.name : 'UnknownError'}`);
      }
    }
    return { success: true, message: 'AUTH.SESSION_REVOKED', data: { signedOut: true }, requestId, statusCode: HttpStatus.OK };
  }
}
