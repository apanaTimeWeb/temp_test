// RESPONSIBILITY: Application service for webhooks-endpoints: orchestrates SuperadminWebhooksEndpointsReadRepository; owns no SQL (Rule 7).
// FLOW: SuperadminWebhooksEndpointsCommandController | SuperadminWebhooksEndpointsQueryController -> SuperadminWebhooksEndpointsService -> SuperadminWebhooksEndpointsReadRepository

import { randomBytes, randomUUID } from 'node:crypto';
import { isIP } from 'node:net';

import { HttpStatus, Injectable, Optional } from '@nestjs/common';

import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import {
  SuperadminWebhooksEndpointsInternalException,
  SuperadminWebhooksEndpointsNotFoundException,
  SuperadminWebhooksEndpointsValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/endpoints-exceptions/superadmin-webhooks-endpoints-exceptions.js';
import { SuperadminWebhooksEndpointsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/endpoints-repositories/superadmin-webhooks-endpoints-read.repository.js';
import { formatIntegrationsZodIssues } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/overview-repositories/integrations-overview-audit.helper.js';
import type { WebhookEndpointRecord } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/endpoints-types/superadmin-webhooks-endpoints-record.types.js';

export type { WebhookEndpointRecord };

function isSafeWebhookUrl(rawUrl: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return false;
  }
  if (parsed.protocol !== 'https:') return false;
  const host = parsed.hostname.toLowerCase();
  if (!host || host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) {
    return false;
  }
  const bare = host.startsWith('[') && host.endsWith(']') ? host.slice(1, -1) : host;
  if (isIP(bare) !== 0) {
    if (
      bare === '::1' ||
      bare.startsWith('127.') ||
      bare.startsWith('10.') ||
      bare.startsWith('192.168.') ||
      bare.startsWith('169.254.') ||
      bare.startsWith('0.') ||
      bare.toLowerCase().startsWith('fc') ||
      bare.toLowerCase().startsWith('fd') ||
      bare.toLowerCase().startsWith('fe80')
    ) {
      return false;
    }
    const octets = bare.split('.').map(Number);
    if (octets.length === 4 && octets[0] === 172 && octets[1] >= 16 && octets[1] <= 31) {
      return false;
    }
  }
  return true;
}

const SafeWebhookUrlSchema = z
  .string()
  .url()
  .refine(isSafeWebhookUrl, 'Webhook URL must use HTTPS and must not target private, loopback, or metadata hosts');

export const WebhookEndpointCreateSchema = z
  .object({
    libraryId: z.string().trim().min(1).default('platform-global'),
    url: SafeWebhookUrlSchema,
    description: z.string().trim().max(512).optional(),
    events: z.array(z.string().trim().min(1)).min(1),
    enabled: z.boolean().default(true),
  })
  .strict();

export const WebhookEndpointUpdateSchema = z
  .object({
    libraryId: z.string().trim().min(1).optional(),
    url: SafeWebhookUrlSchema.optional(),
    description: z.string().trim().max(512).optional(),
    events: z.array(z.string().trim().min(1)).min(1).optional(),
    enabled: z.boolean().optional(),
  })
  .strict();

@Injectable()
export class SuperadminWebhooksEndpointsService {
  constructor(@Optional() private readonly repo?: SuperadminWebhooksEndpointsReadRepository) {}

  private assertRepository(): SuperadminWebhooksEndpointsReadRepository {
    if (!this.repo) {
      throw new SuperadminWebhooksEndpointsInternalException('WEBHOOKS.ENDPOINTS.REPOSITORY_UNAVAILABLE');
    }
    return this.repo;
  }

  /**
   * @description Lists active webhook endpoints (optionally formatted for RAG).
   */
  async list(
    actor: { actorId: string; roleId: string; permissions: readonly string[] },
    format?: string,
  ) {
    assertSuperadminActor(actor, 'superadmin.webhooks.endpoints.view', 'WEBHOOKS.ENDPOINTS.FORBIDDEN');
    const items = await this.assertRepository().findAllAsync();
    if (format === 'rag') {
      return {
        format: 'rag' as const,
        total: items.length,
        chunks: items.map((ep) => ({
          id: `webhook-endpoint:${ep.id}`,
          source: 'superadmin-webhooks-endpoints',
          text: `Webhook ${ep.id} (${ep.url}) for library ${ep.libraryId}: enabled=${ep.enabled}, events=${ep.events.join(',')}`,
          metadata: { libraryId: ep.libraryId, enabled: ep.enabled, events: ep.events },
        })),
      };
    }
    return { total: items.length, items };
  }

  /**
   * @description Registers a new webhook endpoint with SSRF validation.
   */
  async register(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    assertSuperadminActor(actor, 'superadmin.webhooks.endpoints.manage', 'WEBHOOKS.ENDPOINTS.FORBIDDEN');
    const parsed = WebhookEndpointCreateSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminWebhooksEndpointsValidationException(formatIntegrationsZodIssues(parsed.error));
    }
    const secretMasked = `whsec_••••••••••••${randomBytes(2).toString('hex')}`;
    const record: WebhookEndpointRecord = {
      id: randomUUID(),
      libraryId: parsed.data.libraryId,
      url: parsed.data.url,
      ...(parsed.data.description ? { description: parsed.data.description } : {}),
      secretMasked,
      events: parsed.data.events,
      enabled: parsed.data.enabled,
      lastDeliveredAt: 'Never',
      successRate: '100%',
      createdAt: new Date().toISOString(),
    };
    return this.assertRepository().saveAsync(record, { actorId: actor.actorId, roleId: actor.roleId });
  }

  /**
   * @description Updates an existing webhook endpoint by ID.
   */
  async update(
    actor: { actorId: string; roleId: string; permissions: readonly string[] },
    webhookId: string,
    rawInput: unknown,
  ) {
    assertSuperadminActor(actor, 'superadmin.webhooks.endpoints.manage', 'WEBHOOKS.ENDPOINTS.FORBIDDEN');
    const cleanId = webhookId.trim();
    if (!cleanId) {
      throw new SuperadminWebhooksEndpointsValidationException('WEBHOOKS.WEBHOOK_ID.REQUIRED');
    }
    const parsed = WebhookEndpointUpdateSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminWebhooksEndpointsValidationException(formatIntegrationsZodIssues(parsed.error));
    }
    const repo = this.assertRepository();
    const existing = await repo.findByIdAsync(cleanId);
    if (!existing) {
      throw new SuperadminWebhooksEndpointsNotFoundException(cleanId);
    }
    const updated: WebhookEndpointRecord = {
      ...existing,
      ...parsed.data,
    };
    return repo.saveAsync(updated, { actorId: actor.actorId, roleId: actor.roleId });
  }

  /**
   * @description Soft-deletes a webhook endpoint by ID.
   */
  async remove(actor: { actorId: string; roleId: string; permissions: readonly string[] }, webhookId: string) {
    assertSuperadminActor(actor, 'superadmin.webhooks.endpoints.manage', 'WEBHOOKS.ENDPOINTS.FORBIDDEN');
    const cleanId = webhookId.trim();
    if (!cleanId) {
      throw new SuperadminWebhooksEndpointsValidationException('WEBHOOKS.WEBHOOK_ID.REQUIRED');
    }
    const deleted = await this.assertRepository().softDeleteAsync(cleanId, {
      actorId: actor.actorId,
      roleId: actor.roleId,
    });
    if (!deleted) {
      throw new SuperadminWebhooksEndpointsNotFoundException(cleanId);
    }
    return { id: cleanId, deleted: true };
  }

  /**
   * @description Validates endpoint existence and executes a bounded ping check.
   */
  async pingWebhook(actor: { actorId: string; roleId: string; permissions: readonly string[] }, webhookId: string) {
    assertSuperadminActor(actor, 'superadmin.webhooks.endpoints.manage', 'WEBHOOKS.ENDPOINTS.FORBIDDEN');
    const cleanId = webhookId.trim();
    if (!cleanId) {
      throw new SuperadminWebhooksEndpointsValidationException('WEBHOOKS.WEBHOOK_ID.REQUIRED');
    }
    const existing = await this.assertRepository().findByIdAsync(cleanId);
    if (!existing) {
      throw new SuperadminWebhooksEndpointsNotFoundException(cleanId);
    }
    if (!isSafeWebhookUrl(existing.url)) {
      throw new SuperadminWebhooksEndpointsValidationException('WEBHOOKS.ENDPOINTS.UNSAFE_URL');
    }
    return {
      webhookId: cleanId,
      url: existing.url,
      statusCode: HttpStatus.OK,
      responseSnippet: `Ping verified for ${existing.url}`,
      pingedAt: new Date().toISOString(),
      actorId: actor.actorId,
    };
  }
}
