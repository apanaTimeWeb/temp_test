// RESPONSIBILITY: Persistence layer for usage-quota-requests (search): parameterized data access on superadmin_usage_quota_requests_records; ORM rows never leave this layer (Rule 89).
// FLOW: SuperadminUsageQuotaRequestsQuotaRequestApproveService | SuperadminUsageQuotaRequestsQuotaRequestKpisQueryService | SuperadminUsageQuotaRequestsQuotaRequestListQueryService | SuperadminUsageQuotaRequestsQuotaRequestRejectService -> SuperadminUsageQuotaRequestsSearchRepository -> PostgreSQL (superadmin_usage_quota_requests_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminUsageQuotaRequestsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-exceptions/superadmin-usage-quota-requests-exceptions.js';
import type { QuotaRequestRecord } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-types/superadmin-usage-quota-requests-types.js';

/**
 * superadmin-usage-quota-requests-search.repository implementation.
 */
@Injectable()
export class SuperadminUsageQuotaRequestsSearchRepository {
  private readonly records = new Map<string, QuotaRequestRecord>();
  private seeded = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private async loadAllRecords(): Promise<readonly QuotaRequestRecord[]> {
    if (!this.dataSource?.isInitialized) {
      if (this.seeded) {
        return Array.from(this.records.values());
      }
      throw new SuperadminUsageQuotaRequestsInternalException('USAGE.QUOTA_REQUESTS.DATASOURCE_UNAVAILABLE');
    }
    try {
      const rows = (await this.dataSource.query(
        `SELECT payload FROM public.superadmin_usage_quota_requests_records WHERE deleted_at IS NULL ORDER BY updated_at DESC`,
      )) as Array<{ payload: QuotaRequestRecord }>;
      return rows.map((r) => r.payload);
    } catch (error) {
      throw new SuperadminUsageQuotaRequestsInternalException(
        `USAGE.QUOTA_REQUESTS.QUERY_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }

  /**
   * @description Executes seed operation.
   * @returns Operation result.
   */
  seed(items: readonly QuotaRequestRecord[]): void {
    this.records.clear();
    for (const item of items) {
      this.records.set(item.id, item);
    }
    this.seeded = true;
  }

  /**
   * @description Executes save operation.
   * @returns Operation result.
   */
  save(record: QuotaRequestRecord): void {
    this.records.set(record.id, record);
  }

  /**
   * @description Executes saveAsync operation.
   * @returns Promise resolving to the operation result.
   */
  async saveAsync(record: QuotaRequestRecord): Promise<void> {
    if (!this.dataSource?.isInitialized) {
      if (this.seeded) {
        this.records.set(record.id, record);
        return;
      }
      throw new SuperadminUsageQuotaRequestsInternalException('USAGE.QUOTA_REQUESTS.DATASOURCE_UNAVAILABLE');
    }
    try {
      await this.dataSource.query(
        `INSERT INTO public.superadmin_usage_quota_requests_records (id, payload, updated_at)
         VALUES ($1, $2::jsonb, NOW())
         ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`,
        [record.id, JSON.stringify(record)],
      );
      this.records.set(record.id, record);
    } catch (error) {
      throw new SuperadminUsageQuotaRequestsInternalException(
        `USAGE.QUOTA_REQUESTS.QUERY_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }

  /**
   * @description Executes findById operation.
   * @returns Operation result.
   */
  findById(id: string): QuotaRequestRecord | null {
    return this.records.get(id) ?? null;
  }

  /**
   * @description Executes findByIdAsync operation.
   * @returns Promise resolving to the operation result.
   */
  async findByIdAsync(id: string): Promise<QuotaRequestRecord | null> {
    if (!this.dataSource?.isInitialized) {
      if (this.seeded) {
        return this.records.get(id) ?? null;
      }
      throw new SuperadminUsageQuotaRequestsInternalException('USAGE.QUOTA_REQUESTS.DATASOURCE_UNAVAILABLE');
    }
    try {
      const rows = (await this.dataSource.query(
        `SELECT payload FROM public.superadmin_usage_quota_requests_records WHERE deleted_at IS NULL AND id = $1 LIMIT 1`,
        [id],
      )) as Array<{ payload: QuotaRequestRecord }>;
      return rows[0]?.payload ?? null;
    } catch (error) {
      throw new SuperadminUsageQuotaRequestsInternalException(
        `USAGE.QUOTA_REQUESTS.QUERY_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }

  /**
   * @description Executes all operation.
   * @returns Operation result.
   */
  all(): readonly QuotaRequestRecord[] {
    return Array.from(this.records.values());
  }

  /**
   * @description Executes allAsync operation.
   * @returns Promise resolving to the operation result.
   */
  async allAsync(): Promise<readonly QuotaRequestRecord[]> {
    return this.loadAllRecords();
  }

  /**
   * @description Executes list operation.
   * @returns Operation result.
   */
  list(status?: string): readonly QuotaRequestRecord[] {
    const all = this.all();
    if (!status || status === 'ALL') return all;
    return all.filter((r) => r.status === status);
  }

  /**
   * @description Executes listAsync operation.
   * @returns Promise resolving to the operation result.
   */
  async listAsync(status?: string): Promise<readonly QuotaRequestRecord[]> {
    const all = await this.loadAllRecords();
    if (!status || status === 'ALL') return all;
    return all.filter((r) => r.status === status);
  }
}
