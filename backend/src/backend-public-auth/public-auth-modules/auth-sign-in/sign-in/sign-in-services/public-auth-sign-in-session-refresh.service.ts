// RESPONSIBILITY: Handles refresh-token verification, rotation, replay revocation, and session logout.
// FLOW: PublicAuthSignInCommandController -> PublicAuthSignInSessionRefreshService -> Repositories -> Master PostgreSQL

import { createHash, randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Inject, Injectable, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectDataSource } from '@nestjs/typeorm';

import { CoreAuthorizationContextService } from '@/core/authorization/services/core-authorization-context.service.js';

import { PUBLIC_AUTH_SIGN_IN_EVENTS } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-constants/public-auth-sign-in-events.constants.js';
import {
  PublicAuthSignInRole,
  type PublicAuthRole,
} from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-constants/public-auth-sign-in.constants.js';
import {
  PublicAuthLogoutRequestDto,
  PublicAuthRefreshRequestDto,
} from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-dto/public-auth-refresh-request.dto.js';
import {
  hashSessionSecret,
  issueSessionTokenPair,
  resolveSignInJwtSecret,
  timingSafeEqualHex,
  validateSignInDto,
  validateSignInIdempotencyHeader,
  verifyRefreshJwt,
} from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-domain/public-auth-sign-in-token.helper.js';
import {
  PublicAuthSignInAccountInactiveException,
  PublicAuthSignInDatabaseUnavailableException,
  PublicAuthSignInIdempotencyConflictException,
  PublicAuthSignInRefreshTokenExpiredException,
  PublicAuthSignInRefreshTokenInvalidException,
  PublicAuthSignInRefreshTokenReusedException,
  PublicAuthSignInRefreshTokenRevokedException,
  PublicAuthSignInRoleNotAssignedException,
  PublicAuthSignInTransactionFailedException,
} from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-exceptions/public-auth-sign-in.exceptions.js';
import { PublicAuthSignInMapper } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-mappers/public-auth-sign-in.mapper.js';
import { PublicAuthSignInReadRepository } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-repositories/public-auth-sign-in-read.repository.js';
import { PublicAuthSignInWriteRepository } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-repositories/public-auth-sign-in-write.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { PublicAuthSignInResponseDto } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-dto/public-auth-sign-in-response.dto.js';

/**
 * Verifies refresh tokens, enforces replay detection + live RBAC/tenant checks, and rotates session secrets.
 */
@Injectable()
export class PublicAuthSignInSessionRefreshService {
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

  private getJwtSecret(): string {
    return resolveSignInJwtSecret(
      this.configService?.get<string>('JWT_SECRET') || this.configService?.get<string>('PUBLIC_AUTH_JWT_SECRET'),
    );
  }

  /**
   * Rotates a valid refresh token and returns a fresh short-lived access + refresh token pair.
   */
  async refresh(rawInput: unknown, idempotencyKey?: string): Promise<ApiSuccess<PublicAuthSignInResponseDto>> {
    const trimmedKey = validateSignInIdempotencyHeader(idempotencyKey);
    const dto = validateSignInDto(PublicAuthRefreshRequestDto, rawInput, 'Invalid refresh payload');

    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new PublicAuthSignInDatabaseUnavailableException();
    }

    const secret = this.getJwtSecret();
    const verified = verifyRefreshJwt(dto.refreshToken.trim(), secret);
    if (!verified.valid) {
      throw verified.reason === 'EXPIRED'
        ? new PublicAuthSignInRefreshTokenExpiredException()
        : new PublicAuthSignInRefreshTokenInvalidException();
    }

    const validRoles = new Set<string>([
      PublicAuthSignInRole.SUPERADMIN,
      PublicAuthSignInRole.ADMIN,
      PublicAuthSignInRole.MANAGER,
    ]);
    if (!validRoles.has(verified.role)) {
      throw new PublicAuthSignInRefreshTokenInvalidException();
    }
    const role = verified.role as PublicAuthRole;
    const requestFingerprint = createHash('sha256').update(dto.refreshToken.trim()).digest('hex');

    let reuseDetected: { sessionId: string; userId: string } | null = null;
    try {
      const result = await this.dataSource.transaction(async (manager) => {
        if (trimmedKey) {
          const existing = await this.readRepository.findIdempotencyRecord(manager, trimmedKey, 'POST:/auth/refresh');
          if (existing) {
            if (existing.requestFingerprint !== requestFingerprint) {
              throw new PublicAuthSignInIdempotencyConflictException();
            }
            if (existing.responsePayload && typeof existing.responsePayload === 'object') {
              return existing.responsePayload as ApiSuccess<PublicAuthSignInResponseDto>;
            }
          }
        }

        const session = await this.readRepository.findSessionForRefresh(manager, verified.sid, verified.sub);
        if (!session) throw new PublicAuthSignInRefreshTokenInvalidException();
        if (session.userStatus.toUpperCase() !== 'ACTIVE') {
          throw new PublicAuthSignInAccountInactiveException(session.userStatus);
        }
        if (session.sessionStatus.toUpperCase() !== 'ACTIVE' || (session.revokedAt !== null && session.revokedAt !== undefined)) {
          throw new PublicAuthSignInRefreshTokenRevokedException();
        }
        const sessionExpMs =
          session.expiresAt instanceof Date
            ? session.expiresAt.getTime()
            : typeof session.expiresAt === 'string'
              ? Date.parse(session.expiresAt)
              : 0;
        if (!Number.isFinite(sessionExpMs) || sessionExpMs <= Date.now()) {
          throw new PublicAuthSignInRefreshTokenExpiredException();
        }

        const incomingHash = hashSessionSecret(verified.jti);
        if (!session.sessionTokenHash || !timingSafeEqualHex(incomingHash, session.sessionTokenHash)) {
          reuseDetected = { sessionId: session.sessionId, userId: session.userId };
          return null as unknown as ApiSuccess<PublicAuthSignInResponseDto>;
        }

        const assignedRoles = await this.readRepository.findAssignedRolesByUserId(manager, session.userId);
        if (!assignedRoles.includes(role)) {
          throw new PublicAuthSignInRoleNotAssignedException();
        }

        const authClaims =
          typeof this.readRepository.findAuthorizationClaimsByUserAndRole === 'function'
            ? await this.readRepository.findAuthorizationClaimsByUserAndRole(manager, session.userId, role)
            : { permissions: [] };

        if (role !== PublicAuthSignInRole.SUPERADMIN && authClaims.libraryId) {
          const libActive = await this.readRepository.isLibraryActive(manager, authClaims.libraryId);
          if (!libActive) throw new PublicAuthSignInRoleNotAssignedException();
        }

        const issued = issueSessionTokenPair(
          {
            userId: session.userId,
            sessionId: session.sessionId,
            email: session.email,
            displayName: session.displayName,
            role,
            libraryId: authClaims.libraryId,
            branchId: authClaims.branchId,
            idempotencyKey: trimmedKey,
            mustChangePassword: session.isTemporaryPassword,
          },
          secret,
        );

        await this.writeRepository.rotateSessionToken(manager, {
          sessionId: session.sessionId,
          userId: session.userId,
          newSessionTokenHash: issued.sessionTokenHash,
          newExpiresAtIso: issued.refreshExpiresAt,
        });

        await this.authContext?.warmAfterLogin({
          actorId: session.userId,
          sessionId: session.sessionId,
          role,
          expiresAtMs: Date.parse(issued.refreshExpiresAt),
          libraryId: authClaims.libraryId,
          branchId: authClaims.branchId,
          permissions: authClaims.permissions,
        });

        await this.writeRepository.insertOutboxEvent(manager, {
          eventType: PUBLIC_AUTH_SIGN_IN_EVENTS.SESSION_REFRESHED,
          aggregateId: session.sessionId,
          payload: { sessionId: session.sessionId, userId: session.userId, role, expiresAt: issued.refreshExpiresAt },
        });

        const apiSuccess: ApiSuccess<PublicAuthSignInResponseDto> = {
          success: true,
          message: 'AUTH.SESSION_REFRESHED',
          data: this.mapper.toResponseDto(issued.sessionDomain),
          requestId: randomUUID(),
          statusCode: HttpStatus.OK,
        };

        if (trimmedKey) {
          await this.writeRepository.saveIdempotencyRecord(manager, {
            idempotencyKey: trimmedKey,
            actorId: session.userId,
            requestFingerprint,
            responseStatus: HttpStatus.OK,
            responsePayload: apiSuccess,
            endpointKey: 'POST:/auth/refresh',
          });
        }

        return apiSuccess;
      });

      if (reuseDetected) {
        const target = reuseDetected as { sessionId: string; userId: string };
        try {
          await this.writeRepository.revokeSessionById(this.dataSource.manager, target.sessionId, target.userId);
          await this.authContext?.invalidateSession(target.userId, target.sessionId);
        } catch {
          // Best-effort revocation; still fail closed below.
        }
        throw new PublicAuthSignInRefreshTokenReusedException();
      }

      return result;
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
  }

  /**
   * Revokes the database session referenced by a valid refresh token (best-effort idempotent logout).
   */
  async logout(rawInput: unknown): Promise<ApiSuccess<{ signedOut: true }>> {
    const dto = validateSignInDto(PublicAuthLogoutRequestDto, rawInput ?? {}, 'Invalid logout payload');
    if (this.dataSource?.isInitialized && dto.refreshToken?.trim()) {
      try {
        const verified = verifyRefreshJwt(dto.refreshToken.trim(), this.getJwtSecret());
        if (verified.valid) {
          await this.writeRepository.revokeSessionById(this.dataSource.manager, verified.sid, verified.sub);
          await this.authContext?.invalidateSession(verified.sub, verified.sid);
        }
      } catch {
        // Best-effort revocation during sign-out
      }
    }
    return {
      success: true,
      message: 'AUTH.SESSION_REVOKED',
      data: { signedOut: true },
      requestId: randomUUID(),
      statusCode: HttpStatus.OK,
    };
  }
}
