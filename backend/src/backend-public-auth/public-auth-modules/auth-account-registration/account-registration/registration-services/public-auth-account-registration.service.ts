import {
  BadRequestException,
  ConflictException,
  Injectable,
  Optional,
  ServiceUnavailableException,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { randomBytes, randomUUID, scryptSync } from 'node:crypto';
import type { DataSource } from 'typeorm';
import { PublicAuthRegistrationRequestSchema } from '../registration-dto/public-auth-registration-request.dto.ts';

export interface RegistrationRecord {
  readonly registrationId: string;
  readonly userId: string;
  readonly ownerName: string;
  readonly libraryName: string;
  readonly email: string;
  readonly phone: string;
  readonly status: 'PENDING_WIZARD' | 'COMPLETED' | 'EXPIRED' | 'REJECTED';
  readonly idempotencyKey: string;
  readonly createdAt: string;
}

interface DbRegistrationRow {
  id: string;
  user_id: string;
  owner_name: string;
  library_name: string;
  email: string;
  phone: string;
  status: 'PENDING_WIZARD' | 'COMPLETED' | 'EXPIRED' | 'REJECTED';
  idempotency_key: string;
  created_at: Date | string;
}

@Injectable()
export class PublicAuthAccountRegistrationService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource?: DataSource,
  ) {}

  private static hashPassword(password: string): string {
    const salt = randomBytes(16).toString('hex');
    const derived = scryptSync(password, salt, 64).toString('hex');
    return `${salt}:${derived}`;
  }

  private static toRecord(row: DbRegistrationRow): RegistrationRecord {
    return {
      registrationId: row.id,
      userId: row.user_id,
      ownerName: row.owner_name,
      libraryName: row.library_name,
      email: row.email,
      phone: row.phone,
      status: row.status,
      idempotencyKey: row.idempotency_key,
      createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    };
  }

  async register(rawInput: unknown, idempotencyKey?: string) {
    const parsed = PublicAuthRegistrationRequestSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.message);
    }

    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new ServiceUnavailableException('AUTH.DATABASE_UNAVAILABLE');
    }

    const key = idempotencyKey?.trim() || randomUUID();
    const emailNorm = parsed.data.email.trim().toLowerCase();
    const phoneNorm = parsed.data.phone.replace(/\s+/g, '');

    return this.dataSource.transaction(async (manager) => {
      const existingByKey = (await manager.query(
        `SELECT id::text AS id, user_id::text AS user_id, owner_name, library_name, email, phone, status, idempotency_key, created_at
         FROM public.public_auth_registrations
         WHERE idempotency_key = $1 AND deleted_at IS NULL
         LIMIT 1`,
        [key],
      )) as DbRegistrationRow[];

      if (existingByKey[0]) {
        return {
          success: true,
          message: 'AUTH.REGISTRATION_REPLAYED',
          data: PublicAuthAccountRegistrationService.toRecord(existingByKey[0]),
        };
      }

      const duplicateEmail = (await manager.query(
        `SELECT id::text AS id FROM public.users
         WHERE lower(btrim(email)) = $1 AND deleted_at IS NULL
         LIMIT 1`,
        [emailNorm],
      )) as Array<{ id: string }>;
      if (duplicateEmail[0]) {
        throw new ConflictException('AUTH.EMAIL_ALREADY_REGISTERED');
      }

      const duplicatePhone = (await manager.query(
        `SELECT id::text AS id FROM public.users
         WHERE regexp_replace(btrim(phone), '\\s+', '', 'g') = $1 AND deleted_at IS NULL
         LIMIT 1`,
        [phoneNorm],
      )) as Array<{ id: string }>;
      if (duplicatePhone[0]) {
        throw new ConflictException('AUTH.PHONE_ALREADY_REGISTERED');
      }

      const userId = randomUUID();
      const registrationId = randomUUID();
      const passwordHash = PublicAuthAccountRegistrationService.hashPassword(parsed.data.password);

      await manager.query(
        `INSERT INTO public.users (id, display_name, email, phone, status, revision, password_hash)
         VALUES ($1::uuid, $2, $3, $4, 'ACTIVE', 0, $5)`,
        [userId, parsed.data.ownerName.trim(), emailNorm, phoneNorm, passwordHash],
      );

      const adminRoles = (await manager.query(
        `SELECT id::text AS id FROM public.roles
         WHERE lower(name) = 'admin' AND deleted_at IS NULL
         LIMIT 1`,
      )) as Array<{ id: string }>;
      if (adminRoles[0]) {
        await manager.query(
          `INSERT INTO public.role_user_assignments (id, role_id, user_id, library_id, branch_ref_id, expires_at)
           VALUES ($1::uuid, $2::uuid, $3::uuid, NULL, NULL, NULL)
           ON CONFLICT DO NOTHING`,
          [randomUUID(), adminRoles[0].id, userId],
        );
      }

      const inserted = (await manager.query(
        `INSERT INTO public.public_auth_registrations
          (id, owner_name, library_name, email, phone, status, idempotency_key, user_id, library_id, revision)
         VALUES ($1::uuid, $2, $3, $4, $5, 'PENDING_WIZARD', $6, $7::uuid, NULL, 0)
         RETURNING id::text AS id, user_id::text AS user_id, owner_name, library_name, email, phone, status, idempotency_key, created_at`,
        [registrationId, parsed.data.ownerName.trim(), parsed.data.libraryName.trim(), emailNorm, phoneNorm, key, userId],
      )) as DbRegistrationRow[];

      return {
        success: true,
        message: 'AUTH.REGISTRATION_CREATED',
        data: PublicAuthAccountRegistrationService.toRecord(inserted[0]),
      };
    });
  }
}
