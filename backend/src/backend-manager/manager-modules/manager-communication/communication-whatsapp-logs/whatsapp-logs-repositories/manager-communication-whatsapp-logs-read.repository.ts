// RESPONSIBILITY: Read-only parameterized SQL queries for WhatsApp delivery logs and tenant business date.
// FLOW: service -> ManagerCommunicationWhatsappLogsReadRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import {
  MANAGER_WHATSAPP_LOG_DISPATCH_MODE_ALIASES,
  MANAGER_WHATSAPP_LOGS_LIMITS,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-constants/manager-communication-whatsapp-logs.constants.js';
import { ManagerCommunicationWhatsappLogsMapper } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-mappers/manager-communication-whatsapp-logs.mapper.js';
import { WHATSAPP_LOG_SELECT_COLUMNS } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-repositories/manager-communication-whatsapp-logs-audit.helper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerWhatsappLogDomain } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-domain/manager-communication-whatsapp-logs.domain.js';
import type {
  ManagerWhatsappLogRow,
  ManagerWhatsappLogsListFilters,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-types/manager-communication-whatsapp-logs.types.js';

@Injectable()
export class ManagerCommunicationWhatsappLogsReadRepository {
  async branchBelongsToLibrary(
    manager: EntityManager,
    libraryId: string,
    branchId: string,
  ): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT 1 AS ok
         FROM public.branches
        WHERE id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL
        LIMIT 1`,
      [branchId, libraryId],
    )) as Array<{ ok: number }>;
    return rows.length > 0;
  }

  async resolveTenantBusinessDate(manager: EntityManager, libraryId: string): Promise<string> {
    const rows = (await manager.query(
      `SELECT to_char(NOW() AT TIME ZONE COALESCE(NULLIF(BTRIM(timezone), ''), 'Asia/Kolkata'), 'YYYY-MM-DD') AS "businessDate"
         FROM public.libraries
        WHERE id = $1::uuid AND deleted_at IS NULL
        LIMIT 1`,
      [libraryId],
    )) as Array<{ businessDate?: string }>;
    const raw = rows[0]?.businessDate;
    if (typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  }

  private buildWhere(libraryId: string, filters: ManagerWhatsappLogsListFilters): { where: string; params: unknown[] } {
    const params: unknown[] = [libraryId];
    let where = `w.library_id = $1::uuid AND w.deleted_at IS NULL`;
    if (filters.branchId) {
      params.push(filters.branchId);
      where += ` AND w.branch_id = $${params.length}::uuid`;
    }
    if (filters.status) {
      params.push(filters.status);
      where += ` AND w.status = $${params.length}::public.admin_whatsapp_logs_status_enum`;
    }
    if (filters.messageType) {
      params.push(filters.messageType.trim().toLowerCase());
      where += ` AND LOWER(COALESCE(w.message_type, '')) = $${params.length}`;
    }
    if (filters.dispatchMode) {
      const tokens = filters.dispatchMode
        .split(',')
        .map((token) => token.trim().toUpperCase())
        .filter(Boolean);
      const includeUnknown = tokens.includes('UNKNOWN');
      const expanded = Array.from(
        new Set(tokens.flatMap((token) => MANAGER_WHATSAPP_LOG_DISPATCH_MODE_ALIASES[token] ?? [])),
      );
      const clauses: string[] = [];
      if (expanded.length === 1) {
        params.push(expanded[0]);
        clauses.push(`UPPER(COALESCE(w.dispatch_mode, '')) = $${params.length}`);
      } else if (expanded.length > 1) {
        params.push(expanded);
        clauses.push(`UPPER(COALESCE(w.dispatch_mode, '')) = ANY($${params.length}::text[])`);
      }
      if (includeUnknown) {
        clauses.push(
          `(w.dispatch_mode IS NULL OR BTRIM(w.dispatch_mode) = '' OR (UPPER(w.dispatch_mode) NOT LIKE '%API%' AND UPPER(w.dispatch_mode) NOT LIKE '%WEB%' AND UPPER(w.dispatch_mode) NOT LIKE '%MANUAL%'))`,
        );
      }
      if (clauses.length === 1) {
        where += ` AND ${clauses[0]}`;
      } else if (clauses.length > 1) {
        where += ` AND (${clauses.join(' OR ')})`;
      } else {
        where += ` AND FALSE`;
      }
    }
    if (filters.dateFrom) {
      params.push(filters.dateFrom);
      where += ` AND (w.created_at AT TIME ZONE COALESCE((SELECT NULLIF(BTRIM(lib.timezone), '') FROM public.libraries lib WHERE lib.id = $1::uuid AND lib.deleted_at IS NULL LIMIT 1), 'Asia/Kolkata'))::date >= $${params.length}::date`;
    }
    if (filters.dateTo) {
      params.push(filters.dateTo);
      where += ` AND (w.created_at AT TIME ZONE COALESCE((SELECT NULLIF(BTRIM(lib.timezone), '') FROM public.libraries lib WHERE lib.id = $1::uuid AND lib.deleted_at IS NULL LIMIT 1), 'Asia/Kolkata'))::date <= $${params.length}::date`;
    }
    if (filters.search) {
      const escaped = filters.search.replaceAll('\\', '\\\\').replaceAll('%', '\\%').replaceAll('_', '\\_');
      params.push(`%${escaped}%`);
      where += ` AND (LOWER(COALESCE(m.name, '')) LIKE LOWER($${params.length}) ESCAPE '\\' OR w.recipient_phone LIKE $${params.length} ESCAPE '\\')`;
    }
    return { where, params };
  }

  async listLogs(
    manager: EntityManager,
    libraryId: string,
    filters: ManagerWhatsappLogsListFilters,
  ): Promise<{ items: ManagerWhatsappLogDomain[]; total: number; page: number; limit: number }> {
    const { where, params } = this.buildWhere(libraryId, filters);
    const page = Math.max(1, filters.page ?? 1);
    const limit = Math.min(MANAGER_WHATSAPP_LOGS_LIMITS.LIST_LIMIT_MAX, Math.max(1, filters.limit ?? MANAGER_WHATSAPP_LOGS_LIMITS.LIST_LIMIT_MAX));
    const offset = (page - 1) * limit;

    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total
         FROM public.admin_whatsapp_logs w
         LEFT JOIN public.admin_members m
           ON m.id = w.member_id
          AND m.library_id = w.library_id
          AND m.branch_id = w.branch_id
          AND m.deleted_at IS NULL
        WHERE ${where}`,
      params,
    )) as Array<{ total: number | string }>;
    const total = Number(countRows[0]?.total ?? 0);

    const rowParams = [...params, limit, offset];
    const rows = (await manager.query(
      `SELECT ${WHATSAPP_LOG_SELECT_COLUMNS}
         FROM public.admin_whatsapp_logs w
         LEFT JOIN public.admin_members m
           ON m.id = w.member_id
          AND m.library_id = w.library_id
          AND m.branch_id = w.branch_id
          AND m.deleted_at IS NULL
        WHERE ${where}
        ORDER BY w.created_at DESC, w.id DESC
        LIMIT $${rowParams.length - 1}::int OFFSET $${rowParams.length}::int`,
      rowParams,
    )) as ManagerWhatsappLogRow[];

    return {
      items: rows.map((row) => ManagerCommunicationWhatsappLogsMapper.toDomain(row)),
      total,
      page,
      limit,
    };
  }
}
