// RESPONSIBILITY: Orchestrates public auth sign-in verification, lockout check, and session creation.
// FLOW: PublicAuthSignInCommandController -> PublicAuthSignInService -> Read/Write Repositories -> Master PostgreSQL
import { HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';
import type { DataSource } from 'typeorm';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import {
  PUBLIC_AUTH_SIGN_IN_LOCKOUT_MAX_ATTEMPTS,
  PUBLIC_AUTH_SIGN_IN_LOCKOUT_WINDOW_MINUTES,
  PUBLIC_AUTH_SIGN_IN_SESSION_TTL_HOURS,
} from '../sign-in-constants/public-auth-sign-in.constants.ts';
import { PublicAuthSignInRequestDto } from '../sign-in-dto/public-auth-sign-in-request.dto.ts';
import type { PublicAuthSignInResponseDto } from '../sign-in-dto/public-auth-sign-in-response.dto.ts';
import {
  PublicAuthSignInAccountInactiveException,
  PublicAuthSignInAccountLockedException,
  PublicAuthSignInDatabaseUnavailableException,
  PublicAuthSignInInvalidCredentialsException,
  PublicAuthSignInRoleNotAssignedException,
  PublicAuthSignInValidationException,
} from '../sign-in-exceptions/public-auth-sign-in.exceptions.ts';
import { PublicAuthSignInMapper } from '../sign-in-mappers/public-auth-sign-in.mapper.ts';
import { PublicAuthSignInReadRepository } from '../sign-in-repositories/public-auth-sign-in-read.repository.ts';
import { PublicAuthSignInWriteRepository } from '../sign-in-repositories/public-auth-sign-in-write.repository.ts';

/**
 * Handles password verification, 5-strike lockout enforcement, authoritative role verification,
 * and session persistence inside a single database transaction.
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

  private validateInput(rawInput: unknown): PublicAuthSignInRequestDto {
    if (!rawInput || typeof rawInput !== 'object') {
      throw new PublicAuthSignInValidationException('Invalid sign-in payload');
    }
    const dto = plainToInstance(PublicAuthSignInRequestDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      throw new PublicAuthSignInValidationException(errors.map((e) => Object.values(e.constraints ?? {}).join(', ')).join('; '));
    }
    return dto;
  }

  /**
   * Authenticates a user and creates an active session in `public.user_sessions`.
   * @throws PublicAuthSignInValidationException on malformed input
   * @throws PublicAuthSignInDatabaseUnavailableException when DataSource is uninitialized
   * @throws PublicAuthSignInAccountLockedException when failed attempts >= 5 in window
   * @throws PublicAuthSignInInvalidCredentialsException when user missing or password wrong
   * @throws PublicAuthSignInAccountInactiveException when user status !== ACTIVE
   * @throws PublicAuthSignInRoleNotAssignedException when requested role is not assigned
   */
  async login(rawInput: unknown, idempotencyKey?: string): Promise<ApiSuccess<PublicAuthSignInResponseDto>> {
    const dto = this.validateInput(rawInput);

    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new PublicAuthSignInDatabaseUnavailableException();
    }

    const emailKey = dto.email.trim().toLowerCase();

    return this.dataSource.transaction(async (manager) => {
      const user = await this.readRepository.findUserByEmail(manager, emailKey);
      if (!user) {
        await this.writeRepository.recordAttempt(manager, { userId: null, status: 'FAILED', failureReason: 'INVALID_CREDENTIALS' });
        throw new PublicAuthSignInInvalidCredentialsException();
      }

      const recentFailures = await this.readRepository.countRecentFailedAttempts(
        manager,
        user.id,
        PUBLIC_AUTH_SIGN_IN_LOCKOUT_WINDOW_MINUTES,
      );
      if (recentFailures >= PUBLIC_AUTH_SIGN_IN_LOCKOUT_MAX_ATTEMPTS) {
        await this.writeRepository.recordAttempt(manager, { userId: user.id, status: 'FAILED', failureReason: 'ACCOUNT_LOCKED' });
        throw new PublicAuthSignInAccountLockedException();
      }

      if (!user.passwordHash || !PublicAuthSignInService.verifyPassword(dto.password, user.passwordHash)) {
        await this.writeRepository.recordAttempt(manager, { userId: user.id, status: 'FAILED', failureReason: 'INVALID_CREDENTIALS' });
        throw new PublicAuthSignInInvalidCredentialsException();
      }

      if (user.status.toUpperCase() !== 'ACTIVE') {
        const reason = `ACCOUNT_${user.status.toUpperCase()}`;
        await this.writeRepository.recordAttempt(manager, { userId: user.id, status: 'FAILED', failureReason: reason });
        throw new PublicAuthSignInAccountInactiveException(user.status);
      }

      const assignedRoles = await this.readRepository.findAssignedRolesByUserId(manager, user.id);
      if (!assignedRoles.includes(dto.role)) {
        await this.writeRepository.recordAttempt(manager, { userId: user.id, status: 'FAILED', failureReason: 'ROLE_NOT_ASSIGNED' });
        throw new PublicAuthSignInRoleNotAssignedException();
      }

      const rawToken = randomBytes(32).toString('hex');
      const sessionTokenHash = createHash('sha256').update(rawToken).digest('hex');
      const sessionId = randomUUID();
      const expiresAt = new Date(Date.now() + PUBLIC_AUTH_SIGN_IN_SESSION_TTL_HOURS * 3600_000).toISOString();

      await this.writeRepository.createSession(manager, {
        sessionId,
        userId: user.id,
        expiresAtIso: expiresAt,
        sessionTokenHash,
      });

      await this.writeRepository.recordAttempt(manager, { userId: user.id, status: 'SUCCESS', failureReason: null });

      const responseData = this.mapper.toResponseDto({
        sessionId,
        userId: user.id,
        email: user.email,
        displayName: user.displayName,
        role: dto.role,
        expiresAt,
        idempotencyKey: idempotencyKey ?? null,
      });

      return {
        success: true,
        message: 'AUTH.SIGN_IN_SUCCESS',
        data: responseData,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    });
  }
}
