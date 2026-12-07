// RESPONSIBILITY: Read repository for password recovery user identity lookup (Rule 7, 39A).
// FLOW: Service -> PublicAuthPasswordRecoveryReadRepository -> Master PostgreSQL
import { Injectable } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import type { PublicAuthPasswordRecoveryIdentityMatchDomain } from '../recovery-domain/public-auth-password-recovery.domain.ts';
import {
  PublicAuthPasswordRecoveryMapper,
  type PublicAuthPasswordRecoveryIdentityDbRow,
} from '../recovery-mappers/public-auth-password-recovery.mapper.ts';

@Injectable()
export class PublicAuthPasswordRecoveryReadRepository {
  constructor(private readonly mapper: PublicAuthPasswordRecoveryMapper = new PublicAuthPasswordRecoveryMapper()) {}

  async findUserIdentityMatch(
    manager: EntityManager,
    normalizedEmail: string,
    normalizedPhone: string,
  ): Promise<PublicAuthPasswordRecoveryIdentityMatchDomain | null> {
    const rows = (await manager.query(
      `SELECT id::text AS id,
              CASE WHEN lower(btrim(email)) = $1 THEN 'EMAIL' ELSE 'PHONE' END AS channel
       FROM public.users
       WHERE deleted_at IS NULL
         AND (lower(btrim(email)) = $1 OR regexp_replace(btrim(COALESCE(phone, '')), '\\s+', '', 'g') = $2)
       LIMIT 1`,
      [normalizedEmail, normalizedPhone],
    )) as PublicAuthPasswordRecoveryIdentityDbRow[];

    return rows[0] ? this.mapper.toIdentityMatchDomain(rows[0]) : null;
  }
}
