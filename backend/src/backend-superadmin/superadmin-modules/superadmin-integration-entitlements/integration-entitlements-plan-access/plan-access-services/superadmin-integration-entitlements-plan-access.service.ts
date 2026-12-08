// FLOW: Controller -> Service -> Repository
import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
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
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes('superadmin.integration_entitlements.view')) {
      throw new ForbiddenException('INTEGRATION_ENTITLEMENTS.FORBIDDEN');
    }
    return { total: this.entitlements.size, items: Array.from(this.entitlements.values()) };
  }

  upsert(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes('superadmin.integration_entitlements.manage')) {
      throw new ForbiddenException('INTEGRATION_ENTITLEMENTS.FORBIDDEN');
    }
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
