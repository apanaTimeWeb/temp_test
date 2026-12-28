// RESPONSIBILITY: Application service for integrations-providers: orchestrates SuperadminIntegrationsProvidersReadRepository; owns no SQL (Rule 7).
// FLOW: SuperadminIntegrationsProvidersCommandController | SuperadminIntegrationsProvidersQueryController -> SuperadminIntegrationsProvidersService -> SuperadminIntegrationsProvidersReadRepository

import { Injectable } from '@nestjs/common';

import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import {
  SuperadminIntegrationsProvidersConflictException,
  SuperadminIntegrationsProvidersInternalException,
  SuperadminIntegrationsProvidersNotFoundException,
  SuperadminIntegrationsProvidersValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/providers-exceptions/superadmin-integrations-providers-exceptions.js';
import { SuperadminIntegrationsProvidersReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/providers-repositories/superadmin-integrations-providers-read.repository.js';
import {
  encryptSecretEnvelope,
  resolveVaultKey,
} from '@/core/security/core-secret-vault.helper.js';
import { formatIntegrationsZodIssues } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/overview-repositories/integrations-overview-audit.helper.js';
import type { IntegrationProviderRecord } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/providers-types/superadmin-integrations-providers-record.types.js';

export type { IntegrationProviderRecord };

const ProviderKeyEnum = z.enum([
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

export const SuperadminIntegrationProviderUpsertSchema = z
  .object({
    providerKey: ProviderKeyEnum,
    enabled: z.boolean(),
    environment: z.enum(['SANDBOX', 'PRODUCTION']),
    name: z.string().trim().min(1).max(120).optional(),
    category: z.string().trim().min(1).max(40).optional(),
    credentials: z.record(z.string().min(1).max(64), z.string().max(256)).optional(),
    notes: z.string().trim().max(500).optional(),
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
    providerKey: ProviderKeyEnum.optional(),
    enabled: z.boolean(),
    environment: z.enum(['SANDBOX', 'PRODUCTION']).optional(),
  })
  .strict();

function maskProviderCredentials(
  credentials: Record<string, string> | undefined,
  existingMasked?: Readonly<Record<string, string>>,
): Readonly<Record<string, string>> | undefined {
  if (!credentials) return existingMasked;
  const masked: Record<string, string> = {};
  for (const [k, rawVal] of Object.entries(credentials)) {
    const val = rawVal.trim();
    if (!val) continue;
    if (val.includes('•')) {
      masked[k] = val;
    } else if (val.length >= 8) {
      masked[k] = `••••••••••••${val.slice(-4)}`;
    } else {
      masked[k] = '••••••••';
    }
  }
  return Object.keys(masked).length > 0 ? masked : existingMasked;
}

function encryptRawProviderCredentials(credentials: Record<string, string> | undefined): string | null {
  if (!credentials) return null;
  const clean: Record<string, string> = {};
  for (const [k, rawVal] of Object.entries(credentials)) {
    const val = rawVal.trim();
    if (val && !val.includes('•')) clean[k] = val;
  }
  if (Object.keys(clean).length === 0) return null;
  const vaultKey = resolveVaultKey(process.env, ['INTEGRATION_ENCRYPTION_KEY', 'MFA_ENCRYPTION_KEY']);
  if (!vaultKey) return null;
  return encryptSecretEnvelope(JSON.stringify(clean), vaultKey);
}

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
    const normalized = rawId.trim().toUpperCase().replace(/^GW_/, '');
    const aliasMap: Record<string, z.infer<typeof ProviderKeyEnum>> = {
      WHATSAPP: 'META_WHATSAPP',
      TWILIO: 'TWILIO_SMS',
      SMS: 'TWILIO_SMS',
    };
    const resolved = aliasMap[normalized] ?? normalized;
    const parsed = ProviderKeyEnum.safeParse(resolved);
    if (!parsed.success) {
      throw new SuperadminIntegrationsProvidersValidationException(
        'INTEGRATIONS.PROVIDERS.INVALID_PROVIDER_ID',
        'Provider id must be a supported integration provider key.',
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
        formatIntegrationsZodIssues(parsedFilter.error),
      );
    }
    const items = await this.assertRepository().findAllAsync(parsedFilter.data);
    return { total: items.length, items };
  }

  async getById(
    actor: { actorId: string; roleId: string; permissions: readonly string[] },
    rawId: string,
  ): Promise<IntegrationProviderRecord> {
    assertSuperadminActor(actor, 'superadmin.integrations.providers.view', 'INTEGRATIONS.PROVIDERS.FORBIDDEN');
    const providerKey = this.parseProviderId(rawId);
    const existing = await this.assertRepository().findByKeyAsync(providerKey);
    if (!existing) {
      throw new SuperadminIntegrationsProvidersNotFoundException(
        'INTEGRATIONS.PROVIDERS.NOT_FOUND',
        `Integration provider ${providerKey} is not configured.`,
      );
    }
    return existing;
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
        formatIntegrationsZodIssues(parsed.error),
      );
    }
    const repo = this.assertRepository();
    const existing = await repo.findByKeyAsync(parsed.data.providerKey);
    const maskedCreds = maskProviderCredentials(parsed.data.credentials, existing?.credentialsMasked);
    const record: IntegrationProviderRecord = {
      providerKey: parsed.data.providerKey,
      enabled: parsed.data.enabled,
      environment: parsed.data.environment,
      ...(parsed.data.name ? { name: parsed.data.name } : existing?.name ? { name: existing.name } : {}),
      ...(parsed.data.category ? { category: parsed.data.category } : existing?.category ? { category: existing.category } : {}),
      ...(maskedCreds ? { credentialsMasked: maskedCreds } : {}),
      ...(parsed.data.notes !== undefined ? { notes: parsed.data.notes } : existing?.notes !== undefined ? { notes: existing.notes } : {}),
      updatedAt: new Date().toISOString(),
    };
    return repo.saveAsync(record, { actorId: actor.actorId, roleId: actor.roleId }, encryptRawProviderCredentials(parsed.data.credentials));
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
        formatIntegrationsZodIssues(parsed.error),
      );
    }
    if (parsed.data.providerKey !== providerKey) {
      throw new SuperadminIntegrationsProvidersConflictException(
        'INTEGRATIONS.PROVIDERS.ID_MISMATCH',
        `Path provider id ${providerKey} does not match body providerKey ${parsed.data.providerKey}.`,
      );
    }
    const repo = this.assertRepository();
    const existing = await repo.findByKeyAsync(providerKey);
    const maskedCreds = maskProviderCredentials(parsed.data.credentials, existing?.credentialsMasked);
    return repo.saveAsync(
      {
        providerKey,
        enabled: parsed.data.enabled,
        environment: parsed.data.environment,
        ...(parsed.data.name ? { name: parsed.data.name } : existing?.name ? { name: existing.name } : {}),
        ...(parsed.data.category ? { category: parsed.data.category } : existing?.category ? { category: existing.category } : {}),
        ...(maskedCreds ? { credentialsMasked: maskedCreds } : {}),
        ...(parsed.data.notes !== undefined ? { notes: parsed.data.notes } : existing?.notes !== undefined ? { notes: existing.notes } : {}),
        updatedAt: new Date().toISOString(),
      },
      { actorId: actor.actorId, roleId: actor.roleId },
      encryptRawProviderCredentials(parsed.data.credentials),
    );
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
        formatIntegrationsZodIssues(parsed.error),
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
    return repo.saveAsync(
      {
        ...existing,
        enabled: parsed.data.enabled,
        environment: parsed.data.environment ?? existing.environment,
        updatedAt: new Date().toISOString(),
      },
      { actorId: actor.actorId, roleId: actor.roleId },
    );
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
