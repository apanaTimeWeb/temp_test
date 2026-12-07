import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Optional,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';
import type { DataSource, EntityManager } from 'typeorm';
import { PublicAuthSignInRequestSchema } from '../sign-in-dto/public-auth-sign-in-request.dto.ts';

interface DbUserRow {
  id: string;
  email: string;
  display_name: string;
  password_hash: string | null;
  status: string;
}

@Injectable()
export class PublicAuthSignInService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource?: DataSource,
  ) {}

  static hashPassword(password: string): string {
    const salt = randomBytes(16).toString('hex');
    const derived = scryptSync(password, salt, 64).toString('hex');
    return `${salt}:${derived}`;
  }

  static verifyPassword(password: string, storedHash: string): boolean {
    const [salt, expectedHex] = storedHash.split(':');
    if (!salt || !expectedHex) return false;
    const actual = scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  }

  private async recordAttempt(
    manager: EntityManager,
    userId: string | null,
    status: 'SUCCESS' | 'FAILED',
    failureReason: string | null,
  ): Promise<void> {
    await manager.query(
      `INSERT INTO public.user_login_attempts (id, user_id, occurred_at, device, browser, status, failure_reason)
       VALUES ($1::uuid, $2::uuid, clock_timestamp(), $3, $4, $5, $6)`,
      [randomUUID(), userId, 'web-public-auth', 'http-api', status, failureReason],
    );
  }

  async login(rawInput: unknown, idempotencyKey?: string) {
    const parsed = PublicAuthSignInRequestSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.message);
    }

    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new ServiceUnavailableException('AUTH.DATABASE_UNAVAILABLE');
    }

    const emailKey = parsed.data.email.trim().toLowerCase();

    return this.dataSource.transaction(async (manager) => {
      const users = (await manager.query(
        `SELECT id::text AS id, email, display_name, password_hash, status
         FROM public.users
         WHERE lower(btrim(email)) = $1 AND deleted_at IS NULL
         LIMIT 1`,
        [emailKey],
      )) as DbUserRow[];

      const user = users[0];
      if (!user || !user.password_hash || !PublicAuthSignInService.verifyPassword(parsed.data.password, user.password_hash)) {
        await this.recordAttempt(manager, user?.id ?? null, 'FAILED', 'INVALID_CREDENTIALS');
        throw new UnauthorizedException('AUTH.INVALID_CREDENTIALS');
      }

      if (user.status.toUpperCase() !== 'ACTIVE') {
        const reason = `ACCOUNT_${user.status.toUpperCase()}`;
        await this.recordAttempt(manager, user.id, 'FAILED', reason);
        throw new ForbiddenException(`AUTH.${reason}`);
      }

      const roleRows = (await manager.query(
        `SELECT lower(r.name) AS role_name
         FROM public.role_user_assignments rua
         INNER JOIN public.roles r ON r.id = rua.role_id AND r.deleted_at IS NULL
         WHERE rua.user_id = $1::uuid
           AND rua.deleted_at IS NULL
           AND (rua.expires_at IS NULL OR rua.expires_at > clock_timestamp())`,
        [user.id],
      )) as Array<{ role_name: string }>;

      const assignedRoles = roleRows.map((row) => row.role_name);
      if (!assignedRoles.includes(parsed.data.role)) {
        await this.recordAttempt(manager, user.id, 'FAILED', 'ROLE_NOT_ASSIGNED');
        throw new ForbiddenException('AUTH.ROLE_NOT_ASSIGNED');
      }

      const rawToken = randomBytes(32).toString('hex');
      const sessionTokenHash = createHash('sha256').update(rawToken).digest('hex');
      const sessionId = randomUUID();
      const expiresAt = new Date(Date.now() + 8 * 3600_000);

      await manager.query(
        `INSERT INTO public.user_sessions
          (id, user_id, device, last_seen_at, status, started_at, expires_at, session_token_hash, revision)
         VALUES ($1::uuid, $2::uuid, $3, clock_timestamp(), $4, clock_timestamp(), $5::timestamptz, $6, 0)`,
        [sessionId, user.id, 'web-public-auth', 'ACTIVE', expiresAt.toISOString(), sessionTokenHash],
      );

      await this.recordAttempt(manager, user.id, 'SUCCESS', null);

      return {
        success: true,
        message: 'AUTH.SIGN_IN_SUCCESS',
        data: {
          sessionId,
          userId: user.id,
          email: user.email,
          displayName: user.display_name,
          role: parsed.data.role,
          expiresAt: expiresAt.toISOString(),
          idempotencyKey: idempotencyKey ?? null,
        },
      };
    });
  }
}
