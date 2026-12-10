// RESPONSIBILITY: Application service for features-tenant-overrides (query): orchestrates SuperadminFeaturesTenantOverridesSearchRepository; owns no SQL (Rule 7).
// FLOW: SuperadminFeaturesTenantOverridesCommandController | SuperadminFeaturesTenantOverridesQueryController -> SuperadminFeaturesTenantOverridesQueryService -> SuperadminFeaturesTenantOverridesSearchRepository

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import { SUPERADMIN_FEATURES_TENANT_OVERRIDES_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-tenant-overrides/tenant-overrides-constants/superadmin-features-tenant-overrides-constants.js';
import { SuperadminTenantModuleOverrideSaveSchema } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-tenant-overrides/tenant-overrides-dto/superadmin-features-tenant-overrides-save-request.dto.js';
import {
  SuperadminTenantOverridesForbiddenException,
  SuperadminTenantOverridesNotFoundException,
  SuperadminTenantOverridesValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-features/features-tenant-overrides/tenant-overrides-exceptions/superadmin-features-tenant-overrides-exceptions.js';
import { SuperadminFeaturesTenantOverridesSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-tenant-overrides/tenant-overrides-repositories/superadmin-features-tenant-overrides-search.repository.js';

import type {
  TenantModuleOverrideRecord,
  TenantOverridesActorContext,
} from '@/backend-superadmin/superadmin-modules/superadmin-features/features-tenant-overrides/tenant-overrides-types/superadmin-features-tenant-overrides-types.js';

/**
 * superadmin-features-tenant-overrides-query.service implementation.
 */
@Injectable()
export class SuperadminFeaturesTenantOverridesQueryService {
  constructor(private readonly repository: SuperadminFeaturesTenantOverridesSearchRepository) {}

  private assertAuth(actor: TenantOverridesActorContext, perm: string): void {
    assertSuperadminActor(actor, perm, 'FEATURES.TENANT_OVERRIDES.FORBIDDEN');
  }

  async list(actor: TenantOverridesActorContext, tenantId?: string): Promise<{ total: number; items: readonly TenantModuleOverrideRecord[] }> {
    this.assertAuth(actor, SUPERADMIN_FEATURES_TENANT_OVERRIDES_PERMISSIONS.VIEW);
    const items = await this.repository.listAsync(tenantId);
    return { total: items.length, items };
  }

  /**
   * @description Executes save operation.
   * @returns Promise resolving to the operation result.
   */
  async save(actor: TenantOverridesActorContext, rawInput: unknown): Promise<TenantModuleOverrideRecord> {
    this.assertAuth(actor, SUPERADMIN_FEATURES_TENANT_OVERRIDES_PERMISSIONS.SAVE);
    const parsed = SuperadminTenantModuleOverrideSaveSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminTenantOverridesValidationException(parsed.error.message);
    }

    const record: TenantModuleOverrideRecord = Object.freeze({
      id: randomUUID(),
      ...parsed.data,
      updatedAt: new Date().toISOString(),
      updatedBy: actor.actorId,
    });
    await this.repository.saveAsync(record);
    return record;
  }

  async remove(actor: TenantOverridesActorContext, overrideId: string): Promise<{ deleted: boolean; id: string }> {
    this.assertAuth(actor, SUPERADMIN_FEATURES_TENANT_OVERRIDES_PERMISSIONS.DELETE);
    const removed = await this.repository.deleteByIdAsync(overrideId);
    if (!removed) {
      throw new SuperadminTenantOverridesNotFoundException(overrideId);
    }
    return { deleted: true, id: overrideId };
  }
}
