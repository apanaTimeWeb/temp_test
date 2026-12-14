// RESPONSIBILITY: Persists superadmin custom roles and permission matrices in PostgreSQL.
// FLOW: SuperadminUsersRolesPermissionsRoleCreateService -> SuperadminUsersRolesPermissionsWriteRepository -> PostgreSQL (superadmin_users_roles_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminUsersRolesPermissionsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-exceptions/superadmin-users-roles-permissions-exceptions.js';

export interface RoleDefinitionRecord {
  readonly roleKey: string;
  readonly name: string;
  readonly description: string;
  readonly permissions: Record<string, Record<string, boolean>>;
  readonly updatedAt: string;
}

@Injectable()
export class SuperadminUsersRolesPermissionsWriteRepository {
  private readonly roles = new Map<string, RoleDefinitionRecord>();
  private seeded = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  /**
   * @description Seeds in-memory role definitions for isolated unit tests.
   */
  seed(roles: readonly RoleDefinitionRecord[]): void {
    this.roles.clear();
    for (const r of roles) this.roles.set(r.roleKey, r);
    this.seeded = true;
  }

  /**
   * @description Lists active role definitions from PostgreSQL (or seeded test state).
   */
  async findAllAsync(): Promise<RoleDefinitionRecord[]> {
    if (!this.dataSource?.isInitialized) {
      if (this.seeded) {
        return Array.from(this.roles.values());
      }
      throw new SuperadminUsersRolesPermissionsInternalException('USERS.ROLES.DATASOURCE_UNAVAILABLE');
    }
    try {
      const rows = (await this.dataSource.query(
        `SELECT payload FROM public.superadmin_users_roles_records WHERE deleted_at IS NULL ORDER BY role_key ASC`,
      )) as Array<{ payload: RoleDefinitionRecord }>;
      return rows.map((r) => r.payload);
    } catch (error) {
      throw new SuperadminUsersRolesPermissionsInternalException(
        `USERS.ROLES.QUERY_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }

  /**
   * @description Finds an active role definition by roleKey.
   */
  async findByKeyAsync(roleKey: string): Promise<RoleDefinitionRecord | undefined> {
    if (!this.dataSource?.isInitialized) {
      if (this.seeded) {
        return this.roles.get(roleKey);
      }
      throw new SuperadminUsersRolesPermissionsInternalException('USERS.ROLES.DATASOURCE_UNAVAILABLE');
    }
    try {
      const rows = (await this.dataSource.query(
        `SELECT payload FROM public.superadmin_users_roles_records WHERE deleted_at IS NULL AND role_key = $1 LIMIT 1`,
        [roleKey],
      )) as Array<{ payload: RoleDefinitionRecord }>;
      return rows[0]?.payload;
    } catch (error) {
      throw new SuperadminUsersRolesPermissionsInternalException(
        `USERS.ROLES.QUERY_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }

  /**
   * @description Upserts a role definition record into PostgreSQL.
   */
  async saveAsync(record: RoleDefinitionRecord): Promise<RoleDefinitionRecord> {
    if (!this.dataSource?.isInitialized) {
      if (this.seeded) {
        this.roles.set(record.roleKey, record);
        return record;
      }
      throw new SuperadminUsersRolesPermissionsInternalException('USERS.ROLES.DATASOURCE_UNAVAILABLE');
    }
    try {
      await this.dataSource.query(
        `INSERT INTO public.superadmin_users_roles_records (role_key, payload, updated_at, deleted_at)
         VALUES ($1, $2::jsonb, NOW(), NULL)
         ON CONFLICT (role_key) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW(), deleted_at = NULL`,
        [record.roleKey, JSON.stringify(record)],
      );
      this.roles.set(record.roleKey, record);
      return record;
    } catch (error) {
      throw new SuperadminUsersRolesPermissionsInternalException(
        `USERS.ROLES.QUERY_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }

  /**
   * @description Soft-deletes a custom role by roleKey in PostgreSQL (Rule 29).
   */
  async softDeleteAsync(roleKey: string): Promise<boolean> {
    if (!this.dataSource?.isInitialized) {
      if (this.seeded) {
        return this.roles.delete(roleKey);
      }
      throw new SuperadminUsersRolesPermissionsInternalException('USERS.ROLES.DATASOURCE_UNAVAILABLE');
    }
    try {
      const res = await this.dataSource.query(
        `UPDATE public.superadmin_users_roles_records
         SET deleted_at = NOW(), updated_at = NOW()
         WHERE role_key = $1 AND deleted_at IS NULL
         RETURNING role_key`,
        [roleKey],
      );
      this.roles.delete(roleKey);
      const rows = Array.isArray(res[0]) ? res[0] : res;
      return Array.isArray(rows) ? rows.length > 0 : false;
    } catch (error) {
      throw new SuperadminUsersRolesPermissionsInternalException(
        `USERS.ROLES.QUERY_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }

  /**
   * @description Lists non-deleted directory user records for role & security account governance.
   */
  async listUsersAsync(): Promise<Record<string, unknown>[]> {
    if (!this.dataSource?.isInitialized) {
      if (this.seeded) {
        return [];
      }
      throw new SuperadminUsersRolesPermissionsInternalException('USERS.ROLES.DATASOURCE_UNAVAILABLE');
    }
    try {
      const rows = (await this.dataSource.query(
        `SELECT id, username, email, payload
         FROM public.superadmin_users_directory_records
         WHERE deleted_at IS NULL
         ORDER BY updated_at DESC
         LIMIT 200`,
      )) as Array<{ id: unknown; username: unknown; email: unknown; payload: Record<string, unknown> | null }>;
      return rows.map((row) => ({
        id: String(row.id ?? ''),
        username: String(row.username ?? ''),
        email: String(row.email ?? ''),
        ...(row.payload && typeof row.payload === 'object' ? row.payload : {}),
      }));
    } catch (error) {
      throw new SuperadminUsersRolesPermissionsInternalException(
        `USERS.ROLES.USERS_QUERY_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }
}
