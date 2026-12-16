// RESPONSIBILITY: Centralized authoritative session, role, multi-tenant scope, and permission verification with cache + invalidation.
// FLOW: JWT Guards -> CoreAuthorizationContextService -> CoreAuthCachePort (Redis/Memory) -> PostgreSQL (authoritative truth)

import {
  ForbiddenException,
  Inject,
  Injectable,
  Optional,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';

import { uuid } from '@/core/database/database-policy.js';
import {
  CORE_AUTH_CACHE,
  InMemoryAuthCacheAdapter,
  type CoreAuthCachePort,
} from '@/core/authorization/services/core-auth-cache.port.js';

export interface AuthorizeRequestInput {
  readonly actorId: string;
  readonly sessionId?: string;
  readonly role: string;
  readonly libraryId?: string;
  readonly branchId?: string;
}

export interface VerifiedAuthorizationContext {
  readonly actorId: string;
  readonly sessionId: string;
  readonly role: string;
  readonly libraryId?: string;
  readonly branchId?: string;
  readonly permissions: readonly string[];
}

interface CachedSessionState {
  readonly active: boolean;
  readonly expiresAtMs: number;
}

interface CachedPermissionState {
  readonly roleVerified: boolean;
  readonly libraryId?: string;
  readonly branchId?: string;
  readonly permissions: readonly string[];
}

const SESSION_CACHE_TTL_SECONDS = 60;
const PERMISSION_CACHE_TTL_SECONDS = 60;
const PLATFORM_ROLES = new Set(['SUPERADMIN', 'PLATFORM_ADMIN', 'PLATFORM_SUPERADMIN']);

@Injectable()
export class CoreAuthorizationContextService {
  private readonly cache: CoreAuthCachePort;

  constructor(
    @Optional() @InjectDataSource() private readonly dataSource?: DataSource,
    @Optional() @Inject(CORE_AUTH_CACHE) cache?: CoreAuthCachePort,
  ) {
    this.cache = cache ?? new InMemoryAuthCacheAdapter();
  }

  private assertDataSource(): DataSource {
    if (!this.dataSource?.isInitialized) {
      throw new UnauthorizedException('AUTH.AUTHORIZATION_UNAVAILABLE');
    }
    return this.dataSource;
  }

  private sessionCacheKey(actorId: string, sessionId: string): string {
    return `session:${actorId.toLowerCase()}:${sessionId.toLowerCase()}`;
  }

  private permissionCacheKey(
    actorId: string,
    role: string,
    libraryId?: string,
    branchId?: string,
  ): string {
    return `perms:${actorId.toLowerCase()}:${role.toLowerCase()}:${libraryId?.toLowerCase() ?? 'platform'}:${branchId?.toLowerCase() ?? 'all'}`;
  }

  private async verifyActiveSession(actorId: string, sessionId: string): Promise<void> {
    const key = this.sessionCacheKey(actorId, sessionId);
    const cached = await this.cache.getJson<CachedSessionState>(key);
    if (cached) {
      if (cached.active && cached.expiresAtMs > Date.now()) {
        return;
      }
      await this.cache.del(key);
    }

    const ds = this.assertDataSource();
    const rows = (await ds.query(
      `SELECT u.status AS user_status,
              s.status AS session_status,
              s.revoked_at,
              s.expires_at
       FROM public.users u
       INNER JOIN public.user_sessions s ON s.user_id = u.id
       WHERE u.id = $1::uuid
         AND s.id = $2::uuid
         AND u.deleted_at IS NULL
         AND s.deleted_at IS NULL
       LIMIT 1`,
      [actorId, sessionId],
    )) as Array<{
      user_status?: string;
      session_status?: string;
      revoked_at?: Date | string | null;
      expires_at?: Date | string | null;
    }>;

    const row = rows[0];
    if (!row) {
      throw new UnauthorizedException('AUTH.SESSION.REVOKED_OR_INVALID');
    }

    const userActive = String(row.user_status ?? '').toUpperCase() === 'ACTIVE';
    const sessionActive = String(row.session_status ?? '').toUpperCase() === 'ACTIVE';
    const notRevoked = row.revoked_at === null || row.revoked_at === undefined;
    const expiresAtMs =
      row.expires_at instanceof Date
        ? row.expires_at.getTime()
        : typeof row.expires_at === 'string'
          ? Date.parse(row.expires_at)
          : 0;

    if (!userActive || !sessionActive || !notRevoked || !Number.isFinite(expiresAtMs) || expiresAtMs <= Date.now()) {
      throw new UnauthorizedException('AUTH.SESSION.REVOKED_OR_INVALID');
    }

    const remainingSeconds = Math.max(1, Math.floor((expiresAtMs - Date.now()) / 1000));
    await this.cache.setJson<CachedSessionState>(
      key,
      { active: true, expiresAtMs },
      Math.min(SESSION_CACHE_TTL_SECONDS, remainingSeconds),
    );
  }

  private async resolveAuthoritativePermissions(input: {
    actorId: string;
    role: string;
    libraryId?: string;
    branchId?: string;
  }): Promise<CachedPermissionState> {
    const key = this.permissionCacheKey(input.actorId, input.role, input.libraryId, input.branchId);
    const cached = await this.cache.getJson<CachedPermissionState>(key);
    if (cached && cached.roleVerified && Array.isArray(cached.permissions)) {
      return cached;
    }

    const ds = this.assertDataSource();
    const roleUpper = input.role.trim().toUpperCase();
    const isPlatformRole = PLATFORM_ROLES.has(roleUpper);

    if (isPlatformRole) {
      const assignmentRows = (await ds.query(
        `SELECT r.id::text AS role_id
         FROM public.role_user_assignments rua
         INNER JOIN public.roles r ON r.id = rua.role_id AND r.deleted_at IS NULL
         WHERE rua.user_id = $1::uuid
           AND lower(r.name) = lower($2)
           AND rua.library_id IS NULL
           AND rua.branch_ref_id IS NULL
           AND rua.deleted_at IS NULL
           AND (rua.expires_at IS NULL OR rua.expires_at > clock_timestamp())
         LIMIT 1`,
        [input.actorId, input.role],
      )) as Array<{ role_id: string }>;

      if (assignmentRows.length === 0) {
        throw new ForbiddenException('AUTH.ROLE.FORBIDDEN');
      }
    } else {
      if (!uuid(input.libraryId)) {
        throw new ForbiddenException('AUTH.TENANT_CONTEXT.MISSING');
      }

      const libraryRows = (await ds.query(
        `SELECT id::text AS id
         FROM public.libraries
         WHERE id = $1::uuid
           AND deleted_at IS NULL
           AND UPPER(COALESCE(status, '')) <> 'SUSPENDED'
         LIMIT 1`,
        [input.libraryId],
      )) as Array<{ id: string }>;

      if (libraryRows.length === 0) {
        throw new ForbiddenException('AUTH.TENANT_CONTEXT.FORBIDDEN');
      }

      const assignmentRows = (await ds.query(
        `SELECT rua.library_id::text AS library_id,
                rua.branch_ref_id::text AS branch_id
         FROM public.role_user_assignments rua
         INNER JOIN public.roles r ON r.id = rua.role_id AND r.deleted_at IS NULL
         WHERE rua.user_id = $1::uuid
           AND lower(r.name) = lower($2)
           AND rua.library_id = $3::uuid
           AND rua.deleted_at IS NULL
           AND (rua.expires_at IS NULL OR rua.expires_at > clock_timestamp())
           AND ($4::uuid IS NULL OR rua.branch_ref_id IS NULL OR rua.branch_ref_id = $4::uuid)
         ORDER BY rua.created_at ASC
         LIMIT 1`,
        [input.actorId, input.role, input.libraryId, input.branchId ?? null],
      )) as Array<{ library_id: string | null; branch_id: string | null }>;

      if (assignmentRows.length === 0) {
        throw new ForbiddenException('AUTH.TENANT_SCOPE.FORBIDDEN');
      }
    }

    const permRows = (await ds.query(
      `SELECT DISTINCT p.permission_key
       FROM public.role_user_assignments rua
       INNER JOIN public.roles r ON r.id = rua.role_id AND r.deleted_at IS NULL
       INNER JOIN public.permission_role_assignments pa ON pa.role_id = r.id AND pa.deleted_at IS NULL
       INNER JOIN public.permissions p ON p.id = pa.permission_id AND p.deleted_at IS NULL
       WHERE rua.user_id = $1::uuid
         AND lower(r.name) = lower($2)
         AND rua.deleted_at IS NULL
         AND (rua.expires_at IS NULL OR rua.expires_at > clock_timestamp())
         AND ($3::uuid IS NULL OR rua.library_id = $3::uuid OR rua.library_id IS NULL)`,
      [input.actorId, input.role, isPlatformRole ? null : input.libraryId ?? null],
    )) as Array<{ permission_key: string }>;

    const state: CachedPermissionState = {
      roleVerified: true,
      libraryId: input.libraryId,
      branchId: input.branchId,
      permissions: permRows.map((row) => row.permission_key),
    };

    await this.cache.setJson(key, state, PERMISSION_CACHE_TTL_SECONDS);
    return state;
  }

  /**
   * Authorizes an incoming JWT-authenticated request against live session state, role/tenant scope, and permissions.
   */
  async authorizeRequest(input: AuthorizeRequestInput): Promise<VerifiedAuthorizationContext> {
    if (!uuid(input.actorId)) {
      throw new UnauthorizedException('AUTH.ACTOR.MISSING');
    }
    if (!uuid(input.sessionId)) {
      throw new UnauthorizedException('AUTH.SESSION.MISSING');
    }
    const normalizedRole = input.role.trim();
    if (!normalizedRole) {
      throw new ForbiddenException('AUTH.ROLE.FORBIDDEN');
    }

    const actorId = input.actorId.toLowerCase();
    const sessionId = input.sessionId.toLowerCase();
    const libraryId = input.libraryId?.toLowerCase();
    const branchId = input.branchId?.toLowerCase();

    await this.verifyActiveSession(actorId, sessionId);
    const permState = await this.resolveAuthoritativePermissions({
      actorId,
      role: normalizedRole,
      libraryId,
      branchId,
    });

    return {
      actorId,
      sessionId,
      role: normalizedRole.toUpperCase(),
      libraryId: permState.libraryId,
      branchId: permState.branchId,
      permissions: permState.permissions,
    };
  }

  /**
   * Warms session and permission cache immediately after login.
   */
  async warmAfterLogin(input: {
    actorId: string;
    sessionId: string;
    role: string;
    expiresAtMs: number;
    libraryId?: string;
    branchId?: string;
    permissions: readonly string[];
  }): Promise<void> {
    if (!uuid(input.actorId) || !uuid(input.sessionId)) return;
    const actorId = input.actorId.toLowerCase();
    const sessionId = input.sessionId.toLowerCase();
    const libraryId = input.libraryId?.toLowerCase();
    const branchId = input.branchId?.toLowerCase();

    const remainingSeconds = Math.max(1, Math.floor((input.expiresAtMs - Date.now()) / 1000));
    await this.cache.setJson<CachedSessionState>(
      this.sessionCacheKey(actorId, sessionId),
      { active: true, expiresAtMs: input.expiresAtMs },
      Math.min(SESSION_CACHE_TTL_SECONDS, remainingSeconds),
    );
    await this.cache.setJson<CachedPermissionState>(
      this.permissionCacheKey(actorId, input.role, libraryId, branchId),
      {
        roleVerified: true,
        libraryId,
        branchId,
        permissions: [...input.permissions],
      },
      PERMISSION_CACHE_TTL_SECONDS,
    );
  }

  async invalidateSession(actorId: string, sessionId: string): Promise<void> {
    if (!actorId || !sessionId) return;
    await this.cache.del(this.sessionCacheKey(actorId, sessionId));
  }

  async invalidateUser(actorId: string): Promise<void> {
    if (!actorId) return;
    const normalized = actorId.toLowerCase();
    await Promise.all([
      this.cache.delByPrefix(`session:${normalized}:`),
      this.cache.delByPrefix(`perms:${normalized}:`),
    ]);
  }

  async invalidateAllPermissions(): Promise<void> {
    await this.cache.delByPrefix('perms:');
  }

  async invalidateAllSessions(): Promise<void> {
    await this.cache.delByPrefix('session:');
  }
}
