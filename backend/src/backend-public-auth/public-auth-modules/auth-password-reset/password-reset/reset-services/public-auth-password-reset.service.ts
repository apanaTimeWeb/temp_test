// RESPONSIBILITY: Orchestrates identity-bound atomic OTP verification, async password reset, locks, and session revocation (Rule 8, 41, 52, 103).
// FLOW: PublicAuthPasswordResetCommandController -> Service -> Read/Write Repositories -> Outbox + AuthCache

import { createHash, randomBytes, randomUUID, scrypt as scryptCallback, scryptSync, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

import { HttpException, HttpStatus, Inject, Injectable, Logger, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { CoreAuthorizationContextService } from '@/core/authorization/services/core-authorization-context.service.js';

import {
  PUBLIC_AUTH_PASSWORD_RESET_AUDIT_ACTION,
  PUBLIC_AUTH_PASSWORD_RESET_DEFAULT_ACTOR_ROLE,
  PUBLIC_AUTH_PASSWORD_RESET_TX_TIMEOUT_MS,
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

const scryptAsync = promisify(scryptCallback);
const UUID_V4_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function verifyResetPasswordMatchesHash(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2 || !parts[0] || !parts[1]) return false;
  try {
    const derived = scryptSync(password, parts[0], 64);
    const expected = Buffer.from(parts[1], 'hex');
    return derived.length === expected.length && timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

/** Options for correlating reset responses and signaling idempotency replays. */
export interface ResetPasswordOptions {
  readonly requestId?: string;
  readonly onReplay?: () => void;
}

/**
 * Verifies a 6-digit OTP digest atomically, rotates the user's scrypt password hash,
 * revokes all active sessions, emits outbox events, and invalidates auth caches post-commit.
 */
@Injectable()
export class PublicAuthPasswordResetService {
  private readonly logger = new Logger(PublicAuthPasswordResetService.name);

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

  private static async hashPassword(password: string): Promise<string> {
    const salt = randomBytes(16).toString('hex');
    const derived = (await scryptAsync(password, salt, 64)) as Buffer;
    return `${salt}:${derived.toString('hex')}`;
  }

  private validateInput(rawInput: unknown, idempotencyKey?: string): {
    dto: PublicAuthPasswordResetRequestDto;
    suppliedKey: string | null;
  } {
    const suppliedKey = idempotencyKey === undefined ? null : idempotencyKey.trim();
    if (suppliedKey !== null && !UUID_V4_RE.test(suppliedKey)) {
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
      for (const err of errors) fieldErrors[err.property] = Object.values(err.constraints ?? {});
      throw new PublicAuthPasswordResetValidationException(
        errors.map((e) => Object.values(e.constraints ?? {}).join(', ')).join('; '),
        fieldErrors,
      );
    }
    if (!dto.identity || dto.identity.trim().length === 0) {
      throw new PublicAuthPasswordResetValidationException('Identity is required', {
        identity: ['Identity is required'],
      });
    }
    return { dto, suppliedKey };
  }

  /**
   * Verifies OTP, resets password hash, revokes sessions, and emits outbox events in one MASTER_DB transaction.
   */
  async resetPassword(
    rawInput: unknown,
    idempotencyKey?: string,
    options?: ResetPasswordOptions,
  ): Promise<ApiSuccess<PublicAuthPasswordResetResponseDto>> {
    const { dto, suppliedKey } = this.validateInput(rawInput, idempotencyKey);
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new PublicAuthPasswordResetDatabaseUnavailableException();
    }

    const requestId = options?.requestId && UUID_V4_RE.test(options.requestId) ? options.requestId : randomUUID();
    const digest = createHash('sha256').update(dto.otp).digest('hex');
    const rawIdentity = dto.identity.trim();
    const isEmail = rawIdentity.includes('@');
    const normalizedEmail = isEmail ? rawIdentity.toLowerCase() : '';
    const normalizedPhone = !isEmail ? rawIdentity.replace(/\s+/g, '') : '';
    const canonicalIdentity = isEmail ? normalizedEmail : normalizedPhone;
    const passwordDigest = createHash('sha256').update(dto.newPassword).digest('hex');
    const requestFingerprint = createHash('sha256')
      .update(JSON.stringify({ identity: canonicalIdentity, otpDigest: digest, passwordDigest }))
      .digest('hex');

    let deferredAuthError: HttpException | null = null;
    let replayed = false;
    let result: ApiSuccess<PublicAuthPasswordResetResponseDto>;

    try {
      result = await this.dataSource.transaction(async (manager) => {
        await this.writeRepository.setTransactionStatementTimeout(manager, PUBLIC_AUTH_PASSWORD_RESET_TX_TIMEOUT_MS);
        if (suppliedKey) {
          await this.writeRepository.acquireAdvisoryLocks(manager, [`auth:reset:key:${suppliedKey}`]);
          const existing = await this.readRepository.findIdempotencyRecord(manager, suppliedKey);
          if (existing) {
            if (existing.requestFingerprint !== requestFingerprint) {
              throw new PublicAuthPasswordResetIdempotencyConflictException();
            }
            if (existing.responsePayload && typeof existing.responsePayload === 'object') {
              replayed = true;
              options?.onReplay?.();
              return { ...(existing.responsePayload as ApiSuccess<PublicAuthPasswordResetResponseDto>), requestId };
            }
          }
        }

        const matchedUserId = await this.readRepository.findUserIdByIdentity(manager, normalizedEmail, normalizedPhone);
        if (!matchedUserId) {
          deferredAuthError = new PublicAuthPasswordResetOtpInvalidException();
          return null as unknown as ApiSuccess<PublicAuthPasswordResetResponseDto>;
        }
        const boundUserId = matchedUserId;
        await this.writeRepository.acquireAdvisoryLocks(manager, [`auth:user_cred:${matchedUserId}`]);

        const record = await this.readRepository.findActiveOtpByDigest(manager, digest, boundUserId);
        if (!record) {
          // SEC-10: Increment failed OTP attempts inside the locked transaction so concurrent guesses cannot bypass max_attempts.
          await this.writeRepository.incrementFailedOtpAttempts(manager, boundUserId);
          deferredAuthError = new PublicAuthPasswordResetOtpInvalidException();
          return null as unknown as ApiSuccess<PublicAuthPasswordResetResponseDto>;
        }
        if (record.attemptCount >= record.maxAttempts) {
          throw new PublicAuthPasswordResetOtpAttemptsExceededException();
        }
        await this.writeRepository.acquireAdvisoryLocks(manager, [`auth:user_cred:${record.userId}`]);

        const pwPolicy = typeof this.readRepository.findPlatformPasswordPolicy === 'function'
          ? await this.readRepository.findPlatformPasswordPolicy(manager)
          : null;
        let historyKeepCount = 10;
        const previousPasswordHash = typeof this.readRepository.findCurrentPasswordHash === 'function'
          ? await this.readRepository.findCurrentPasswordHash(manager, record.userId)
          : '';
        if (pwPolicy) {
          const violations: string[] = [];
          if (dto.newPassword.length < pwPolicy.minLength) violations.push(`Password must be at least ${pwPolicy.minLength} characters`);
          if (pwPolicy.requireUpper && !/[A-Z]/.test(dto.newPassword)) violations.push('Password must include an uppercase letter');
          if (pwPolicy.requireLowercase && !/[a-z]/.test(dto.newPassword)) violations.push('Password must include a lowercase letter');
          if (pwPolicy.requireNumbers === true && !/\d/.test(dto.newPassword)) violations.push('Password must include a number');
          if (pwPolicy.requireSymbol && !/[^A-Za-z0-9\s]/.test(dto.newPassword)) violations.push('Password must include a special symbol');
          if (violations.length > 0) {
            throw new PublicAuthPasswordResetValidationException(violations.join('; '), { newPassword: violations });
          }
          if (pwPolicy.preventHistoryCount >= 1) {
            historyKeepCount = pwPolicy.preventHistoryCount;
            if (previousPasswordHash && verifyResetPasswordMatchesHash(dto.newPassword, previousPasswordHash)) {
              throw new PublicAuthPasswordResetValidationException('New password cannot reuse your current password', {
                newPassword: ['New password cannot reuse your current password'],
              });
            }
            const priorCount = pwPolicy.preventHistoryCount - 1;
            if (priorCount > 0 && typeof this.readRepository.findRecentPasswordHashes === 'function') {
              const historyHashes = await this.readRepository.findRecentPasswordHashes(manager, record.userId, priorCount);
              if (historyHashes.some((h) => verifyResetPasswordMatchesHash(dto.newPassword, h))) {
                throw new PublicAuthPasswordResetValidationException(
                  `New password cannot reuse any of your last ${pwPolicy.preventHistoryCount} passwords`,
                  { newPassword: [`New password cannot reuse any of your last ${pwPolicy.preventHistoryCount} passwords`] },
                );
              }
            }
          }
        }

        if (!(await this.writeRepository.consumeOtp(manager, record.id))) {
          throw new PublicAuthPasswordResetOtpInvalidException();
        }
        // Derive scrypt hash only after OTP eligibility & atomic consumption succeed.
        const newPasswordHash = await PublicAuthPasswordResetService.hashPassword(dto.newPassword);
        if (!(await this.writeRepository.updateUserPassword(manager, record.userId, newPasswordHash))) {
          throw new PublicAuthPasswordResetOtpInvalidException();
        }
        if (previousPasswordHash && typeof this.writeRepository.recordPasswordHistory === 'function') {
          await this.writeRepository.recordPasswordHistory(manager, record.userId, previousPasswordHash, historyKeepCount);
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
          requestId,
          detail: 'Password updated and active sessions revoked',
          newValue: { sessionsRevoked: true, otpId: record.id },
        });

        const response: ApiSuccess<PublicAuthPasswordResetResponseDto> = {
          success: true,
          message: 'AUTH.PASSWORD_RESET_SUCCESS',
          data: this.mapper.toResponseDto({ userId: record.userId, sessionsRevoked: true, idempotencyKey: suppliedKey }),
          requestId,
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
        this.logger.log(`[${requestId}] Password reset completed for user ${record.userId}`);
        return response;
      });
    } catch (err) {
      if (err instanceof HttpException) throw err;
      const pgErr = err as { code?: string; constraint?: string; detail?: string } | null;
      if (pgErr?.code === '23505' && `${pgErr.constraint ?? ''} ${pgErr.detail ?? ''}`.toLowerCase().includes('idempotency')) {
        throw new PublicAuthPasswordResetIdempotencyConflictException();
      }
      this.logger.error(`[${requestId}] Password reset transaction failed`, err instanceof Error ? err.stack : undefined);
      throw new PublicAuthPasswordResetTransactionFailedException();
    }

    if (deferredAuthError) {
      throw deferredAuthError;
    }

    if (!replayed && result?.data?.userId) {
      try {
        await this.authContext?.invalidateUser(result.data.userId);
      } catch {
        this.logger.warn(`[${requestId}] Post-commit auth cache invalidation failed`);
      }
    }
    return result;
  }
}
