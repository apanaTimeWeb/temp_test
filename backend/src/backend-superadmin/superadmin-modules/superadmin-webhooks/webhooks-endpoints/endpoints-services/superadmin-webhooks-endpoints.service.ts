// FLOW: Controller -> Service -> Repository
import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';

export const WebhookEndpointCreateSchema = z
  .object({
    libraryId: z.string().trim().min(1),
    url: z.string().url(),
    events: z.array(z.string().trim().min(1)).min(1),
    enabled: z.boolean().default(true),
  })
  .strict();

export interface WebhookEndpointRecord {
  readonly id: string;
  readonly libraryId: string;
  readonly url: string;
  readonly events: readonly string[];
  readonly enabled: boolean;
  readonly createdAt: string;
}

/**
 * superadmin-webhooks-endpoints.service implementation.
 */
@Injectable()
export class SuperadminWebhooksEndpointsService {
  private readonly endpoints = new Map<string, WebhookEndpointRecord>();

  list(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes('superadmin.webhooks.endpoints.view')) {
      throw new ForbiddenException('WEBHOOKS.ENDPOINTS.FORBIDDEN');
    }
    return { total: this.endpoints.size, items: Array.from(this.endpoints.values()) };
  }

  register(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes('superadmin.webhooks.endpoints.manage')) {
      throw new ForbiddenException('WEBHOOKS.ENDPOINTS.FORBIDDEN');
    }
    const parsed = WebhookEndpointCreateSchema.safeParse(rawInput);
    if (!parsed.success) throw new BadRequestException(parsed.error.message);
    const record: WebhookEndpointRecord = {
      id: randomUUID(),
      ...parsed.data,
      createdAt: new Date().toISOString(),
    };
    this.endpoints.set(record.id, record);
    return record;
  }
}
