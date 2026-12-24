// RESPONSIBILITY: Shared audit metadata, telemetry read, outbox append, and PG error-mapping helpers for libraries-profile-configuration.
// FLOW: SuperadminLibrariesProfileConfigurationRepository -> superadmin-libraries-profile-configuration-helpers.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';

import {
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';

import type { DataSource } from 'typeorm';

import { SuperadminLibrariesProfileConfigurationException } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-exceptions/superadmin-libraries-profile-configuration-exceptions.js';
import type {
  LibraryProfileSessionSummary,
  ProfileWriteActorMeta,
} from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-types/superadmin-libraries-profile-configuration-types.js';

export const PROFILE_UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function assertProfileDataSource(dataSource?: DataSource): DataSource {
  if (!dataSource?.isInitialized) {
    throw new ServiceUnavailableException('POSTGRESQL_DATA_SOURCE_UNAVAILABLE');
  }
  return dataSource;
}

export function extractPgCode(error: unknown): string | undefined {
  if (!error || typeof error !== 'object') return undefined;
  const err = error as { code?: unknown; driverError?: { code?: unknown } };
  if (typeof err.code === 'string') return err.code;
  if (typeof err.driverError?.code === 'string') return err.driverError.code;
  return undefined;
}

export function mapProfilePgError(error: unknown): never {
  if (
    error instanceof SuperadminLibrariesProfileConfigurationException ||
    error instanceof BadRequestException ||
    error instanceof ConflictException ||
    error instanceof NotFoundException ||
    error instanceof ServiceUnavailableException
  ) {
    throw error;
  }
  const code = extractPgCode(error);
  if (code === '23505') {
    throw new ConflictException('PROFILE.EMAIL.CONFLICT');
  }
  if (code === '22P02' || code === '23503' || code === '23514') {
    throw new BadRequestException('VALIDATION.DTO.FAILED');
  }
  throw new InternalServerErrorException('PROFILE.CONFIGURATION.INTERNAL_ERROR');
}

export function normalizeAuditMeta(meta?: ProfileWriteActorMeta): {
  requestId: string | null;
  actorRole: string;
  ipAddress: string | null;
} {
  const requestId = meta?.requestId && PROFILE_UUID_REGEX.test(meta.requestId) ? meta.requestId : null;
  const actorRole = meta?.roleId?.trim() || 'SUPERADMIN';
  const ipCandidate = meta?.ipAddress?.trim() || '';
  const ipAddress = ipCandidate.length > 0 && isIP(ipCandidate) !== 0 && !ipCandidate.includes('%') ? ipCandidate : null;
  return { requestId, actorRole, ipAddress };
}

const LIVE_SESSION_FILTER_SQL =
  "deleted_at IS NULL AND UPPER(COALESCE(status, '')) = 'ACTIVE' AND revoked_at IS NULL AND (expires_at IS NULL OR expires_at > NOW())";

export async function loadProfileTelemetry(
  dataSource: DataSource,
  actorId: string,
  currentSessionId?: string,
): Promise<{
  mfaEnabled: boolean;
  mfaMethod: string | null;
  activeSessions: LibraryProfileSessionSummary[];
  activeSessionsTotal: number;
}> {
  const [mfaRows, countRows, sessionRows] = await Promise.all([
    dataSource.query(
      `SELECT method
       FROM public.user_mfa_enrollments
       WHERE user_id = $1::uuid AND deleted_at IS NULL AND UPPER(status) = 'ACTIVE'
       ORDER BY enrolled_at DESC NULLS LAST, created_at DESC, id DESC
       LIMIT 1`,
      [actorId],
    ) as Promise<Array<{ method: string }>>,
    dataSource.query(
      `SELECT COUNT(*)::int AS total
       FROM public.user_sessions
       WHERE user_id = $1::uuid AND ${LIVE_SESSION_FILTER_SQL}`,
      [actorId],
    ) as Promise<Array<{ total: number }>>,
    dataSource.query(
      `SELECT id::text AS id, device, browser, location, ip_address::text AS ip_address, last_seen_at, status
       FROM public.user_sessions
       WHERE user_id = $1::uuid AND ${LIVE_SESSION_FILTER_SQL}
       ORDER BY last_seen_at DESC, id DESC
       LIMIT 20`,
      [actorId],
    ) as Promise<
      Array<{
        id: string;
        device: string;
        browser: string | null;
        location: string | null;
        ip_address: string | null;
        last_seen_at: Date | string;
        status: string;
      }>
    >,
  ]);

  return {
    mfaEnabled: mfaRows.length > 0,
    mfaMethod: mfaRows[0]?.method ?? null,
    activeSessionsTotal: Number(countRows[0]?.total ?? sessionRows.length),
    activeSessions: sessionRows.map((row) => ({
      id: row.id,
      device: row.device,
      browser: row.browser ?? null,
      location: row.location ?? null,
      ipAddress: row.ip_address ?? null,
      lastSeenAt: row.last_seen_at instanceof Date ? row.last_seen_at.toISOString() : String(row.last_seen_at),
      status: row.status,
      isCurrent: Boolean(currentSessionId && row.id === currentSessionId),
    })),
  };
}

export async function appendProfileAuditAndOutbox(
  tx: { query(sql: string, params?: unknown[]): Promise<unknown> },
  params: {
    actorId: string;
    eventType: string;
    auditMeta: { requestId: string | null; actorRole: string; ipAddress: string | null };
    oldRevision: number;
    newRevision: number;
    resourceType?: string;
    resourceId?: string;
  },
): Promise<void> {
  await tx.query(
    `INSERT INTO public.audit_logs (
       id, actor_id, actor_role, operation, occurred_at, outcome,
       resource_type, resource_id, request_id, old_value, new_value, ip_address
     ) VALUES (
       $1::uuid, $2::uuid, $3, $4, CURRENT_TIMESTAMP, 'SUCCESS',
       $9, $10, $5::uuid, $6::jsonb, $7::jsonb, $8::inet
     )`,
    [
      randomUUID(),
      params.actorId,
      params.auditMeta.actorRole,
      params.eventType,
      params.auditMeta.requestId,
      JSON.stringify({ revision: params.oldRevision }),
      JSON.stringify({ revision: params.newRevision }),
      params.auditMeta.ipAddress,
      params.resourceType ?? 'PROFILE',
      params.resourceId ?? params.actorId,
    ],
  );
  await tx.query(
    `INSERT INTO public.outbox_events (
       id, event_id, event_type, aggregate_id, payload,
       schema_version, available_at, attempt_count, status
     ) VALUES (
       $1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb,
       1, CURRENT_TIMESTAMP, 0, 'PENDING'
     )`,
    [
      randomUUID(),
      randomUUID(),
      params.eventType,
      params.actorId,
      JSON.stringify({
        aggregateId: params.actorId,
        revision: params.newRevision,
        requestId: params.auditMeta.requestId,
      }),
    ],
  );
}
