// RESPONSIBILITY: Application service for communication-notices: enforces RBAC, validates notice metadata & calendar dates, and orchestrates SuperadminCommunicationNoticesOverviewRepository.
// FLOW: Controllers -> SuperadminCommunicationNoticesService -> SuperadminCommunicationNoticesOverviewRepository

import { randomUUID } from 'node:crypto';

import { Injectable, Optional } from '@nestjs/common';
import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import { validateNoticeDate } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-domain/superadmin-communication-notices-metadata.domain.js';
import {
  SuperadminCommunicationNoticesInternalException,
  SuperadminCommunicationNoticesNotFoundException,
  SuperadminCommunicationNoticesValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-exceptions/superadmin-communication-notices-exceptions.js';
import { SuperadminCommunicationNoticesOverviewRepository } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-repositories/superadmin-communication-notices-overview.repository.js';
import type {
  CommunicationNoticeRecord,
  CommunicationNoticeTargetLibrary,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-types/superadmin-communication-notices-record.types.js';

export type { CommunicationNoticeRecord };

function isStrictIsoCalendarDate(value: string): boolean {
  try {
    validateNoticeDate(value);
    return true;
  } catch {
    return false;
  }
}

const NoticeAudienceScopeSchema = z.enum(['ALL_LIBRARIES', 'SPECIFIC_LIBRARIES']);
const NoticeTargetRoleSchema = z.enum(['ADMIN', 'MANAGER']);
const NoticeDeliveryChannelSchema = z.enum(['IN_APP', 'WHATSAPP']);

export const SuperadminCommunicationNoticeCreateSchema = z
  .object({
    title: z.string().trim().min(3).max(120),
    message: z.string().trim().min(5).max(4000),
    validTill: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .refine(isStrictIsoCalendarDate, { message: 'validTill must be a valid calendar YYYY-MM-DD date' }),
    targetLibrariesCount: z.coerce.number().int().min(1).default(1),
    audienceScope: NoticeAudienceScopeSchema.default('ALL_LIBRARIES'),
    targetLibraryIds: z.array(z.string().uuid()).max(200).default([]),
    targetRoles: z.array(NoticeTargetRoleSchema).min(1).default(['ADMIN', 'MANAGER']),
    deliveryChannels: z.array(NoticeDeliveryChannelSchema).min(1).default(['IN_APP']),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.audienceScope === 'SPECIFIC_LIBRARIES' && data.targetLibraryIds.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['targetLibraryIds'],
        message: 'Select at least one target library when audienceScope is SPECIFIC_LIBRARIES',
      });
    }
  });

export const SuperadminCommunicationNoticeUpdateSchema = z
  .object({
    title: z.string().trim().min(3).max(120).optional(),
    message: z.string().trim().min(5).max(4000).optional(),
    validTill: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .refine(isStrictIsoCalendarDate, { message: 'validTill must be a valid calendar YYYY-MM-DD date' })
      .optional(),
    targetLibrariesCount: z.coerce.number().int().min(1).optional(),
    audienceScope: NoticeAudienceScopeSchema.optional(),
    targetLibraryIds: z.array(z.string().uuid()).max(200).optional(),
    targetRoles: z.array(NoticeTargetRoleSchema).min(1).optional(),
    deliveryChannels: z.array(NoticeDeliveryChannelSchema).min(1).optional(),
  })
  .strict();

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function formatValidationIssues(issues: readonly { path: PropertyKey[]; message: string }[]): string {
  const fields = issues.map((i) => i.path.join('.') || 'payload');
  return `Invalid communication notice fields: ${Array.from(new Set(fields)).join(', ')}`;
}

export interface SuperadminCommunicationNoticesActor {
  actorId: string;
  roleId: string;
  permissions: readonly string[];
}

/**
 * Application service for publishing, updating, listing, broadcasting, and soft-deleting communication notices.
 */
@Injectable()
export class SuperadminCommunicationNoticesService {
  constructor(@Optional() private readonly repo?: SuperadminCommunicationNoticesOverviewRepository) {}

  private assertAuth(actor: SuperadminCommunicationNoticesActor, perm: string): void {
    assertSuperadminActor(actor, perm, 'COMMUNICATION.NOTICES.FORBIDDEN');
  }

  private assertRepository(): SuperadminCommunicationNoticesOverviewRepository {
    if (!this.repo) {
      throw new SuperadminCommunicationNoticesInternalException('Communication notices repository is not available');
    }
    return this.repo;
  }

  private assertValidNoticeId(id: string): void {
    if (!id || !UUID_REGEX.test(id.trim())) {
      throw new SuperadminCommunicationNoticesValidationException('id must be a valid UUID');
    }
  }

  private resolveStatus(validTill: string): 'ACTIVE' | 'EXPIRED' {
    const todayUtc = new Date().toISOString().slice(0, 10);
    return validTill >= todayUtc ? 'ACTIVE' : 'EXPIRED';
  }

  private normalizeNotice(record: CommunicationNoticeRecord): CommunicationNoticeRecord {
    return {
      ...record,
      status: this.resolveStatus(record.validTill),
    };
  }

  /**
   * Lists communication notices in JSON or compact RAG markdown format.
   */
  async list(
    actor: SuperadminCommunicationNoticesActor,
    format?: 'json' | 'rag',
  ): Promise<
    | { total: number; items: CommunicationNoticeRecord[] }
    | { format: 'rag'; module: 'superadmin-communication-notices'; document: string }
  > {
    this.assertAuth(actor, 'superadmin.communication.notices.view');
    const rawItems = await this.assertRepository().findAllAsync();
    const items = rawItems.map((n) => this.normalizeNotice(n));
    if (format === 'rag') {
      const lines = [
        '# Superadmin Communication Notices',
        ...items.map((n) => `- [${n.id}] ${n.title} (Valid till ${n.validTill}) | ${n.status}`),
      ];
      return {
        format: 'rag' as const,
        module: 'superadmin-communication-notices' as const,
        document: lines.join('\n'),
      };
    }
    return { total: items.length, items };
  }

  /**
   * Lists registered libraries selectable as in-app notice recipients.
   */
  async listTargetLibraries(
    actor: SuperadminCommunicationNoticesActor,
  ): Promise<{ total: number; items: CommunicationNoticeTargetLibrary[] }> {
    this.assertAuth(actor, 'superadmin.communication.notices.view');
    const items = await this.assertRepository().listTargetLibrariesAsync();
    return { total: items.length, items };
  }

  /**
   * Publishes a new communication notice with PostgreSQL + audit/outbox persistence.
   */
  async publish(actor: SuperadminCommunicationNoticesActor, rawInput: unknown): Promise<CommunicationNoticeRecord> {
    this.assertAuth(actor, 'superadmin.communication.notices.create');
    const parsed = SuperadminCommunicationNoticeCreateSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminCommunicationNoticesValidationException(formatValidationIssues(parsed.error.issues));
    }
    const dedupedLibraryIds =
      parsed.data.audienceScope === 'SPECIFIC_LIBRARIES'
        ? Array.from(new Set(parsed.data.targetLibraryIds))
        : [];
    const dedupedRoles = Array.from(new Set(parsed.data.targetRoles));
    const dedupedChannels = Array.from(new Set(parsed.data.deliveryChannels));
    const resolvedTargetCount =
      parsed.data.audienceScope === 'SPECIFIC_LIBRARIES'
        ? dedupedLibraryIds.length
        : Math.max(1, parsed.data.targetLibrariesCount);
    const notice: CommunicationNoticeRecord = {
      id: randomUUID(),
      ...parsed.data,
      targetLibraryIds: dedupedLibraryIds,
      targetRoles: dedupedRoles,
      deliveryChannels: dedupedChannels,
      targetLibrariesCount: resolvedTargetCount,
      postedBy: actor.actorId,
      status: this.resolveStatus(parsed.data.validTill),
      createdAt: new Date().toISOString(),
    };
    const saved = await this.assertRepository().saveAsync(notice, {
      actorId: actor.actorId,
      actorRole: actor.roleId,
      operation: 'COMMUNICATION.NOTICE.CREATED',
      oldValue: null,
      newValue: notice as unknown as Record<string, unknown>,
    });
    return this.normalizeNotice(saved);
  }

  /**
   * Updates an existing communication notice by UUID.
   */
  async update(
    actor: SuperadminCommunicationNoticesActor,
    id: string,
    rawInput: unknown,
  ): Promise<CommunicationNoticeRecord> {
    this.assertAuth(actor, 'superadmin.communication.notices.update');
    this.assertValidNoticeId(id);
    const parsed = SuperadminCommunicationNoticeUpdateSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminCommunicationNoticesValidationException(formatValidationIssues(parsed.error.issues));
    }
    if (Object.keys(parsed.data).length === 0) {
      throw new SuperadminCommunicationNoticesValidationException('At least one updatable field is required');
    }
    const repo = this.assertRepository();
    const existing = await repo.findByIdAsync(id);
    if (!existing) {
      throw new SuperadminCommunicationNoticesNotFoundException(id);
    }
    const nextValidTill = parsed.data.validTill ?? existing.validTill;
    const nextScope = parsed.data.audienceScope ?? existing.audienceScope;
    const nextLibraryIds =
      nextScope === 'SPECIFIC_LIBRARIES'
        ? Array.from(new Set(parsed.data.targetLibraryIds ?? existing.targetLibraryIds))
        : [];
    if (nextScope === 'SPECIFIC_LIBRARIES' && nextLibraryIds.length === 0) {
      throw new SuperadminCommunicationNoticesValidationException(
        'Select at least one target library when audienceScope is SPECIFIC_LIBRARIES',
      );
    }
    const updated: CommunicationNoticeRecord = {
      ...existing,
      ...parsed.data,
      audienceScope: nextScope,
      targetLibraryIds: nextLibraryIds,
      targetRoles: Array.from(new Set(parsed.data.targetRoles ?? existing.targetRoles)),
      deliveryChannels: Array.from(new Set(parsed.data.deliveryChannels ?? existing.deliveryChannels)),
      targetLibrariesCount:
        nextScope === 'SPECIFIC_LIBRARIES'
          ? nextLibraryIds.length
          : Math.max(1, parsed.data.targetLibrariesCount ?? existing.targetLibrariesCount),
      status: this.resolveStatus(nextValidTill),
    };
    const saved = await repo.saveAsync(updated, {
      actorId: actor.actorId,
      actorRole: actor.roleId,
      operation: 'COMMUNICATION.NOTICE.UPDATED',
      oldValue: existing,
      newValue: updated as unknown as Record<string, unknown>,
    });
    return this.normalizeNotice(saved);
  }

  /**
   * Soft-deletes a communication notice by UUID.
   */
  async remove(actor: SuperadminCommunicationNoticesActor, id: string): Promise<{ id: string; deleted: true }> {
    this.assertAuth(actor, 'superadmin.communication.notices.delete');
    this.assertValidNoticeId(id);
    const repo = this.assertRepository();
    const existing = await repo.findByIdAsync(id);
    if (!existing) {
      throw new SuperadminCommunicationNoticesNotFoundException(id);
    }
    const deleted = await repo.softDeleteAsync(id, {
      actorId: actor.actorId,
      actorRole: actor.roleId,
      operation: 'COMMUNICATION.NOTICE.DELETED',
      oldValue: existing,
      newValue: { id, deleted: true },
    });
    if (!deleted) {
      throw new SuperadminCommunicationNoticesNotFoundException(id);
    }
    return { id, deleted: true };
  }

  /**
   * Records a broadcast timestamp on an existing notice.
   */
  async broadcast(actor: SuperadminCommunicationNoticesActor, id: string): Promise<CommunicationNoticeRecord> {
    this.assertAuth(actor, 'superadmin.communication.notices.update');
    this.assertValidNoticeId(id);
    const repo = this.assertRepository();
    const existing = await repo.findByIdAsync(id);
    if (!existing) {
      throw new SuperadminCommunicationNoticesNotFoundException(id);
    }
    const updated: CommunicationNoticeRecord = {
      ...existing,
      status: this.resolveStatus(existing.validTill),
      lastBroadcastAt: new Date().toISOString(),
    };
    const saved = await repo.saveAsync(updated, {
      actorId: actor.actorId,
      actorRole: actor.roleId,
      operation: 'COMMUNICATION.NOTICE.BROADCAST',
      oldValue: existing,
      newValue: updated as unknown as Record<string, unknown>,
    });
    return this.normalizeNotice(saved);
  }
}
