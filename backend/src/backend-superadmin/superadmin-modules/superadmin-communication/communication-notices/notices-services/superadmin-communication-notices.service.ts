// FLOW: Controller -> Service -> Repository
import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';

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

export interface CommunicationNoticeRecord {
  readonly id: string;
  readonly title: string;
  readonly message: string;
  readonly validTill: string;
  readonly targetLibrariesCount: number;
  readonly status: 'ACTIVE' | 'EXPIRED';
  readonly createdAt: string;
}

/**
 * superadmin-communication-notices.service implementation.
 */
@Injectable()
export class SuperadminCommunicationNoticesService {
  private readonly notices = new Map<string, CommunicationNoticeRecord>();

  private assertAuth(actor: { actorId: string; roleId: string; permissions: readonly string[] }, perm: string) {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes(perm)) {
      throw new ForbiddenException('COMMUNICATION.NOTICES.FORBIDDEN');
    }
  }

  list(actor: { actorId: string; roleId: string; permissions: readonly string[] }, format?: 'json' | 'rag') {
    this.assertAuth(actor, 'superadmin.communication.notices.view');
    const items = Array.from(this.notices.values());
    if (format === 'rag') {
      const lines = ['# Superadmin Communication Notices', ...items.map((n) => `- [${n.id}] ${n.title} (Valid till ${n.validTill}) | ${n.status}`)];
      return { format: 'rag' as const, module: 'superadmin-communication-notices' as const, document: lines.join('\n') };
    }
    return { total: items.length, items };
  }

  publish(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    this.assertAuth(actor, 'superadmin.communication.notices.create');
    const parsed = SuperadminCommunicationNoticeCreateSchema.safeParse(rawInput);
    if (!parsed.success) throw new BadRequestException(parsed.error.message);
    const notice: CommunicationNoticeRecord = {
      id: randomUUID(),
      ...parsed.data,
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
    };
    this.notices.set(notice.id, notice);
    return notice;
  }
}
