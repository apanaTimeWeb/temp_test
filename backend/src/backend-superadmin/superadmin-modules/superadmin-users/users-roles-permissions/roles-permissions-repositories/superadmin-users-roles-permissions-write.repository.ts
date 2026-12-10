// RESPONSIBILITY: Persists superadmin custom roles and permission matrices in PostgreSQL.
// FLOW: SuperadminUsersRolesPermissionsRoleCreateService -> SuperadminUsersRolesPermissionsWriteRepository -> PostgreSQL (superadmin_users_roles_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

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
  private schemaEnsured = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private async ensureTables(): Promise<boolean> {
    if (!this.dataSource?.isInitialized) return false;
    if (this.schemaEnsured) return true;
    await this.dataSource.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_users_roles_records (
        role_key TEXT PRIMARY KEY,
        payload JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    await this.dataSource!.query(`ALTER TABLE public.superadmin_users_roles_records ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ`);
    this.schemaEnsured = true;
    return true;
  }

  /**
   * @description Executes seed operation.
   * @returns Operation result.
   */
  seed(roles: readonly RoleDefinitionRecord[]): void {
    this.roles.clear();
    for (const r of roles) this.roles.set(r.roleKey, r);
  }

  /**
   * @description Executes findAllAsync operation.
   * @returns Promise resolving to the operation result.
   */
  async findAllAsync(): Promise<RoleDefinitionRecord[]> {
    if (await this.ensureTables()) {
      const rows = (await this.dataSource!.query(
        `SELECT payload FROM public.superadmin_users_roles_records WHERE deleted_at IS NULL ORDER BY role_key ASC`,
      )) as Array<{ payload: RoleDefinitionRecord }>;
      if (rows.length > 0) return rows.map((r) => r.payload);
      if (this.roles.size > 0) {
        for (const r of this.roles.values()) {
          await this.dataSource!.query(
            `INSERT INTO public.superadmin_users_roles_records (role_key, payload, updated_at)
             VALUES ($1, $2::jsonb, NOW()) ON CONFLICT (role_key) DO NOTHING`,
            [r.roleKey, JSON.stringify(r)],
          );
        }
      }
    }
    return Array.from(this.roles.values());
  }

  /**
   * @description Executes findByKeyAsync operation.
   * @returns Promise resolving to the operation result.
   */
  async findByKeyAsync(roleKey: string): Promise<RoleDefinitionRecord | undefined> {
    if (await this.ensureTables()) {
      const rows = (await this.dataSource!.query(
        `SELECT payload FROM public.superadmin_users_roles_records WHERE deleted_at IS NULL AND role_key = $1 LIMIT 1`,
        [roleKey],
      )) as Array<{ payload: RoleDefinitionRecord }>;
      if (rows[0]?.payload) return rows[0].payload;
    }
    return this.roles.get(roleKey);
  }

  /**
   * @description Executes saveAsync operation.
   * @returns Promise resolving to the operation result.
   */
  async saveAsync(record: RoleDefinitionRecord): Promise<RoleDefinitionRecord> {
    this.roles.set(record.roleKey, record);
    if (await this.ensureTables()) {
      await this.dataSource!.query(
        `INSERT INTO public.superadmin_users_roles_records (role_key, payload, updated_at, deleted_at)
         VALUES ($1, $2::jsonb, NOW(), NULL)
         ON CONFLICT (role_key) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW(), deleted_at = NULL`,
        [record.roleKey, JSON.stringify(record)],
      );
    }
    return record;
  }

  /**
   * @description Soft-deletes a custom role by roleKey in PostgreSQL (Rule 29).
   * @returns Promise resolving to true if a row was deleted.
   */
  async softDeleteAsync(roleKey: string): Promise<boolean> {
    const existed = this.roles.delete(roleKey);
    if (await this.ensureTables()) {
      const res = await this.dataSource!.query(
        `UPDATE public.superadmin_users_roles_records
         SET deleted_at = NOW(), updated_at = NOW()
         WHERE role_key = $1 AND deleted_at IS NULL
         RETURNING role_key`,
        [roleKey],
      );
      const rows = Array.isArray(res[0]) ? res[0] : res;
      return Array.isArray(rows) ? rows.length > 0 : existed;
    }
    return existed;
  }
}
