// RESPONSIBILITY: Orchestrates enumeration-safe, serialized, idempotent password recovery OTP issuance.
// FLOW: PublicAuthPasswordRecoveryCommandController -> Service -> Read/Write Repositories -> Outbox

import { createHash, randomInt, randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { PUBLIC_AUTH_PASSWORD_RECOVERY_EVENTS } from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-constants/public-auth-password-recovery-events.constants.js';
import {
  PUBLIC_AUTH_PASSWORD_RECOVERY_AUDIT_ACTION,
  PUBLIC_AUTH_PASSWORD_RECOVERY_DEFAULT_ACTOR_ROLE,
  PUBLIC_AUTH_PASSWORD_RECOVERY_OTP_MAX_ATTEMPTS,
  PUBLIC_AUTH_PASSWORD_RECOVERY_OTP_TTL_MINUTES,
} from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-constants/public-auth-password-recovery.constants.js';
import { PublicAuthPasswordRecoveryRequestDto } from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-dto/public-auth-password-recovery-request.dto.js';
import {
  PublicAuthPasswordRecoveryDatabaseUnavailableException,
  PublicAuthPasswordRecoveryIdempotencyConflictException,
  PublicAuthPasswordRecoveryTransactionFailedException,
  PublicAuthPasswordRecoveryValidationException,
} from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-exceptions/public-auth-password-recovery.exceptions.js';
import { PublicAuthPasswordRecoveryMapper } from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-mappers/public-auth-password-recovery.mapper.js';
import { PublicAuthPasswordRecoveryReadRepository } from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-repositories/public-auth-password-recovery-read.repository.js';
import { PublicAuthPasswordRecoveryWriteRepository } from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-repositories/public-auth-password-recovery-write.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { PublicAuthPasswordRecoveryResponseDto } from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-dto/public-auth-password-recovery-response.dto.js';

const UUID_V4_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * public-auth-password-recovery.service implementation.
 */
@Injectable()
export class PublicAuthPasswordRecoveryService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource?: DataSource,
    @Optional()
    private readonly readRepository: PublicAuthPasswordRecoveryReadRepository = new PublicAuthPasswordRecoveryReadRepository(),
    @Optional()
    private readonly writeRepository: PublicAuthPasswordRecoveryWriteRepository = new PublicAuthPasswordRecoveryWriteRepository(),
    @Optional()
    private readonly mapper: PublicAuthPasswordRecoveryMapper = new PublicAuthPasswordRecoveryMapper(),
  ) {}

  private validateInput(rawInput: unknown, idempotencyKey?: string): PublicAuthPasswordRecoveryRequestDto {
    if (idempotencyKey !== undefined && idempotencyKey.trim() !== '' && !UUID_V4_RE.test(idempotencyKey.trim())) {
      throw new PublicAuthPasswordRecoveryValidationException('Idempotency-Key must be a valid UUIDv4', {
        idempotencyKey: ['Idempotency-Key must be a valid UUIDv4'],
      });
    }

    if (!rawInput || typeof rawInput !== 'object') {
      throw new PublicAuthPasswordRecoveryValidationException('Invalid recovery payload');
    }

    const dto = plainToInstance(PublicAuthPasswordRecoveryRequestDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      const fieldErrors: Record<string, string[]> = {};
      for (const err of errors) {
        fieldErrors[err.property] = Object.values(err.constraints ?? {});
      }
      throw new PublicAuthPasswordRecoveryValidationException(
        errors.map((e) => Object.values(e.constraints ?? {}).join(', ')).join('; '),
        fieldErrors,
      );
    }

    if (dto.identity.trim().length === 0) {
      throw new PublicAuthPasswordRecoveryValidationException('Identity must not be blank', {
        identity: ['Identity must not be blank'],
      });
    }

    return dto;
  }

  /**
   * @description Executes requestRecovery operation.
   * @returns Promise resolving to the operation result.
   */
  async requestRecovery(rawInput: unknown, idempotencyKey?: string): Promise<ApiSuccess<PublicAuthPasswordRecoveryResponseDto>> {
    const dto = this.validateInput(rawInput, idempotencyKey);

    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new PublicAuthPasswordRecoveryDatabaseUnavailableException();
    }

    const rawIdentity = dto.identity.trim();
    const normalizedEmail = rawIdentity.toLowerCase();
    const normalizedPhone = rawIdentity.replace(/\s+/g, '');
    const suppliedKey = idempotencyKey?.trim() || null;
    const idempotencyDigest = suppliedKey ? createHash('sha256').update(suppliedKey).digest('hex') : null;
    const requestFingerprint = createHash('sha256').update(normalizedEmail).digest('hex');

    try {
      return await this.dataSource.transaction(async (manager) => {
        if (suppliedKey) {
          const existing = await this.readRepository.findIdempotencyRecord(manager, suppliedKey);
          if (existing) {
            if (existing.requestFingerprint !== requestFingerprint) {
              throw new PublicAuthPasswordRecoveryIdempotencyConflictException();
            }
            if (existing.responsePayload && typeof existing.responsePayload === 'object') {
              return existing.responsePayload as ApiSuccess<PublicAuthPasswordRecoveryResponseDto>;
            }
          }
        }

        await this.writeRepository.acquireIdentityLock(manager, `recovery:${normalizedEmail}`);

        const match = await this.readRepository.findUserIdentityMatch(manager, normalizedEmail, normalizedPhone);
        if (match) {
          await this.writeRepository.revokeActiveOtps(manager, match.userId);
          const otp = String(randomInt(100000, 1000000));
          const otpDigest = createHash('sha256').update(otp).digest('hex');
          const expiresAtIso = new Date(Date.now() + PUBLIC_AUTH_PASSWORD_RECOVERY_OTP_TTL_MINUTES * 60_000).toISOString();
          const otpId = randomUUID();

          await this.writeRepository.issueOtp(manager, {
            otpId,
            userId: match.userId,
            channel: match.channel,
            otpDigest,
            maxAttempts: PUBLIC_AUTH_PASSWORD_RECOVERY_OTP_MAX_ATTEMPTS,
            expiresAtIso,
            idempotencyKeyDigest: idempotencyDigest,
          });

          await this.writeRepository.insertDeliveryOutboxEvent(manager, {
            eventType: PUBLIC_AUTH_PASSWORD_RECOVERY_EVENTS.OTP_ISSUED,
            aggregateId: otpId,
            payload: {
              otpId,
              userId: match.userId,
              channel: match.channel,
              expiresAt: expiresAtIso,
              deliveryPending: true,
            },
          });

          await this.writeRepository.insertAuditLog(manager, {
            actorId: match.userId,
            actorRole: PUBLIC_AUTH_PASSWORD_RECOVERY_DEFAULT_ACTOR_ROLE,
            operation: PUBLIC_AUTH_PASSWORD_RECOVERY_AUDIT_ACTION,
            resourceType: 'password_reset_otp',
            resourceId: otpId,
            detail: 'Password recovery OTP issued',
            newValue: { otpId, channel: match.channel },
          });
        }

        // Never reveal whether the identity exists in MASTER_DB.
        const response: ApiSuccess<PublicAuthPasswordRecoveryResponseDto> = {
          success: true,
          message: 'AUTH.PASSWORD_RECOVERY_ACCEPTED',
          data: this.mapper.toResponseDto({
            accepted: true,
            idempotencyKey: suppliedKey,
          }),
          requestId: randomUUID(),
          statusCode: HttpStatus.OK,
        };

        // Only persist into idempotency_keys when matched userId satisfies FK_idempotency_keys_users_actor_id.
        if (suppliedKey && match) {
          await this.writeRepository.saveIdempotencyRecord(manager, {
            idempotencyKey: suppliedKey,
            actorId: match.userId,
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
          throw new PublicAuthPasswordRecoveryIdempotencyConflictException();
        }
      }
      throw new PublicAuthPasswordRecoveryTransactionFailedException();
    }
  }
}
