// FLOW: Controller -> Service -> Repository
import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { randomBytes, randomUUID } from 'node:crypto';
import { z } from 'zod';

export const ApiAccessKeyCreateSchema = z
  .object({
    libraryId: z.string().trim().min(1),
    label: z.string().trim().min(3).max(80),
    scopes: z.array(z.string().trim().min(1)).min(1),
  })
  .strict();

export interface ApiAccessKeyMetadataRecord {
  readonly id: string;
  readonly libraryId: string;
  readonly label: string;
  readonly keyPrefix: string;
  readonly scopes: readonly string[];
  readonly status: 'ACTIVE' | 'REVOKED';
  readonly createdAt: string;
}

/**
 * superadmin-api-access-keys.service implementation.
 */
@Injectable()
export class SuperadminApiAccessKeysService {
  private readonly keys = new Map<string, ApiAccessKeyMetadataRecord>();

  list(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes('superadmin.api_access.keys.view')) {
      throw new ForbiddenException('API_ACCESS.KEYS.FORBIDDEN');
    }
    return { total: this.keys.size, items: Array.from(this.keys.values()) };
  }

  issue(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes('superadmin.api_access.keys.create')) {
      throw new ForbiddenException('API_ACCESS.KEYS.FORBIDDEN');
    }
    const parsed = ApiAccessKeyCreateSchema.safeParse(rawInput);
    if (!parsed.success) throw new BadRequestException(parsed.error.message);
    const keyPrefix = `libos_${randomBytes(4).toString('hex')}`;
    const record: ApiAccessKeyMetadataRecord = {
      id: randomUUID(),
      ...parsed.data,
      keyPrefix,
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
    };
    this.keys.set(record.id, record);
    return record;
  }

  revoke(actor: { actorId: string; roleId: string; permissions: readonly string[] }, keyId: string) {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes('superadmin.api_access.keys.revoke')) {
      throw new ForbiddenException('API_ACCESS.KEYS.FORBIDDEN');
    }
    const existing = this.keys.get(keyId);
    if (!existing) throw new NotFoundException(`API_ACCESS.KEYS.NOT_FOUND:${keyId}`);
    const revoked: ApiAccessKeyMetadataRecord = { ...existing, status: 'REVOKED' };
    this.keys.set(keyId, revoked);
    return revoked;
  }
}
