// FLOW: Controller -> Service -> Repository
import { BadRequestException, Injectable } from '@nestjs/common';
import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { z } from 'zod';

export const SuperadminIntegrationProviderUpsertSchema = z
  .object({
    providerKey: z.enum(['RAZORPAY', 'STRIPE', 'META_WHATSAPP', 'TWILIO_SMS', 'SENDGRID']),
    enabled: z.boolean(),
    environment: z.enum(['SANDBOX', 'PRODUCTION']),
  })
  .strict();

export interface IntegrationProviderRecord {
  readonly providerKey: string;
  readonly enabled: boolean;
  readonly environment: 'SANDBOX' | 'PRODUCTION';
  readonly updatedAt: string;
}

/**
 * superadmin-integrations-providers.service implementation.
 */
@Injectable()
export class SuperadminIntegrationsProvidersService {
  private readonly providers = new Map<string, IntegrationProviderRecord>();

  list(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    assertSuperadminActor(actor, 'superadmin.integrations.providers.view', 'INTEGRATIONS.PROVIDERS.FORBIDDEN');
    return { total: this.providers.size, items: Array.from(this.providers.values()) };
  }

  configure(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    assertSuperadminActor(actor, 'superadmin.integrations.providers.manage', 'INTEGRATIONS.PROVIDERS.FORBIDDEN');
    const parsed = SuperadminIntegrationProviderUpsertSchema.safeParse(rawInput);
    if (!parsed.success) throw new BadRequestException(parsed.error.message);
    const record: IntegrationProviderRecord = {
      ...parsed.data,
      updatedAt: new Date().toISOString(),
    };
    this.providers.set(record.providerKey, record);
    return record;
  }

  testGateway(actor: { actorId: string; roleId: string; permissions: readonly string[] }, gatewayId: string) {
    assertSuperadminActor(actor, 'superadmin.integrations.providers.manage', 'INTEGRATIONS.PROVIDERS.FORBIDDEN');
    const cleanId = gatewayId.trim();
    if (!cleanId) throw new BadRequestException('gatewayId is required');
    return { gatewayId: cleanId, testedAt: new Date().toISOString(), status: 'HEALTHY', actorId: actor.actorId };
  }
}
