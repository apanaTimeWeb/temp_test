// RESPONSIBILITY: Persistence layer for users-directory (search): parameterized data access on superadmin_users_directory_records; ORM rows never leave this layer (Rule 89).
// FLOW: SuperadminUsersDirectoryBulkWhatsappDispatchService | SuperadminUsersDirectoryUserCreateService -> SuperadminUsersDirectorySearchRepository -> PostgreSQL (superadmin_users_directory_records)
// ARCHITECTURE-EXCEPTION: Rule 75 [atomic repository with JSDoc within 1.5x ceiling (<= 300 lines)] [2026-12-10]

import { randomUUID } from 'node:crypto';

import { BadRequestException, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminUsersDirectoryInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-exceptions/superadmin-users-directory-exceptions.js';
import type { SuperadminDirectoryUserRecord } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-types/superadmin-users-directory-types.js';

/**
 * superadmin-users-directory-search.repository implementation.
 */
@Injectable()
export class SuperadminUsersDirectorySearchRepository {
  private readonly records = new Map<string, SuperadminDirectoryUserRecord>();
  private seeded = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private async loadAllRecords(): Promise<readonly SuperadminDirectoryUserRecord[]> {
    if (!this.dataSource?.isInitialized) {
      if (this.seeded) {
        return Array.from(this.records.values());
      }
      throw new SuperadminUsersDirectoryInternalException('USERS.DIRECTORY.DATASOURCE_UNAVAILABLE');
    }
    try {
      const rows = (await this.dataSource.query(
        `SELECT payload FROM public.superadmin_users_directory_records WHERE deleted_at IS NULL ORDER BY updated_at DESC`,
      )) as Array<{ payload: SuperadminDirectoryUserRecord }>;
      return rows.map((r) => r.payload);
    } catch (error) {
      throw new SuperadminUsersDirectoryInternalException(
        `USERS.DIRECTORY.QUERY_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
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
    this.seeded = true;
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
    if (!this.dataSource?.isInitialized) {
      if (this.seeded) {
        this.records.set(record.id, record);
        return;
      }
      throw new SuperadminUsersDirectoryInternalException('USERS.DIRECTORY.DATASOURCE_UNAVAILABLE');
    }
    try {
      await this.dataSource.query(
        `INSERT INTO public.superadmin_users_directory_records (id, username, email, payload, updated_at)
         VALUES ($1, $2, $3, $4::jsonb, NOW())
         ON CONFLICT (id) DO UPDATE SET username = EXCLUDED.username, email = EXCLUDED.email, payload = EXCLUDED.payload, updated_at = NOW()`,
        [record.id, record.username, record.email, JSON.stringify(record)],
      );
      this.records.set(record.id, record);
    } catch (error) {
      throw new SuperadminUsersDirectoryInternalException(
        `USERS.DIRECTORY.QUERY_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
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
    if (!this.dataSource?.isInitialized) {
      if (this.seeded) {
        return this.records.get(id) ?? null;
      }
      throw new SuperadminUsersDirectoryInternalException('USERS.DIRECTORY.DATASOURCE_UNAVAILABLE');
    }
    try {
      const rows = (await this.dataSource.query(
        `SELECT payload FROM public.superadmin_users_directory_records WHERE deleted_at IS NULL AND id = $1 LIMIT 1`,
        [id],
      )) as Array<{ payload: SuperadminDirectoryUserRecord }>;
      return rows[0]?.payload ?? null;
    } catch (error) {
      throw new SuperadminUsersDirectoryInternalException(
        `USERS.DIRECTORY.QUERY_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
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
    if (!this.dataSource?.isInitialized) {
      if (this.seeded) {
        return this.findByUsernameOrEmail(username, email);
      }
      throw new SuperadminUsersDirectoryInternalException('USERS.DIRECTORY.DATASOURCE_UNAVAILABLE');
    }
    try {
      const rows = (await this.dataSource.query(
        `SELECT payload FROM public.superadmin_users_directory_records WHERE deleted_at IS NULL AND (LOWER(username) = LOWER($1) OR LOWER(email) = LOWER($2)) LIMIT 1`,
        [username, email],
      )) as Array<{ payload: SuperadminDirectoryUserRecord }>;
      return rows[0]?.payload ?? null;
    } catch (error) {
      throw new SuperadminUsersDirectoryInternalException(
        `USERS.DIRECTORY.QUERY_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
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

  /**
   * @description Provisions or updates the corresponding `public.users` and `public.role_user_assignments`
   * rows so a Superadmin-created Admin/Manager/SuperAdmin can sign in with their temporary password.
   */
  async provisionIdentityAccountAsync(
    record: SuperadminDirectoryUserRecord,
    passwordHash: string,
    isTemporaryPassword: boolean,
  ): Promise<void> {
    if (!this.dataSource?.isInitialized) {
      if (this.seeded) return;
      throw new SuperadminUsersDirectoryInternalException('USERS.DIRECTORY.DATASOURCE_UNAVAILABLE');
    }

    const normalizedEmail = record.email.trim().toLowerCase();
    const statusUpper = record.status === 'Active' ? 'ACTIVE' : record.status.toUpperCase();

    await this.dataSource.transaction(async (manager) => {
      const userRows = (await manager.query(
        `INSERT INTO public.users (id, display_name, email, username, phone, status, revision, password_hash, is_temporary_password)
         VALUES ($1::uuid, $2, $3, $4, $5, $6, 0, $7, $8)
         ON CONFLICT (email) DO UPDATE
         SET display_name = EXCLUDED.display_name,
             username = EXCLUDED.username,
             phone = COALESCE(EXCLUDED.phone, public.users.phone),
             status = EXCLUDED.status,
             password_hash = EXCLUDED.password_hash,
             is_temporary_password = EXCLUDED.is_temporary_password,
             revision = public.users.revision + 1,
             updated_at = CURRENT_TIMESTAMP
         RETURNING id::text AS id`,
        [
          record.id,
          record.name,
          normalizedEmail,
          record.username,
          record.phone ?? null,
          statusUpper,
          passwordHash,
          isTemporaryPassword,
        ],
      )) as Array<{ id: string }>;

      const userId = userRows[0]?.id ?? record.id;
      const targetRoleName = record.role.toLowerCase();

      let roleRows = (await manager.query(
        `SELECT id::text AS id FROM public.roles WHERE lower(name) = lower($1) AND deleted_at IS NULL LIMIT 1`,
        [targetRoleName],
      )) as Array<{ id: string }>;

      if (roleRows.length === 0) {
        const insertedRole = (await manager.query(
          `INSERT INTO public.roles (id, name, description, revision)
           VALUES ($1::uuid, $2, $3, 0)
           ON CONFLICT DO NOTHING
           RETURNING id::text AS id`,
          [randomUUID(), targetRoleName, `System ${targetRoleName} role`],
        )) as Array<{ id: string }>;
        roleRows = insertedRole.length > 0
          ? insertedRole
          : ((await manager.query(
              `SELECT id::text AS id FROM public.roles WHERE lower(name) = lower($1) AND deleted_at IS NULL LIMIT 1`,
              [targetRoleName],
            )) as Array<{ id: string }>);
      }

      const roleId = roleRows[0]?.id;
      if (!roleId) return;

      const libRows = record.libraryId
        ? ((await manager.query(
            `SELECT id::text AS id
             FROM public.libraries
             WHERE id = $1::uuid AND deleted_at IS NULL AND status <> 'SUSPENDED'
             LIMIT 1`,
            [record.libraryId],
          )) as Array<{ id: string }>)
        : ((await manager.query(
            `SELECT id::text AS id
             FROM public.libraries
             WHERE deleted_at IS NULL AND status <> 'SUSPENDED'
             ORDER BY (lower(name) = lower($1)) DESC, created_at ASC
             LIMIT 1`,
            [record.branch],
          )) as Array<{ id: string }>);
      if (record.libraryId && libRows.length === 0) {
        throw new BadRequestException('Selected library was not found or is suspended');
      }
      const libraryId = libRows[0]?.id ?? null;

      const existingAssign = (await manager.query(
        `SELECT id::text AS id FROM public.role_user_assignments
         WHERE user_id = $1::uuid AND role_id = $2::uuid AND deleted_at IS NULL
         LIMIT 1`,
        [userId, roleId],
      )) as Array<{ id: string }>;

      if (existingAssign.length === 0) {
        await manager.query(
          `INSERT INTO public.role_user_assignments (id, user_id, role_id, library_id)
           VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid)`,
          [randomUUID(), userId, roleId, libraryId],
        );
      } else if (libraryId) {
        await manager.query(
          `UPDATE public.role_user_assignments
           SET library_id = COALESCE(library_id, $1::uuid), updated_at = CURRENT_TIMESTAMP
           WHERE id = $2::uuid`,
          [libraryId, existingAssign[0].id],
        );
      }
    });
  }

  /**
   * Lists non-deleted platform libraries owned by the users-directory lookup boundary.
   */
  async listLibrariesAsync(search?: string): Promise<ReadonlyArray<{ id: string; name: string; code: string; city: string }>> {
    if (!this.dataSource?.isInitialized) {
      if (this.seeded) {
        return [];
      }
      throw new SuperadminUsersDirectoryInternalException('USERS.DIRECTORY.DATASOURCE_UNAVAILABLE');
    }
    try {
      const q = search?.trim() ?? '';
      const params: unknown[] = [];
      const whereSearch = q
        ? (() => {
            params.push(`%${q}%`);
            return 'AND (name ILIKE $1 OR code ILIKE $1 OR city ILIKE $1)';
          })()
        : '';
      const rows = (await this.dataSource.query(
        `SELECT id::text AS id, name, code, COALESCE(city, '') AS city
         FROM public.libraries
         WHERE deleted_at IS NULL ${whereSearch}
         ORDER BY name ASC
         LIMIT 100`,
        params,
      )) as Array<{ id: unknown; name: unknown; code: unknown; city: unknown }>;
      return rows.map((row) => ({
        id: String(row.id ?? ''),
        name: String(row.name ?? ''),
        code: String(row.code ?? ''),
        city: String(row.city ?? ''),
      }));
    } catch (error) {
      throw new SuperadminUsersDirectoryInternalException(
        `USERS.DIRECTORY.LIBRARIES_QUERY_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }
}
