// RESPONSIBILITY: Autonomous NestJS sub-module definition for branches-overview (Rule 0A.2).
// FLOW: SuperadminBranchesModule -> branches-overview.module.ts -> Controllers & Services.

import { Module, type OnModuleInit } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { randomUUID } from 'node:crypto';
import { SuperadminCoreModule } from '@/backend-superadmin/superadmin-core/superadmin-core.module.js';
import { SuperadminBranchesOverviewBranchEntity } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-branch.entity.js';
import { SuperadminBranchesOverviewManagerAssignmentEntity } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-manager-assignment.entity.js';
import { SuperadminBranchesOverviewCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-controllers/superadmin-branches-overview-command.controller.js';
import { SuperadminBranchesOverviewQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-controllers/superadmin-branches-overview-query.controller.js';
import { SuperadminBranchesOverviewAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-authorization.service.js';
import {
  SuperadminBranchesOverviewBranchCreateService,
  type BranchCreateWritePort,
} from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-branch-create.service.js';
import {
  SuperadminBranchesOverviewBranchCloseService,
  type BranchCloseWritePort,
} from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-branch-close.service.js';
import {
  SuperadminBranchesOverviewManagerTransferService,
  type ManagerTransferWritePort,
} from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-manager-transfer.service.js';
import {
  SuperadminBranchesOverviewBranchDirectoryQueryService,
  type BranchDirectoryReadPort,
} from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-branch-directory-query.service.js';
import type { BranchOperatingStatus, BranchOverviewDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-types/superadmin-branches-overview-types.js';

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
    address: String(row.address ?? ''),
    capacity: Number(row.capacity ?? 0),
    shiftsCount: Number(row.shifts_count ?? 1),
    managerName: String(row.manager_name ?? 'Branch Manager'),
    managerEmail: String(row.email ?? 'manager@libraryos.in'),
    managerPhone: String(row.phone ?? '+919876543210'),
    status: (String(row.status ?? 'active') as BranchOperatingStatus),
    allowedModules: (row.allowed_modules && typeof row.allowed_modules === 'object' ? (row.allowed_modules as Record<string, boolean>) : { catalog: true, circulation: true, seats: true, fees: true }),
    outstandingBooks: 0,
    memberDuesMinor: '0',
    revision: Number(row.revision ?? 0),
  };
}

@Module({
  imports: [
    SuperadminCoreModule,
    TypeOrmModule.forFeature([
      SuperadminBranchesOverviewBranchEntity,
      SuperadminBranchesOverviewManagerAssignmentEntity,
    ]),
  ],
  controllers: [
    SuperadminBranchesOverviewCommandController,
    SuperadminBranchesOverviewQueryController,
  ],
  providers: [
    SuperadminBranchesOverviewAuthorizationService,
    {
      provide: SuperadminBranchesOverviewBranchDirectoryQueryService,
      inject: [SuperadminBranchesOverviewAuthorizationService, DataSource],
      useFactory: (auth: SuperadminBranchesOverviewAuthorizationService, dataSource: DataSource) => {
        const reader: BranchDirectoryReadPort = {
          async listBranches(filter: unknown) {
            const f = (filter && typeof filter === 'object' ? filter : {}) as { page?: number; limit?: number; status?: string };
            const page = Math.max(1, Number(f.page ?? 1));
            const limit = Math.max(1, Math.min(100, Number(f.limit ?? 20)));
            const offset = (page - 1) * limit;
            const rows = (await dataSource.query(
              `SELECT id::text, library_id::text, code, name, city, address, capacity, shifts_count, email, phone, status, allowed_modules, revision
               FROM public.branches WHERE deleted_at IS NULL
               ORDER BY created_at DESC LIMIT $1 OFFSET $2`,
              [limit, offset],
            )) as Record<string, unknown>[];
            const countRows = (await dataSource.query(
              `SELECT COUNT(*)::int AS total FROM public.branches WHERE deleted_at IS NULL`,
            )) as { total: number }[];
            const total = countRows[0]?.total ?? rows.length;
            const totalPages = Math.max(1, Math.ceil(total / limit));
            return {
              items: rows.map(mapRow),
              meta: { page, limit, total, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 },
            };
          },
        };
        return new SuperadminBranchesOverviewBranchDirectoryQueryService(auth, reader);
      },
    },
    {
      provide: SuperadminBranchesOverviewBranchCreateService,
      inject: [SuperadminBranchesOverviewAuthorizationService, DataSource],
      useFactory: (auth: SuperadminBranchesOverviewAuthorizationService, dataSource: DataSource) => {
        const writer: BranchCreateWritePort = {
          async createBranch(_actorId: string, _idempotencyKey: string, payload: unknown) {
            const p = payload as {
              name: string; code: string; libraryId: string; city: string; address: string;
              capacity: number; shifts: number; managerName: string; managerPhone: string;
              managerEmail: string; openingDate: string; workingHours: string; weeklyHolidays?: string;
              status: BranchOperatingStatus; allowedModules: readonly string[];
            };
            const id = randomUUID();
            const modulesObj: Record<string, boolean> = {};
            for (const m of p.allowedModules ?? []) modulesObj[m] = true;
            const rows = (await dataSource.query(
              `INSERT INTO public.branches
                (id, library_id, code, name, city, address, phone, email, opening_date, working_hours, weekly_holidays, capacity, shifts_count, allowed_modules, status, revision)
               VALUES ($1::uuid, $2::uuid, $3, $4, $5, $6, $7, $8, $9::date, $10, $11, $12, $13, $14::jsonb, $15, 0)
               RETURNING id::text, library_id::text, code, name, city, address, capacity, shifts_count, email, phone, status, allowed_modules, revision`,
              [
                id,
                p.libraryId,
                p.code,
                p.name,
                p.city,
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
          },
        };
        return new SuperadminBranchesOverviewBranchCreateService(auth, writer);
      },
    },
    {
      provide: SuperadminBranchesOverviewBranchCloseService,
      inject: [SuperadminBranchesOverviewAuthorizationService, DataSource],
      useFactory: (auth: SuperadminBranchesOverviewAuthorizationService, dataSource: DataSource) => {
        const writer: BranchCloseWritePort = {
          async closeBranch(_actorId: string, _idempotencyKey: string, payload: unknown) {
            const p = payload as { branchId: string; closureNotes: string };
            const rows = unwrapRows(await dataSource.query(
              `UPDATE public.branches
               SET status = 'closed', closure_notes = $2, closed_at = CURRENT_TIMESTAMP, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
               WHERE id = $1::uuid AND deleted_at IS NULL
               RETURNING id::text, library_id::text, code, name, city, address, capacity, shifts_count, email, phone, status, allowed_modules, revision`,
              [p.branchId, p.closureNotes],
            ));
            return mapRow(rows[0]);
          },
        };
        return new SuperadminBranchesOverviewBranchCloseService(auth, writer);
      },
    },
    {
      provide: SuperadminBranchesOverviewManagerTransferService,
      inject: [SuperadminBranchesOverviewAuthorizationService, DataSource],
      useFactory: (auth: SuperadminBranchesOverviewAuthorizationService, dataSource: DataSource) => {
        const writer: ManagerTransferWritePort = {
          async transferManager(_actorId: string, _idempotencyKey: string, payload: unknown) {
            const p = payload as { branchId: string; newManagerName: string; newManagerEmail: string; newManagerPhone: string };
            const rows = unwrapRows(await dataSource.query(
              `UPDATE public.branches
               SET email = $2, phone = $3, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
               WHERE id = $1::uuid AND deleted_at IS NULL
               RETURNING id::text, library_id::text, code, name, city, address, capacity, shifts_count, email, phone, status, allowed_modules, revision`,
              [p.branchId, p.newManagerEmail, p.newManagerPhone],
            ));
            return { ...mapRow(rows[0]), managerName: p.newManagerName };
          },
        };
        return new SuperadminBranchesOverviewManagerTransferService(auth, writer);
      },
    },
  ],
  exports: [SuperadminBranchesOverviewAuthorizationService],
})
export class BranchesOverviewModule implements OnModuleInit {
  constructor(private readonly dataSource: DataSource) {}

  async onModuleInit(): Promise<void> {
    await this.dataSource.query(`
      CREATE TABLE IF NOT EXISTS public.branches (
        id uuid PRIMARY KEY,
        library_id uuid NOT NULL,
        code text NOT NULL,
        name text NOT NULL,
        city text NOT NULL,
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
  }
}
