// FLOW: Controller -> Service -> Repository
import { BadRequestException, Injectable } from '@nestjs/common';
import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { z } from 'zod';

export const PlanProviderEntitlementSchema = z
  .object({
    planCode: z.enum(['STARTER', 'PRO', 'ENTERPRISE']),
    providerKey: z.enum(['RAZORPAY', 'STRIPE', 'META_WHATSAPP', 'TWILIO_SMS', 'SENDGRID']),
    allowed: z.boolean(),
  })
  .strict();

export interface PlanProviderEntitlementRecord {
  readonly planCode: string;
  readonly providerKey: string;
  readonly allowed: boolean;
  readonly updatedAt: string;
}

/**
 * superadmin-integration-entitlements-plan-access.service implementation.
 */
@Injectable()
export class SuperadminIntegrationEntitlementsPlanAccessService {
  private readonly entitlements = new Map<string, PlanProviderEntitlementRecord>();

  list(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    assertSuperadminActor(actor, 'superadmin.integration_entitlements.view', 'INTEGRATION_ENTITLEMENTS.FORBIDDEN');
    return { total: this.entitlements.size, items: Array.from(this.entitlements.values()) };
  }

  upsert(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    assertSuperadminActor(actor, 'superadmin.integration_entitlements.manage', 'INTEGRATION_ENTITLEMENTS.FORBIDDEN');
    const parsed = PlanProviderEntitlementSchema.safeParse(rawInput);
    if (!parsed.success) throw new BadRequestException(parsed.error.message);
    const key = `${parsed.data.planCode}:${parsed.data.providerKey}`;
    const record: PlanProviderEntitlementRecord = {
      ...parsed.data,
      updatedAt: new Date().toISOString(),
    };
    this.entitlements.set(key, record);
    return record;
  }
}
