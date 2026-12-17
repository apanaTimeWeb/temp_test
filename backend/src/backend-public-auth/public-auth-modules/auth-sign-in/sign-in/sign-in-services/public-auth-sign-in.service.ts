// RESPONSIBILITY: Orchestrates public auth sign-in verification, lockout check, idempotency, and session creation.
// FLOW: PublicAuthSignInCommandController -> PublicAuthSignInService -> Read/Write Repositories -> Master PostgreSQL

import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';

import { HttpException, HttpStatus, Inject, Injectable, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectDataSource } from '@nestjs/typeorm';

import { CoreAuthorizationContextService } from '@/core/authorization/services/core-authorization-context.service.js';

import { PUBLIC_AUTH_SIGN_IN_EVENTS } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-constants/public-auth-sign-in-events.constants.js';
import {
  PUBLIC_AUTH_SIGN_IN_AUDIT_ACTION,
  PUBLIC_AUTH_SIGN_IN_LOCKOUT_MAX_ATTEMPTS,
  PUBLIC_AUTH_SIGN_IN_LOCKOUT_WINDOW_MINUTES,
} from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-constants/public-auth-sign-in.constants.js';
import { PublicAuthSignInRequestDto } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-dto/public-auth-sign-in-request.dto.js';
import {
  issueSessionTokenPair,
  resolveSignInJwtSecret,
  validateSignInDto,
  validateSignInIdempotencyHeader,
} from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-domain/public-auth-sign-in-token.helper.js';
import {
  PublicAuthSignInAccountInactiveException,
  PublicAuthSignInAccountLockedException,
  PublicAuthSignInDatabaseUnavailableException,
  PublicAuthSignInIdempotencyConflictException,
  PublicAuthSignInInvalidCredentialsException,
  PublicAuthSignInRoleNotAssignedException,
  PublicAuthSignInTransactionFailedException,
  PublicAuthSignInValidationException,
} from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-exceptions/public-auth-sign-in.exceptions.js';
import { PublicAuthSignInMapper } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-mappers/public-auth-sign-in.mapper.js';
import { PublicAuthSignInReadRepository } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-repositories/public-auth-sign-in-read.repository.js';
import { PublicAuthSignInWriteRepository } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-repositories/public-auth-sign-in-write.repository.js';
import { PublicAuthSignInSessionRefreshService } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-services/public-auth-sign-in-session-refresh.service.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { PublicAuthSignInResponseDto } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-dto/public-auth-sign-in-response.dto.js';

/**
 * Handles password verification, 5-strike lockout enforcement, payload-bound idempotency,
 * authoritative role verification, signed access+refresh token issuance, and durable outbox events.
 */
@Injectable()
export class PublicAuthSignInService {
  private readonly sessionRefresh: PublicAuthSignInSessionRefreshService;

  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource?: DataSource,
    @Optional()
    private readonly readRepository: PublicAuthSignInReadRepository = new PublicAuthSignInReadRepository(),
    @Optional()
    private readonly writeRepository: PublicAuthSignInWriteRepository = new PublicAuthSignInWriteRepository(),
    @Optional()
    private readonly mapper: PublicAuthSignInMapper = new PublicAuthSignInMapper(),
    @Optional()
    private readonly configService?: ConfigService,
    @Optional()
    @Inject(CoreAuthorizationContextService)
    private readonly authContext?: CoreAuthorizationContextService,
    @Optional()
    sessionRefreshService?: PublicAuthSignInSessionRefreshService,
  ) {
    this.sessionRefresh =
      sessionRefreshService ??
      new PublicAuthSignInSessionRefreshService(
        dataSource,
        readRepository,
        writeRepository,
        mapper,
        configService,
        authContext,
      );
  }

  /**
   * Hashes a plaintext password using scrypt with a random 16-byte salt.
   */
  static hashPassword(password: string): string {
    const salt = randomBytes(16).toString('hex');
    const derived = scryptSync(password, salt, 64).toString('hex');
    return `${salt}:${derived}`;
  }

  /**
   * Verifies a plaintext password against a stored `salt:hash` scrypt digest in constant time.
   */
  static verifyPassword(password: string, storedHash: string): boolean {
    const [salt, expectedHex] = storedHash.split(':');
    if (!salt || !expectedHex) return false;
    const actual = scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  }

  private validateInput(rawInput: unknown, idempotencyKey?: string): PublicAuthSignInRequestDto {
    validateSignInIdempotencyHeader(idempotencyKey);
    const dto = validateSignInDto(PublicAuthSignInRequestDto, rawInput, 'Invalid sign-in payload');
    if (dto.email.trim().length === 0) {
      throw new PublicAuthSignInValidationException('Email must not be blank', {
        email: ['Email must not be blank'],
      });
    }
    return dto;
  }

  private async recordFailedAttemptDurably(
    userId: string | null,
    failureReason: string,
    emailKey: string,
  ): Promise<void> {
    if (!this.dataSource || !this.dataSource.isInitialized) return;
    try {
      await this.writeRepository.recordAttempt(this.dataSource.manager, {
        userId,
        status: 'FAILED',
        failureReason,
      });
      await this.writeRepository.insertOutboxEvent(this.dataSource.manager, {
        eventType: PUBLIC_AUTH_SIGN_IN_EVENTS.LOGIN_FAILED,
        aggregateId: userId ?? '00000000-0000-0000-0000-000000000000',
        payload: { userId, email: emailKey, failureReason },
      });
    } catch {
      // Never mask the primary auth exception if audit persistence experiences transient failure.
    }
  }

  /**
   * Authenticates a user and creates an active session in `public.user_sessions`.
   */
  async login(rawInput: unknown, idempotencyKey?: string): Promise<ApiSuccess<PublicAuthSignInResponseDto>> {
    const dto = this.validateInput(rawInput, idempotencyKey);

    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new PublicAuthSignInDatabaseUnavailableException();
    }

    const emailKey = dto.email.trim().toLowerCase();
    const trimmedKey = idempotencyKey?.trim() || null;
    const requestFingerprint = createHash('sha256').update(JSON.stringify({ email: emailKey, role: dto.role })).digest('hex');
    const secret = resolveSignInJwtSecret(
      this.configService?.get<string>('JWT_SECRET') || this.configService?.get<string>('PUBLIC_AUTH_JWT_SECRET'),
    );

    let failureToRecord: { userId: string | null; reason: string; error: HttpException } | null = null;

    let result: ApiSuccess<PublicAuthSignInResponseDto>;
    try {
      result = await this.dataSource.transaction(async (manager) => {
        if (trimmedKey) {
          const existing = await this.readRepository.findIdempotencyRecord(manager, trimmedKey, 'POST:/auth/login');
          if (existing) {
            if (existing.requestFingerprint !== requestFingerprint) {
              throw new PublicAuthSignInIdempotencyConflictException();
            }
            if (existing.responsePayload && typeof existing.responsePayload === 'object') {
              return existing.responsePayload as ApiSuccess<PublicAuthSignInResponseDto>;
            }
          }
        }

        const user = await this.readRepository.findUserByEmail(manager, emailKey);
        if (!user) {
          failureToRecord = { userId: null, reason: 'INVALID_CREDENTIALS', error: new PublicAuthSignInInvalidCredentialsException() };
          return null as unknown as ApiSuccess<PublicAuthSignInResponseDto>;
        }

        const recentFailures = await this.readRepository.countRecentFailedAttempts(
          manager,
          user.id,
          PUBLIC_AUTH_SIGN_IN_LOCKOUT_WINDOW_MINUTES,
        );
        if (recentFailures >= PUBLIC_AUTH_SIGN_IN_LOCKOUT_MAX_ATTEMPTS) {
          failureToRecord = { userId: user.id, reason: 'ACCOUNT_LOCKED', error: new PublicAuthSignInAccountLockedException() };
          return null as unknown as ApiSuccess<PublicAuthSignInResponseDto>;
        }

        if (!user.passwordHash || !PublicAuthSignInService.verifyPassword(dto.password, user.passwordHash)) {
          failureToRecord = { userId: user.id, reason: 'INVALID_CREDENTIALS', error: new PublicAuthSignInInvalidCredentialsException() };
          return null as unknown as ApiSuccess<PublicAuthSignInResponseDto>;
        }

        if (user.status.toUpperCase() !== 'ACTIVE') {
          const reason = `ACCOUNT_${user.status.toUpperCase()}`;
          failureToRecord = { userId: user.id, reason, error: new PublicAuthSignInAccountInactiveException(user.status) };
          return null as unknown as ApiSuccess<PublicAuthSignInResponseDto>;
        }

        const assignedRoles = await this.readRepository.findAssignedRolesByUserId(manager, user.id);
        if (!assignedRoles.includes(dto.role)) {
          failureToRecord = { userId: user.id, reason: 'ROLE_NOT_ASSIGNED', error: new PublicAuthSignInRoleNotAssignedException() };
          return null as unknown as ApiSuccess<PublicAuthSignInResponseDto>;
        }

        const authClaims =
          typeof this.readRepository.findAuthorizationClaimsByUserAndRole === 'function'
            ? await this.readRepository.findAuthorizationClaimsByUserAndRole(manager, user.id, dto.role)
            : { permissions: [] };

        const sessionId = randomUUID();
        const issued = issueSessionTokenPair(
          {
            userId: user.id,
            sessionId,
            email: user.email,
            displayName: user.displayName,
            role: dto.role,
            libraryId: authClaims.libraryId,
            branchId: authClaims.branchId,
            idempotencyKey: trimmedKey,
            mustChangePassword: Boolean(user.isTemporaryPassword),
          },
          secret,
        );

        await this.writeRepository.createSession(manager, {
          sessionId,
          userId: user.id,
          expiresAtIso: issued.refreshExpiresAt,
          sessionTokenHash: issued.sessionTokenHash,
        });

        await this.authContext?.warmAfterLogin({
          actorId: user.id,
          sessionId,
          role: dto.role,
          expiresAtMs: Date.parse(issued.refreshExpiresAt),
          libraryId: authClaims.libraryId,
          branchId: authClaims.branchId,
          permissions: authClaims.permissions,
        });

        await this.writeRepository.recordAttempt(manager, { userId: user.id, status: 'SUCCESS', failureReason: null });

        await this.writeRepository.insertOutboxEvent(manager, {
          eventType: PUBLIC_AUTH_SIGN_IN_EVENTS.SESSION_CREATED,
          aggregateId: sessionId,
          payload: { sessionId, userId: user.id, role: dto.role, expiresAt: issued.refreshExpiresAt },
        });

        await this.writeRepository.insertAuditLog(manager, {
          actorId: user.id,
          actorRole: dto.role.toUpperCase(),
          operation: PUBLIC_AUTH_SIGN_IN_AUDIT_ACTION,
          resourceType: 'user_session',
          resourceId: sessionId,
          detail: 'Authenticated user session issued',
          newValue: { sessionId, role: dto.role, expiresAt: issued.refreshExpiresAt },
        });

        const apiSuccess: ApiSuccess<PublicAuthSignInResponseDto> = {
          success: true,
          message: 'AUTH.SIGN_IN_SUCCESS',
          data: this.mapper.toResponseDto(issued.sessionDomain),
          requestId: randomUUID(),
          statusCode: HttpStatus.OK,
        };

        if (trimmedKey) {
          await this.writeRepository.saveIdempotencyRecord(manager, {
            idempotencyKey: trimmedKey,
            actorId: user.id,
            requestFingerprint,
            responseStatus: HttpStatus.OK,
            responsePayload: apiSuccess,
            endpointKey: 'POST:/auth/login',
          });
        }

        return apiSuccess;
      });
    } catch (err) {
      if (err instanceof HttpException) throw err;
      const pgErr = err as { code?: string; constraint?: string; detail?: string } | null;
      if (pgErr?.code === '23505') {
        const meta = `${pgErr.constraint ?? ''} ${pgErr.detail ?? ''}`.toLowerCase();
        if (meta.includes('idempotency')) {
          throw new PublicAuthSignInIdempotencyConflictException();
        }
      }
      throw new PublicAuthSignInTransactionFailedException();
    }

    if (failureToRecord) {
      const failure = failureToRecord as { userId: string | null; reason: string; error: HttpException };
      await this.recordFailedAttemptDurably(failure.userId, failure.reason, emailKey);
      throw failure.error;
    }

    return result;
  }

  /**
   * Rotates a valid refresh token and issues a fresh short-lived access token.
   */
  refresh(rawInput: unknown, idempotencyKey?: string): Promise<ApiSuccess<PublicAuthSignInResponseDto>> {
    return this.sessionRefresh.refresh(rawInput, idempotencyKey);
  }

  /**
   * Revokes the database session referenced by the supplied refresh token.
   */
  logout(rawInput: unknown): Promise<ApiSuccess<{ signedOut: true }>> {
    return this.sessionRefresh.logout(rawInput);
  }
}
