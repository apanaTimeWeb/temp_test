// RESPONSIBILITY: Write repository for account registration user, role assignment, and registration row (Rule 7, 99).
// FLOW: Service -> PublicAuthRegistrationWriteRepository -> Master PostgreSQL
import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { EntityManager } from 'typeorm';
import type { PublicAuthRegistrationDomain } from '../registration-domain/public-auth-registration.domain.ts';
import {
  PublicAuthRegistrationMapper,
  type PublicAuthRegistrationDbRow,
} from '../registration-mappers/public-auth-registration.mapper.ts';

export interface CreateRegistrationUserInput {
  readonly userId: string;
  readonly ownerName: string;
  readonly email: string;
  readonly phone: string;
  readonly passwordHash: string;
}

export interface CreateRegistrationRecordInput {
  readonly registrationId: string;
  readonly userId: string;
  readonly ownerName: string;
  readonly libraryName: string;
  readonly email: string;
  readonly phone: string;
  readonly idempotencyKey: string;
}

@Injectable()
export class PublicAuthRegistrationWriteRepository {
  constructor(private readonly mapper: PublicAuthRegistrationMapper = new PublicAuthRegistrationMapper()) {}

  async createUser(manager: EntityManager, input: CreateRegistrationUserInput): Promise<void> {
    await manager.query(
      `INSERT INTO public.users (id, display_name, email, phone, status, revision, password_hash)
       VALUES ($1::uuid, $2, $3, $4, 'ACTIVE', 0, $5)`,
      [input.userId, input.ownerName, input.email, input.phone, input.passwordHash],
    );
  }

  async assignRole(manager: EntityManager, roleId: string, userId: string): Promise<void> {
    await manager.query(
      `INSERT INTO public.role_user_assignments (id, role_id, user_id, library_id, branch_ref_id, expires_at)
       VALUES ($1::uuid, $2::uuid, $3::uuid, NULL, NULL, NULL)
       ON CONFLICT DO NOTHING`,
      [randomUUID(), roleId, userId],
    );
  }

  async createRegistration(manager: EntityManager, input: CreateRegistrationRecordInput): Promise<PublicAuthRegistrationDomain> {
    const rows = (await manager.query(
      `INSERT INTO public.public_auth_registrations
        (id, owner_name, library_name, email, phone, status, idempotency_key, user_id, library_id, revision)
       VALUES ($1::uuid, $2, $3, $4, $5, 'PENDING_WIZARD', $6, $7::uuid, NULL, 0)
       RETURNING id::text AS id, user_id::text AS user_id, owner_name, library_name, email, phone, status, idempotency_key, created_at`,
      [input.registrationId, input.ownerName, input.libraryName, input.email, input.phone, input.idempotencyKey, input.userId],
    )) as PublicAuthRegistrationDbRow[];

    return this.mapper.toDomain(rows[0]);
  }
}
