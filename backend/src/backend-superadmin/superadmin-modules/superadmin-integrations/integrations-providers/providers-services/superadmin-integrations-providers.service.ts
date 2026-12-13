// RESPONSIBILITY: Application service for integrations-providers (integrations providers): orchestrates SuperadminIntegrationsProvidersReadRepository; owns no SQL (Rule 7).
// FLOW: SuperadminIntegrationsProvidersCommandController | SuperadminIntegrationsProvidersQueryController -> SuperadminIntegrationsProvidersService -> SuperadminIntegrationsProvidersReadRepository

import { Injectable } from '@nestjs/common';

import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import {
  SuperadminIntegrationsProvidersConflictException,
  SuperadminIntegrationsProvidersInternalException,
  SuperadminIntegrationsProvidersNotFoundException,
  SuperadminIntegrationsProvidersValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-providers/providers-exceptions/superadmin-integrations-providers-exceptions.js';
import { SuperadminIntegrationsProvidersReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-providers/providers-repositories/superadmin-integrations-providers-read.repository.js';

const ProviderKeyEnum = z.enum(['RAZORPAY', 'STRIPE', 'META_WHATSAPP', 'TWILIO_SMS', 'SENDGRID']);

export const SuperadminIntegrationProviderUpsertSchema = z
  .object({
    providerKey: ProviderKeyEnum,
    enabled: z.boolean(),
    environment: z.enum(['SANDBOX', 'PRODUCTION']),
  })
  .strict();

export const SuperadminIntegrationProviderFilterSchema = z
  .object({
    environment: z.enum(['SANDBOX', 'PRODUCTION']).optional(),
    enabled: z
      .union([z.boolean(), z.enum(['true', 'false'])])
      .transform((v) => (typeof v === 'boolean' ? v : v === 'true'))
      .optional(),
  })
  .strict();

export const SuperadminIntegrationProviderToggleSchema = z
  .object({
    enabled: z.boolean(),
    environment: z.enum(['SANDBOX', 'PRODUCTION']).optional(),
  })
  .strict();

import type { IntegrationProviderRecord } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-providers/providers-types/superadmin-integrations-providers-record.types.js';
export type { IntegrationProviderRecord };

/**
 * superadmin-integrations-providers.service implementation.
 */
@Injectable()
export class SuperadminIntegrationsProvidersService {
  constructor(private readonly repo: SuperadminIntegrationsProvidersReadRepository) {}

  private assertRepository(): SuperadminIntegrationsProvidersReadRepository {
    if (!this.repo) {
      throw new SuperadminIntegrationsProvidersInternalException(
        'INTEGRATIONS.PROVIDERS.REPOSITORY_UNAVAILABLE',
        'Integration providers repository is not registered.',
      );
    }
    return this.repo;
  }

  private parseProviderId(rawId: string): z.infer<typeof ProviderKeyEnum> {
    const normalized = rawId.trim().toUpperCase();
    const parsed = ProviderKeyEnum.safeParse(normalized);
    if (!parsed.success) {
      throw new SuperadminIntegrationsProvidersValidationException(
        'INTEGRATIONS.PROVIDERS.INVALID_PROVIDER_ID',
        'Provider id must be one of RAZORPAY, STRIPE, META_WHATSAPP, TWILIO_SMS, SENDGRID.',
      );
    }
    return parsed.data;
  }

  async list(
    actor: { actorId: string; roleId: string; permissions: readonly string[] },
    rawFilter: unknown = {},
  ): Promise<{ readonly total: number; readonly items: IntegrationProviderRecord[] }> {
    assertSuperadminActor(actor, 'superadmin.integrations.providers.view', 'INTEGRATIONS.PROVIDERS.FORBIDDEN');
    const parsedFilter = SuperadminIntegrationProviderFilterSchema.safeParse(rawFilter ?? {});
    if (!parsedFilter.success) {
      throw new SuperadminIntegrationsProvidersValidationException(
        'INTEGRATIONS.PROVIDERS.INVALID_FILTER',
        parsedFilter.error.message,
      );
    }
    const items = await this.assertRepository().findAllAsync(parsedFilter.data);
    return { total: items.length, items };
  }

  async configure(
    actor: { actorId: string; roleId: string; permissions: readonly string[] },
    rawInput: unknown,
  ): Promise<IntegrationProviderRecord> {
    assertSuperadminActor(actor, 'superadmin.integrations.providers.manage', 'INTEGRATIONS.PROVIDERS.FORBIDDEN');
    const parsed = SuperadminIntegrationProviderUpsertSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminIntegrationsProvidersValidationException(
        'INTEGRATIONS.PROVIDERS.INVALID_REQUEST',
        parsed.error.message,
      );
    }
    const record: IntegrationProviderRecord = {
      ...parsed.data,
      updatedAt: new Date().toISOString(),
    };
    return this.assertRepository().saveAsync(record);
  }

  async configureById(
    actor: { actorId: string; roleId: string; permissions: readonly string[] },
    rawId: string,
    rawInput: unknown,
  ): Promise<IntegrationProviderRecord> {
    assertSuperadminActor(actor, 'superadmin.integrations.providers.manage', 'INTEGRATIONS.PROVIDERS.FORBIDDEN');
    const providerKey = this.parseProviderId(rawId);
    const parsed = SuperadminIntegrationProviderUpsertSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminIntegrationsProvidersValidationException(
        'INTEGRATIONS.PROVIDERS.INVALID_REQUEST',
        parsed.error.message,
      );
    }
    if (parsed.data.providerKey !== providerKey) {
      throw new SuperadminIntegrationsProvidersConflictException(
        'INTEGRATIONS.PROVIDERS.ID_MISMATCH',
        `Path provider id ${providerKey} does not match body providerKey ${parsed.data.providerKey}.`,
      );
    }
    return this.assertRepository().saveAsync({
      ...parsed.data,
      updatedAt: new Date().toISOString(),
    });
  }

  async toggleById(
    actor: { actorId: string; roleId: string; permissions: readonly string[] },
    rawId: string,
    rawInput: unknown,
  ): Promise<IntegrationProviderRecord> {
    assertSuperadminActor(actor, 'superadmin.integrations.providers.manage', 'INTEGRATIONS.PROVIDERS.FORBIDDEN');
    const providerKey = this.parseProviderId(rawId);
    const parsed = SuperadminIntegrationProviderToggleSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminIntegrationsProvidersValidationException(
        'INTEGRATIONS.PROVIDERS.INVALID_REQUEST',
        parsed.error.message,
      );
    }
    const repo = this.assertRepository();
    const existing = await repo.findByKeyAsync(providerKey);
    if (!existing) {
      throw new SuperadminIntegrationsProvidersNotFoundException(
        'INTEGRATIONS.PROVIDERS.NOT_FOUND',
        `Integration provider ${providerKey} is not configured.`,
      );
    }
    return repo.saveAsync({
      providerKey: existing.providerKey,
      enabled: parsed.data.enabled,
      environment: parsed.data.environment ?? existing.environment,
      updatedAt: new Date().toISOString(),
    });
  }

  async testGateway(
    actor: { actorId: string; roleId: string; permissions: readonly string[] },
    gatewayId: string,
  ): Promise<{
    readonly gatewayId: string;
    readonly environment: string;
    readonly enabled: boolean;
    readonly testedAt: string;
    readonly status: 'CONFIGURED_READY' | 'DISABLED';
    readonly actorId: string;
  }> {
    assertSuperadminActor(actor, 'superadmin.integrations.providers.manage', 'INTEGRATIONS.PROVIDERS.FORBIDDEN');
    const providerKey = this.parseProviderId(gatewayId);
    const existing = await this.assertRepository().findByKeyAsync(providerKey);
    if (!existing) {
      throw new SuperadminIntegrationsProvidersNotFoundException(
        'INTEGRATIONS.PROVIDERS.NOT_FOUND',
        `Integration provider ${providerKey} is not configured.`,
      );
    }
    return {
      gatewayId: existing.providerKey,
      environment: existing.environment,
      enabled: existing.enabled,
      testedAt: new Date().toISOString(),
      status: existing.enabled ? 'CONFIGURED_READY' : 'DISABLED',
      actorId: actor.actorId,
    };
  }
}
