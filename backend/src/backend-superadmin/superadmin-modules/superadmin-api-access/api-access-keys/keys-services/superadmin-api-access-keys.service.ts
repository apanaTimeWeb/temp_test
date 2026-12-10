// RESPONSIBILITY: Application service for api-access-keys (api access keys): orchestrates SuperadminApiAccessKeysReadRepository; owns no SQL (Rule 7).
// FLOW: SuperadminApiAccessKeysCommandController | SuperadminApiAccessKeysQueryController -> SuperadminApiAccessKeysService -> SuperadminApiAccessKeysReadRepository

import { randomBytes, randomUUID } from 'node:crypto';

import { BadRequestException, Injectable, NotFoundException, Optional } from '@nestjs/common';

import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import { SuperadminApiAccessKeysReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-api-access/api-access-keys/keys-repositories/superadmin-api-access-keys-read.repository.js';

export const ApiAccessKeyCreateSchema = z
  .object({
    libraryId: z.string().trim().min(1),
    label: z.string().trim().min(3).max(80),
    scopes: z.array(z.string().trim().min(1)).min(1),
  })
  .strict();

import type { ApiAccessKeyMetadataRecord } from '@/backend-superadmin/superadmin-modules/superadmin-api-access/api-access-keys/keys-types/superadmin-api-access-keys-record.types.js';
export type { ApiAccessKeyMetadataRecord };

/**
 * superadmin-api-access-keys.service implementation.
 */
@Injectable()
export class SuperadminApiAccessKeysService {
  private readonly repo: SuperadminApiAccessKeysReadRepository;

  constructor(@Optional() repository?: SuperadminApiAccessKeysReadRepository) {
    this.repo = repository ?? new SuperadminApiAccessKeysReadRepository();
  }

  /**
   * @description Executes list operation.
   * @returns Promise resolving to the operation result.
   */
  async list(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    assertSuperadminActor(actor, 'superadmin.api_access.keys.view', 'API_ACCESS.KEYS.FORBIDDEN');
    const items = await this.repo.findAllAsync();
    return { total: items.length, items };
  }

  /**
   * @description Executes issue operation.
   * @returns Promise resolving to the operation result.
   */
  async issue(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    assertSuperadminActor(actor, 'superadmin.api_access.keys.create', 'API_ACCESS.KEYS.FORBIDDEN');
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
    return this.repo.saveAsync(record);
  }

  async rotate(actor: { actorId: string; roleId: string; permissions: readonly string[] }, keyId: string) {
    assertSuperadminActor(actor, 'superadmin.api_access.keys.create', 'API_ACCESS.KEYS.FORBIDDEN');
    const existing = await this.repo.findByIdAsync(keyId);
    if (!existing) throw new NotFoundException(`API_ACCESS.KEYS.NOT_FOUND:${keyId}`);
    const rotated: ApiAccessKeyMetadataRecord = {
      ...existing,
      keyPrefix: `libos_${randomBytes(4).toString('hex')}`,
      status: 'ACTIVE',
    };
    return this.repo.saveAsync(rotated);
  }

  /**
   * @description Executes revoke operation.
   * @returns Promise resolving to the operation result.
   */
  async revoke(actor: { actorId: string; roleId: string; permissions: readonly string[] }, keyId: string) {
    assertSuperadminActor(actor, 'superadmin.api_access.keys.revoke', 'API_ACCESS.KEYS.FORBIDDEN');
    const existing = await this.repo.findByIdAsync(keyId);
    if (!existing) throw new NotFoundException(`API_ACCESS.KEYS.NOT_FOUND:${keyId}`);
    const revoked: ApiAccessKeyMetadataRecord = { ...existing, status: 'REVOKED' };
    return this.repo.saveAsync(revoked);
  }
}
