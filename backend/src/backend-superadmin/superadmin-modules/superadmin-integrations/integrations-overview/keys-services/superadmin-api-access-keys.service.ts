// RESPONSIBILITY: Application service for api-access-keys: enforces RBAC, lifecycle rules (cannot rotate revoked keys), and delegates persistence to SuperadminApiAccessKeysReadRepository.
// FLOW: Controllers -> SuperadminApiAccessKeysService -> SuperadminApiAccessKeysReadRepository

import { randomUUID } from 'node:crypto';

import { Injectable, Optional } from '@nestjs/common';
import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import {
  SUPERADMIN_API_ACCESS_KEYS_ERRORS,
  SUPERADMIN_API_ACCESS_KEYS_PERMISSIONS,
} from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/keys-constants/superadmin-api-access-keys-constants.js';
import { createCandidateKeyMaterial } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/keys-domain/superadmin-api-access-keys-key-material.domain.js';
import type { SuperadminApiAccessKeysApiKeyListResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/keys-dto/superadmin-api-access-keys-api-key-list-response.dto.js';
import type { SuperadminApiAccessKeysFilterDto } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/keys-dto/superadmin-api-access-keys-filter.dto.js';
import {
  SuperadminApiAccessKeysConflictException,
  SuperadminApiAccessKeysInternalException,
  SuperadminApiAccessKeysNotFoundException,
  SuperadminApiAccessKeysValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/keys-exceptions/superadmin-api-access-keys-exceptions.js';
import { SuperadminApiAccessKeysReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/keys-repositories/superadmin-api-access-keys-read.repository.js';
import { formatIntegrationsZodIssues } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/overview-repositories/integrations-overview-audit.helper.js';
import type { ApiAccessKeyMetadataRecord } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/keys-types/superadmin-api-access-keys-record.types.js';

export type { ApiAccessKeyMetadataRecord };

export const ApiAccessKeyCreateSchema = z
  .object({
    libraryId: z.string().trim().min(1).max(128).default('platform-global'),
    label: z.string().trim().min(3).max(80),
    scopes: z.array(z.string().trim().min(1)).min(1),
    ipAllowlist: z.array(z.string().trim().min(1).max(64)).max(128).optional(),
    rateLimitRpm: z.coerce.number().int().min(10).max(50000).optional(),
  })
  .strict();

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export interface SuperadminApiAccessKeysActor {
  actorId: string;
  roleId: string;
  permissions: readonly string[];
}

export interface ApiAccessKeyIssueResult extends ApiAccessKeyMetadataRecord {
  /** Ephemeral one-time secret returned only on issue/rotate; never persisted in PostgreSQL. */
  readonly plainTextSecret: string;
}

/**
 * Application service for issuing, listing, rotating, and revoking superadmin API access keys.
 */
@Injectable()
export class SuperadminApiAccessKeysService {
  constructor(@Optional() private readonly repo?: SuperadminApiAccessKeysReadRepository) {}

  private assertRepository(): SuperadminApiAccessKeysReadRepository {
    if (!this.repo) {
      throw new SuperadminApiAccessKeysInternalException('API access keys repository is not available');
    }
    return this.repo;
  }

  private assertValidKeyId(keyId: string): void {
    if (!keyId || !UUID_REGEX.test(keyId.trim())) {
      throw new SuperadminApiAccessKeysValidationException('keyId must be a valid UUID');
    }
  }

  /**
   * Lists API access keys matching optional libraryId and status filters.
   */
  async list(
    actor: SuperadminApiAccessKeysActor,
    filter?: Pick<SuperadminApiAccessKeysFilterDto, 'libraryId' | 'status'>,
  ): Promise<SuperadminApiAccessKeysApiKeyListResponseDto> {
    assertSuperadminActor(
      actor,
      SUPERADMIN_API_ACCESS_KEYS_PERMISSIONS.VIEW,
      SUPERADMIN_API_ACCESS_KEYS_ERRORS.FORBIDDEN,
    );
    const items = await this.assertRepository().findAllAsync({
      libraryId: filter?.libraryId,
      status: filter?.status,
    });
    return { total: items.length, items };
  }

  /**
   * Issues a new active API access key metadata record with SHA-256 digest (returns plaintext once).
   */
  async issue(
    actor: SuperadminApiAccessKeysActor,
    rawInput: unknown,
  ): Promise<ApiAccessKeyIssueResult> {
    assertSuperadminActor(
      actor,
      SUPERADMIN_API_ACCESS_KEYS_PERMISSIONS.CREATE,
      SUPERADMIN_API_ACCESS_KEYS_ERRORS.FORBIDDEN,
    );
    const parsed = ApiAccessKeyCreateSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminApiAccessKeysValidationException(formatIntegrationsZodIssues(parsed.error));
    }
    const material = createCandidateKeyMaterial();
    const record: ApiAccessKeyMetadataRecord = {
      id: randomUUID(),
      libraryId: parsed.data.libraryId,
      label: parsed.data.label,
      scopes: parsed.data.scopes,
      ...(parsed.data.ipAllowlist ? { ipAllowlist: parsed.data.ipAllowlist } : {}),
      ...(parsed.data.rateLimitRpm !== undefined ? { rateLimitRpm: parsed.data.rateLimitRpm } : {}),
      keyPrefix: material.keyPrefix,
      keyHash: material.keyHash,
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
    };
    const saved = await this.assertRepository().saveAsync(record, {
      actorId: actor.actorId,
      roleId: actor.roleId,
      operation: 'API_ACCESS_KEY_ISSUE',
    });
    return {
      ...saved,
      plainTextSecret: material.plainTextSecret,
    };
  }

  /**
   * Rotates an active API access key prefix/digest; rejects revoked keys (returns new plaintext once).
   */
  async rotate(actor: SuperadminApiAccessKeysActor, keyId: string): Promise<ApiAccessKeyIssueResult> {
    assertSuperadminActor(
      actor,
      SUPERADMIN_API_ACCESS_KEYS_PERMISSIONS.CREATE,
      SUPERADMIN_API_ACCESS_KEYS_ERRORS.FORBIDDEN,
    );
    this.assertValidKeyId(keyId);
    const repo = this.assertRepository();
    const existing = await repo.findByIdAsync(keyId);
    if (!existing) {
      throw new SuperadminApiAccessKeysNotFoundException(keyId);
    }
    if (existing.status === 'REVOKED') {
      throw new SuperadminApiAccessKeysConflictException('Cannot rotate a revoked API access key');
    }
    const material = createCandidateKeyMaterial();
    const rotated: ApiAccessKeyMetadataRecord = {
      ...existing,
      keyPrefix: material.keyPrefix,
      keyHash: material.keyHash,
      status: 'ACTIVE',
    };
    const saved = await repo.saveAsync(rotated, {
      actorId: actor.actorId,
      roleId: actor.roleId,
      operation: 'API_ACCESS_KEY_ROTATE',
    });
    return {
      ...saved,
      plainTextSecret: material.plainTextSecret,
    };
  }

  /**
   * Revokes an existing API access key idempotently.
   */
  async revoke(actor: SuperadminApiAccessKeysActor, keyId: string): Promise<ApiAccessKeyMetadataRecord> {
    assertSuperadminActor(
      actor,
      SUPERADMIN_API_ACCESS_KEYS_PERMISSIONS.REVOKE,
      SUPERADMIN_API_ACCESS_KEYS_ERRORS.FORBIDDEN,
    );
    this.assertValidKeyId(keyId);
    const repo = this.assertRepository();
    const existing = await repo.findByIdAsync(keyId);
    if (!existing) {
      throw new SuperadminApiAccessKeysNotFoundException(keyId);
    }
    if (existing.status === 'REVOKED') {
      return existing;
    }
    const revoked: ApiAccessKeyMetadataRecord = { ...existing, status: 'REVOKED' };
    return repo.saveAsync(revoked, {
      actorId: actor.actorId,
      roleId: actor.roleId,
      operation: 'API_ACCESS_KEY_REVOKE',
    });
  }
}
