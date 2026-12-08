// FLOW: Controller -> Service -> Repository
import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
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
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes('superadmin.integrations.providers.view')) {
      throw new ForbiddenException('INTEGRATIONS.PROVIDERS.FORBIDDEN');
    }
    return { total: this.providers.size, items: Array.from(this.providers.values()) };
  }

  configure(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes('superadmin.integrations.providers.manage')) {
      throw new ForbiddenException('INTEGRATIONS.PROVIDERS.FORBIDDEN');
    }
    const parsed = SuperadminIntegrationProviderUpsertSchema.safeParse(rawInput);
    if (!parsed.success) throw new BadRequestException(parsed.error.message);
    const record: IntegrationProviderRecord = {
      ...parsed.data,
      updatedAt: new Date().toISOString(),
    };
    this.providers.set(record.providerKey, record);
    return record;
  }
}
