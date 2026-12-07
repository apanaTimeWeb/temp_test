// RESPONSIBILITY: Orchestrates atomic OTP verification, password reset, and session revocation.
// FLOW: PublicAuthPasswordResetCommandController -> Service -> Read/Write Repositories
import { HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { createHash, randomBytes, randomUUID, scryptSync } from 'node:crypto';
import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import { PublicAuthPasswordResetRequestDto } from '../reset-dto/public-auth-password-reset-request.dto.ts';
import type { PublicAuthPasswordResetResponseDto } from '../reset-dto/public-auth-password-reset-response.dto.ts';
import {
  PublicAuthPasswordResetDatabaseUnavailableException,
  PublicAuthPasswordResetOtpAttemptsExceededException,
  PublicAuthPasswordResetOtpInvalidException,
  PublicAuthPasswordResetValidationException,
} from '../reset-exceptions/public-auth-password-reset.exceptions.ts';
import { PublicAuthPasswordResetMapper } from '../reset-mappers/public-auth-password-reset.mapper.ts';
import { PublicAuthPasswordResetReadRepository } from '../reset-repositories/public-auth-password-reset-read.repository.ts';
import { PublicAuthPasswordResetWriteRepository } from '../reset-repositories/public-auth-password-reset-write.repository.ts';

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
  ) {}

  private static hashPassword(password: string): string {
    const salt = randomBytes(16).toString('hex');
    const derived = scryptSync(password, salt, 64).toString('hex');
    return `${salt}:${derived}`;
  }

  private validateInput(rawInput: unknown): PublicAuthPasswordResetRequestDto {
    if (!rawInput || typeof rawInput !== 'object') {
      throw new PublicAuthPasswordResetValidationException('Invalid reset payload');
    }
    const dto = plainToInstance(PublicAuthPasswordResetRequestDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      throw new PublicAuthPasswordResetValidationException(errors.map((e) => Object.values(e.constraints ?? {}).join(', ')).join('; '));
    }
    return dto;
  }

  async resetPassword(rawInput: unknown, idempotencyKey?: string): Promise<ApiSuccess<PublicAuthPasswordResetResponseDto>> {
    const dto = this.validateInput(rawInput);

    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new PublicAuthPasswordResetDatabaseUnavailableException();
    }

    const digest = createHash('sha256').update(dto.otp).digest('hex');
    const newPasswordHash = PublicAuthPasswordResetService.hashPassword(dto.newPassword);

    return this.dataSource.transaction(async (manager) => {
      const record = await this.readRepository.findActiveOtpByDigest(manager, digest);
      if (!record) {
        throw new PublicAuthPasswordResetOtpInvalidException();
      }

      if (record.attemptCount >= record.maxAttempts) {
        throw new PublicAuthPasswordResetOtpAttemptsExceededException();
      }

      const consumed = await this.writeRepository.consumeOtp(manager, record.id);
      if (!consumed) {
        throw new PublicAuthPasswordResetOtpInvalidException();
      }

      await this.writeRepository.updateUserPassword(manager, record.userId, newPasswordHash);
      await this.writeRepository.revokeAllActiveSessions(manager, record.userId);

      return {
        success: true,
        message: 'AUTH.PASSWORD_RESET_SUCCESS',
        data: this.mapper.toResponseDto({
          userId: record.userId,
          sessionsRevoked: true,
          idempotencyKey: idempotencyKey ?? null,
        }),
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    });
  }
}
