// RESPONSIBILITY: Orchestrates payload-bound idempotent account registration, validation, locks, outbox, and role assignment (Rule 8, 36, 41, 103).
// FLOW: PublicAuthAccountRegistrationCommandController -> PublicAuthAccountRegistrationService -> Repositories -> Master PostgreSQL

import { createHash, createHmac, randomBytes, randomUUID, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

import { HttpException, HttpStatus, Injectable, Logger, Optional, UnauthorizedException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import {
  PUBLIC_AUTH_REGISTRATION_AUDIT_ACTION,
  PUBLIC_AUTH_REGISTRATION_DEFAULT_ACTOR_ROLE,
  PUBLIC_AUTH_REGISTRATION_LIMITS,
  PUBLIC_AUTH_REGISTRATION_TX_TIMEOUT_MS,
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
import { resolveRuntimeJwtSecret } from '@/core/security/core-jwt-secret.helper.js';
import { PublicAuthRegistrationReadRepository } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-repositories/public-auth-registration-read.repository.js';
import { PublicAuthRegistrationWriteRepository } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-repositories/public-auth-registration-write.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { PublicAuthRegistrationResponseDto } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-dto/public-auth-registration-response.dto.js';

const scryptAsync = promisify(scryptCallback);
const UUID_V4_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Options for correlating registration responses and signaling idempotency replays. */
export interface RegisterAccountOptions {
  readonly requestId?: string;
  readonly onReplay?: () => void;
}

/**
 * Orchestrates transactional creation of owner accounts (`public.users`), default `admin` role grants,
 * `public_auth_registrations`, durable `idempotency_keys`, outbox events, and audit logs.
 */
@Injectable()
export class PublicAuthAccountRegistrationService {
  private readonly logger = new Logger(PublicAuthAccountRegistrationService.name);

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

  private static async hashPassword(password: string): Promise<string> {
    const salt = randomBytes(16).toString('hex');
    const derived = (await scryptAsync(password, salt, 64)) as Buffer;
    return `${salt}:${derived.toString('hex')}`;
  }

  private static sanitizeText(value: string): string {
    return value.replace(/<[^>]*>/g, '').replace(/[\u0000-\u001F\u007F]/g, '').trim();
  }

  private static computeFingerprint(ownerName: string, libraryName: string, email: string, phone: string, password: string): string {
    const passwordDigest = createHash('sha256').update(password).digest('hex');
    return createHash('sha256')
      .update(JSON.stringify({ ownerName, libraryName, email, phone, passwordDigest }))
      .digest('hex');
  }

  private validateInput(rawInput: unknown, idempotencyKey?: string): {
    dto: PublicAuthRegistrationRequestDto;
    ownerName: string;
    libraryName: string;
    suppliedKey: string | null;
  } {
    const suppliedKey = idempotencyKey === undefined ? null : idempotencyKey.trim();
    if (suppliedKey !== null && !UUID_V4_RE.test(suppliedKey)) {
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
      for (const err of errors) fieldErrors[err.property] = Object.values(err.constraints ?? {});
      throw new PublicAuthRegistrationValidationException(
        errors.map((e) => Object.values(e.constraints ?? {}).join(', ')).join('; '),
        fieldErrors,
      );
    }

    const ownerName = PublicAuthAccountRegistrationService.sanitizeText(dto.ownerName);
    if (ownerName.length < PUBLIC_AUTH_REGISTRATION_LIMITS.OWNER_NAME_MIN) {
      throw new PublicAuthRegistrationValidationException(
        `Owner name must be at least ${PUBLIC_AUTH_REGISTRATION_LIMITS.OWNER_NAME_MIN} characters`,
        { ownerName: [`Owner name must be at least ${PUBLIC_AUTH_REGISTRATION_LIMITS.OWNER_NAME_MIN} characters`] },
      );
    }
    const libraryName = PublicAuthAccountRegistrationService.sanitizeText(dto.libraryName);
    if (libraryName.length < PUBLIC_AUTH_REGISTRATION_LIMITS.LIBRARY_NAME_MIN) {
      throw new PublicAuthRegistrationValidationException(
        `Library name must be at least ${PUBLIC_AUTH_REGISTRATION_LIMITS.LIBRARY_NAME_MIN} characters`,
        { libraryName: [`Library name must be at least ${PUBLIC_AUTH_REGISTRATION_LIMITS.LIBRARY_NAME_MIN} characters`] },
      );
    }
    return { dto, ownerName, libraryName, suppliedKey };
  }

  /**
   * Registers a new library owner account atomically in MASTER_DB with payload-bound idempotency.
   * @param rawInput Untrusted HTTP body validated strictly via `PublicAuthRegistrationRequestDto`.
   * @param idempotencyKey Optional UUIDv4 `Idempotency-Key` / `X-Idempotency-Key` header value.
   * @param options Optional request correlation UUID and replay callback for setting `X-Cache: IDEMPOTENCY_HIT`.
   * @returns Canonical `ApiSuccess<PublicAuthRegistrationResponseDto>` envelope (`201 Created`).
   * @throws PublicAuthRegistrationValidationException On DTO, sanitized-bound, or header violations (400).
   * @throws PublicAuthRegistrationEmailConflictException When email is already registered (409).
   * @throws PublicAuthRegistrationPhoneConflictException When phone is already registered (409).
   * @throws PublicAuthRegistrationIdempotencyConflictException When key is reused with altered payload (409).
   * @throws PublicAuthRegistrationDatabaseUnavailableException When MASTER_DB is uninitialized (503).
   * @throws PublicAuthRegistrationRoleProvisioningException When default `admin` role is missing (500).
   * @throws PublicAuthRegistrationTransactionFailedException On unexpected DB failure (500).
   */
  async register(
    rawInput: unknown,
    idempotencyKey?: string,
    options?: RegisterAccountOptions,
  ): Promise<ApiSuccess<PublicAuthRegistrationResponseDto>> {
    const { dto, ownerName, libraryName, suppliedKey } = this.validateInput(rawInput, idempotencyKey);
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new PublicAuthRegistrationDatabaseUnavailableException();
    }

    const requestId = options?.requestId && UUID_V4_RE.test(options.requestId) ? options.requestId : randomUUID();
    const key = suppliedKey ?? randomUUID();
    const emailNorm = dto.email.trim().toLowerCase();
    const phoneNorm = dto.phone.replace(/\s+/g, '');
    const requestFingerprint = PublicAuthAccountRegistrationService.computeFingerprint(
      ownerName,
      libraryName,
      emailNorm,
      phoneNorm,
      dto.password,
    );

    try {
      return await this.dataSource.transaction(async (manager) => {
        await this.writeRepository.setTransactionStatementTimeout(manager, PUBLIC_AUTH_REGISTRATION_TX_TIMEOUT_MS);
        await this.writeRepository.acquireAdvisoryLocks(manager, [
          `auth:signup:key:${key}`,
          `auth:signup:email:${emailNorm}`,
          `auth:signup:phone:${phoneNorm}`,
        ]);

        if (suppliedKey) {
          const existingIdem = await this.readRepository.findIdempotencyRecord(manager, suppliedKey);
          if (existingIdem) {
            if (existingIdem.requestFingerprint !== requestFingerprint) {
              throw new PublicAuthRegistrationIdempotencyConflictException();
            }
            if (existingIdem.responsePayload && typeof existingIdem.responsePayload === 'object') {
              options?.onReplay?.();
              return {
                ...(existingIdem.responsePayload as ApiSuccess<PublicAuthRegistrationResponseDto>),
                message: 'AUTH.REGISTRATION_REPLAYED',
                requestId,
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
          options?.onReplay?.();
          return {
            success: true,
            message: 'AUTH.REGISTRATION_REPLAYED',
            data: this.mapper.toResponseDto(existingByKey),
            requestId,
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

        const pwPolicy = typeof this.readRepository.findPlatformPasswordPolicy === 'function'
          ? await this.readRepository.findPlatformPasswordPolicy(manager)
          : null;
        if (pwPolicy) {
          const violations: string[] = [];
          if (dto.password.length < pwPolicy.minLength) violations.push(`Password must be at least ${pwPolicy.minLength} characters`);
          if (pwPolicy.requireUpper && !/[A-Z]/.test(dto.password)) violations.push('Password must include an uppercase letter');
          if (pwPolicy.requireNumbers === true && !/\d/.test(dto.password)) violations.push('Password must include a number');
          if (pwPolicy.requireSymbol && !/[^A-Za-z0-9\s]/.test(dto.password)) violations.push('Password must include a special symbol');
          if (violations.length > 0) {
            throw new PublicAuthRegistrationValidationException(violations.join('; '), { password: violations });
          }
        }

        const userId = randomUUID();
        const registrationId = randomUUID();
        const passwordHash = await PublicAuthAccountRegistrationService.hashPassword(dto.password);

        await this.writeRepository.createUser(manager, { userId, ownerName, email: emailNorm, phone: phoneNorm, passwordHash });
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
          payload: { registrationId, userId, libraryName },
        });
        await this.writeRepository.insertAuditLog(manager, {
          actorId: userId,
          actorRole: PUBLIC_AUTH_REGISTRATION_DEFAULT_ACTOR_ROLE,
          operation: PUBLIC_AUTH_REGISTRATION_AUDIT_ACTION,
          resourceType: 'public_auth_registration',
          resourceId: registrationId,
          requestId,
          detail: 'Library owner account registered',
          newValue: { registrationId, libraryName, status: created.status },
        });

        const apiSuccess: ApiSuccess<PublicAuthRegistrationResponseDto> = {
          success: true,
          message: 'AUTH.REGISTRATION_CREATED',
          data: this.mapper.toResponseDto(created),
          requestId,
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

        this.logger.log(`[${requestId}] Account registration created (${registrationId})`);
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
      this.logger.error(`[${requestId}] Account registration transaction failed`, err instanceof Error ? err.stack : undefined);
      throw new PublicAuthRegistrationTransactionFailedException();
    }
  }

  /**
   * SEC-10: Allows a newly self-registered admin account with `library_id IS NULL` to create and link
   * a DRAFT library atomically so they are never stranded after signup.
   */
  async provisionOnboardingLibrary(
    authorizationHeader: string | undefined,
    rawInput: { readonly name?: string; readonly city?: string; readonly state?: string; readonly timezone?: string },
    requestIdHeader?: string,
  ): Promise<ApiSuccess<{ readonly libraryId: string; readonly code: string; readonly name: string; readonly status: 'DRAFT'; readonly timezone: string }>> {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new PublicAuthRegistrationDatabaseUnavailableException();
    }
    const bearer = /^Bearer\s+(\S+)$/i.exec((authorizationHeader ?? '').trim())?.[1];
    const jwtSecret = resolveRuntimeJwtSecret();
    if (!bearer || !jwtSecret) {
      throw new UnauthorizedException({ errorCode: 'AUTH.TOKEN.INVALID', message: 'Valid Bearer access token is required' });
    }
    const parts = bearer.split('.');
    if (parts.length !== 3) {
      throw new UnauthorizedException({ errorCode: 'AUTH.TOKEN.INVALID', message: 'Invalid access token' });
    }
    const expectedSig = createHmac('sha256', jwtSecret).update(`${parts[0]}.${parts[1]}`).digest('base64url');
    const actualBuf = Buffer.from(parts[2]);
    const expectedBuf = Buffer.from(expectedSig);
    if (actualBuf.length !== expectedBuf.length || !timingSafeEqual(actualBuf, expectedBuf)) {
      throw new UnauthorizedException({ errorCode: 'AUTH.TOKEN.INVALID', message: 'Invalid access token signature' });
    }
    let header: Record<string, unknown>;
    let claims: Record<string, unknown>;
    try {
      header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8')) as Record<string, unknown>;
      claims = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')) as Record<string, unknown>;
    } catch {
      throw new UnauthorizedException({ errorCode: 'AUTH.TOKEN.INVALID', message: 'Invalid access token payload' });
    }
    if (
      header?.alg !== 'HS256' ||
      claims.tokenType !== 'access' ||
      typeof claims.exp !== 'number' ||
      !Number.isFinite(claims.exp) ||
      claims.exp * 1000 <= Date.now()
    ) {
      throw new UnauthorizedException({ errorCode: 'AUTH.TOKEN.INVALID', message: 'Access token expired or invalid' });
    }
    const userId = typeof claims.sub === 'string' ? claims.sub.trim() : '';
    const sessionId = typeof claims.sid === 'string' ? claims.sid.trim() : typeof claims.sessionId === 'string' ? claims.sessionId.trim() : '';
    const name = PublicAuthAccountRegistrationService.sanitizeText(String(rawInput?.name ?? ''));
    const city = PublicAuthAccountRegistrationService.sanitizeText(String(rawInput?.city ?? ''));
    const state = PublicAuthAccountRegistrationService.sanitizeText(String(rawInput?.state ?? '')) || null;
    const timezone = PublicAuthAccountRegistrationService.sanitizeText(String(rawInput?.timezone ?? '')) || 'Asia/Kolkata';
    if (!userId || name.length < 2 || city.length < 2) {
      throw new PublicAuthRegistrationValidationException('Library name and city (min 2 chars) are required');
    }
    const requestId = requestIdHeader && UUID_V4_RE.test(requestIdHeader) ? requestIdHeader : randomUUID();

    return this.dataSource.transaction(async (manager) => {
      if (sessionId && UUID_V4_RE.test(sessionId)) {
        const sessRows = (await manager.query(
          `SELECT id::text AS id FROM public.user_sessions WHERE id = $1::uuid AND user_id = $2::uuid AND deleted_at IS NULL AND revoked_at IS NULL AND UPPER(COALESCE(status, 'ACTIVE')) = 'ACTIVE' AND expires_at > NOW() LIMIT 1`,
          [sessionId, userId],
        )) as Array<{ id: string }>;
        if (sessRows.length === 0) {
          throw new UnauthorizedException({ errorCode: 'AUTH.SESSION.REVOKED', message: 'Session is expired or revoked' });
        }
      }
      const assignment = await this.readRepository.findAdminAssignmentForUpdate(manager, userId);
      if (!assignment) {
        throw new PublicAuthRegistrationRoleProvisioningException();
      }
      if (assignment.libraryId) {
        throw new PublicAuthRegistrationValidationException('Account is already linked to a library');
      }
      const ownerProfile = await this.readRepository.findOwnerProfileById(manager, userId);
      const libraryId = randomUUID();
      const code = `LIB-${randomBytes(3).toString('hex').toUpperCase()}`;
      await this.writeRepository.createDraftLibraryAndLinkAssignment(manager, {
        libraryId,
        assignmentId: assignment.id,
        code,
        name,
        city,
        state,
        ownerName: ownerProfile?.displayName ?? null,
        contactEmail: ownerProfile?.email ?? null,
        contactPhone: ownerProfile?.phone ?? null,
        timezone,
      });
      await this.writeRepository.insertOutboxEvent(manager, {
        eventType: 'LIBRARY.ONBOARDING.DRAFT_CREATED',
        aggregateId: libraryId,
        payload: { libraryId, ownerUserId: userId, code, name, city, status: 'DRAFT' },
      });
      await this.writeRepository.insertAuditLog(manager, {
        actorId: userId,
        actorRole: 'ADMIN',
        operation: 'ONBOARDING_LIBRARY_CREATED',
        resourceType: 'library',
        resourceId: libraryId,
        requestId,
        detail: 'Self-signup owner provisioned DRAFT library and linked role assignment',
        newValue: { libraryId, code, name, city, status: 'DRAFT' },
      });
      return {
        success: true as const,
        message: 'AUTH.ONBOARDING_LIBRARY_CREATED',
        data: { libraryId, code, name, status: 'DRAFT' as const, timezone },
        requestId,
        statusCode: HttpStatus.CREATED,
      };
    });
  }
}
