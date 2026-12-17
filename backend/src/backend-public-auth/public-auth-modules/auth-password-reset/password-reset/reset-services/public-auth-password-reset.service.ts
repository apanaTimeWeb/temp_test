// RESPONSIBILITY: Orchestrates identity-bound atomic OTP verification, password reset, and session revocation.
// FLOW: PublicAuthPasswordResetCommandController -> Service -> Read/Write Repositories -> Outbox

import { createHash, randomBytes, randomUUID, scryptSync } from 'node:crypto';

import { HttpException, HttpStatus, Inject, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { CoreAuthorizationContextService } from '@/core/authorization/services/core-authorization-context.service.js';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import {
  PUBLIC_AUTH_PASSWORD_RESET_AUDIT_ACTION,
  PUBLIC_AUTH_PASSWORD_RESET_DEFAULT_ACTOR_ROLE,
} from '@/backend-public-auth/public-auth-modules/auth-password-reset/password-reset/reset-constants/public-auth-password-reset.constants.js';
import { PUBLIC_AUTH_PASSWORD_RESET_EVENTS } from '@/backend-public-auth/public-auth-modules/auth-password-reset/password-reset/reset-constants/public-auth-password-reset-events.constants.js';
import { PublicAuthPasswordResetRequestDto } from '@/backend-public-auth/public-auth-modules/auth-password-reset/password-reset/reset-dto/public-auth-password-reset-request.dto.js';
import {
  PublicAuthPasswordResetDatabaseUnavailableException,
  PublicAuthPasswordResetIdempotencyConflictException,
  PublicAuthPasswordResetOtpAttemptsExceededException,
  PublicAuthPasswordResetOtpInvalidException,
  PublicAuthPasswordResetTransactionFailedException,
  PublicAuthPasswordResetValidationException,
} from '@/backend-public-auth/public-auth-modules/auth-password-reset/password-reset/reset-exceptions/public-auth-password-reset.exceptions.js';
import { PublicAuthPasswordResetMapper } from '@/backend-public-auth/public-auth-modules/auth-password-reset/password-reset/reset-mappers/public-auth-password-reset.mapper.js';
import { PublicAuthPasswordResetReadRepository } from '@/backend-public-auth/public-auth-modules/auth-password-reset/password-reset/reset-repositories/public-auth-password-reset-read.repository.js';
import { PublicAuthPasswordResetWriteRepository } from '@/backend-public-auth/public-auth-modules/auth-password-reset/password-reset/reset-repositories/public-auth-password-reset-write.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { PublicAuthPasswordResetResponseDto } from '@/backend-public-auth/public-auth-modules/auth-password-reset/password-reset/reset-dto/public-auth-password-reset-response.dto.js';

const UUID_V4_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * public-auth-password-reset.service implementation.
 */
@Injectable()
export class PublicAuthPasswordResetService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource?: DataSource,
    @Optional()
    private readonly readRepository: PublicAuthPasswordResetReadRepository = new PublicAuthPasswordResetReadRepository(),
    @Optional()
    private readonly writeRepository: PublicAuthPasswordResetWriteRepository = new PublicAuthPasswordResetWriteRepository(),
    @Optional()
    private readonly mapper: PublicAuthPasswordResetMapper = new PublicAuthPasswordResetMapper(),
    @Optional()
    @Inject(CoreAuthorizationContextService)
    private readonly authContext?: CoreAuthorizationContextService,
  ) {}

  private static hashPassword(password: string): string {
    const salt = randomBytes(16).toString('hex');
    const derived = scryptSync(password, salt, 64).toString('hex');
    return `${salt}:${derived}`;
  }

  private validateInput(rawInput: unknown, idempotencyKey?: string): PublicAuthPasswordResetRequestDto {
    if (idempotencyKey !== undefined && idempotencyKey.trim() !== '' && !UUID_V4_RE.test(idempotencyKey.trim())) {
      throw new PublicAuthPasswordResetValidationException('Idempotency-Key must be a valid UUIDv4', {
        idempotencyKey: ['Idempotency-Key must be a valid UUIDv4'],
      });
    }

    if (!rawInput || typeof rawInput !== 'object') {
      throw new PublicAuthPasswordResetValidationException('Invalid reset payload');
    }

    const dto = plainToInstance(PublicAuthPasswordResetRequestDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      const fieldErrors: Record<string, string[]> = {};
      for (const err of errors) {
        fieldErrors[err.property] = Object.values(err.constraints ?? {});
      }
      throw new PublicAuthPasswordResetValidationException(
        errors.map((e) => Object.values(e.constraints ?? {}).join(', ')).join('; '),
        fieldErrors,
      );
    }

    return dto;
  }

  /**
   * @description Executes resetPassword operation.
   * @returns Promise resolving to the operation result.
   */
  async resetPassword(rawInput: unknown, idempotencyKey?: string): Promise<ApiSuccess<PublicAuthPasswordResetResponseDto>> {
    const dto = this.validateInput(rawInput, idempotencyKey);

    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new PublicAuthPasswordResetDatabaseUnavailableException();
    }

    const digest = createHash('sha256').update(dto.otp).digest('hex');
    const rawIdentity = dto.identity?.trim();
    const normalizedEmail = rawIdentity ? rawIdentity.toLowerCase() : null;
    const normalizedPhone = rawIdentity ? rawIdentity.replace(/\s+/g, '') : null;
    const suppliedKey = idempotencyKey?.trim() || null;
    const requestFingerprint = createHash('sha256')
      .update(JSON.stringify({ identity: normalizedEmail ?? null, otpDigest: digest }))
      .digest('hex');

    let failedUserIdForAttemptIncrement: string | null = null;
    let deferredAuthError: HttpException | null = null;

    let result: ApiSuccess<PublicAuthPasswordResetResponseDto>;
    try {
      result = await this.dataSource.transaction(async (manager) => {
        if (suppliedKey) {
          const existing = await this.readRepository.findIdempotencyRecord(manager, suppliedKey);
          if (existing) {
            if (existing.requestFingerprint !== requestFingerprint) {
              throw new PublicAuthPasswordResetIdempotencyConflictException();
            }
            if (existing.responsePayload && typeof existing.responsePayload === 'object') {
              return existing.responsePayload as ApiSuccess<PublicAuthPasswordResetResponseDto>;
            }
          }
        }

        let boundUserId: string | undefined;
        if (normalizedEmail && normalizedPhone) {
          const matchedUserId = await this.readRepository.findUserIdByIdentity(manager, normalizedEmail, normalizedPhone);
          if (!matchedUserId) {
            throw new PublicAuthPasswordResetOtpInvalidException();
          }
          boundUserId = matchedUserId;
          await this.writeRepository.acquireUserLock(manager, matchedUserId);
        }

        const record = await this.readRepository.findActiveOtpByDigest(manager, digest, boundUserId);
        if (!record) {
          if (boundUserId) {
            failedUserIdForAttemptIncrement = boundUserId;
          }
          deferredAuthError = new PublicAuthPasswordResetOtpInvalidException();
          return null as unknown as ApiSuccess<PublicAuthPasswordResetResponseDto>;
        }

        if (record.attemptCount >= record.maxAttempts) {
          throw new PublicAuthPasswordResetOtpAttemptsExceededException();
        }

        await this.writeRepository.acquireUserLock(manager, record.userId);

        const consumed = await this.writeRepository.consumeOtp(manager, record.id);
        if (!consumed) {
          throw new PublicAuthPasswordResetOtpInvalidException();
        }

        // Derive scrypt hash only after OTP eligibility & consumption succeed (ISSUE-102).
        const newPasswordHash = PublicAuthPasswordResetService.hashPassword(dto.newPassword);
        const userUpdated = await this.writeRepository.updateUserPassword(manager, record.userId, newPasswordHash);
        if (!userUpdated) {
          throw new PublicAuthPasswordResetOtpInvalidException();
        }

        await this.writeRepository.revokeAllActiveSessions(manager, record.userId);

        await this.writeRepository.insertOutboxEvent(manager, {
          eventType: PUBLIC_AUTH_PASSWORD_RESET_EVENTS.COMPLETED,
          aggregateId: record.userId,
          payload: { userId: record.userId },
        });
        await this.writeRepository.insertOutboxEvent(manager, {
          eventType: PUBLIC_AUTH_PASSWORD_RESET_EVENTS.SESSIONS_REVOKED,
          aggregateId: record.userId,
          payload: { userId: record.userId, reason: 'PASSWORD_RESET' },
        });
        await this.writeRepository.insertAuditLog(manager, {
          actorId: record.userId,
          actorRole: PUBLIC_AUTH_PASSWORD_RESET_DEFAULT_ACTOR_ROLE,
          operation: PUBLIC_AUTH_PASSWORD_RESET_AUDIT_ACTION,
          resourceType: 'user_credential',
          resourceId: record.userId,
          detail: 'Password updated and active sessions revoked',
          newValue: { sessionsRevoked: true, otpId: record.id },
        });

        const response: ApiSuccess<PublicAuthPasswordResetResponseDto> = {
          success: true,
          message: 'AUTH.PASSWORD_RESET_SUCCESS',
          data: this.mapper.toResponseDto({
            userId: record.userId,
            sessionsRevoked: true,
            idempotencyKey: suppliedKey,
          }),
          requestId: randomUUID(),
          statusCode: HttpStatus.OK,
        };

        if (suppliedKey) {
          await this.writeRepository.saveIdempotencyRecord(manager, {
            idempotencyKey: suppliedKey,
            actorId: record.userId,
            requestFingerprint,
            responseStatus: HttpStatus.OK,
            responsePayload: response,
          });
        }

        return response;
      });
    } catch (err) {
      if (err instanceof HttpException) throw err;
      const pgErr = err as { code?: string; constraint?: string; detail?: string } | null;
      if (pgErr?.code === '23505') {
        const meta = `${pgErr.constraint ?? ''} ${pgErr.detail ?? ''}`.toLowerCase();
        if (meta.includes('idempotency')) {
          throw new PublicAuthPasswordResetIdempotencyConflictException();
        }
      }
      throw new PublicAuthPasswordResetTransactionFailedException();
    }

    if (deferredAuthError) {
      if (failedUserIdForAttemptIncrement) {
        try {
          await this.writeRepository.incrementFailedOtpAttempts(this.dataSource.manager, failedUserIdForAttemptIncrement);
        } catch {
          // Preserve primary auth error.
        }
      }
      throw deferredAuthError;
    }

    if (result?.data?.userId) {
      await this.authContext?.invalidateUser(result.data.userId);
    }

    return result;
  }
}
