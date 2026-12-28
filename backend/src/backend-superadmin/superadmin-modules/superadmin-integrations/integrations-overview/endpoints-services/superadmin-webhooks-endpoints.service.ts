// RESPONSIBILITY: Application service for webhooks-endpoints: orchestrates SuperadminWebhooksEndpointsReadRepository; owns no SQL (Rule 7).
// FLOW: SuperadminWebhooksEndpointsCommandController | SuperadminWebhooksEndpointsQueryController -> SuperadminWebhooksEndpointsService -> SuperadminWebhooksEndpointsReadRepository

import { createHmac, randomBytes, randomUUID } from 'node:crypto';
import { lookup as dnsLookup } from 'node:dns/promises';
import { isIP } from 'node:net';

import { HttpStatus, Injectable, Optional } from '@nestjs/common';

import { z } from 'zod';

import {
  decryptSecretEnvelope,
  encryptSecretEnvelope,
  resolveVaultKey,
} from '@/core/security/core-secret-vault.helper.js';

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

function isPrivateOrReservedIp(rawIp: string): boolean {
  const lower = rawIp.toLowerCase();
  if (lower === '::' || lower === '::1' || lower === '0:0:0:0:0:0:0:1' || lower === '0:0:0:0:0:0:0:0') {
    return true;
  }
  if (lower.startsWith('fc') || lower.startsWith('fd') || lower.startsWith('fe80') || lower.startsWith('ff')) {
    return true;
  }
  if (lower.startsWith('::ffff:')) {
    const mapped = lower.slice('::ffff:'.length);
    if (isIP(mapped) === 4) return isPrivateOrReservedIp(mapped);
    const hexParts = mapped.split(':');
    if (hexParts.length === 2 && /^[0-9a-f]{1,4}$/.test(hexParts[0]) && /^[0-9a-f]{1,4}$/.test(hexParts[1])) {
      const hi = Number.parseInt(hexParts[0], 16);
      const lo = Number.parseInt(hexParts[1], 16);
      const ipv4 = `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`;
      return isPrivateOrReservedIp(ipv4);
    }
    return true;
  }
  if (isIP(lower) === 4) {
    const octets = lower.split('.').map(Number);
    if (octets.length !== 4 || octets.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return true;
    const [a, b] = octets;
    if (a === 0 || a === 10 || a === 127 || a >= 224) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
  }
  return false;
}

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
  if (isIP(bare) !== 0 && isPrivateOrReservedIp(bare)) {
    return false;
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

export type WebhookDnsLookupFn = (hostname: string) => Promise<ReadonlyArray<{ readonly address: string; readonly family: number }>>;

const defaultDnsLookup: WebhookDnsLookupFn = async (hostname: string) => {
  const results = await dnsLookup(hostname, { all: true, verbatim: true });
  return Array.isArray(results) ? results : [];
};

@Injectable()
export class SuperadminWebhooksEndpointsService {
  private readonly dnsLookup: WebhookDnsLookupFn;

  constructor(
    @Optional() private readonly repo?: SuperadminWebhooksEndpointsReadRepository,
    @Optional() dnsLookupFn?: WebhookDnsLookupFn,
  ) {
    this.dnsLookup = dnsLookupFn ?? defaultDnsLookup;
  }

  private async assertSafeWebhookUrlWithDns(rawUrl: string): Promise<void> {
    if (!isSafeWebhookUrl(rawUrl)) {
      throw new SuperadminWebhooksEndpointsValidationException('WEBHOOKS.ENDPOINTS.UNSAFE_URL');
    }
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase();
    const bare = host.startsWith('[') && host.endsWith(']') ? host.slice(1, -1) : host;
    if (isIP(bare) !== 0) {
      if (isPrivateOrReservedIp(bare)) {
        throw new SuperadminWebhooksEndpointsValidationException('WEBHOOKS.ENDPOINTS.UNSAFE_URL');
      }
      return;
    }
    let resolved: ReadonlyArray<{ readonly address: string; readonly family: number }>;
    try {
      resolved = await this.dnsLookup(bare);
    } catch (err) {
      // Allow offline/unresolved hostnames during registration (e.g. air-gapped tests); reject any private IP when DNS resolves.
      const code = (err as { code?: string } | null)?.code;
      if (code === 'ENOTFOUND' || code === 'EAI_AGAIN' || code === 'ENODATA' || code === 'ESERVFAIL') {
        return;
      }
      throw new SuperadminWebhooksEndpointsValidationException('WEBHOOKS.ENDPOINTS.DNS_LOOKUP_FAILED');
    }
    for (const record of resolved) {
      if (record.address && isPrivateOrReservedIp(record.address)) {
        throw new SuperadminWebhooksEndpointsValidationException('WEBHOOKS.ENDPOINTS.UNSAFE_URL_RESOLVED_IP');
      }
    }
  }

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
    await this.assertSafeWebhookUrlWithDns(parsed.data.url);
    const rawSecret = `whsec_${randomBytes(24).toString('hex')}`;
    const secretMasked = `whsec_••••••••••••${rawSecret.slice(-4)}`;
    const vaultKey = resolveVaultKey(process.env, ['INTEGRATION_ENCRYPTION_KEY', 'MFA_ENCRYPTION_KEY']);
    const secretEncrypted = vaultKey ? encryptSecretEnvelope(rawSecret, vaultKey) : null;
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
    return this.assertRepository().saveAsync(record, { actorId: actor.actorId, roleId: actor.roleId }, secretEncrypted);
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
    if (parsed.data.url) {
      await this.assertSafeWebhookUrlWithDns(parsed.data.url);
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
    const repo = this.assertRepository();
    const existing = await repo.findByIdAsync(cleanId);
    if (!existing) {
      throw new SuperadminWebhooksEndpointsNotFoundException(cleanId);
    }
    await this.assertSafeWebhookUrlWithDns(existing.url);
    const payloadJson = JSON.stringify({
      event: 'webhook.ping',
      webhookId: cleanId,
      timestamp: new Date().toISOString(),
      actorId: actor.actorId,
    });
    let signatureHeader: string | null = null;
    const vaultKey = resolveVaultKey(process.env, ['INTEGRATION_ENCRYPTION_KEY', 'MFA_ENCRYPTION_KEY']);
    if (vaultKey && typeof repo.findEncryptedSecretByIdAsync === 'function') {
      const enc = await repo.findEncryptedSecretByIdAsync(cleanId);
      if (enc) {
        try {
          const signingSecret = decryptSecretEnvelope(enc, vaultKey);
          signatureHeader = `sha256=${createHmac('sha256', signingSecret).update(payloadJson).digest('hex')}`;
        } catch {
          signatureHeader = null;
        }
      }
    }
    const pingedAt = new Date().toISOString();
    try {
      const response = await fetch(existing.url, {
        method: 'POST',
        redirect: 'manual',
        signal: AbortSignal.timeout(5_000),
        headers: {
          'Content-Type': 'application/json',
          'X-Webhook-Event': 'webhook.ping',
          'X-Webhook-Id': cleanId,
          ...(signatureHeader ? { 'X-Webhook-Signature': signatureHeader } : {}),
        },
        body: payloadJson,
      });
      const snippet = (await response.text().catch(() => '')).slice(0, 240);
      const delivered = response.status >= 200 && response.status < 300;
      if (delivered) {
        await repo.saveAsync({ ...existing, lastDeliveredAt: pingedAt }, { actorId: actor.actorId, roleId: actor.roleId }).catch(() => undefined);
      }
      return {
        webhookId: cleanId,
        url: existing.url,
        delivered,
        verified: delivered && Boolean(signatureHeader),
        statusCode: response.status,
        responseSnippet: snippet || `HTTP ${response.status}`,
        pingedAt,
        actorId: actor.actorId,
      };
    } catch (err) {
      return {
        webhookId: cleanId,
        url: existing.url,
        delivered: false,
        verified: false,
        statusCode: HttpStatus.BAD_GATEWAY,
        responseSnippet: err instanceof Error ? err.message.slice(0, 200) : 'Outbound webhook ping failed.',
        pingedAt,
        actorId: actor.actorId,
      };
    }
  }
}
