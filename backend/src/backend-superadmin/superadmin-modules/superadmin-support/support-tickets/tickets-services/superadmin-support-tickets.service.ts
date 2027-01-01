// RESPONSIBILITY: Domain application service for support-tickets CRUD, state transitions, safe validation, and PII-safe RAG formatting.
// FLOW: Controllers -> SuperadminSupportTicketsService -> SupportTicketsRepositoryPort (PostgreSQL)

import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';

import {
  SuperadminSupportTicketCreateSchema,
  SuperadminSupportTicketGrantLeaseSchema,
  SuperadminSupportTicketTransitionSchema,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-dto/superadmin-support-tickets-commands.dto.js';
import {
  SuperadminSupportTicketLibrariesQuerySchema,
  SuperadminSupportTicketListQuerySchema,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-dto/superadmin-support-tickets-query.dto.js';
import {
  SuperadminSupportTicketsNotFoundException,
  SuperadminSupportTicketsValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-exceptions/superadmin-support-tickets-exceptions.js';
import { buildSupportTicketsRagContext } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-mappers/superadmin-support-tickets-rag.mapper.js';
import type {
  SuperadminSupportTicketsAccessLeaseRepository,
  SupportAccessLeaseRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-repositories/superadmin-support-tickets-access-lease.helper.js';
import { formatSafeValidationCode } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-repositories/superadmin-support-tickets-pg.helpers.js';
import {
  buildTenantSyncedMessages,
  countSupportReplies,
  normalizeSupportCategory,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-repositories/superadmin-support-tickets-sync.helpers.js';
import type {
  SupportTicketAgentOption,
  SupportTicketLibraryOption,
  SupportTicketPriority,
  SupportTicketRecord,
  SupportTicketsAuditMeta,
  SupportTicketsListQuery,
  SupportTicketsRepositoryPort,
  SupportTicketStatus,
  SupportTicketsSummary,
} from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-types/superadmin-support-tickets-record.types.js';

export { SuperadminSupportTicketCreateSchema, SuperadminSupportTicketTransitionSchema };

@Injectable()
export class SuperadminSupportTicketsService {
  constructor(
    private readonly repository: SupportTicketsRepositoryPort,
    private readonly leaseRepository?: SuperadminSupportTicketsAccessLeaseRepository,
  ) {}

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
        formatSafeValidationCode('SUPPORT.TICKETS.INVALID_QUERY', parsedQuery.error.issues),
        'Invalid support ticket query parameters.',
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
      const sanitizedItems = result.items.map((item, i) => ({
        id: `ticket-${i + 1}`,
        category: item.category,
        priority: item.priority,
        status: item.status,
        subject: item.subject,
        desc: item.desc,
        replies: item.replies,
        hasAttachment: item.hasAttachment,
        slaBreach: item.slaBreach,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
        messages: [],
      })) as unknown as SupportTicketRecord[];
      return {
        total: result.total,
        page: result.page,
        limit: result.limit,
        summary: result.summary,
        items: sanitizedItems,
        ragContext: buildSupportTicketsRagContext(result.items, result.total),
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
        formatSafeValidationCode('SUPPORT.TICKETS.INVALID_CREATE', parsed.error.issues),
        'Invalid ticket payload.',
      );
    }

    const now = new Date().toISOString();
    const record: SupportTicketRecord = {
      id: randomUUID(),
      libraryId: parsed.data.libraryId,
      tenantName: parsed.data.tenantName,
      category: normalizeSupportCategory(parsed.data.category),
      priority: parsed.data.priority as SupportTicketPriority,
      subject: parsed.data.subject,
      ...(parsed.data.desc ? { desc: parsed.data.desc } : {}),
      ...(parsed.data.contact ? { contact: parsed.data.contact } : {}),
      ...(parsed.data.phone ? { phone: parsed.data.phone } : {}),
      ...(parsed.data.email ? { email: parsed.data.email } : {}),
      status: 'Open',
      assignedTo: auditMeta.actorId || 'Unassigned',
      messages: parsed.data.messages ?? [],
      replies: countSupportReplies(buildTenantSyncedMessages(parsed.data.messages)),
      hasAttachment: false,
      slaBreach: false,
      createdAt: now,
      updatedAt: now,
    };

    const saved = await this.repository.saveAsync(record, 'create', auditMeta);
    return { ticket: saved, auditAction: 'CREATE_TICKET' };
  }

  async transition(
    ticketId: string,
    payload: unknown,
    auditMeta: SupportTicketsAuditMeta,
  ): Promise<{ ticket: SupportTicketRecord; auditAction: string }> {
    const cleanId = ticketId.trim();
    if (!cleanId) {
      throw new SuperadminSupportTicketsValidationException('SUPPORT.TICKETS.ID_REQUIRED', 'Ticket ID is required.');
    }
    const existing = await this.repository.findByIdAsync(cleanId);
    if (!existing) {
      throw new SuperadminSupportTicketsNotFoundException(
        'SUPPORT.TICKETS.NOT_FOUND',
        `Support ticket ${cleanId} not found.`,
      );
    }

    const parsed = SuperadminSupportTicketTransitionSchema.safeParse(payload);
    if (!parsed.success) {
      throw new SuperadminSupportTicketsValidationException(
        formatSafeValidationCode('SUPPORT.TICKETS.INVALID_TRANSITION', parsed.error.issues),
        'Invalid transition payload.',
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
    return { ticket: saved, auditAction: 'TRANSITION_TICKET' };
  }

  async listLibraries(search?: string): Promise<{ items: SupportTicketLibraryOption[] }> {
    const parsed = SuperadminSupportTicketLibrariesQuerySchema.safeParse({ search });
    if (!parsed.success) {
      throw new SuperadminSupportTicketsValidationException(
        formatSafeValidationCode('SUPPORT.TICKETS.INVALID_QUERY', parsed.error.issues),
        'Invalid library search parameter.',
      );
    }
    const items = this.repository.listLibrariesAsync ? await this.repository.listLibrariesAsync(parsed.data.search) : [];
    return { items };
  }

  async listAgents(): Promise<{ items: SupportTicketAgentOption[] }> {
    const items = this.repository.listAgentsAsync ? await this.repository.listAgentsAsync() : [];
    return { items };
  }

  async downloadTicketAttachment(ticketId: string) {
    if (!this.repository.getAttachmentAsync) {
      throw new SuperadminSupportTicketsNotFoundException('SUPPORT.TICKETS.ATTACHMENT_NOT_FOUND', 'No downloadable attachment found for this ticket.');
    }
    return this.repository.getAttachmentAsync(ticketId);
  }

  async getAccessLease(ticketId: string): Promise<{ lease: SupportAccessLeaseRecord | null }> {
    if (!this.leaseRepository) return { lease: null };
    return { lease: await this.leaseRepository.getLatestLeaseAsync(ticketId.trim()) };
  }

  async grantAccessLease(
    ticketId: string,
    payload: unknown,
    auditMeta: SupportTicketsAuditMeta,
  ): Promise<{ lease: SupportAccessLeaseRecord; auditAction: string }> {
    const parsed = SuperadminSupportTicketGrantLeaseSchema.safeParse(payload);
    if (!parsed.success) {
      throw new SuperadminSupportTicketsValidationException(
        formatSafeValidationCode('SUPPORT.TICKETS.INVALID_LEASE', parsed.error.issues),
        'Invalid access lease payload.',
      );
    }
    if (!this.leaseRepository) {
      throw new SuperadminSupportTicketsNotFoundException('SUPPORT.TICKETS.LEASE_REPO_UNAVAILABLE', 'Access lease repository is unavailable.');
    }
    const lease = await this.leaseRepository.grantLeaseAsync({ ticketId: ticketId.trim(), ...parsed.data }, auditMeta);
    return { lease, auditAction: 'SUPPORT_ACCESS_GRANTED' };
  }

  async revokeAccessLease(
    ticketId: string,
    auditMeta: SupportTicketsAuditMeta,
  ): Promise<{ ticketId: string; revokedCount: number; auditAction: string }> {
    if (!this.leaseRepository) {
      throw new SuperadminSupportTicketsNotFoundException('SUPPORT.TICKETS.LEASE_REPO_UNAVAILABLE', 'Access lease repository is unavailable.');
    }
    const result = await this.leaseRepository.revokeLeaseAsync(ticketId.trim(), auditMeta);
    return { ...result, auditAction: 'SUPPORT_ACCESS_REVOKED' };
  }
}
