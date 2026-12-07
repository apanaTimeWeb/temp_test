// RESPONSIBILITY: Orchestrates idempotent account registration, duplicate checks, and initial role assignment.
// FLOW: PublicAuthAccountRegistrationCommandController -> PublicAuthAccountRegistrationService -> Repositories
import { HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { randomBytes, randomUUID, scryptSync } from 'node:crypto';
import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import { PublicAuthRegistrationRequestDto } from '../registration-dto/public-auth-registration-request.dto.ts';
import type { PublicAuthRegistrationResponseDto } from '../registration-dto/public-auth-registration-response.dto.ts';
import {
  PublicAuthRegistrationDatabaseUnavailableException,
  PublicAuthRegistrationEmailConflictException,
  PublicAuthRegistrationPhoneConflictException,
  PublicAuthRegistrationValidationException,
} from '../registration-exceptions/public-auth-registration.exceptions.ts';
import { PublicAuthRegistrationMapper } from '../registration-mappers/public-auth-registration.mapper.ts';
import { PublicAuthRegistrationReadRepository } from '../registration-repositories/public-auth-registration-read.repository.ts';
import { PublicAuthRegistrationWriteRepository } from '../registration-repositories/public-auth-registration-write.repository.ts';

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

  private validateInput(rawInput: unknown): PublicAuthRegistrationRequestDto {
    if (!rawInput || typeof rawInput !== 'object') {
      throw new PublicAuthRegistrationValidationException('Invalid registration payload');
    }
    const dto = plainToInstance(PublicAuthRegistrationRequestDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      throw new PublicAuthRegistrationValidationException(errors.map((e) => Object.values(e.constraints ?? {}).join(', ')).join('; '));
    }
    return dto;
  }

  async register(rawInput: unknown, idempotencyKey?: string): Promise<ApiSuccess<PublicAuthRegistrationResponseDto>> {
    const dto = this.validateInput(rawInput);

    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new PublicAuthRegistrationDatabaseUnavailableException();
    }

    const key = idempotencyKey?.trim() || randomUUID();
    const emailNorm = dto.email.trim().toLowerCase();
    const phoneNorm = dto.phone.replace(/\s+/g, '');

    return this.dataSource.transaction(async (manager) => {
      const existingByKey = await this.readRepository.findByIdempotencyKey(manager, key);
      if (existingByKey) {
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

      const userId = randomUUID();
      const registrationId = randomUUID();
      const ownerName = dto.ownerName.trim();
      const libraryName = dto.libraryName.trim();
      const passwordHash = PublicAuthAccountRegistrationService.hashPassword(dto.password);

      await this.writeRepository.createUser(manager, {
        userId,
        ownerName,
        email: emailNorm,
        phone: phoneNorm,
        passwordHash,
      });

      const adminRoleId = await this.readRepository.findAdminRoleId(manager);
      if (adminRoleId) {
        await this.writeRepository.assignRole(manager, adminRoleId, userId);
      }

      const created = await this.writeRepository.createRegistration(manager, {
        registrationId,
        userId,
        ownerName,
        libraryName,
        email: emailNorm,
        phone: phoneNorm,
        idempotencyKey: key,
      });

      return {
        success: true,
        message: 'AUTH.REGISTRATION_CREATED',
        data: this.mapper.toResponseDto(created),
        requestId: randomUUID(),
        statusCode: HttpStatus.CREATED,
      };
    });
  }
}
