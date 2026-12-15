// RESPONSIBILITY: Orchestrates payload-bound idempotent account registration, validation, and role assignment.
// FLOW: PublicAuthAccountRegistrationCommandController -> PublicAuthAccountRegistrationService -> Repositories

import { createHash, randomBytes, randomUUID, scryptSync } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import {
  PUBLIC_AUTH_REGISTRATION_AUDIT_ACTION,
  PUBLIC_AUTH_REGISTRATION_DEFAULT_ACTOR_ROLE,
} from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-constants/public-auth-registration.constants.js';
import { PUBLIC_AUTH_REGISTRATION_EVENTS } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-constants/public-auth-registration-events.constants.js';
import { PublicAuthRegistrationRequestDto } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-dto/public-auth-registration-request.dto.js';
import {
  PublicAuthRegistrationDatabaseUnavailableException,
  PublicAuthRegistrationEmailConflictException,
  PublicAuthRegistrationIdempotencyConflictException,
  PublicAuthRegistrationPhoneConflictException,
  PublicAuthRegistrationRoleProvisioningException,
  PublicAuthRegistrationTransactionFailedException,
  PublicAuthRegistrationValidationException,
} from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-exceptions/public-auth-registration.exceptions.js';
import { PublicAuthRegistrationMapper } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-mappers/public-auth-registration.mapper.js';
import { PublicAuthRegistrationReadRepository } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-repositories/public-auth-registration-read.repository.js';
import { PublicAuthRegistrationWriteRepository } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-repositories/public-auth-registration-write.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { PublicAuthRegistrationResponseDto } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-dto/public-auth-registration-response.dto.js';

const UUID_V4_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * public-auth-account-registration.service implementation.
 */
@Injectable()
export class PublicAuthAccountRegistrationService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource?: DataSource,
    @Optional()
    private readonly readRepository: PublicAuthRegistrationReadRepository = new PublicAuthRegistrationReadRepository(),
    @Optional()
    private readonly writeRepository: PublicAuthRegistrationWriteRepository = new PublicAuthRegistrationWriteRepository(),
    @Optional()
    private readonly mapper: PublicAuthRegistrationMapper = new PublicAuthRegistrationMapper(),
  ) {}

  private static hashPassword(password: string): string {
    const salt = randomBytes(16).toString('hex');
    const derived = scryptSync(password, salt, 64).toString('hex');
    return `${salt}:${derived}`;
  }

  private static sanitizeText(value: string): string {
    return value.replace(/<[^>]*>/g, '').replace(/[\u0000-\u001F\u007F]/g, '').trim();
  }

  private validateInput(rawInput: unknown, idempotencyKey?: string): PublicAuthRegistrationRequestDto {
    if (idempotencyKey !== undefined && idempotencyKey.trim() !== '' && !UUID_V4_RE.test(idempotencyKey.trim())) {
      throw new PublicAuthRegistrationValidationException('Idempotency-Key must be a valid UUIDv4', {
        idempotencyKey: ['Idempotency-Key must be a valid UUIDv4'],
      });
    }

    if (!rawInput || typeof rawInput !== 'object') {
      throw new PublicAuthRegistrationValidationException('Invalid registration payload');
    }

    const dto = plainToInstance(PublicAuthRegistrationRequestDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      const fieldErrors: Record<string, string[]> = {};
      for (const err of errors) {
        fieldErrors[err.property] = Object.values(err.constraints ?? {});
      }
      throw new PublicAuthRegistrationValidationException(
        errors.map((e) => Object.values(e.constraints ?? {}).join(', ')).join('; '),
        fieldErrors,
      );
    }

    if (PublicAuthAccountRegistrationService.sanitizeText(dto.ownerName).length === 0) {
      throw new PublicAuthRegistrationValidationException('Owner name must not be blank', {
        ownerName: ['Owner name must not be blank'],
      });
    }
    if (PublicAuthAccountRegistrationService.sanitizeText(dto.libraryName).length === 0) {
      throw new PublicAuthRegistrationValidationException('Library name must not be blank', {
        libraryName: ['Library name must not be blank'],
      });
    }

    return dto;
  }

  /**
   * @description Executes register operation.
   * @returns Promise resolving to the operation result.
   */
  async register(rawInput: unknown, idempotencyKey?: string): Promise<ApiSuccess<PublicAuthRegistrationResponseDto>> {
    const dto = this.validateInput(rawInput, idempotencyKey);

    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new PublicAuthRegistrationDatabaseUnavailableException();
    }

    const suppliedKey = idempotencyKey?.trim() || null;
    const key = suppliedKey || randomUUID();
    const ownerName = PublicAuthAccountRegistrationService.sanitizeText(dto.ownerName);
    const libraryName = PublicAuthAccountRegistrationService.sanitizeText(dto.libraryName);
    const emailNorm = dto.email.trim().toLowerCase();
    const phoneNorm = dto.phone.replace(/\s+/g, '');
    const requestFingerprint = createHash('sha256')
      .update(JSON.stringify({ ownerName, libraryName, email: emailNorm, phone: phoneNorm }))
      .digest('hex');

    try {
      return await this.dataSource.transaction(async (manager) => {
        if (suppliedKey) {
          const existingIdem = await this.readRepository.findIdempotencyRecord(manager, suppliedKey);
          if (existingIdem) {
            if (existingIdem.requestFingerprint !== requestFingerprint) {
              throw new PublicAuthRegistrationIdempotencyConflictException();
            }
            if (existingIdem.responsePayload && typeof existingIdem.responsePayload === 'object') {
              return {
                ...(existingIdem.responsePayload as ApiSuccess<PublicAuthRegistrationResponseDto>),
                message: 'AUTH.REGISTRATION_REPLAYED',
              };
            }
          }
        }

        const existingByKey = await this.readRepository.findByIdempotencyKey(manager, key);
        if (existingByKey) {
          if (
            existingByKey.email !== emailNorm ||
            existingByKey.phone !== phoneNorm ||
            existingByKey.ownerName !== ownerName ||
            existingByKey.libraryName !== libraryName
          ) {
            throw new PublicAuthRegistrationIdempotencyConflictException();
          }
          return {
            success: true,
            message: 'AUTH.REGISTRATION_REPLAYED',
            data: this.mapper.toResponseDto(existingByKey),
            requestId: randomUUID(),
            statusCode: HttpStatus.CREATED,
          };
        }

        if (await this.readRepository.existsByEmail(manager, emailNorm)) {
          throw new PublicAuthRegistrationEmailConflictException();
        }

        if (await this.readRepository.existsByPhone(manager, phoneNorm)) {
          throw new PublicAuthRegistrationPhoneConflictException();
        }

        const adminRoleId = await this.readRepository.findAdminRoleId(manager);
        if (!adminRoleId) {
          throw new PublicAuthRegistrationRoleProvisioningException();
        }

        const userId = randomUUID();
        const registrationId = randomUUID();
        const passwordHash = PublicAuthAccountRegistrationService.hashPassword(dto.password);

        await this.writeRepository.createUser(manager, {
          userId,
          ownerName,
          email: emailNorm,
          phone: phoneNorm,
          passwordHash,
        });

        await this.writeRepository.assignRole(manager, adminRoleId, userId);

        const created = await this.writeRepository.createRegistration(manager, {
          registrationId,
          userId,
          ownerName,
          libraryName,
          email: emailNorm,
          phone: phoneNorm,
          idempotencyKey: key,
        });

        await this.writeRepository.insertOutboxEvent(manager, {
          eventType: PUBLIC_AUTH_REGISTRATION_EVENTS.CREATED,
          aggregateId: registrationId,
          payload: { registrationId, userId, email: emailNorm, libraryName },
        });

        await this.writeRepository.insertAuditLog(manager, {
          actorId: userId,
          actorRole: PUBLIC_AUTH_REGISTRATION_DEFAULT_ACTOR_ROLE,
          operation: PUBLIC_AUTH_REGISTRATION_AUDIT_ACTION,
          resourceType: 'public_auth_registration',
          resourceId: registrationId,
          detail: 'Library owner account registered',
          newValue: { registrationId, libraryName, status: created.status },
        });

        const apiSuccess: ApiSuccess<PublicAuthRegistrationResponseDto> = {
          success: true,
          message: 'AUTH.REGISTRATION_CREATED',
          data: this.mapper.toResponseDto(created),
          requestId: randomUUID(),
          statusCode: HttpStatus.CREATED,
        };

        if (suppliedKey) {
          await this.writeRepository.saveIdempotencyRecord(manager, {
            idempotencyKey: suppliedKey,
            actorId: userId,
            requestFingerprint,
            responseStatus: HttpStatus.CREATED,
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
        if (meta.includes('email')) throw new PublicAuthRegistrationEmailConflictException();
        if (meta.includes('phone')) throw new PublicAuthRegistrationPhoneConflictException();
        if (meta.includes('idempotency')) throw new PublicAuthRegistrationIdempotencyConflictException();
      }
      throw new PublicAuthRegistrationTransactionFailedException();
    }
  }
}
