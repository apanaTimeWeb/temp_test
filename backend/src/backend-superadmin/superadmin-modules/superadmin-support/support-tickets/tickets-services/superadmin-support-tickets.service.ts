// FLOW: Controller -> Service -> Repository
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';

export type SupportTicketStatus =
  | 'Open'
  | 'In-Progress'
  | 'Escalated'
  | 'Resolved'
  | 'Closed'
  | 'Reopened';
export type SupportTicketPriority = 'Urgent' | 'High' | 'Medium' | 'Low';

export interface SupportTicketRecord {
  readonly id: string;
  readonly ticketNumber: string;
  readonly libraryId: string;
  readonly tenantName: string;
  readonly category: string;
  readonly priority: SupportTicketPriority;
  readonly status: SupportTicketStatus;
  readonly subject: string;
  readonly assignedTo?: string;
  readonly escalatedTo?: string;
  readonly resolutionNotes?: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export const SuperadminSupportTicketCreateSchema = z
  .object({
    libraryId: z.string().trim().min(1),
    tenantName: z.string().trim().min(2).max(120),
    category: z.string().trim().min(2).max(80),
    priority: z.enum(['Urgent', 'High', 'Medium', 'Low']),
    subject: z.string().trim().min(3).max(200),
  })
  .strict();

export const SuperadminSupportTicketTransitionSchema = z
  .object({
    status: z.enum(['Open', 'In-Progress', 'Escalated', 'Resolved', 'Closed', 'Reopened']),
    escalatedTo: z
      .enum([
        'Tier-2 Technical Specialist',
        'Lead Cloud Architect',
        'Security Incident Response Team',
        'Billing Operations Lead',
      ])
      .optional(),
    resolutionNotes: z.string().trim().max(1000).optional(),
  })
  .strict();

/**
 * superadmin-support-tickets.service implementation.
 */
@Injectable()
export class SuperadminSupportTicketsService {
  private readonly tickets = new Map<string, SupportTicketRecord>();

  seed(items: readonly SupportTicketRecord[]): void {
    this.tickets.clear();
    for (const item of items) this.tickets.set(item.id, item);
  }

  private assertAuth(actor: { actorId: string; roleId: string; permissions: readonly string[] }, perm: string) {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes(perm)) {
      throw new ForbiddenException('SUPPORT.TICKETS.FORBIDDEN');
    }
  }

  list(actor: { actorId: string; roleId: string; permissions: readonly string[] }, status?: string, format?: 'json' | 'rag') {
    this.assertAuth(actor, 'superadmin.support.tickets.view');
    const all = Array.from(this.tickets.values());
    const items = status && status !== 'ALL' ? all.filter((t) => t.status === status) : all;

    if (format === 'rag') {
      const lines = [
        '# Superadmin Support Tickets Queue',
        `- Total: ${items.length}`,
        ...items.map((t) => `- [${t.ticketNumber}] ${t.tenantName} | ${t.priority} | ${t.status} | ${t.subject}`),
      ];
      return { format: 'rag' as const, module: 'superadmin-support-tickets' as const, document: lines.join('\n') };
    }
    return { total: items.length, items };
  }

  create(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    this.assertAuth(actor, 'superadmin.support.tickets.create');
    const parsed = SuperadminSupportTicketCreateSchema.safeParse(rawInput);
    if (!parsed.success) throw new BadRequestException(parsed.error.message);
    const now = new Date().toISOString();
    const record: SupportTicketRecord = {
      id: randomUUID(),
      ticketNumber: `TKT-2026-${String(this.tickets.size + 1001)}`,
      ...parsed.data,
      status: 'Open',
      createdAt: now,
      updatedAt: now,
    };
    this.tickets.set(record.id, record);
    return record;
  }

  transition(
    actor: { actorId: string; roleId: string; permissions: readonly string[] },
    ticketId: string,
    rawInput: unknown,
  ) {
    this.assertAuth(actor, 'superadmin.support.tickets.update');
    const parsed = SuperadminSupportTicketTransitionSchema.safeParse(rawInput);
    if (!parsed.success) throw new BadRequestException(parsed.error.message);
    const existing = this.tickets.get(ticketId);
    if (!existing) throw new NotFoundException(`SUPPORT.TICKETS.NOT_FOUND:${ticketId}`);
    const updated: SupportTicketRecord = {
      ...existing,
      status: parsed.data.status,
      escalatedTo: parsed.data.escalatedTo ?? existing.escalatedTo,
      resolutionNotes: parsed.data.resolutionNotes ?? existing.resolutionNotes,
      updatedAt: new Date().toISOString(),
    };
    this.tickets.set(ticketId, updated);
    return updated;
  }
}
