// RESPONSIBILITY: Read repository for account registration idempotency and duplicate checks (Rule 7, 39A).
// FLOW: Service -> PublicAuthRegistrationReadRepository -> Master PostgreSQL
import { Injectable } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import type { PublicAuthRegistrationDomain } from '../registration-domain/public-auth-registration.domain.ts';
import {
  PublicAuthRegistrationMapper,
  type PublicAuthRegistrationDbRow,
} from '../registration-mappers/public-auth-registration.mapper.ts';

@Injectable()
export class PublicAuthRegistrationReadRepository {
  constructor(private readonly mapper: PublicAuthRegistrationMapper = new PublicAuthRegistrationMapper()) {}

  async findByIdempotencyKey(manager: EntityManager, key: string): Promise<PublicAuthRegistrationDomain | null> {
    const rows = (await manager.query(
      `SELECT id::text AS id, user_id::text AS user_id, owner_name, library_name, email, phone, status, idempotency_key, created_at
       FROM public.public_auth_registrations
       WHERE idempotency_key = $1 AND deleted_at IS NULL
       LIMIT 1`,
      [key],
    )) as PublicAuthRegistrationDbRow[];

    return rows[0] ? this.mapper.toDomain(rows[0]) : null;
  }

  async existsByEmail(manager: EntityManager, normalizedEmail: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT id::text AS id FROM public.users
       WHERE lower(btrim(email)) = $1 AND deleted_at IS NULL
       LIMIT 1`,
      [normalizedEmail],
    )) as Array<{ id: string }>;
    return Boolean(rows[0]);
  }

  async existsByPhone(manager: EntityManager, normalizedPhone: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT id::text AS id FROM public.users
       WHERE regexp_replace(btrim(phone), '\\s+', '', 'g') = $1 AND deleted_at IS NULL
       LIMIT 1`,
      [normalizedPhone],
    )) as Array<{ id: string }>;
    return Boolean(rows[0]);
  }

  async findAdminRoleId(manager: EntityManager): Promise<string | null> {
    const rows = (await manager.query(
      `SELECT id::text AS id FROM public.roles
       WHERE lower(name) = 'admin' AND deleted_at IS NULL
       LIMIT 1`,
    )) as Array<{ id: string }>;
    return rows[0]?.id ?? null;
  }
}
