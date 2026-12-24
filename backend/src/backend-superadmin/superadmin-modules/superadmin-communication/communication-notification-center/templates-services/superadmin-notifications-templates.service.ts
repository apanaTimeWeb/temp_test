// RESPONSIBILITY: Application service for notifications-templates (notifications templates): orchestrates SuperadminNotificationsTemplatesRepository; owns no SQL (Rule 7).
// FLOW: SuperadminNotificationsTemplatesCommandController | SuperadminNotificationsTemplatesQueryController -> SuperadminNotificationsTemplatesService -> SuperadminNotificationsTemplatesRepository

import { Injectable } from '@nestjs/common';

import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import {
  SuperadminNotificationsTemplatesConflictException,
  SuperadminNotificationsTemplatesInternalException,
  SuperadminNotificationsTemplatesValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/templates-exceptions/superadmin-notifications-templates-exceptions.js';
import {
  SuperadminNotificationsTemplatesRepository,
  type NotificationTemplateEntityRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/templates-repositories/superadmin-notifications-templates.repository.js';

const ChannelVariantSchema = z.object({
  channel: z.enum(['EMAIL', 'SMS', 'WHATSAPP']).optional(),
  enabled: z.boolean().default(true),
  subject: z.string().trim().max(300).optional(),
  body: z.string().trim().min(1).max(20000),
  dltTemplateId: z.string().trim().max(128).optional(),
  metaTemplateName: z.string().trim().max(128).optional(),
  metaTemplateStatus: z.enum(['APPROVED', 'PENDING', 'REJECTED']).optional(),
});

export const SuperadminNotificationTemplateUpdateSchema = z
  .object({
    id: z.string().trim().min(1).max(128),
    category: z.string().trim().min(1).max(128).optional(),
    name: z.string().trim().min(3).max(160).optional(),
    description: z.string().trim().min(5).max(1000).optional(),
    defaultPriority: z.enum(['LOW', 'NORMAL', 'HIGH', 'URGENT']).optional(),
    supportedChannels: z.array(z.enum(['EMAIL', 'SMS', 'WHATSAPP'])).min(1).optional(),
    variables: z.array(z.string().trim().min(1).max(64)).max(100).optional(),
    active: z.boolean().optional(),
    channelTemplates: z
      .object({
        email: ChannelVariantSchema.optional(),
        sms: ChannelVariantSchema.optional(),
        whatsapp: ChannelVariantSchema.optional(),
      })
      .optional(),
  })
  .strict();

export type NotificationTemplateRecord = NotificationTemplateEntityRecord;

/**
 * superadmin-notifications-templates.service implementation.
 */
@Injectable()
export class SuperadminNotificationsTemplatesService {
  constructor(private readonly repo: SuperadminNotificationsTemplatesRepository) {}

  private assertRepository(): SuperadminNotificationsTemplatesRepository {
    if (!this.repo) {
      throw new SuperadminNotificationsTemplatesInternalException(
        'NOTIFICATIONS.TEMPLATES.REPOSITORY_UNAVAILABLE',
        'Notification templates repository is not registered.',
      );
    }
    return this.repo;
  }

  async list(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    assertSuperadminActor(actor, 'superadmin.notifications.templates.view', 'NOTIFICATIONS.TEMPLATES.FORBIDDEN');
    const items = await this.assertRepository().findAllAsync();
    return { total: items.length, items };
  }

  async upsert(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    assertSuperadminActor(actor, 'superadmin.notifications.templates.update', 'NOTIFICATIONS.TEMPLATES.FORBIDDEN');
    const parsed = SuperadminNotificationTemplateUpdateSchema.safeParse(rawInput);
    if (!parsed.success) {
      const msg = parsed.error.issues.map((i) => `${i.path.join('.') || 'body'}: ${i.message}`).join('; ') || 'Invalid notification template payload.';
      throw new SuperadminNotificationsTemplatesValidationException(
        'NOTIFICATIONS.TEMPLATES.INVALID_REQUEST',
        msg,
      );
    }
    const repo = this.assertRepository();
    const existing = typeof repo.findByIdAsync === 'function' ? await repo.findByIdAsync(parsed.data.id) : undefined;
    if (!existing && (!parsed.data.name || !parsed.data.description || !parsed.data.defaultPriority)) {
      throw new SuperadminNotificationsTemplatesValidationException(
        'NOTIFICATIONS.TEMPLATES.INVALID_REQUEST',
        'name, description, and defaultPriority are required when creating a template.',
      );
    }
    const nowIso = new Date().toISOString();
    const fallbackDesc = parsed.data.description ?? existing?.description ?? '';
    const record: NotificationTemplateRecord = {
      id: parsed.data.id,
      category: parsed.data.category ?? existing?.category,
      name: parsed.data.name ?? existing!.name,
      description: fallbackDesc,
      defaultPriority: parsed.data.defaultPriority ?? existing!.defaultPriority,
      supportedChannels: parsed.data.supportedChannels ?? existing?.supportedChannels ?? ['EMAIL', 'SMS', 'WHATSAPP'],
      variables: parsed.data.variables ?? existing?.variables ?? [],
      channelTemplates: {
        email: {
          channel: 'EMAIL',
          enabled: parsed.data.channelTemplates?.email?.enabled ?? existing?.channelTemplates?.email.enabled ?? true,
          subject: parsed.data.channelTemplates?.email?.subject ?? existing?.channelTemplates?.email.subject,
          body: parsed.data.channelTemplates?.email?.body ?? existing?.channelTemplates?.email.body ?? fallbackDesc,
        },
        sms: {
          channel: 'SMS',
          enabled: parsed.data.channelTemplates?.sms?.enabled ?? existing?.channelTemplates?.sms.enabled ?? true,
          body: parsed.data.channelTemplates?.sms?.body ?? existing?.channelTemplates?.sms.body ?? fallbackDesc,
          dltTemplateId:
            parsed.data.channelTemplates?.sms?.dltTemplateId ?? existing?.channelTemplates?.sms.dltTemplateId,
        },
        whatsapp: {
          channel: 'WHATSAPP',
          enabled:
            parsed.data.channelTemplates?.whatsapp?.enabled ?? existing?.channelTemplates?.whatsapp.enabled ?? true,
          body: parsed.data.channelTemplates?.whatsapp?.body ?? existing?.channelTemplates?.whatsapp.body ?? fallbackDesc,
          metaTemplateName:
            parsed.data.channelTemplates?.whatsapp?.metaTemplateName ??
            existing?.channelTemplates?.whatsapp.metaTemplateName,
          metaTemplateStatus:
            parsed.data.channelTemplates?.whatsapp?.metaTemplateStatus ??
            existing?.channelTemplates?.whatsapp.metaTemplateStatus,
        },
      },
      lastModified: nowIso,
      modifiedBy: actor.actorId,
      active: parsed.data.active ?? existing?.active ?? true,
      updatedAt: nowIso,
    };
    return repo.saveAsync(record, {
      actorId: actor.actorId,
      actorRole: actor.roleId,
      oldValue: existing ?? null,
    });
  }

  async upsertById(
    actor: { actorId: string; roleId: string; permissions: readonly string[] },
    pathId: string,
    rawInput: unknown,
  ) {
    assertSuperadminActor(actor, 'superadmin.notifications.templates.update', 'NOTIFICATIONS.TEMPLATES.FORBIDDEN');
    const cleanId = pathId.trim();
    if (!cleanId) {
      throw new SuperadminNotificationsTemplatesValidationException(
        'NOTIFICATIONS.TEMPLATES.INVALID_ID',
        'Template id must be non-empty.',
      );
    }
    const bodyObj = rawInput && typeof rawInput === 'object' ? (rawInput as Record<string, unknown>) : {};
    if (typeof bodyObj.id === 'string' && bodyObj.id.trim() !== cleanId) {
      throw new SuperadminNotificationsTemplatesConflictException(
        'NOTIFICATIONS.TEMPLATES.ID_MISMATCH',
        `Path id ${cleanId} does not match body id ${bodyObj.id}.`,
      );
    }
    return this.upsert(actor, { ...bodyObj, id: cleanId });
  }
}
