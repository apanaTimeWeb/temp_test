// RESPONSIBILITY: Persists and queries superadmin API access keys in PostgreSQL.
// FLOW: SuperadminApiAccessKeysService -> SuperadminApiAccessKeysReadRepository -> PostgreSQL (superadmin_api_access_keys_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';
import type { ApiAccessKeyMetadataRecord } from '@/backend-superadmin/superadmin-modules/superadmin-api-access/api-access-keys/keys-types/superadmin-api-access-keys-record.types.js';

@Injectable()
export class SuperadminApiAccessKeysReadRepository {
  private readonly keys = new Map<string, ApiAccessKeyMetadataRecord>();
  private schemaEnsured = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private async ensureTables(): Promise<boolean> {
    if (!this.dataSource?.isInitialized) return false;
    if (this.schemaEnsured) return true;
    await this.dataSource.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_api_access_keys_records (
        id TEXT PRIMARY KEY,
        payload JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    await this.dataSource!.query(`ALTER TABLE public.superadmin_api_access_keys_records ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ`);
    this.schemaEnsured = true;
    return true;
  }

  /**
   * @description Executes findAllAsync operation.
   * @returns Promise resolving to the operation result.
   */
  async findAllAsync(): Promise<ApiAccessKeyMetadataRecord[]> {
    if (await this.ensureTables()) {
      const rows = (await this.dataSource!.query(
        `SELECT payload FROM public.superadmin_api_access_keys_records WHERE deleted_at IS NULL ORDER BY updated_at DESC`,
      )) as Array<{ payload: ApiAccessKeyMetadataRecord }>;
      if (rows.length > 0) return rows.map((r) => r.payload);
    }
    return Array.from(this.keys.values());
  }

  /**
   * @description Executes findByIdAsync operation.
   * @returns Promise resolving to the operation result.
   */
  async findByIdAsync(keyId: string): Promise<ApiAccessKeyMetadataRecord | undefined> {
    if (await this.ensureTables()) {
      const rows = (await this.dataSource!.query(
        `SELECT payload FROM public.superadmin_api_access_keys_records WHERE deleted_at IS NULL AND id = $1 LIMIT 1`,
        [keyId],
      )) as Array<{ payload: ApiAccessKeyMetadataRecord }>;
      if (rows[0]?.payload) return rows[0].payload;
    }
    return this.keys.get(keyId);
  }

  /**
   * @description Executes saveAsync operation.
   * @returns Promise resolving to the operation result.
   */
  async saveAsync(record: ApiAccessKeyMetadataRecord): Promise<ApiAccessKeyMetadataRecord> {
    this.keys.set(record.id, record);
    if (await this.ensureTables()) {
      await this.dataSource!.query(
        `INSERT INTO public.superadmin_api_access_keys_records (id, payload, updated_at)
         VALUES ($1, $2::jsonb, NOW())
         ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`,
        [record.id, JSON.stringify(record)],
      );
    }
    return record;
  }
}
