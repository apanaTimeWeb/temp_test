// RESPONSIBILITY: Application service for integration-entitlements-plan-access: orchestrates SuperadminIntegrationEntitlementsPlanAccessReadRepository; owns no SQL (Rule 7).
// FLOW: SuperadminIntegrationEntitlementsPlanAccessCommandController | SuperadminIntegrationEntitlementsPlanAccessQueryController -> SuperadminIntegrationEntitlementsPlanAccessService -> SuperadminIntegrationEntitlementsPlanAccessReadRepository

import { Injectable } from '@nestjs/common';

import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import {
  SuperadminIntegrationEntitlementsInternalException,
  SuperadminIntegrationEntitlementsValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/plan-access-exceptions/superadmin-integration-entitlements-plan-access-exceptions.js';
import { SuperadminIntegrationEntitlementsPlanAccessReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/plan-access-repositories/superadmin-integration-entitlements-plan-access-read.repository.js';
import { formatIntegrationsZodIssues } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/overview-repositories/integrations-overview-audit.helper.js';
import type { PlanProviderEntitlementRecord } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/plan-access-types/superadmin-integration-entitlements-plan-access-record.types.js';

export type { PlanProviderEntitlementRecord };

const EntitlementProviderEnum = z.enum([
  'RAZORPAY',
  'STRIPE',
  'META_WHATSAPP',
  'TWILIO_SMS',
  'SENDGRID',
  'MSG91',
  'SMTP',
  'S3',
  'R2',
  'BARCODE',
  'BIOMETRIC',
]);

export const PlanProviderEntitlementSchema = z
  .object({
    planCode: z.enum(['FREE', 'STARTER', 'PRO', 'ENTERPRISE']),
    providerKey: EntitlementProviderEnum,
    allowed: z.boolean(),
  })
  .strict();

export const PlanProviderEntitlementFilterSchema = z
  .object({
    planCode: z.enum(['FREE', 'STARTER', 'PRO', 'ENTERPRISE']).optional(),
    providerKey: EntitlementProviderEnum.optional(),
    allowed: z
      .union([z.boolean(), z.enum(['true', 'false'])])
      .transform((v) => (typeof v === 'boolean' ? v : v === 'true'))
      .optional(),
  })
  .strict();

@Injectable()
export class SuperadminIntegrationEntitlementsPlanAccessService {
  constructor(private readonly repo: SuperadminIntegrationEntitlementsPlanAccessReadRepository) {}

  private assertRepository(): SuperadminIntegrationEntitlementsPlanAccessReadRepository {
    if (!this.repo) {
      throw new SuperadminIntegrationEntitlementsInternalException(
        'INTEGRATION_ENTITLEMENTS.REPOSITORY_UNAVAILABLE',
        'Integration entitlements repository is not registered.',
      );
    }
    return this.repo;
  }

  /**
   * @description Lists plan-provider entitlements with optional validated filtering.
   */
  async list(
    actor: { actorId: string; roleId: string; permissions: readonly string[] },
    rawFilter: unknown = {},
  ): Promise<{ readonly total: number; readonly items: PlanProviderEntitlementRecord[] }> {
    assertSuperadminActor(actor, 'superadmin.integration_entitlements.view', 'INTEGRATION_ENTITLEMENTS.FORBIDDEN');
    const parsedFilter = PlanProviderEntitlementFilterSchema.safeParse(rawFilter ?? {});
    if (!parsedFilter.success) {
      throw new SuperadminIntegrationEntitlementsValidationException(
        'INTEGRATION_ENTITLEMENTS.INVALID_FILTER',
        formatIntegrationsZodIssues(parsedFilter.error),
      );
    }
    const items = await this.assertRepository().findAllAsync(parsedFilter.data);
    return { total: items.length, items };
  }

  /**
   * @description Upserts a plan-provider entitlement record in PostgreSQL.
   */
  async upsert(
    actor: { actorId: string; roleId: string; permissions: readonly string[] },
    rawInput: unknown,
  ): Promise<PlanProviderEntitlementRecord> {
    assertSuperadminActor(actor, 'superadmin.integration_entitlements.manage', 'INTEGRATION_ENTITLEMENTS.FORBIDDEN');
    const parsed = PlanProviderEntitlementSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminIntegrationEntitlementsValidationException(
        'INTEGRATION_ENTITLEMENTS.INVALID_REQUEST',
        formatIntegrationsZodIssues(parsed.error),
      );
    }
    const key = `${parsed.data.planCode}:${parsed.data.providerKey}`;
    const record: PlanProviderEntitlementRecord = {
      ...parsed.data,
      updatedAt: new Date().toISOString(),
    };
    return this.assertRepository().saveAsync(key, record, { actorId: actor.actorId, roleId: actor.roleId });
  }
}
