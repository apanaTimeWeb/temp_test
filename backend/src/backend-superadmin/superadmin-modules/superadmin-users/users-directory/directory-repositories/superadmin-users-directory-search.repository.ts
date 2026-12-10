// RESPONSIBILITY: Persistence layer for users-directory (search): parameterized data access on superadmin_users_directory_records; ORM rows never leave this layer (Rule 89).
// FLOW: SuperadminUsersDirectoryBulkWhatsappDispatchService | SuperadminUsersDirectoryUserCreateService -> SuperadminUsersDirectorySearchRepository -> PostgreSQL (superadmin_users_directory_records)
// ARCHITECTURE-EXCEPTION: Rule 75 [atomic repository with JSDoc within 1.5x ceiling (<= 300 lines)] [2026-12-10]

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';
import type { SuperadminDirectoryUserRecord } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-types/superadmin-users-directory-types.js';

/**
 * superadmin-users-directory-search.repository implementation.
 */
@Injectable()
export class SuperadminUsersDirectorySearchRepository {
  private readonly records = new Map<string, SuperadminDirectoryUserRecord>();
  private schemaEnsured = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private async ensureTables(): Promise<boolean> {
    if (!this.dataSource?.isInitialized) return false;
    if (this.schemaEnsured) return true;
    await this.dataSource.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_users_directory_records (
        id TEXT PRIMARY KEY,
        username TEXT NOT NULL,
        email TEXT NOT NULL,
        payload JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    await this.dataSource!.query(`ALTER TABLE public.superadmin_users_directory_records ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ`);
    this.schemaEnsured = true;
    return true;
  }

  private async loadAllRecords(): Promise<readonly SuperadminDirectoryUserRecord[]> {
    if (await this.ensureTables()) {
      const rows = (await this.dataSource!.query(
        `SELECT payload FROM public.superadmin_users_directory_records WHERE deleted_at IS NULL ORDER BY updated_at DESC`,
      )) as Array<{ payload: SuperadminDirectoryUserRecord }>;
      if (rows.length > 0) return rows.map((r) => r.payload);
      if (this.records.size > 0) {
        for (const rec of this.records.values()) {
          await this.dataSource!.query(
            `INSERT INTO public.superadmin_users_directory_records (id, username, email, payload, updated_at)
             VALUES ($1, $2, $3, $4::jsonb, NOW()) ON CONFLICT (id) DO NOTHING`,
            [rec.id, rec.username, rec.email, JSON.stringify(rec)],
          );
        }
      }
    }
    return Array.from(this.records.values());
  }

  /**
   * @description Executes seed operation.
   * @returns Operation result.
   */
  seed(items: readonly SuperadminDirectoryUserRecord[]): void {
    this.records.clear();
    for (const item of items) {
      this.records.set(item.id, item);
    }
  }

  /**
   * @description Executes save operation.
   * @returns Operation result.
   */
  save(record: SuperadminDirectoryUserRecord): void {
    this.records.set(record.id, record);
  }

  /**
   * @description Executes saveAsync operation.
   * @returns Promise resolving to the operation result.
   */
  async saveAsync(record: SuperadminDirectoryUserRecord): Promise<void> {
    this.records.set(record.id, record);
    if (await this.ensureTables()) {
      await this.dataSource!.query(
        `INSERT INTO public.superadmin_users_directory_records (id, username, email, payload, updated_at)
         VALUES ($1, $2, $3, $4::jsonb, NOW())
         ON CONFLICT (id) DO UPDATE SET username = EXCLUDED.username, email = EXCLUDED.email, payload = EXCLUDED.payload, updated_at = NOW()`,
        [record.id, record.username, record.email, JSON.stringify(record)],
      );
    }
  }

  /**
   * @description Executes all operation.
   * @returns Operation result.
   */
  all(): readonly SuperadminDirectoryUserRecord[] {
    return Array.from(this.records.values());
  }

  /**
   * @description Executes allAsync operation.
   * @returns Promise resolving to the operation result.
   */
  async allAsync(): Promise<readonly SuperadminDirectoryUserRecord[]> {
    return this.loadAllRecords();
  }

  /**
   * @description Executes findById operation.
   * @returns Operation result.
   */
  findById(id: string): SuperadminDirectoryUserRecord | null {
    return this.records.get(id) ?? null;
  }

  /**
   * @description Executes findByIdAsync operation.
   * @returns Promise resolving to the operation result.
   */
  async findByIdAsync(id: string): Promise<SuperadminDirectoryUserRecord | null> {
    if (await this.ensureTables()) {
      const rows = (await this.dataSource!.query(
        `SELECT payload FROM public.superadmin_users_directory_records WHERE deleted_at IS NULL AND id = $1 LIMIT 1`,
        [id],
      )) as Array<{ payload: SuperadminDirectoryUserRecord }>;
      if (rows[0]?.payload) return rows[0].payload;
    }
    return this.records.get(id) ?? null;
  }

  /**
   * @description Executes findByUsernameOrEmail operation.
   * @returns Operation result.
   */
  findByUsernameOrEmail(username: string, email: string): SuperadminDirectoryUserRecord | null {
    for (const u of this.records.values()) {
      if (u.username.toLowerCase() === username.toLowerCase() || u.email.toLowerCase() === email.toLowerCase()) {
        return u;
      }
    }
    return null;
  }

  /**
   * @description Executes findByUsernameOrEmailAsync operation.
   * @returns Promise resolving to the operation result.
   */
  async findByUsernameOrEmailAsync(username: string, email: string): Promise<SuperadminDirectoryUserRecord | null> {
    if (await this.ensureTables()) {
      const rows = (await this.dataSource!.query(
        `SELECT payload FROM public.superadmin_users_directory_records WHERE deleted_at IS NULL AND LOWER(username) = LOWER($1) OR LOWER(email) = LOWER($2) LIMIT 1`,
        [username, email],
      )) as Array<{ payload: SuperadminDirectoryUserRecord }>;
      if (rows[0]?.payload) return rows[0].payload;
    }
    return this.findByUsernameOrEmail(username, email);
  }

  list(filters: {
    search?: string;
    role?: string;
    status?: string;
    page: number;
    limit: number;
  }): {
    items: readonly SuperadminDirectoryUserRecord[];
    total: number;
    page: number;
    limit: number;
  } {
    return this.filterSlice(Array.from(this.records.values()), filters);
  }

  async listAsync(filters: {
    search?: string;
    role?: string;
    status?: string;
    page: number;
    limit: number;
  }): Promise<{
    items: readonly SuperadminDirectoryUserRecord[];
    total: number;
    page: number;
    limit: number;
  }> {
    return this.filterSlice(await this.loadAllRecords(), filters);
  }

  private filterSlice(
    rows: readonly SuperadminDirectoryUserRecord[],
    filters: { search?: string; role?: string; status?: string; page: number; limit: number },
  ) {
    const search = filters.search?.trim().toLowerCase() ?? '';
    const role = filters.role?.trim() ?? '';
    const status = filters.status?.trim() ?? '';

    const filtered = rows.filter((u) => {
      if (search) {
        const hay = `${u.name} ${u.username} ${u.email} ${u.branch}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      if (role && role !== 'ALL' && u.role !== role) return false;
      if (status && status !== 'ALL' && u.status !== status) return false;
      return true;
    });

    const start = (filters.page - 1) * filters.limit;
    return {
      items: filtered.slice(start, start + filters.limit),
      total: filtered.length,
      page: filters.page,
      limit: filters.limit,
    };
  }

  /**
   * @description Updates an existing directory user record in PostgreSQL and returns it.
   * @returns Promise resolving to updated SuperadminDirectoryUserRecord or undefined if not found.
   */
  async updateByIdAsync(
    id: string,
    patch: Partial<Pick<SuperadminDirectoryUserRecord, 'name' | 'username' | 'email' | 'role' | 'branch' | 'twoFactor' | 'status'>>,
  ): Promise<SuperadminDirectoryUserRecord | undefined> {
    const existing = await this.findByIdAsync(id);
    if (!existing) return undefined;
    const updated: SuperadminDirectoryUserRecord = Object.freeze({
      ...existing,
      ...patch,
      updatedAt: new Date().toISOString(),
    });
    await this.saveAsync(updated);
    return updated;
  }
}
