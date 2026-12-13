// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for superadmin support tickets (Option B: schema via TypeORM migration).
// FLOW: SuperadminSupportTicketsService -> SuperadminSupportTicketsSearchRepository -> PostgreSQL (superadmin_support_tickets_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminSupportTicketsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-exceptions/superadmin-support-tickets-exceptions.js';
import type { SupportTicketRecord } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-types/superadmin-support-tickets-record.types.js';

@Injectable()
export class SuperadminSupportTicketsSearchRepository {
  private readonly tickets = new Map<string, SupportTicketRecord>();
  private seeded = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource | null {
    if (this.dataSource?.isInitialized) {
      return this.dataSource;
    }
    if (this.seeded) {
      return null;
    }
    throw new SuperadminSupportTicketsInternalException(
      'SUPPORT.TICKETS.DATASOURCE_UNAVAILABLE',
      'Authoritative PostgreSQL DataSource is not initialized for support tickets.',
    );
  }

  /**
   * @description Seeds support ticket records strictly for offline unit test harnesses.
   */
  seed(items: readonly SupportTicketRecord[]): void {
    this.tickets.clear();
    for (const item of items) this.tickets.set(item.id, item);
    this.seeded = true;
  }

  /**
   * @description Lists all non-deleted support tickets from PostgreSQL.
   */
  async findAllAsync(): Promise<SupportTicketRecord[]> {
    const ds = this.assertReadableSource();
    if (ds) {
      try {
        const rows = (await ds.query(
          `SELECT payload FROM public.superadmin_support_tickets_records WHERE deleted_at IS NULL ORDER BY updated_at DESC`,
        )) as Array<{ payload: SupportTicketRecord }>;
        return rows.map((r) => r.payload);
      } catch (err) {
        if (err instanceof SuperadminSupportTicketsInternalException) throw err;
        throw new SuperadminSupportTicketsInternalException(
          'SUPPORT.TICKETS.QUERY_FAILED',
          'Failed to query support tickets from PostgreSQL.',
        );
      }
    }
    return Array.from(this.tickets.values());
  }

  /**
   * @description Looks up a single non-deleted support ticket by ID.
   */
  async findByIdAsync(ticketId: string): Promise<SupportTicketRecord | undefined> {
    const ds = this.assertReadableSource();
    if (ds) {
      try {
        const rows = (await ds.query(
          `SELECT payload FROM public.superadmin_support_tickets_records WHERE deleted_at IS NULL AND id = $1 LIMIT 1`,
          [ticketId],
        )) as Array<{ payload: SupportTicketRecord }>;
        return rows[0]?.payload;
      } catch (err) {
        if (err instanceof SuperadminSupportTicketsInternalException) throw err;
        throw new SuperadminSupportTicketsInternalException(
          'SUPPORT.TICKETS.QUERY_FAILED',
          'Failed to query support ticket in PostgreSQL.',
        );
      }
    }
    return this.tickets.get(ticketId);
  }

  /**
   * @description Upserts a support ticket record in PostgreSQL.
   */
  async saveAsync(record: SupportTicketRecord): Promise<SupportTicketRecord> {
    const ds = this.assertReadableSource();
    if (ds) {
      try {
        await ds.query(
          `INSERT INTO public.superadmin_support_tickets_records (id, payload, updated_at)
           VALUES ($1, $2::jsonb, NOW())
           ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`,
          [record.id, JSON.stringify(record)],
        );
        return record;
      } catch (err) {
        if (err instanceof SuperadminSupportTicketsInternalException) throw err;
        throw new SuperadminSupportTicketsInternalException(
          'SUPPORT.TICKETS.PERSIST_FAILED',
          'Failed to persist support ticket in PostgreSQL.',
        );
      }
    }
    this.tickets.set(record.id, record);
    return record;
  }

  /**
   * @description Counts non-deleted support tickets in PostgreSQL.
   */
  async countAsync(): Promise<number> {
    const ds = this.assertReadableSource();
    if (ds) {
      try {
        const rows = (await ds.query(
          `SELECT COUNT(*)::int AS cnt FROM public.superadmin_support_tickets_records WHERE deleted_at IS NULL`,
        )) as Array<{ cnt: number }>;
        return Number(rows[0]?.cnt ?? 0);
      } catch (err) {
        if (err instanceof SuperadminSupportTicketsInternalException) throw err;
        throw new SuperadminSupportTicketsInternalException(
          'SUPPORT.TICKETS.COUNT_FAILED',
          'Failed to count support tickets in PostgreSQL.',
        );
      }
    }
    return this.tickets.size;
  }
}
