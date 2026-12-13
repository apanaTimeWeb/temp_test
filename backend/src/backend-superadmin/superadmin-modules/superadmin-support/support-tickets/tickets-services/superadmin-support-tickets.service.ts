// RESPONSIBILITY: Application service for support-tickets: orchestrates SuperadminSupportTicketsSearchRepository; owns no SQL (Rule 7).
// FLOW: SuperadminSupportTicketsCommandController | SuperadminSupportTicketsQueryController -> SuperadminSupportTicketsService -> SuperadminSupportTicketsSearchRepository

import { randomUUID } from 'node:crypto';

import { Injectable, Optional } from '@nestjs/common';

import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import {
  SuperadminSupportTicketsNotFoundException,
  SuperadminSupportTicketsValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-exceptions/superadmin-support-tickets-exceptions.js';
import { SuperadminSupportTicketsSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-repositories/superadmin-support-tickets-search.repository.js';

import type {
  SupportTicketPriority,
  SupportTicketRecord,
  SupportTicketStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-types/superadmin-support-tickets-record.types.js';

export type { SupportTicketPriority, SupportTicketRecord, SupportTicketStatus };

export const SuperadminSupportTicketCreateSchema = z
  .object({
    libraryId: z.string().trim().min(1),
    tenantName: z.string().trim().min(2).max(120),
    category: z.string().trim().min(2).max(80),
    priority: z.enum(['Urgent', 'High', 'Medium', 'Low']),
    subject: z.string().trim().min(3).max(200),
    desc: z.string().trim().max(4000).optional(),
    contact: z.string().trim().max(120).optional(),
    phone: z.string().trim().max(40).optional(),
    email: z.string().trim().max(160).optional(),
    messages: z.array(z.record(z.string(), z.unknown())).optional(),
  })
  .strict();

export const SuperadminSupportTicketTransitionSchema = z
  .object({
    status: z.enum(['Open', 'In-Progress', 'Escalated', 'Resolved', 'Closed', 'Reopened']),
    priority: z.enum(['Urgent', 'High', 'Medium', 'Low']).optional(),
    assignedTo: z.string().trim().max(120).optional(),
    escalatedTo: z
      .enum([
        'Tier-2 Technical Specialist',
        'Lead Cloud Architect',
        'Security Incident Response Team',
        'Billing Operations Lead',
      ])
      .optional(),
    escalation: z.record(z.string(), z.unknown()).optional(),
    resolutionNotes: z.string().trim().max(1000).optional(),
    resolution: z.record(z.string(), z.unknown()).optional(),
    messages: z.array(z.record(z.string(), z.unknown())).optional(),
    internalNotes: z.array(z.record(z.string(), z.unknown())).optional(),
    attachmentsList: z.array(z.record(z.string(), z.unknown())).optional(),
    timeLimitedAccess: z.record(z.string(), z.unknown()).optional(),
    replies: z.number().int().min(0).optional(),
    hasAttachment: z.boolean().optional(),
  })
  .strict();

/**
 * superadmin-support-tickets.service implementation.
 */
@Injectable()
export class SuperadminSupportTicketsService {
  private readonly repo: SuperadminSupportTicketsSearchRepository;

  constructor(@Optional() repository?: SuperadminSupportTicketsSearchRepository) {
    this.repo = repository ?? new SuperadminSupportTicketsSearchRepository();
  }

  /**
   * @description Seeds support tickets strictly for offline unit test harnesses.
   */
  seed(items: readonly SupportTicketRecord[]): void {
    this.repo.seed(items);
  }

  private assertAuth(actor: { actorId: string; roleId: string; permissions: readonly string[] }, perm: string) {
    assertSuperadminActor(actor, perm, 'SUPPORT.TICKETS.FORBIDDEN');
  }

  /**
   * @description Lists support tickets with optional status filter and RAG formatting.
   */
  async list(
    actor: { actorId: string; roleId: string; permissions: readonly string[] },
    status?: string,
    format?: 'json' | 'rag',
  ) {
    this.assertAuth(actor, 'superadmin.support.tickets.view');
    const all = await this.repo.findAllAsync();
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

  /**
   * @description Validates and persists a new support ticket.
   */
  async create(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    this.assertAuth(actor, 'superadmin.support.tickets.create');
    const parsed = SuperadminSupportTicketCreateSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminSupportTicketsValidationException(
        'SUPPORT.TICKETS.VALIDATION_FAILED',
        parsed.error.message,
      );
    }
    const now = new Date().toISOString();
    const count = await this.repo.countAsync();
    const record: SupportTicketRecord = {
      id: randomUUID(),
      ticketNumber: `TKT-2026-${String(count + 1001)}`,
      ...parsed.data,
      replies: parsed.data.messages ? parsed.data.messages.length : 0,
      hasAttachment: false,
      status: 'Open',
      createdAt: now,
      updatedAt: now,
    };
    return this.repo.saveAsync(record);
  }

  /**
   * @description Transitions support ticket status/escalation and persists updates.
   */
  async transition(
    actor: { actorId: string; roleId: string; permissions: readonly string[] },
    ticketId: string,
    rawInput: unknown,
  ) {
    this.assertAuth(actor, 'superadmin.support.tickets.update');
    const parsed = SuperadminSupportTicketTransitionSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminSupportTicketsValidationException(
        'SUPPORT.TICKETS.VALIDATION_FAILED',
        parsed.error.message,
      );
    }
    const existing = await this.repo.findByIdAsync(ticketId);
    if (!existing) {
      throw new SuperadminSupportTicketsNotFoundException(
        'SUPPORT.TICKETS.NOT_FOUND',
        `Support ticket ${ticketId} was not found.`,
      );
    }
    const updated: SupportTicketRecord = {
      ...existing,
      status: parsed.data.status,
      priority: parsed.data.priority ?? existing.priority,
      assignedTo: parsed.data.assignedTo ?? existing.assignedTo,
      escalatedTo: parsed.data.escalatedTo ?? existing.escalatedTo,
      escalation: parsed.data.escalation ?? existing.escalation,
      resolutionNotes: parsed.data.resolutionNotes ?? existing.resolutionNotes,
      resolution: parsed.data.resolution ?? existing.resolution,
      messages: parsed.data.messages ?? existing.messages,
      internalNotes: parsed.data.internalNotes ?? existing.internalNotes,
      attachmentsList: parsed.data.attachmentsList ?? existing.attachmentsList,
      timeLimitedAccess: parsed.data.timeLimitedAccess ?? existing.timeLimitedAccess,
      replies: parsed.data.replies ?? existing.replies,
      hasAttachment: parsed.data.hasAttachment ?? existing.hasAttachment,
      updatedAt: new Date().toISOString(),
    };
    return this.repo.saveAsync(updated);
  }
}
