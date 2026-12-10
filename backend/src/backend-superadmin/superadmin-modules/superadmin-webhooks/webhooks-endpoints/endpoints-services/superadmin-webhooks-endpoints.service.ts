// RESPONSIBILITY: Application service for webhooks-endpoints (webhooks endpoints): orchestrates SuperadminWebhooksEndpointsReadRepository; owns no SQL (Rule 7).
// FLOW: SuperadminWebhooksEndpointsCommandController | SuperadminWebhooksEndpointsQueryController -> SuperadminWebhooksEndpointsService -> SuperadminWebhooksEndpointsReadRepository

import { randomUUID } from 'node:crypto';

import { BadRequestException, Injectable, NotFoundException, Optional } from '@nestjs/common';

import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import { SuperadminWebhooksEndpointsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-webhooks/webhooks-endpoints/endpoints-repositories/superadmin-webhooks-endpoints-read.repository.js';

export const WebhookEndpointCreateSchema = z
  .object({
    libraryId: z.string().trim().min(1),
    url: z.string().url(),
    events: z.array(z.string().trim().min(1)).min(1),
    enabled: z.boolean().default(true),
  })
  .strict();

import type { WebhookEndpointRecord } from '@/backend-superadmin/superadmin-modules/superadmin-webhooks/webhooks-endpoints/endpoints-types/superadmin-webhooks-endpoints-record.types.js';
export type { WebhookEndpointRecord };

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
   * @description Executes list operation.
   * @returns Promise resolving to the operation result.
   */
  async list(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    assertSuperadminActor(actor, 'superadmin.webhooks.endpoints.view', 'WEBHOOKS.ENDPOINTS.FORBIDDEN');
    const items = await this.repo.findAllAsync();
    return { total: items.length, items };
  }

  /**
   * @description Executes register operation.
   * @returns Promise resolving to the operation result.
   */
  async register(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    assertSuperadminActor(actor, 'superadmin.webhooks.endpoints.manage', 'WEBHOOKS.ENDPOINTS.FORBIDDEN');
    const parsed = WebhookEndpointCreateSchema.safeParse(rawInput);
    if (!parsed.success) throw new BadRequestException(parsed.error.message);
    const record: WebhookEndpointRecord = {
      id: randomUUID(),
      ...parsed.data,
      createdAt: new Date().toISOString(),
    };
    return this.repo.saveAsync(record);
  }

  async remove(actor: { actorId: string; roleId: string; permissions: readonly string[] }, webhookId: string) {
    assertSuperadminActor(actor, 'superadmin.webhooks.endpoints.manage', 'WEBHOOKS.ENDPOINTS.FORBIDDEN');
    const deleted = await this.repo.softDeleteAsync(webhookId);
    if (!deleted) throw new NotFoundException(`WEBHOOKS.ENDPOINTS.NOT_FOUND:${webhookId}`);
    return { id: webhookId, deleted: true };
  }

  /**
   * @description Executes pingWebhook operation.
   * @returns Operation result.
   */
  pingWebhook(actor: { actorId: string; roleId: string; permissions: readonly string[] }, webhookId: string) {
    assertSuperadminActor(actor, 'superadmin.webhooks.endpoints.manage', 'WEBHOOKS.ENDPOINTS.FORBIDDEN');
    const cleanId = webhookId.trim();
    if (!cleanId) throw new BadRequestException('WEBHOOKS.WEBHOOK_ID.REQUIRED');
    return { webhookId: cleanId, pingedAt: new Date().toISOString(), actorId: actor.actorId };
  }
}
