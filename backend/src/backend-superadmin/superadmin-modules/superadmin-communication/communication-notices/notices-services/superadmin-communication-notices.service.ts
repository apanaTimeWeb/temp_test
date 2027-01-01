// RESPONSIBILITY: Application service for communication-notices: enforces RBAC, validates metadata/priority/category/IST dates, and orchestrates SuperadminCommunicationNoticesOverviewRepository.
// FLOW: Controllers -> SuperadminCommunicationNoticesService -> SuperadminCommunicationNoticesOverviewRepository

import { randomUUID } from 'node:crypto';

import { Injectable, Optional } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import {
  formatNoticeValidationIssues,
  NOTICE_DEFAULT_CATEGORY,
  normalizeNoticePriority,
  resolveNoticeStatus,
  SuperadminCommunicationNoticeCreateSchema,
  SuperadminCommunicationNoticeUpdateSchema,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-domain/superadmin-communication-notices-record.schema.js';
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
export {
  SuperadminCommunicationNoticeCreateSchema,
  SuperadminCommunicationNoticeUpdateSchema,
};

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface SuperadminCommunicationNoticesActor {
  actorId: string;
  roleId: string;
  permissions: readonly string[];
}

/** Application service for publishing, updating, listing, broadcasting, and soft-deleting communication notices. */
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

  private normalizeNotice(record: CommunicationNoticeRecord): CommunicationNoticeRecord {
    return {
      ...record,
      priority: normalizeNoticePriority(record.priority),
      category: record.category?.trim() || NOTICE_DEFAULT_CATEGORY,
      status: resolveNoticeStatus(record.validTill),
    };
  }

  /** Lists communication notices in JSON or compact RAG markdown format. */
  async list(
    actor: SuperadminCommunicationNoticesActor,
    format?: 'json' | 'rag',
  ): Promise<
    | { total: number; items: CommunicationNoticeRecord[] }
    | { format: 'rag'; module: 'superadmin-communication-notices'; document: string }
  > {
    this.assertAuth(actor, 'superadmin.communication.notices.view');
    const items = (await this.assertRepository().findAllAsync()).map((n) => this.normalizeNotice(n));
    if (format === 'rag') {
      const lines = [
        '# Superadmin Communication Notices',
        ...items.map(
          (n, i) => {
            const safeAuthor = n.postedByName && !n.postedByName.includes('@') ? n.postedByName : 'SuperAdmin';
            return `- [notice-${i + 1}] [${n.priority}] ${n.title} (${n.category}, Valid till ${n.validTill}) | ${n.status} | Roles: ${n.targetRoles.join(',')} | Channels: ${n.deliveryChannels.join(',')} | By: ${safeAuthor}`;
          },
        ),
      ];
      return { format: 'rag' as const, module: 'superadmin-communication-notices' as const, document: lines.join('\n') };
    }
    return { total: items.length, items };
  }

  /** Lists registered libraries selectable as in-app notice recipients. */
  async listTargetLibraries(
    actor: SuperadminCommunicationNoticesActor,
  ): Promise<{ total: number; items: CommunicationNoticeTargetLibrary[] }> {
    this.assertAuth(actor, 'superadmin.communication.notices.view');
    const items = await this.assertRepository().listTargetLibrariesAsync();
    return { total: items.length, items };
  }

  /** Publishes a new communication notice with PostgreSQL + sync + bell + audit/outbox persistence. */
  async publish(actor: SuperadminCommunicationNoticesActor, rawInput: unknown): Promise<CommunicationNoticeRecord> {
    this.assertAuth(actor, 'superadmin.communication.notices.create');
    const parsed = SuperadminCommunicationNoticeCreateSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminCommunicationNoticesValidationException(formatNoticeValidationIssues(parsed.error.issues));
    }
    const dedupedLibraryIds =
      parsed.data.audienceScope === 'SPECIFIC_LIBRARIES'
        ? Array.from(new Set(parsed.data.targetLibraryIds))
        : [];
    const notice: CommunicationNoticeRecord = {
      id: randomUUID(),
      ...parsed.data,
      priority: normalizeNoticePriority(parsed.data.priority),
      category: parsed.data.category.trim() || NOTICE_DEFAULT_CATEGORY,
      targetLibraryIds: dedupedLibraryIds,
      targetRoles: Array.from(new Set(parsed.data.targetRoles)),
      deliveryChannels: Array.from(new Set(parsed.data.deliveryChannels)),
      targetLibrariesCount:
        parsed.data.audienceScope === 'SPECIFIC_LIBRARIES'
          ? dedupedLibraryIds.length
          : Math.max(1, parsed.data.targetLibrariesCount),
      postedBy: actor.actorId,
      status: resolveNoticeStatus(parsed.data.validTill),
      createdAt: new Date().toISOString(),
    };
    const saved = await this.assertRepository().saveAsync(
      notice,
      {
        actorId: actor.actorId,
        actorRole: actor.roleId,
        operation: 'COMMUNICATION.NOTICE.CREATED',
        oldValue: null,
        newValue: notice as unknown as Record<string, unknown>,
      },
      { markUnreadBell: true },
    );
    return this.normalizeNotice(saved);
  }

  /** Updates an existing communication notice by UUID. */
  async update(
    actor: SuperadminCommunicationNoticesActor,
    id: string,
    rawInput: unknown,
  ): Promise<CommunicationNoticeRecord> {
    this.assertAuth(actor, 'superadmin.communication.notices.update');
    this.assertValidNoticeId(id);
    const parsed = SuperadminCommunicationNoticeUpdateSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminCommunicationNoticesValidationException(formatNoticeValidationIssues(parsed.error.issues));
    }
    if (Object.keys(parsed.data).length === 0) {
      throw new SuperadminCommunicationNoticesValidationException('At least one updatable field is required');
    }
    const repo = this.assertRepository();
    const existing = await repo.findByIdAsync(id);
    if (!existing) throw new SuperadminCommunicationNoticesNotFoundException(id);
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
      priority: normalizeNoticePriority(parsed.data.priority ?? existing.priority),
      category: (parsed.data.category ?? existing.category ?? NOTICE_DEFAULT_CATEGORY).trim() || NOTICE_DEFAULT_CATEGORY,
      audienceScope: nextScope,
      targetLibraryIds: nextLibraryIds,
      targetRoles: Array.from(new Set(parsed.data.targetRoles ?? existing.targetRoles)),
      deliveryChannels: Array.from(new Set(parsed.data.deliveryChannels ?? existing.deliveryChannels)),
      targetLibrariesCount:
        nextScope === 'SPECIFIC_LIBRARIES'
          ? nextLibraryIds.length
          : Math.max(1, parsed.data.targetLibrariesCount ?? existing.targetLibrariesCount),
      status: resolveNoticeStatus(nextValidTill),
    };
    const saved = await repo.saveAsync(
      updated,
      {
        actorId: actor.actorId,
        actorRole: actor.roleId,
        operation: 'COMMUNICATION.NOTICE.UPDATED',
        oldValue: existing,
        newValue: updated as unknown as Record<string, unknown>,
      },
      { markUnreadBell: false },
    );
    return this.normalizeNotice(saved);
  }

  /** Soft-deletes a communication notice by UUID. */
  async remove(actor: SuperadminCommunicationNoticesActor, id: string): Promise<{ id: string; deleted: true }> {
    this.assertAuth(actor, 'superadmin.communication.notices.delete');
    this.assertValidNoticeId(id);
    const repo = this.assertRepository();
    const existing = await repo.findByIdAsync(id);
    if (!existing) throw new SuperadminCommunicationNoticesNotFoundException(id);
    const deleted = await repo.softDeleteAsync(id, {
      actorId: actor.actorId,
      actorRole: actor.roleId,
      operation: 'COMMUNICATION.NOTICE.DELETED',
      oldValue: existing,
      newValue: { id, deleted: true },
    });
    if (!deleted) throw new SuperadminCommunicationNoticesNotFoundException(id);
    return { id, deleted: true };
  }

  /** Refreshes in-app notice/bell delivery (marking unread) and records lastBroadcastAt honestly. */
  async broadcast(actor: SuperadminCommunicationNoticesActor, id: string): Promise<CommunicationNoticeRecord> {
    this.assertAuth(actor, 'superadmin.communication.notices.update');
    this.assertValidNoticeId(id);
    const repo = this.assertRepository();
    const existing = await repo.findByIdAsync(id);
    if (!existing) throw new SuperadminCommunicationNoticesNotFoundException(id);
    const updated: CommunicationNoticeRecord = {
      ...existing,
      status: resolveNoticeStatus(existing.validTill),
      lastBroadcastAt: new Date().toISOString(),
    };
    const saved = await repo.saveAsync(
      updated,
      {
        actorId: actor.actorId,
        actorRole: actor.roleId,
        operation: 'COMMUNICATION.NOTICE.BROADCAST',
        oldValue: existing,
        newValue: updated as unknown as Record<string, unknown>,
      },
      { markUnreadBell: true },
    );
    return this.normalizeNotice(saved);
  }
}
