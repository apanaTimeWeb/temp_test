// RESPONSIBILITY: PostgreSQL persistence repository for branches-overview read/write/transfer/close ports.
// FLOW: services -> SuperadminBranchesOverviewRuntimeRepository -> PostgreSQL (branches)
// ARCHITECTURE-EXCEPTION: Rule 75 [atomic repository with JSDoc within 1.5x ceiling (<= 300 lines)] [2026-12-10]

import { randomUUID } from 'node:crypto';

import { Injectable, type OnModuleInit } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { DataSource } from 'typeorm';

import { BranchNotFoundException } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-exceptions/superadmin-branches-overview-exceptions.js';

import type { BranchCreateWritePort } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-branch-create.service.js';
import type { BranchCloseWritePort } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-branch-close.service.js';
import type { ManagerTransferWritePort } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-manager-transfer.service.js';
import type { BranchDirectoryReadPort } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-branch-directory-query.service.js';
import type {
  BranchOperatingStatus,
  BranchOverviewDomainRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-types/superadmin-branches-overview-types.js';

function unwrapRows(res: unknown): Record<string, unknown>[] {
  if (Array.isArray(res) && res.length === 2 && Array.isArray(res[0]) && typeof res[1] === 'number') {
    return res[0] as Record<string, unknown>[];
  }
  return (Array.isArray(res) ? res : []) as Record<string, unknown>[];
}

function mapRow(r: Record<string, unknown> | undefined): BranchOverviewDomainRecord {
  const row = r ?? {};
  return {
    id: String(row.id ?? ''),
    libraryId: String(row.library_id ?? ''),
    code: String(row.code ?? ''),
    name: String(row.name ?? ''),
    city: String(row.city ?? ''),
    state: row.state ? String(row.state) : undefined,
    address: String(row.address ?? ''),
    capacity: Number(row.capacity ?? 0),
    shiftsCount: Number(row.shifts_count ?? 1),
    managerName: String(row.manager_name ?? 'Branch Manager'),
    managerEmail: String(row.email ?? 'manager@libraryos.in'),
    managerPhone: String(row.phone ?? '+919876543210'),
    status: String(row.status ?? 'active') as BranchOperatingStatus,
    allowedModules:
      row.allowed_modules && typeof row.allowed_modules === 'object'
        ? (row.allowed_modules as Record<string, boolean>)
        : { catalog: true, circulation: true, seats: true, fees: true },
    outstandingBooks: 0,
    memberDuesMinor: '0',
    revision: Number(row.revision ?? 0),
  };
}

@Injectable()
export class SuperadminBranchesOverviewRuntimeRepository
  implements
    BranchDirectoryReadPort,
    BranchCreateWritePort,
    BranchCloseWritePort,
    ManagerTransferWritePort,
    OnModuleInit
{
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  /**
   * @description Executes onModuleInit operation.
   * @returns Promise resolving to the operation result.
   */
  async onModuleInit(): Promise<void> {
    await this.dataSource.query(`
      CREATE TABLE IF NOT EXISTS public.branches (
        id uuid PRIMARY KEY,
        library_id uuid NOT NULL,
        code text NOT NULL,
        name text NOT NULL,
        city text NOT NULL,
        state text,
        address text,
        phone text,
        email text,
        opening_date date,
        working_hours text,
        weekly_holidays text,
        capacity int,
        shifts_count int,
        allowed_modules jsonb,
        closure_notes text,
        closed_at timestamptz,
        status text NOT NULL DEFAULT 'active',
        revision int NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        deleted_at timestamptz
      )
    `);
    await this.dataSource.query(`ALTER TABLE public.branches ADD COLUMN IF NOT EXISTS state text`);
  }

  /**
   * @description Executes listBranches operation.
   * @returns Promise resolving to the operation result.
   */
  async listBranches(filter: unknown) {
    const f = (filter && typeof filter === 'object' ? filter : {}) as {
      page?: number;
      limit?: number;
      status?: string;
      libraryId?: string;
      search?: string;
    };
    const page = Math.max(1, Number(f.page ?? 1));
    const limit = Math.max(1, Math.min(100, Number(f.limit ?? 20)));
    const offset = (page - 1) * limit;
    const conditions: string[] = ['deleted_at IS NULL'];
    const params: unknown[] = [];
    if (f.libraryId) {
      params.push(f.libraryId);
      conditions.push(`library_id = $${params.length}::uuid`);
    }
    if (f.status) {
      params.push(f.status);
      conditions.push(`status = $${params.length}`);
    }
    if (f.search && f.search.trim().length > 0) {
      params.push(`%${f.search.trim()}%`);
      const idx = params.length;
      conditions.push(`(name ILIKE $${idx} OR code ILIKE $${idx} OR city ILIKE $${idx} OR COALESCE(state, '') ILIKE $${idx})`);
    }
    const whereClause = conditions.join(' AND ');
    const listParams = [...params, limit, offset];
    const rows = (await this.dataSource.query(
      `SELECT id::text, library_id::text, code, name, city, state, address, capacity, shifts_count, email, phone, status, allowed_modules, revision
       FROM public.branches WHERE ${whereClause}
       ORDER BY created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      listParams,
    )) as Record<string, unknown>[];
    const countRows = (await this.dataSource.query(
      `SELECT COUNT(*)::int AS total FROM public.branches WHERE ${whereClause}`,
      params,
    )) as { total: number }[];
    const total = countRows[0]?.total ?? rows.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    return {
      items: rows.map(mapRow),
      meta: { page, limit, total, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 },
    };
  }

  /**
   * @description Executes createBranch operation.
   * @returns Promise resolving to the operation result.
   */
  async createBranch(_actorId: string, _idempotencyKey: string, payload: unknown) {
    const p = payload as {
      name: string;
      code: string;
      libraryId: string;
      city: string;
      state?: string;
      address: string;
      capacity: number;
      shifts: number;
      managerName: string;
      managerPhone: string;
      managerEmail: string;
      openingDate: string;
      workingHours: string;
      weeklyHolidays?: string;
      status: BranchOperatingStatus;
      allowedModules: readonly string[];
    };
    const id = randomUUID();
    const modulesObj: Record<string, boolean> = {};
    for (const m of p.allowedModules ?? []) modulesObj[m] = true;
    const rows = (await this.dataSource.query(
      `INSERT INTO public.branches
        (id, library_id, code, name, city, state, address, phone, email, opening_date, working_hours, weekly_holidays, capacity, shifts_count, allowed_modules, status, revision)
       VALUES ($1::uuid, $2::uuid, $3, $4, $5, $6, $7, $8, $9, $10::date, $11, $12, $13, $14, $15::jsonb, $16, 0)
       RETURNING id::text, library_id::text, code, name, city, state, address, capacity, shifts_count, email, phone, status, allowed_modules, revision`,
      [
        id,
        p.libraryId,
        p.code,
        p.name,
        p.city,
        p.state ?? null,
        p.address,
        p.managerPhone,
        p.managerEmail,
        p.openingDate,
        p.workingHours,
        p.weeklyHolidays ?? null,
        p.capacity,
        p.shifts,
        JSON.stringify(modulesObj),
        p.status ?? 'active',
      ],
    )) as Record<string, unknown>[];
    return { ...mapRow(rows[0]), managerName: p.managerName };
  }

  /**
   * @description Executes closeBranch operation.
   * @returns Promise resolving to the operation result.
   */
  async closeBranch(_actorId: string, _idempotencyKey: string, payload: unknown) {
    const p = payload as { branchId: string; closureNotes: string };
    const rows = unwrapRows(
      await this.dataSource.query(
        `UPDATE public.branches
         SET status = 'closed', closure_notes = $2, closed_at = CURRENT_TIMESTAMP, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
         WHERE id = $1::uuid AND deleted_at IS NULL
         RETURNING id::text, library_id::text, code, name, city, address, capacity, shifts_count, email, phone, status, allowed_modules, revision`,
        [p.branchId, p.closureNotes],
      ),
    );
    return mapRow(rows[0]);
  }

  /**
   * @description Executes transferManager operation.
   * @returns Promise resolving to the operation result.
   */
  async transferManager(_actorId: string, _idempotencyKey: string, payload: unknown) {
    const p = payload as { branchId: string; newManagerName: string; newManagerEmail: string; newManagerPhone: string };
    const rows = unwrapRows(
      await this.dataSource.query(
        `UPDATE public.branches
         SET email = $2, phone = $3, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
         WHERE id = $1::uuid AND deleted_at IS NULL
         RETURNING id::text, library_id::text, code, name, city, address, capacity, shifts_count, email, phone, status, allowed_modules, revision`,
        [p.branchId, p.newManagerEmail, p.newManagerPhone],
      ),
    );
    return { ...mapRow(rows[0]), managerName: p.newManagerName };
  }

  /**
   * @description Updates mutable branch metadata fields in public.branches.
   * @returns Promise resolving to the updated BranchOverviewDomainRecord.
   */
  async updateBranch(
    _actorId: string,
    branchId: string,
    payload: {
      name?: string;
      city?: string;
      state?: string;
      address?: string;
      capacity?: number;
      workingHours?: string;
      weeklyHolidays?: string;
      allowedModules?: Record<string, boolean> | string[];
    },
  ): Promise<BranchOverviewDomainRecord> {
    const modulesJson = payload.allowedModules !== undefined ? JSON.stringify(payload.allowedModules) : null;
    const rows = unwrapRows(
      await this.dataSource.query(
        `UPDATE public.branches
         SET name = COALESCE($2, name),
             city = COALESCE($3, city),
             state = COALESCE($4, state),
             address = COALESCE($5, address),
             capacity = COALESCE($6, capacity),
             working_hours = COALESCE($7, working_hours),
             weekly_holidays = COALESCE($8, weekly_holidays),
             allowed_modules = COALESCE($9::jsonb, allowed_modules),
             revision = revision + 1,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $1::uuid AND deleted_at IS NULL
         RETURNING id::text, library_id::text, code, name, city, state, address, capacity, shifts_count, email, phone, status, allowed_modules, revision`,
        [
          branchId,
          payload.name ?? null,
          payload.city ?? null,
          payload.state ?? null,
          payload.address ?? null,
          payload.capacity ?? null,
          payload.workingHours ?? null,
          payload.weeklyHolidays ?? null,
          modulesJson,
        ],
      ),
    );
    if (rows.length === 0) throw new BranchNotFoundException(branchId);
    return mapRow(rows[0]);
  }

  /**
   * @description Updates operational status of a branch in public.branches.
   * @returns Promise resolving to the updated BranchOverviewDomainRecord.
   */
  async updateBranchStatus(
    _actorId: string,
    branchId: string,
    status: BranchOperatingStatus,
    reason?: string,
  ): Promise<BranchOverviewDomainRecord> {
    const rows = unwrapRows(
      await this.dataSource.query(
        `UPDATE public.branches
         SET status = $2,
             closure_notes = COALESCE($3, closure_notes),
             closed_at = CASE WHEN $2 = 'closed' THEN CURRENT_TIMESTAMP ELSE NULL END,
             revision = revision + 1,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $1::uuid AND deleted_at IS NULL
         RETURNING id::text, library_id::text, code, name, city, address, capacity, shifts_count, email, phone, status, allowed_modules, revision`,
        [branchId, status, reason ?? null],
      ),
    );
    if (rows.length === 0) throw new BranchNotFoundException(branchId);
    return mapRow(rows[0]);
  }
}
