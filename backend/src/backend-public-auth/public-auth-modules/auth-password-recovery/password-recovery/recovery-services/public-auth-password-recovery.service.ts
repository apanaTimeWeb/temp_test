// RESPONSIBILITY: Orchestrates enumeration-safe, serialized, idempotent password recovery OTP issuance (Rule 8, 35, 41, 103).
// FLOW: PublicAuthPasswordRecoveryCommandController -> Service -> Read/Write Repositories -> Outbox

import { createHash, randomInt, randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Logger, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { PUBLIC_AUTH_PASSWORD_RECOVERY_EVENTS } from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-constants/public-auth-password-recovery-events.constants.js';
import {
  isSmtpConfigured,
  sendEmailViaSmtp,
} from '@/core/notifications/adapters/core-smtp-mailer.adapter.js';
import {
  PUBLIC_AUTH_PASSWORD_RECOVERY_AUDIT_ACTION,
  PUBLIC_AUTH_PASSWORD_RECOVERY_DEFAULT_ACTOR_ROLE,
  PUBLIC_AUTH_PASSWORD_RECOVERY_OTP_MAX_ATTEMPTS,
  PUBLIC_AUTH_PASSWORD_RECOVERY_OTP_TTL_MINUTES,
  PUBLIC_AUTH_PASSWORD_RECOVERY_TX_TIMEOUT_MS,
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

/** Options for correlating recovery responses and signaling idempotency replays. */
export interface RequestRecoveryOptions {
  readonly requestId?: string;
  readonly onReplay?: () => void;
}

/**
 * Issues single-use SHA-256 hashed recovery OTPs inside a serialized MASTER_DB transaction
 * while always returning an identical enumeration-safe `200 OK` response.
 */
@Injectable()
export class PublicAuthPasswordRecoveryService {
  private readonly logger = new Logger(PublicAuthPasswordRecoveryService.name);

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

  private validateInput(rawInput: unknown, idempotencyKey?: string): {
    rawIdentity: string;
    suppliedKey: string | null;
  } {
    const suppliedKey = idempotencyKey === undefined ? null : idempotencyKey.trim();
    if (suppliedKey !== null && !UUID_V4_RE.test(suppliedKey)) {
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
      for (const err of errors) fieldErrors[err.property] = Object.values(err.constraints ?? {});
      throw new PublicAuthPasswordRecoveryValidationException(
        errors.map((e) => Object.values(e.constraints ?? {}).join(', ')).join('; '),
        fieldErrors,
      );
    }

    const rawIdentity = dto.identity.trim();
    if (rawIdentity.length === 0) {
      throw new PublicAuthPasswordRecoveryValidationException('Identity must not be blank', {
        identity: ['Identity must not be blank'],
      });
    }
    return { rawIdentity, suppliedKey };
  }

  /**
   * Processes a password recovery OTP request without revealing account existence.
   * @param rawInput Untrusted HTTP body validated via `PublicAuthPasswordRecoveryRequestDto`.
   * @param idempotencyKey Optional UUIDv4 `Idempotency-Key` / `X-Idempotency-Key` header.
   * @param options Optional request correlation UUID and replay callback for setting `X-Cache: IDEMPOTENCY_HIT`.
   * @returns Canonical `ApiSuccess<PublicAuthPasswordRecoveryResponseDto>` (`200 OK`).
   * @throws PublicAuthPasswordRecoveryValidationException On DTO or header errors (400).
   * @throws PublicAuthPasswordRecoveryIdempotencyConflictException When key is reused with different canonical identity (409).
   * @throws PublicAuthPasswordRecoveryDatabaseUnavailableException When MASTER_DB is uninitialized (503).
   * @throws PublicAuthPasswordRecoveryTransactionFailedException On unexpected DB failure (500).
   */
  async requestRecovery(
    rawInput: unknown,
    idempotencyKey?: string,
    options?: RequestRecoveryOptions,
  ): Promise<ApiSuccess<PublicAuthPasswordRecoveryResponseDto>> {
    const { rawIdentity, suppliedKey } = this.validateInput(rawInput, idempotencyKey);
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new PublicAuthPasswordRecoveryDatabaseUnavailableException();
    }

    const requestId = options?.requestId && UUID_V4_RE.test(options.requestId) ? options.requestId : randomUUID();
    const isEmail = rawIdentity.includes('@');
    const normalizedEmail = isEmail ? rawIdentity.toLowerCase() : '';
    const normalizedPhone = isEmail ? '' : rawIdentity.replace(/\s+/g, '');
    const canonicalIdentity = isEmail ? normalizedEmail : normalizedPhone;
    const idempotencyDigest = suppliedKey ? createHash('sha256').update(suppliedKey).digest('hex') : null;
    const requestFingerprint = createHash('sha256').update(canonicalIdentity).digest('hex');

    let pendingOtpEmail: { readonly to: string; readonly otp: string; readonly ttlMinutes: number } | null = null;
    let response: ApiSuccess<PublicAuthPasswordRecoveryResponseDto>;
    try {
      response = await this.dataSource.transaction(async (manager) => {
        await this.writeRepository.setTransactionStatementTimeout(manager, PUBLIC_AUTH_PASSWORD_RECOVERY_TX_TIMEOUT_MS);
        const lockKeys = [`auth:recovery:id:${canonicalIdentity}`];
        if (suppliedKey) lockKeys.push(`auth:recovery:key:${suppliedKey}`);
        await this.writeRepository.acquireAdvisoryLocks(manager, lockKeys);

        if (suppliedKey) {
          const existing = await this.readRepository.findIdempotencyRecord(manager, suppliedKey);
          if (existing) {
            if (existing.requestFingerprint !== requestFingerprint) {
              throw new PublicAuthPasswordRecoveryIdempotencyConflictException();
            }
            if (existing.responsePayload && typeof existing.responsePayload === 'object') {
              options?.onReplay?.();
              return {
                ...(existing.responsePayload as ApiSuccess<PublicAuthPasswordRecoveryResponseDto>),
                requestId,
              };
            }
          }
        }

        const match = await this.readRepository.findUserIdentityMatch(manager, normalizedEmail, normalizedPhone);
        if (match) {
          await this.writeRepository.revokeActiveOtps(manager, match.userId);
          // Preserves SHA-256 hex digest contract consumed by auth-password-reset.
          const otp = String(randomInt(100000, 1000000));
          const otpDigest = createHash('sha256').update(otp).digest('hex');
          const expiresAtIso = new Date(Date.now() + PUBLIC_AUTH_PASSWORD_RECOVERY_OTP_TTL_MINUTES * 60_000).toISOString();
          const otpId = randomUUID();
          if (match.channel === 'EMAIL' && normalizedEmail) {
            pendingOtpEmail = { to: normalizedEmail, otp, ttlMinutes: PUBLIC_AUTH_PASSWORD_RECOVERY_OTP_TTL_MINUTES };
          }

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
            payload: { otpId, userId: match.userId, channel: match.channel, expiresAt: expiresAtIso, deliveryPending: true },
          });
          await this.writeRepository.insertAuditLog(manager, {
            actorId: match.userId,
            actorRole: PUBLIC_AUTH_PASSWORD_RECOVERY_DEFAULT_ACTOR_ROLE,
            operation: PUBLIC_AUTH_PASSWORD_RECOVERY_AUDIT_ACTION,
            resourceType: 'password_reset_otp',
            resourceId: otpId,
            requestId,
            detail: 'Password recovery OTP issued',
            newValue: { otpId, channel: match.channel },
          });
        }

        // Never reveal whether the identity exists in MASTER_DB.
        const response: ApiSuccess<PublicAuthPasswordRecoveryResponseDto> = {
          success: true,
          message: 'AUTH.PASSWORD_RECOVERY_ACCEPTED',
          data: this.mapper.toResponseDto({ accepted: true, idempotencyKey: suppliedKey }),
          requestId,
          statusCode: HttpStatus.OK,
        };

        // Persist idempotency for BOTH matched and unmatched accounts (actor_id = NULL when unmatched; anti-enumeration + Rule 103).
        if (suppliedKey) {
          await this.writeRepository.saveIdempotencyRecord(manager, {
            idempotencyKey: suppliedKey,
            actorId: match?.userId ?? null,
            requestFingerprint,
            responseStatus: HttpStatus.OK,
            responsePayload: response,
          });
        }

        this.logger.log(`[${requestId}] Password recovery request accepted`);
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
      this.logger.error(`[${requestId}] Password recovery transaction failed`, err instanceof Error ? err.stack : undefined);
      throw new PublicAuthPasswordRecoveryTransactionFailedException();
    }

    // INF-01: Dispatch OTP email asynchronously outside the DB transaction to avoid timing-based account enumeration.
    if (pendingOtpEmail && isSmtpConfigured(process.env)) {
      const emailPayload = pendingOtpEmail as { to: string; otp: string; ttlMinutes: number };
      void sendEmailViaSmtp({
        to: emailPayload.to,
        subject: 'Library OS — Password Reset OTP',
        text: `Your password reset verification code is ${emailPayload.otp}. It expires in ${emailPayload.ttlMinutes} minutes. If you did not request this, please ignore this email.`,
        env: process.env,
      })
        .then((emailRes) => {
          if (!emailRes.ok) this.logger.warn(`[${requestId}] Password recovery SMTP delivery failed status=${emailRes.status}`);
        })
        .catch(() => this.logger.warn(`[${requestId}] Password recovery SMTP dispatch threw unexpectedly`));
    }
    return response;
  }
}
