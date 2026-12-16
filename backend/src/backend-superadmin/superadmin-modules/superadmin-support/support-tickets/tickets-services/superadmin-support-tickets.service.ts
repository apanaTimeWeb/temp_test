// RESPONSIBILITY: Domain application service for support-tickets CRUD, state transitions, validation, and RAG formatting.
// FLOW: Controllers -> SuperadminSupportTicketsService -> SupportTicketsRepositoryPort (PostgreSQL)

import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { z } from 'zod';

import {
  SuperadminSupportTicketsNotFoundException,
  SuperadminSupportTicketsValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-exceptions/superadmin-support-tickets-exceptions.js';
import type {
  SupportTicketPriority,
  SupportTicketRecord,
  SupportTicketsAuditMeta,
  SupportTicketsListQuery,
  SupportTicketsRepositoryPort,
  SupportTicketStatus,
  SupportTicketsSummary,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-types/superadmin-support-tickets-record.types.js';

export const SuperadminSupportTicketCreateSchema = z.object({
  libraryId: z.string().trim().min(1),
  tenantName: z.string().trim().min(1),
  category: z.string().trim().min(1).default('Technical issue'),
  priority: z.enum(['Low', 'Medium', 'High', 'Urgent']).default('Medium'),
  subject: z.string().trim().min(3),
  desc: z.string().trim().optional(),
  contact: z.string().trim().optional(),
  phone: z.string().trim().optional(),
  email: z.string().trim().optional(),
  messages: z.array(z.record(z.string(), z.unknown())).optional(),
});

export const SuperadminSupportTicketTransitionSchema = z.object({
  status: z.enum(['Open', 'In-Progress', 'Escalated', 'Resolved', 'Closed', 'Reopened']),
  priority: z.enum(['Low', 'Medium', 'High', 'Urgent']).optional(),
  assignedTo: z.string().trim().optional(),
  escalatedTo: z.string().trim().optional(),
  escalation: z.record(z.string(), z.unknown()).optional(),
  resolutionNotes: z.string().trim().optional(),
  resolution: z.record(z.string(), z.unknown()).optional(),
  internalNotes: z.array(z.record(z.string(), z.unknown())).optional(),
  attachmentsList: z.array(z.record(z.string(), z.unknown())).optional(),
  timeLimitedAccess: z.record(z.string(), z.unknown()).optional(),
  messages: z.array(z.record(z.string(), z.unknown())).optional(),
  replies: z.number().int().min(0).optional(),
  hasAttachment: z.boolean().optional(),
});

const SuperadminSupportTicketListQuerySchema = z.object({
  status: z.string().trim().optional(),
  priority: z.string().trim().optional(),
  category: z.string().trim().optional(),
  search: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

@Injectable()
export class SuperadminSupportTicketsService {
  constructor(private readonly repository: SupportTicketsRepositoryPort) {}

  async list(
    query: SupportTicketsListQuery,
    format: 'json' | 'rag' = 'json',
  ): Promise<{
    total: number;
    page: number;
    limit: number;
    summary: SupportTicketsSummary;
    items: SupportTicketRecord[];
    ragContext?: { text: string; tokens: number };
  }> {
    const parsedQuery = SuperadminSupportTicketListQuerySchema.safeParse(query);
    if (!parsedQuery.success) {
      throw new SuperadminSupportTicketsValidationException(
        'SUPPORT.TICKETS.INVALID_QUERY',
        parsedQuery.error.issues[0]?.message ?? 'Invalid support ticket query parameters.',
      );
    }

    const result = await this.repository.findPageAsync({
      status: parsedQuery.data.status,
      priority: parsedQuery.data.priority,
      category: parsedQuery.data.category,
      search: parsedQuery.data.search,
      page: parsedQuery.data.page,
      limit: parsedQuery.data.limit,
    });

    if (format === 'rag') {
      const lines = result.items.map(
        (t) => `[${t.id}] (${t.status}/${t.priority}) ${t.tenantName}: ${t.subject} -> ${t.assignedTo}`,
      );
      const text = `Support Tickets (${result.items.length}/${result.total}):\n` + lines.join('\n');
      return {
        total: result.total,
        page: result.page,
        limit: result.limit,
        summary: result.summary,
        items: result.items,
        ragContext: { text, tokens: Math.ceil(text.length / 4) },
      };
    }

    return {
      total: result.total,
      page: result.page,
      limit: result.limit,
      summary: result.summary,
      items: result.items,
    };
  }

  async create(
    payload: unknown,
    auditMeta: SupportTicketsAuditMeta,
  ): Promise<{ ticket: SupportTicketRecord; auditAction: string }> {
    const parsed = SuperadminSupportTicketCreateSchema.safeParse(payload);
    if (!parsed.success) {
      throw new SuperadminSupportTicketsValidationException(
        'SUPPORT.TICKETS.INVALID_CREATE',
        parsed.error.issues[0]?.message ?? 'Invalid ticket payload.',
      );
    }

    const now = new Date().toISOString();
    const record: SupportTicketRecord = {
      id: `TKT-${randomUUID().slice(0, 6).toUpperCase()}`,
      libraryId: parsed.data.libraryId,
      tenantName: parsed.data.tenantName,
      category: parsed.data.category,
      priority: parsed.data.priority as SupportTicketPriority,
      subject: parsed.data.subject,
      ...(parsed.data.desc ? { desc: parsed.data.desc } : {}),
      ...(parsed.data.contact ? { contact: parsed.data.contact } : {}),
      ...(parsed.data.phone ? { phone: parsed.data.phone } : {}),
      ...(parsed.data.email ? { email: parsed.data.email } : {}),
      status: 'Open',
      assignedTo: auditMeta.actorId || 'Unassigned',
      messages: parsed.data.messages ?? [],
      replies: parsed.data.messages?.length ?? 0,
      hasAttachment: false,
      slaBreach: parsed.data.priority === 'Urgent',
      createdAt: now,
      updatedAt: now,
    };

    const saved = await this.repository.saveAsync(record, 'create', auditMeta);
    return {
      ticket: saved,
      auditAction: 'CREATE_TICKET',
    };
  }

  async transition(
    ticketId: string,
    payload: unknown,
    auditMeta: SupportTicketsAuditMeta,
  ): Promise<{ ticket: SupportTicketRecord; auditAction: string }> {
    const existing = await this.repository.findByIdAsync(ticketId);
    if (!existing) {
      throw new SuperadminSupportTicketsNotFoundException(
        'SUPPORT.TICKETS.NOT_FOUND',
        `Support ticket ${ticketId} not found.`,
      );
    }

    const parsed = SuperadminSupportTicketTransitionSchema.safeParse(payload);
    if (!parsed.success) {
      throw new SuperadminSupportTicketsValidationException(
        'SUPPORT.TICKETS.INVALID_TRANSITION',
        parsed.error.issues[0]?.message ?? 'Invalid transition payload.',
      );
    }

    const updated: SupportTicketRecord = {
      ...existing,
      status: parsed.data.status as SupportTicketStatus,
      priority: (parsed.data.priority ?? existing.priority) as SupportTicketPriority,
      assignedTo: parsed.data.assignedTo ?? existing.assignedTo,
      escalatedTo: parsed.data.escalatedTo ?? existing.escalatedTo,
      ...(parsed.data.escalation ? { escalation: parsed.data.escalation } : {}),
      resolutionNotes: parsed.data.resolutionNotes ?? existing.resolutionNotes,
      ...(parsed.data.resolution ? { resolution: parsed.data.resolution } : {}),
      ...(parsed.data.internalNotes ? { internalNotes: parsed.data.internalNotes } : {}),
      ...(parsed.data.attachmentsList ? { attachmentsList: parsed.data.attachmentsList } : {}),
      ...(parsed.data.timeLimitedAccess ? { timeLimitedAccess: parsed.data.timeLimitedAccess } : {}),
      ...(parsed.data.messages ? { messages: parsed.data.messages } : {}),
      replies: parsed.data.replies ?? parsed.data.messages?.length ?? existing.replies,
      hasAttachment:
        parsed.data.hasAttachment ??
        (parsed.data.attachmentsList ? parsed.data.attachmentsList.length > 0 : existing.hasAttachment),
      updatedAt: new Date().toISOString(),
    };

    const saved = await this.repository.saveAsync(updated, 'transition', auditMeta);
    return {
      ticket: saved,
      auditAction: 'TRANSITION_TICKET',
    };
  }
}
