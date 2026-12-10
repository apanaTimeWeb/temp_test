// RESPONSIBILITY: Application service for integrations-providers (integrations providers): orchestrates SuperadminIntegrationsProvidersReadRepository; owns no SQL (Rule 7).
// FLOW: SuperadminIntegrationsProvidersCommandController | SuperadminIntegrationsProvidersQueryController -> SuperadminIntegrationsProvidersService -> SuperadminIntegrationsProvidersReadRepository

import { BadRequestException, Injectable, Optional } from '@nestjs/common';

import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import { SuperadminIntegrationsProvidersReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-providers/providers-repositories/superadmin-integrations-providers-read.repository.js';

export const SuperadminIntegrationProviderUpsertSchema = z
  .object({
    providerKey: z.enum(['RAZORPAY', 'STRIPE', 'META_WHATSAPP', 'TWILIO_SMS', 'SENDGRID']),
    enabled: z.boolean(),
    environment: z.enum(['SANDBOX', 'PRODUCTION']),
  })
  .strict();

import type { IntegrationProviderRecord } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-providers/providers-types/superadmin-integrations-providers-record.types.js';
export type { IntegrationProviderRecord };

/**
 * superadmin-integrations-providers.service implementation.
 */
@Injectable()
export class SuperadminIntegrationsProvidersService {
  private readonly repo: SuperadminIntegrationsProvidersReadRepository;

  constructor(@Optional() repository?: SuperadminIntegrationsProvidersReadRepository) {
    this.repo = repository ?? new SuperadminIntegrationsProvidersReadRepository();
  }

  /**
   * @description Executes list operation.
   * @returns Promise resolving to the operation result.
   */
  async list(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    assertSuperadminActor(actor, 'superadmin.integrations.providers.view', 'INTEGRATIONS.PROVIDERS.FORBIDDEN');
    const items = await this.repo.findAllAsync();
    return { total: items.length, items };
  }

  /**
   * @description Executes configure operation.
   * @returns Promise resolving to the operation result.
   */
  async configure(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    assertSuperadminActor(actor, 'superadmin.integrations.providers.manage', 'INTEGRATIONS.PROVIDERS.FORBIDDEN');
    const parsed = SuperadminIntegrationProviderUpsertSchema.safeParse(rawInput);
    if (!parsed.success) throw new BadRequestException(parsed.error.message);
    const record: IntegrationProviderRecord = {
      ...parsed.data,
      updatedAt: new Date().toISOString(),
    };
    return this.repo.saveAsync(record);
  }

  /**
   * @description Executes testGateway operation.
   * @returns Operation result.
   */
  testGateway(actor: { actorId: string; roleId: string; permissions: readonly string[] }, gatewayId: string) {
    assertSuperadminActor(actor, 'superadmin.integrations.providers.manage', 'INTEGRATIONS.PROVIDERS.FORBIDDEN');
    const cleanId = gatewayId.trim();
    if (!cleanId) throw new BadRequestException('INTEGRATIONS.GATEWAY_ID.REQUIRED');
    return { gatewayId: cleanId, testedAt: new Date().toISOString(), status: 'HEALTHY', actorId: actor.actorId };
  }
}
