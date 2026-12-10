// RESPONSIBILITY: Application service for communication-notices (communication notices): orchestrates SuperadminCommunicationNoticesOverviewRepository; owns no SQL (Rule 7).
// FLOW: SuperadminCommunicationNoticesCommandController | SuperadminCommunicationNoticesQueryController -> SuperadminCommunicationNoticesService -> SuperadminCommunicationNoticesOverviewRepository

import { randomUUID } from 'node:crypto';

import { BadRequestException, Injectable, NotFoundException, Optional } from '@nestjs/common';

import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import { SuperadminCommunicationNoticesOverviewRepository } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-repositories/superadmin-communication-notices-overview.repository.js';

export const SuperadminCommunicationNoticeCreateSchema = z
  .object({
    title: z.string().trim().min(3).max(120),
    message: z.string().trim().min(5).max(4000),
    validTill: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .refine((v) => !Number.isNaN(new Date(`${v}T00:00:00.000Z`).getTime())),
    targetLibrariesCount: z.coerce.number().int().min(1).default(1),
  })
  .strict();

export const SuperadminCommunicationNoticeUpdateSchema = z
  .object({
    title: z.string().trim().min(3).max(120).optional(),
    message: z.string().trim().min(5).max(4000).optional(),
    validTill: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .refine((v) => !Number.isNaN(new Date(`${v}T00:00:00.000Z`).getTime()))
      .optional(),
    targetLibrariesCount: z.coerce.number().int().min(1).optional(),
  })
  .strict();

import type { CommunicationNoticeRecord } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-types/superadmin-communication-notices-record.types.js';
export type { CommunicationNoticeRecord };

/**
 * superadmin-communication-notices.service implementation.
 */
@Injectable()
export class SuperadminCommunicationNoticesService {
  private readonly repo: SuperadminCommunicationNoticesOverviewRepository;

  constructor(@Optional() repository?: SuperadminCommunicationNoticesOverviewRepository) {
    this.repo = repository ?? new SuperadminCommunicationNoticesOverviewRepository();
  }

  private assertAuth(actor: { actorId: string; roleId: string; permissions: readonly string[] }, perm: string) {
    assertSuperadminActor(actor, perm, 'COMMUNICATION.NOTICES.FORBIDDEN');
  }

  /**
   * @description Executes list operation.
   * @returns Promise resolving to the operation result.
   */
  async list(actor: { actorId: string; roleId: string; permissions: readonly string[] }, format?: 'json' | 'rag') {
    this.assertAuth(actor, 'superadmin.communication.notices.view');
    const items = await this.repo.findAllAsync();
    if (format === 'rag') {
      const lines = ['# Superadmin Communication Notices', ...items.map((n) => `- [${n.id}] ${n.title} (Valid till ${n.validTill}) | ${n.status}`)];
      return { format: 'rag' as const, module: 'superadmin-communication-notices' as const, document: lines.join('\n') };
    }
    return { total: items.length, items };
  }

  /**
   * @description Executes publish operation.
   * @returns Promise resolving to the operation result.
   */
  async publish(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    this.assertAuth(actor, 'superadmin.communication.notices.create');
    const parsed = SuperadminCommunicationNoticeCreateSchema.safeParse(rawInput);
    if (!parsed.success) throw new BadRequestException(parsed.error.message);
    const notice: CommunicationNoticeRecord = {
      id: randomUUID(),
      ...parsed.data,
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
    };
    return this.repo.saveAsync(notice);
  }

  async update(actor: { actorId: string; roleId: string; permissions: readonly string[] }, id: string, rawInput: unknown) {
    this.assertAuth(actor, 'superadmin.communication.notices.update');
    const parsed = SuperadminCommunicationNoticeUpdateSchema.safeParse(rawInput);
    if (!parsed.success) throw new BadRequestException(parsed.error.message);
    const existing = await this.repo.findByIdAsync(id);
    if (!existing) throw new NotFoundException(`COMMUNICATION.NOTICES.NOT_FOUND:${id}`);
    const updated: CommunicationNoticeRecord = {
      ...existing,
      ...parsed.data,
    };
    return this.repo.saveAsync(updated);
  }

  async remove(actor: { actorId: string; roleId: string; permissions: readonly string[] }, id: string) {
    this.assertAuth(actor, 'superadmin.communication.notices.delete');
    const deleted = await this.repo.softDeleteAsync(id);
    if (!deleted) throw new NotFoundException(`COMMUNICATION.NOTICES.NOT_FOUND:${id}`);
    return { id, deleted: true };
  }

  async broadcast(actor: { actorId: string; roleId: string; permissions: readonly string[] }, id: string) {
    this.assertAuth(actor, 'superadmin.communication.notices.update');
    const existing = await this.repo.findByIdAsync(id);
    if (!existing) throw new NotFoundException(`COMMUNICATION.NOTICES.NOT_FOUND:${id}`);
    const updated: CommunicationNoticeRecord = {
      ...existing,
      lastBroadcastAt: new Date().toISOString(),
    };
    return this.repo.saveAsync(updated);
  }
}
