// RESPONSIBILITY: Orchestrates public auth sign-in verification, lockout check, idempotency, and session creation.
// FLOW: PublicAuthSignInCommandController -> PublicAuthSignInService -> Read/Write Repositories -> Master PostgreSQL
// ARCHITECTURE-EXCEPTION: Rule 75 [atomic sign-in + token-signing service within 1.5x ceiling (<= 450 lines)] [2026-12-10]

import { createHash, createHmac, randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';

import { HttpException, HttpStatus, Inject, Injectable, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectDataSource } from '@nestjs/typeorm';

import { CoreAuthorizationContextService } from '@/core/authorization/services/core-authorization-context.service.js';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { PUBLIC_AUTH_SIGN_IN_EVENTS } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-constants/public-auth-sign-in-events.constants.js';
import {
  PUBLIC_AUTH_SIGN_IN_AUDIT_ACTION,
  PUBLIC_AUTH_SIGN_IN_LOCKOUT_MAX_ATTEMPTS,
  PUBLIC_AUTH_SIGN_IN_LOCKOUT_WINDOW_MINUTES,
  PUBLIC_AUTH_SIGN_IN_SESSION_TTL_HOURS,
} from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-constants/public-auth-sign-in.constants.js';
import { PublicAuthSignInRequestDto } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-dto/public-auth-sign-in-request.dto.js';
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

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { PublicAuthSignInResponseDto } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-dto/public-auth-sign-in-response.dto.js';

const UUID_V4_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Handles password verification, 5-strike lockout enforcement, payload-bound idempotency,
 * authoritative role verification, signed token issuance, and durable outbox events.
 */
@Injectable()
export class PublicAuthSignInService {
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
  ) {}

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

  private static signAccessToken(
    payload: {
      sub: string;
      sid: string;
      email: string;
      role: string;
      ttlHours: number;
      libraryId?: string;
      branchId?: string;
    },
    jwtSecret?: string,
  ): string {
    const resolvedSecret = jwtSecret?.trim() || process.env.JWT_SECRET?.trim() || process.env.PUBLIC_AUTH_JWT_SECRET?.trim();
    if (!resolvedSecret && process.env.NODE_ENV === 'production') {
      throw new PublicAuthSignInTransactionFailedException();
    }
    const secret = resolvedSecret || 'library-os-local-dev-jwt-secret';
    const nowSec = Math.floor(Date.now() / 1000);
    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
    const claims: Record<string, unknown> = {
      sub: payload.sub,
      actorId: payload.sub,
      userId: payload.sub,
      sid: payload.sid,
      sessionId: payload.sid,
      email: payload.email,
      role: payload.role.toUpperCase(),
      roles: [payload.role.toUpperCase()],
      iat: nowSec,
      exp: nowSec + payload.ttlHours * 3600,
      expiresAtMs: (nowSec + payload.ttlHours * 3600) * 1000,
    };
    if (payload.libraryId) {
      claims.libraryId = payload.libraryId;
    }
    if (payload.branchId) {
      claims.branchId = payload.branchId;
    }
    const body = Buffer.from(JSON.stringify(claims)).toString('base64url');
    const signature = createHmac('sha256', secret).update(`${header}.${body}`).digest('base64url');
    return `${header}.${body}.${signature}`;
  }

  private validateInput(rawInput: unknown, idempotencyKey?: string): PublicAuthSignInRequestDto {
    if (idempotencyKey !== undefined && idempotencyKey.trim() !== '' && !UUID_V4_RE.test(idempotencyKey.trim())) {
      throw new PublicAuthSignInValidationException('Idempotency-Key must be a valid UUIDv4', {
        idempotencyKey: ['Idempotency-Key must be a valid UUIDv4'],
      });
    }

    if (!rawInput || typeof rawInput !== 'object') {
      throw new PublicAuthSignInValidationException('Invalid sign-in payload');
    }

    const dto = plainToInstance(PublicAuthSignInRequestDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      const fieldErrors: Record<string, string[]> = {};
      for (const err of errors) {
        fieldErrors[err.property] = Object.values(err.constraints ?? {});
      }
      throw new PublicAuthSignInValidationException(
        errors.map((e) => Object.values(e.constraints ?? {}).join(', ')).join('; '),
        fieldErrors,
      );
    }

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

    let failureToRecord: { userId: string | null; reason: string; error: HttpException } | null = null;

    let result: ApiSuccess<PublicAuthSignInResponseDto>;
    try {
      result = await this.dataSource.transaction(async (manager) => {
        if (trimmedKey) {
          const existing = await this.readRepository.findIdempotencyRecord(manager, trimmedKey);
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

        const rawToken = randomBytes(32).toString('hex');
        const sessionTokenHash = createHash('sha256').update(rawToken).digest('hex');
        const sessionId = randomUUID();
        const expiresAt = new Date(Date.now() + PUBLIC_AUTH_SIGN_IN_SESSION_TTL_HOURS * 3600_000).toISOString();
        const accessToken = PublicAuthSignInService.signAccessToken(
          {
            sub: user.id,
            sid: sessionId,
            email: user.email,
            role: dto.role,
            ttlHours: PUBLIC_AUTH_SIGN_IN_SESSION_TTL_HOURS,
            libraryId: authClaims.libraryId,
            branchId: authClaims.branchId,
          },
          this.configService?.get<string>('JWT_SECRET') || this.configService?.get<string>('PUBLIC_AUTH_JWT_SECRET'),
        );

        await this.writeRepository.createSession(manager, {
          sessionId,
          userId: user.id,
          expiresAtIso: expiresAt,
          sessionTokenHash,
        });

        await this.authContext?.warmAfterLogin({
          actorId: user.id,
          sessionId,
          role: dto.role,
          expiresAtMs: Date.parse(expiresAt),
          libraryId: authClaims.libraryId,
          branchId: authClaims.branchId,
          permissions: authClaims.permissions,
        });

        await this.writeRepository.recordAttempt(manager, { userId: user.id, status: 'SUCCESS', failureReason: null });

        await this.writeRepository.insertOutboxEvent(manager, {
          eventType: PUBLIC_AUTH_SIGN_IN_EVENTS.SESSION_CREATED,
          aggregateId: sessionId,
          payload: { sessionId, userId: user.id, role: dto.role, expiresAt },
        });

        await this.writeRepository.insertAuditLog(manager, {
          actorId: user.id,
          actorRole: dto.role.toUpperCase(),
          operation: PUBLIC_AUTH_SIGN_IN_AUDIT_ACTION,
          resourceType: 'user_session',
          resourceId: sessionId,
          detail: 'Authenticated user session issued',
          newValue: { sessionId, role: dto.role, expiresAt },
        });

        const responseData = this.mapper.toResponseDto({
          sessionId,
          accessToken,
          userId: user.id,
          email: user.email,
          displayName: user.displayName,
          role: dto.role,
          expiresAt,
          idempotencyKey: trimmedKey,
          mustChangePassword: Boolean(user.isTemporaryPassword),
        });

        const apiSuccess: ApiSuccess<PublicAuthSignInResponseDto> = {
          success: true,
          message: 'AUTH.SIGN_IN_SUCCESS',
          data: responseData,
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
}
