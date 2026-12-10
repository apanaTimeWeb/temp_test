// RESPONSIBILITY: Persists and queries superadmin support tickets in PostgreSQL.
// FLOW: SuperadminSupportTicketsService -> SuperadminSupportTicketsSearchRepository -> PostgreSQL (superadmin_support_tickets_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';
import type { SupportTicketRecord } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-types/superadmin-support-tickets-record.types.js';

@Injectable()
export class SuperadminSupportTicketsSearchRepository {
  private readonly tickets = new Map<string, SupportTicketRecord>();
  private schemaEnsured = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private async ensureTables(): Promise<boolean> {
    if (!this.dataSource?.isInitialized) return false;
    if (this.schemaEnsured) return true;
    await this.dataSource.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_support_tickets_records (
        id TEXT PRIMARY KEY,
        payload JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    await this.dataSource!.query(`ALTER TABLE public.superadmin_support_tickets_records ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ`);
    this.schemaEnsured = true;
    return true;
  }

  /**
   * @description Executes seed operation.
   * @returns Operation result.
   */
  seed(items: readonly SupportTicketRecord[]): void {
    this.tickets.clear();
    for (const item of items) this.tickets.set(item.id, item);
  }

  /**
   * @description Executes findAllAsync operation.
   * @returns Promise resolving to the operation result.
   */
  async findAllAsync(): Promise<SupportTicketRecord[]> {
    if (await this.ensureTables()) {
      const rows = (await this.dataSource!.query(
        `SELECT payload FROM public.superadmin_support_tickets_records WHERE deleted_at IS NULL ORDER BY updated_at DESC`,
      )) as Array<{ payload: SupportTicketRecord }>;
      if (rows.length > 0) return rows.map((r) => r.payload);
      if (this.tickets.size > 0) {
        for (const t of this.tickets.values()) {
          await this.dataSource!.query(
            `INSERT INTO public.superadmin_support_tickets_records (id, payload, updated_at)
             VALUES ($1, $2::jsonb, NOW()) ON CONFLICT (id) DO NOTHING`,
            [t.id, JSON.stringify(t)],
          );
        }
      }
    }
    return Array.from(this.tickets.values());
  }

  /**
   * @description Executes findByIdAsync operation.
   * @returns Promise resolving to the operation result.
   */
  async findByIdAsync(ticketId: string): Promise<SupportTicketRecord | undefined> {
    if (await this.ensureTables()) {
      const rows = (await this.dataSource!.query(
        `SELECT payload FROM public.superadmin_support_tickets_records WHERE deleted_at IS NULL AND id = $1 LIMIT 1`,
        [ticketId],
      )) as Array<{ payload: SupportTicketRecord }>;
      if (rows[0]?.payload) return rows[0].payload;
    }
    return this.tickets.get(ticketId);
  }

  /**
   * @description Executes saveAsync operation.
   * @returns Promise resolving to the operation result.
   */
  async saveAsync(record: SupportTicketRecord): Promise<SupportTicketRecord> {
    this.tickets.set(record.id, record);
    if (await this.ensureTables()) {
      await this.dataSource!.query(
        `INSERT INTO public.superadmin_support_tickets_records (id, payload, updated_at)
         VALUES ($1, $2::jsonb, NOW())
         ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`,
        [record.id, JSON.stringify(record)],
      );
    }
    return record;
  }

  /**
   * @description Executes countAsync operation.
   * @returns Promise resolving to the operation result.
   */
  async countAsync(): Promise<number> {
    return (await this.findAllAsync()).length;
  }
}
