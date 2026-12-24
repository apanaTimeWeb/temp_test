// RESPONSIBILITY: Application service for features-tenant-overrides (query): orchestrates SuperadminFeaturesTenantOverridesSearchRepository; owns no SQL (Rule 7).
// FLOW: SuperadminFeaturesTenantOverridesCommandController | SuperadminFeaturesTenantOverridesQueryController -> SuperadminFeaturesTenantOverridesQueryService -> SuperadminFeaturesTenantOverridesSearchRepository

import { randomUUID } from 'node:crypto';

import { Inject, Injectable, Optional } from '@nestjs/common';

import { z } from 'zod';

import { getCatalogEntry, isCoreModuleId } from '@/core/feature-governance/core-feature-entitlement.catalog.js';
import { CoreFeatureEntitlementService } from '@/core/feature-governance/core-feature-entitlement.service.js';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import { SUPERADMIN_FEATURES_TENANT_OVERRIDES_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/tenant-overrides-constants/superadmin-features-tenant-overrides-constants.js';
import { SuperadminTenantModuleOverrideSaveSchema } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/tenant-overrides-dto/superadmin-features-tenant-overrides-save-request.dto.js';
import {
  SuperadminTenantOverridesConflictException,
  SuperadminTenantOverridesInternalException,
  SuperadminTenantOverridesNotFoundException,
  SuperadminTenantOverridesValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/tenant-overrides-exceptions/superadmin-features-tenant-overrides-exceptions.js';
import { formatTenantOverrideZodIssues } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/tenant-overrides-repositories/superadmin-features-tenant-overrides-helpers.js';
import { SuperadminFeaturesTenantOverridesSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/tenant-overrides-repositories/superadmin-features-tenant-overrides-search.repository.js';

import type {
  TenantModuleOverrideRecord,
  TenantOverridesActorContext,
} from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/tenant-overrides-types/superadmin-features-tenant-overrides-types.js';

const NonEmptyIdSchema = z.string().trim().min(1).max(128);

/**
 * superadmin-features-tenant-overrides-query.service implementation.
 */
@Injectable()
export class SuperadminFeaturesTenantOverridesQueryService {
  constructor(
    private readonly repository: SuperadminFeaturesTenantOverridesSearchRepository,
    @Optional() @Inject(CoreFeatureEntitlementService) private readonly entitlements?: CoreFeatureEntitlementService,
  ) {}

  private assertAuth(actor: TenantOverridesActorContext, perm: string): void {
    assertSuperadminActor(actor, perm, 'FEATURES.TENANT_OVERRIDES.FORBIDDEN');
  }

  private assertRepository(): SuperadminFeaturesTenantOverridesSearchRepository {
    if (!this.repository) {
      throw new SuperadminTenantOverridesInternalException(
        'FEATURES.TENANT_OVERRIDES.REPOSITORY_UNAVAILABLE',
        'Tenant overrides repository is not registered.',
      );
    }
    return this.repository;
  }

  async list(actor: TenantOverridesActorContext, tenantId?: string): Promise<{ total: number; items: readonly TenantModuleOverrideRecord[] }> {
    this.assertAuth(actor, SUPERADMIN_FEATURES_TENANT_OVERRIDES_PERMISSIONS.VIEW);
    let normalizedTenantId: string | undefined;
    if (tenantId !== undefined) {
      const parsedTenant = NonEmptyIdSchema.safeParse(tenantId);
      if (!parsedTenant.success) {
        throw new SuperadminTenantOverridesValidationException('tenantId must be a non-empty identifier.');
      }
      normalizedTenantId = parsedTenant.data;
    }
    const items = await this.assertRepository().listAsync(normalizedTenantId);
    return { total: items.length, items };
  }

  async save(actor: TenantOverridesActorContext, rawInput: unknown): Promise<TenantModuleOverrideRecord> {
    this.assertAuth(actor, SUPERADMIN_FEATURES_TENANT_OVERRIDES_PERMISSIONS.SAVE);
    const parsed = SuperadminTenantModuleOverrideSaveSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminTenantOverridesValidationException(formatTenantOverrideZodIssues(parsed.error));
    }

    if (parsed.data.overrideStatus === 'Force_Disabled' && isCoreModuleId(parsed.data.moduleId)) {
      throw new SuperadminTenantOverridesConflictException(
        'FEATURES.TENANT_OVERRIDES.CORE_MODULE_LOCKED',
        `Core module ${parsed.data.moduleId} is mandatory and cannot be force-disabled.`,
      );
    }

    const catalogEntry = getCatalogEntry(parsed.data.moduleId);
    const record: TenantModuleOverrideRecord = Object.freeze({
      id: randomUUID(),
      ...parsed.data,
      portalScope: parsed.data.portalScope ?? catalogEntry?.portal ?? 'BOTH',
      updatedAt: new Date().toISOString(),
      updatedBy: actor.actorId,
    });
    await this.assertRepository().saveAsync(record, {
      actorId: actor.actorId,
      actorRole: actor.roleId,
    });
    if (this.entitlements) {
      await this.entitlements.invalidateTenant(record.tenantId);
    }
    return record;
  }

  async remove(actor: TenantOverridesActorContext, overrideId: string): Promise<{ deleted: boolean; id: string }> {
    this.assertAuth(actor, SUPERADMIN_FEATURES_TENANT_OVERRIDES_PERMISSIONS.DELETE);
    const parsedId = NonEmptyIdSchema.safeParse(overrideId);
    if (!parsedId.success) {
      throw new SuperadminTenantOverridesValidationException('overrideId must be a non-empty identifier.');
    }
    const result = await this.assertRepository().deleteByIdAsync(parsedId.data, {
      actorId: actor.actorId,
      actorRole: actor.roleId,
    });
    if (!result.deleted) {
      throw new SuperadminTenantOverridesNotFoundException(parsedId.data);
    }
    if (this.entitlements && result.tenantId) {
      await this.entitlements.invalidateTenant(result.tenantId);
    }
    return { deleted: true, id: parsedId.data };
  }
}
