// RESPONSIBILITY: Application service for webhook-deliveries-retries: orchestrates SuperadminWebhookDeliveriesRetriesRepository; owns no SQL (Rule 7).
// FLOW: SuperadminWebhookDeliveriesRetriesCommandController | SuperadminWebhookDeliveriesRetriesQueryController -> SuperadminWebhookDeliveriesRetriesService -> SuperadminWebhookDeliveriesRetriesRepository

import { lookup as dnsLookup } from 'node:dns/promises';
import { isIP } from 'node:net';

import { Injectable, Optional } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import {
  SuperadminWebhookDeliveriesRetriesConflictException,
  SuperadminWebhookDeliveriesRetriesInternalException,
  SuperadminWebhookDeliveriesRetriesNotFoundException,
  SuperadminWebhookDeliveriesRetriesValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/retries-exceptions/superadmin-webhook-deliveries-retries-exceptions.js';
import {
  SuperadminWebhookDeliveriesRetriesRepository,
  type WebhookDeliveryEntityRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/retries-repositories/superadmin-webhook-deliveries-retries.repository.js';

export type WebhookDeliveryRecord = WebhookDeliveryEntityRecord;

const MAX_WEBHOOK_RETRY_ATTEMPTS = 5;

@Injectable()
export class SuperadminWebhookDeliveriesRetriesService {
  constructor(@Optional() private readonly repo?: SuperadminWebhookDeliveriesRetriesRepository) {}

  private assertRepository(): SuperadminWebhookDeliveriesRetriesRepository {
    if (!this.repo) {
      throw new SuperadminWebhookDeliveriesRetriesInternalException('WEBHOOK_DELIVERIES.REPOSITORY_UNAVAILABLE');
    }
    return this.repo;
  }

  /**
   * @description Lists webhook delivery records (optionally formatted for RAG).
   */
  async list(
    actor: { actorId: string; roleId: string; permissions: readonly string[] },
    format?: string,
  ) {
    assertSuperadminActor(actor, 'superadmin.webhook_deliveries.view', 'WEBHOOK_DELIVERIES.FORBIDDEN');
    const items = await this.assertRepository().findAllAsync();
    if (format === 'rag') {
      return {
        format: 'rag' as const,
        total: items.length,
        chunks: items.map((d) => ({
          id: `webhook-delivery:${d.id}`,
          source: 'superadmin-webhook-deliveries-retries',
          text: `Delivery ${d.id} (${d.eventType}) to endpoint ${d.endpointId}: status=${d.status}, attempts=${d.attemptCount}.`,
          metadata: { endpointId: d.endpointId, status: d.status, attemptCount: d.attemptCount },
        })),
      };
    }
    return { total: items.length, items };
  }

  /**
   * @description Retries a failed/retrying webhook delivery.
   */
  async retry(actor: { actorId: string; roleId: string; permissions: readonly string[] }, deliveryId: string) {
    assertSuperadminActor(actor, 'superadmin.webhook_deliveries.retry', 'WEBHOOK_DELIVERIES.FORBIDDEN');
    if (!deliveryId || deliveryId.trim().length === 0) {
      throw new SuperadminWebhookDeliveriesRetriesValidationException('WEBHOOK_DELIVERIES.ID_REQUIRED');
    }
    const id = deliveryId.trim();
    const repo = this.assertRepository();
    const existing = await repo.findByIdAsync(id);
    if (!existing) {
      throw new SuperadminWebhookDeliveriesRetriesNotFoundException(id);
    }
    if (existing.status === 'DELIVERED') {
      throw new SuperadminWebhookDeliveriesRetriesConflictException(`WEBHOOK_DELIVERIES.ALREADY_DELIVERED:${id}`);
    }
    const existingStatus = String(existing.status ?? '').toUpperCase();
    if (existingStatus === 'DEAD_LETTER' || existingStatus === 'CANCELLED') {
      throw new SuperadminWebhookDeliveriesRetriesConflictException(`WEBHOOK_DELIVERIES.TERMINAL_STATUS:${existingStatus}:${id}`);
    }
    if (existing.attemptCount >= MAX_WEBHOOK_RETRY_ATTEMPTS) {
      throw new SuperadminWebhookDeliveriesRetriesConflictException(`WEBHOOK_DELIVERIES.MAX_ATTEMPTS_EXCEEDED:${id}`);
    }
    const lastAttemptAt = new Date().toISOString();
    const targetUrl = typeof existing.targetUrl === 'string' ? existing.targetUrl.trim() : '';
    let nextStatus: WebhookDeliveryRecord['status'] = 'RETRYING';
    let statusCode: number | undefined = existing.statusCode;
    let errorMessage: string | undefined = existing.errorMessage;
    if (targetUrl) {
      const targetCheck = await this.evaluateTargetSafety(targetUrl);
      if (targetCheck === 'BLOCKED_PRIVATE') {
        nextStatus = 'FAILED';
        errorMessage = 'SSRF_BLOCKED_TARGET_URL';
      } else if (targetCheck === 'DNS_UNRESOLVED') {
        nextStatus = existing.attemptCount + 1 >= MAX_WEBHOOK_RETRY_ATTEMPTS ? 'FAILED' : 'RETRYING';
        errorMessage = 'DNS_UNRESOLVED';
      } else {
        try {
          const response = await fetch(targetUrl, {
            method: 'POST',
            redirect: 'manual',
            signal: AbortSignal.timeout(5_000),
            headers: {
              'Content-Type': 'application/json',
              'X-Webhook-Event': existing.eventType,
              'X-Webhook-Delivery': existing.id,
              'X-Webhook-Attempt': String(existing.attemptCount + 1),
            },
            body: existing.payloadSnippet ?? JSON.stringify({ deliveryId: existing.id, eventType: existing.eventType }),
          });
          statusCode = response.status;
          if (response.status >= 200 && response.status < 300) {
            nextStatus = 'DELIVERED';
            errorMessage = undefined;
          } else {
            nextStatus = existing.attemptCount + 1 >= MAX_WEBHOOK_RETRY_ATTEMPTS ? 'FAILED' : 'RETRYING';
            errorMessage = `HTTP_${response.status}`;
          }
        } catch (err) {
          nextStatus = existing.attemptCount + 1 >= MAX_WEBHOOK_RETRY_ATTEMPTS ? 'FAILED' : 'RETRYING';
          errorMessage = err instanceof Error ? err.message.slice(0, 180) : 'DELIVERY_NETWORK_ERROR';
        }
      }
    }
    const retried: WebhookDeliveryRecord = {
      ...existing,
      status: nextStatus,
      attemptCount: existing.attemptCount + 1,
      lastAttemptAt,
      ...(statusCode !== undefined ? { statusCode } : {}),
      ...(errorMessage !== undefined ? { errorMessage } : {}),
    };
    return repo.saveAsync(retried, { actorId: actor.actorId, roleId: actor.roleId });
  }

  private async evaluateTargetSafety(rawUrl: string): Promise<'SAFE' | 'BLOCKED_PRIVATE' | 'DNS_UNRESOLVED'> {
    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
    } catch {
      return 'BLOCKED_PRIVATE';
    }
    if (parsed.protocol !== 'https:') return 'BLOCKED_PRIVATE';
    const host = parsed.hostname.toLowerCase();
    if (!host || host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) return 'BLOCKED_PRIVATE';
    const bare = host.startsWith('[') && host.endsWith(']') ? host.slice(1, -1) : host;
    if (isIP(bare) !== 0) return this.isPrivateIp(bare) ? 'BLOCKED_PRIVATE' : 'SAFE';
    try {
      const records = await dnsLookup(bare, { all: true, verbatim: true });
      return records.every((r) => !this.isPrivateIp(r.address)) ? 'SAFE' : 'BLOCKED_PRIVATE';
    } catch {
      return 'DNS_UNRESOLVED';
    }
  }

  private isPrivateIp(rawIp: string): boolean {
    const ip = rawIp.toLowerCase().replace(/^::ffff:/, '');
    if (ip === '::' || ip === '::1' || ip.startsWith('fc') || ip.startsWith('fd') || ip.startsWith('fe80') || ip.startsWith('ff')) return true;
    if (isIP(ip) === 4) {
      const [a, b] = ip.split('.').map(Number);
      if (a === 0 || a === 10 || a === 127 || a >= 224) return true;
      if (a === 100 && b >= 64 && b <= 127) return true;
      if (a === 169 && b === 254) return true;
      if (a === 172 && b >= 16 && b <= 31) return true;
      if (a === 192 && b === 168) return true;
    }
    return false;
  }
}
