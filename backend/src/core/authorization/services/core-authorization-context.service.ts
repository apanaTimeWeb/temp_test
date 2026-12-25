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
import {
  queryActiveSessionExpiryMs,
  queryAuthoritativeRolePermissions,
} from '@/core/authorization/services/core-authorization-context-query.helper.js';

export interface AuthorizeRequestInput {
  readonly actorId: string;
  readonly sessionId?: string;
  readonly role: string;
  readonly libraryId?: string;
  readonly branchId?: string;
  readonly allowSuspendedLibrary?: boolean;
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
const SAFE_ROLE_KEY_RE = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/;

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

    const expiresAtMs = await queryActiveSessionExpiryMs(this.assertDataSource(), actorId, sessionId);
    const remainingSeconds = Math.floor((expiresAtMs - Date.now()) / 1000);
    if (remainingSeconds <= 0) return;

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
    allowSuspendedLibrary?: boolean;
  }): Promise<CachedPermissionState> {
    const key = this.permissionCacheKey(input.actorId, input.role, input.libraryId, input.branchId);
    const cached = await this.cache.getJson<CachedPermissionState>(key);
    if (cached && cached.roleVerified && Array.isArray(cached.permissions)) {
      return cached;
    }

    const isPlatformRole = PLATFORM_ROLES.has(input.role.trim().toUpperCase());
    const permissions = await queryAuthoritativeRolePermissions(this.assertDataSource(), {
      actorId: input.actorId,
      role: input.role,
      isPlatformRole,
      libraryId: input.libraryId,
      branchId: input.branchId,
      allowSuspendedLibrary: input.allowSuspendedLibrary,
    });

    const state: CachedPermissionState = {
      roleVerified: true,
      libraryId: input.libraryId,
      branchId: input.branchId,
      permissions,
    };

    if (!input.allowSuspendedLibrary) {
      await this.cache.setJson(key, state, PERMISSION_CACHE_TTL_SECONDS);
    }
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
    if (!normalizedRole || !SAFE_ROLE_KEY_RE.test(normalizedRole)) {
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
      allowSuspendedLibrary: input.allowSuspendedLibrary,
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
   * Warms session and permission cache immediately after login (skips expired sessions or unsafe role keys).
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
    if (!SAFE_ROLE_KEY_RE.test(input.role.trim())) return;
    if (!Number.isFinite(input.expiresAtMs) || input.expiresAtMs <= Date.now()) return;

    const actorId = input.actorId.toLowerCase();
    const sessionId = input.sessionId.toLowerCase();
    const libraryId = input.libraryId?.toLowerCase();
    const branchId = input.branchId?.toLowerCase();

    const remainingSeconds = Math.floor((input.expiresAtMs - Date.now()) / 1000);
    if (remainingSeconds <= 0) return;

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
