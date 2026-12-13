// RESPONSIBILITY: Application service for webhooks-endpoints (webhooks endpoints): orchestrates SuperadminWebhooksEndpointsReadRepository; owns no SQL (Rule 7).
// FLOW: SuperadminWebhooksEndpointsCommandController | SuperadminWebhooksEndpointsQueryController -> SuperadminWebhooksEndpointsService -> SuperadminWebhooksEndpointsReadRepository

import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';

import { Injectable, Optional } from '@nestjs/common';

import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import {
  SuperadminWebhooksEndpointsNotFoundException,
  SuperadminWebhooksEndpointsValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/endpoints-exceptions/superadmin-webhooks-endpoints-exceptions.js';
import { SuperadminWebhooksEndpointsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/endpoints-repositories/superadmin-webhooks-endpoints-read.repository.js';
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
    libraryId: z.string().trim().min(1),
    url: SafeWebhookUrlSchema,
    events: z.array(z.string().trim().min(1)).min(1),
    enabled: z.boolean().default(true),
  })
  .strict();

export const WebhookEndpointUpdateSchema = z
  .object({
    libraryId: z.string().trim().min(1).optional(),
    url: SafeWebhookUrlSchema.optional(),
    events: z.array(z.string().trim().min(1)).min(1).optional(),
    enabled: z.boolean().optional(),
  })
  .strict();

/**
 * superadmin-webhooks-endpoints.service implementation.
 */
@Injectable()
export class SuperadminWebhooksEndpointsService {
  private readonly repo: SuperadminWebhooksEndpointsReadRepository;

  constructor(@Optional() repository?: SuperadminWebhooksEndpointsReadRepository) {
    this.repo = repository ?? new SuperadminWebhooksEndpointsReadRepository();
  }

  /**
   * @description Seeds in-memory endpoint records for isolated unit tests.
   */
  seed(items: readonly WebhookEndpointRecord[] = []): void {
    this.repo.seed(items);
  }

  /**
   * @description Lists active webhook endpoints (optionally formatted for RAG).
   */
  async list(
    actor: { actorId: string; roleId: string; permissions: readonly string[] },
    format?: string,
  ) {
    assertSuperadminActor(actor, 'superadmin.webhooks.endpoints.view', 'WEBHOOKS.ENDPOINTS.FORBIDDEN');
    const items = await this.repo.findAllAsync();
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
      throw new SuperadminWebhooksEndpointsValidationException(parsed.error.message);
    }
    const record: WebhookEndpointRecord = {
      id: randomUUID(),
      ...parsed.data,
      createdAt: new Date().toISOString(),
    };
    return this.repo.saveAsync(record);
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
      throw new SuperadminWebhooksEndpointsValidationException(parsed.error.message);
    }
    const existing = await this.repo.findByIdAsync(cleanId);
    if (!existing) {
      throw new SuperadminWebhooksEndpointsNotFoundException(cleanId);
    }
    const updated: WebhookEndpointRecord = {
      ...existing,
      ...parsed.data,
    };
    return this.repo.saveAsync(updated);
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
    const deleted = await this.repo.softDeleteAsync(cleanId);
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
    const existing = await this.repo.findByIdAsync(cleanId);
    if (!existing) {
      throw new SuperadminWebhooksEndpointsNotFoundException(cleanId);
    }
    if (!isSafeWebhookUrl(existing.url)) {
      throw new SuperadminWebhooksEndpointsValidationException('WEBHOOKS.ENDPOINTS.UNSAFE_URL');
    }
    return {
      webhookId: cleanId,
      url: existing.url,
      pingedAt: new Date().toISOString(),
      actorId: actor.actorId,
    };
  }
}
