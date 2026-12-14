// RESPONSIBILITY: Persists and queries superadmin communication notices in PostgreSQL (no runtime DDL, no in-memory Map fallback).
// FLOW: SuperadminCommunicationNoticesService -> SuperadminCommunicationNoticesOverviewRepository -> PostgreSQL (public.superadmin_communication_notices_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminCommunicationNoticesInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-exceptions/superadmin-communication-notices-exceptions.js';
import type { CommunicationNoticeRecord } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-types/superadmin-communication-notices-record.types.js';

/**
 * Authoritative PostgreSQL repository for superadmin communication notices.
 */
@Injectable()
export class SuperadminCommunicationNoticesOverviewRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReady(): DataSource {
    if (!this.dataSource?.isInitialized) {
      throw new SuperadminCommunicationNoticesInternalException(
        'PostgreSQL DataSource is not initialized for communication notices',
      );
    }
    return this.dataSource;
  }

  /**
   * Lists all non-deleted communication notices ordered by updated_at DESC.
   */
  async findAllAsync(): Promise<CommunicationNoticeRecord[]> {
    const ds = this.assertReady();
    try {
      const rows = (await ds.query(
        `SELECT payload FROM public.superadmin_communication_notices_records WHERE deleted_at IS NULL ORDER BY updated_at DESC`,
      )) as Array<{ payload: CommunicationNoticeRecord }>;
      return rows.map((r) => r.payload);
    } catch (error: unknown) {
      if (error instanceof SuperadminCommunicationNoticesInternalException) throw error;
      throw new SuperadminCommunicationNoticesInternalException('Failed to query communication notices from PostgreSQL');
    }
  }

  /**
   * Finds a non-deleted communication notice by ID.
   */
  async findByIdAsync(id: string): Promise<CommunicationNoticeRecord | undefined> {
    const ds = this.assertReady();
    try {
      const rows = (await ds.query(
        `SELECT payload FROM public.superadmin_communication_notices_records WHERE deleted_at IS NULL AND id = $1 LIMIT 1`,
        [id],
      )) as Array<{ payload: CommunicationNoticeRecord }>;
      return rows[0]?.payload;
    } catch (error: unknown) {
      if (error instanceof SuperadminCommunicationNoticesInternalException) throw error;
      throw new SuperadminCommunicationNoticesInternalException('Failed to fetch communication notice from PostgreSQL');
    }
  }

  /**
   * Soft-deletes a communication notice by ID; returns true if a row was updated.
   */
  async softDeleteAsync(id: string): Promise<boolean> {
    const ds = this.assertReady();
    try {
      const result = (await ds.query(
        `UPDATE public.superadmin_communication_notices_records SET deleted_at = NOW(), updated_at = NOW() WHERE id = $1 AND deleted_at IS NULL RETURNING id`,
        [id],
      )) as unknown[];
      const updatedRows = Array.isArray(result[0]) ? (result[0] as Array<{ id: string }>) : (result as Array<{ id: string }>);
      return updatedRows.length > 0;
    } catch (error: unknown) {
      if (error instanceof SuperadminCommunicationNoticesInternalException) throw error;
      throw new SuperadminCommunicationNoticesInternalException('Failed to soft-delete communication notice in PostgreSQL');
    }
  }

  /**
   * Inserts or updates a communication notice in PostgreSQL.
   */
  async saveAsync(record: CommunicationNoticeRecord): Promise<CommunicationNoticeRecord> {
    const ds = this.assertReady();
    try {
      const rows = (await ds.query(
        `INSERT INTO public.superadmin_communication_notices_records (id, payload, updated_at)
         VALUES ($1, $2::jsonb, NOW())
         ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()
         RETURNING payload`,
        [record.id, JSON.stringify(record)],
      )) as Array<{ payload?: CommunicationNoticeRecord }>;
      return rows[0]?.payload ?? record;
    } catch (error: unknown) {
      if (error instanceof SuperadminCommunicationNoticesInternalException) throw error;
      throw new SuperadminCommunicationNoticesInternalException('Failed to persist communication notice in PostgreSQL');
    }
  }
}
