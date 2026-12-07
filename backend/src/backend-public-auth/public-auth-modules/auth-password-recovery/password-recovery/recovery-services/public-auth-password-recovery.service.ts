// RESPONSIBILITY: Orchestrates enumeration-safe password recovery OTP issuance.
// FLOW: PublicAuthPasswordRecoveryCommandController -> Service -> Read/Write Repositories
import { HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { createHash, randomInt, randomUUID } from 'node:crypto';
import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import {
  PUBLIC_AUTH_PASSWORD_RECOVERY_OTP_MAX_ATTEMPTS,
  PUBLIC_AUTH_PASSWORD_RECOVERY_OTP_TTL_MINUTES,
} from '../recovery-constants/public-auth-password-recovery.constants.ts';
import { PublicAuthPasswordRecoveryRequestDto } from '../recovery-dto/public-auth-password-recovery-request.dto.ts';
import type { PublicAuthPasswordRecoveryResponseDto } from '../recovery-dto/public-auth-password-recovery-response.dto.ts';
import {
  PublicAuthPasswordRecoveryDatabaseUnavailableException,
  PublicAuthPasswordRecoveryValidationException,
} from '../recovery-exceptions/public-auth-password-recovery.exceptions.ts';
import { PublicAuthPasswordRecoveryMapper } from '../recovery-mappers/public-auth-password-recovery.mapper.ts';
import { PublicAuthPasswordRecoveryReadRepository } from '../recovery-repositories/public-auth-password-recovery-read.repository.ts';
import { PublicAuthPasswordRecoveryWriteRepository } from '../recovery-repositories/public-auth-password-recovery-write.repository.ts';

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

  private validateInput(rawInput: unknown): PublicAuthPasswordRecoveryRequestDto {
    if (!rawInput || typeof rawInput !== 'object') {
      throw new PublicAuthPasswordRecoveryValidationException('Invalid recovery payload');
    }
    const dto = plainToInstance(PublicAuthPasswordRecoveryRequestDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      throw new PublicAuthPasswordRecoveryValidationException(errors.map((e) => Object.values(e.constraints ?? {}).join(', ')).join('; '));
    }
    return dto;
  }

  async requestRecovery(rawInput: unknown, idempotencyKey?: string): Promise<ApiSuccess<PublicAuthPasswordRecoveryResponseDto>> {
    const dto = this.validateInput(rawInput);

    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new PublicAuthPasswordRecoveryDatabaseUnavailableException();
    }

    const rawIdentity = dto.identity.trim();
    const normalizedEmail = rawIdentity.toLowerCase();
    const normalizedPhone = rawIdentity.replace(/\s+/g, '');
    const idempotencyDigest = idempotencyKey?.trim()
      ? createHash('sha256').update(idempotencyKey.trim()).digest('hex')
      : null;

    await this.dataSource.transaction(async (manager) => {
      const match = await this.readRepository.findUserIdentityMatch(manager, normalizedEmail, normalizedPhone);
      if (match) {
        await this.writeRepository.revokeActiveOtps(manager, match.userId);
        const otp = String(randomInt(100000, 1000000));
        const otpDigest = createHash('sha256').update(otp).digest('hex');
        const expiresAtIso = new Date(Date.now() + PUBLIC_AUTH_PASSWORD_RECOVERY_OTP_TTL_MINUTES * 60_000).toISOString();

        await this.writeRepository.issueOtp(manager, {
          userId: match.userId,
          channel: match.channel,
          otpDigest,
          maxAttempts: PUBLIC_AUTH_PASSWORD_RECOVERY_OTP_MAX_ATTEMPTS,
          expiresAtIso,
          idempotencyKeyDigest: idempotencyDigest,
        });
      }
    });

    // Never reveal whether the identity exists in MASTER_DB.
    return {
      success: true,
      message: 'AUTH.PASSWORD_RECOVERY_ACCEPTED',
      data: this.mapper.toResponseDto({
        accepted: true,
        idempotencyKey: idempotencyKey ?? null,
      }),
      requestId: randomUUID(),
      statusCode: HttpStatus.OK,
    };
  }
}
