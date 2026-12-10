// RESPONSIBILITY: Application service for integration-entitlements-plan-access (integration entitlements plan access): orchestrates SuperadminIntegrationEntitlementsPlanAccessReadRepository; owns no SQL (Rule 7).
// FLOW: SuperadminIntegrationEntitlementsPlanAccessCommandController | SuperadminIntegrationEntitlementsPlanAccessQueryController -> SuperadminIntegrationEntitlementsPlanAccessService -> SuperadminIntegrationEntitlementsPlanAccessReadRepository

import { BadRequestException, Injectable, Optional } from '@nestjs/common';

import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import { SuperadminIntegrationEntitlementsPlanAccessReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-integration-entitlements/integration-entitlements-plan-access/plan-access-repositories/superadmin-integration-entitlements-plan-access-read.repository.js';

export const PlanProviderEntitlementSchema = z
  .object({
    planCode: z.enum(['STARTER', 'PRO', 'ENTERPRISE']),
    providerKey: z.enum(['RAZORPAY', 'STRIPE', 'META_WHATSAPP', 'TWILIO_SMS', 'SENDGRID']),
    allowed: z.boolean(),
  })
  .strict();

import type { PlanProviderEntitlementRecord } from '@/backend-superadmin/superadmin-modules/superadmin-integration-entitlements/integration-entitlements-plan-access/plan-access-types/superadmin-integration-entitlements-plan-access-record.types.js';
export type { PlanProviderEntitlementRecord };

/**
 * superadmin-integration-entitlements-plan-access.service implementation.
 */
@Injectable()
export class SuperadminIntegrationEntitlementsPlanAccessService {
  private readonly repo: SuperadminIntegrationEntitlementsPlanAccessReadRepository;

  constructor(@Optional() repository?: SuperadminIntegrationEntitlementsPlanAccessReadRepository) {
    this.repo = repository ?? new SuperadminIntegrationEntitlementsPlanAccessReadRepository();
  }

  /**
   * @description Executes list operation.
   * @returns Promise resolving to the operation result.
   */
  async list(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    assertSuperadminActor(actor, 'superadmin.integration_entitlements.view', 'INTEGRATION_ENTITLEMENTS.FORBIDDEN');
    const items = await this.repo.findAllAsync();
    return { total: items.length, items };
  }

  /**
   * @description Executes upsert operation.
   * @returns Promise resolving to the operation result.
   */
  async upsert(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    assertSuperadminActor(actor, 'superadmin.integration_entitlements.manage', 'INTEGRATION_ENTITLEMENTS.FORBIDDEN');
    const parsed = PlanProviderEntitlementSchema.safeParse(rawInput);
    if (!parsed.success) throw new BadRequestException(parsed.error.message);
    const key = `${parsed.data.planCode}:${parsed.data.providerKey}`;
    const record: PlanProviderEntitlementRecord = {
      ...parsed.data,
      updatedAt: new Date().toISOString(),
    };
    return this.repo.saveAsync(key, record);
  }
}
