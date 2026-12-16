// RESPONSIBILITY: Autonomous NestJS sub-module definition for libraries-profile-configuration.
// FLOW: superadmin domain aggregator module -> LibrariesProfileConfigurationModule -> controllers/providers

import {
  BadRequestException,
  ConflictException,
  Module,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';
import { isIP } from 'node:net';

import { DataSource } from 'typeorm';

import { SuperadminCoreModule } from '@/backend-superadmin/superadmin-core/superadmin-core.module.js';
import { extractReturningRows } from '@/backend-superadmin/superadmin-core/superadmin-utils/normalize-pg-rows.js';

import { SuperadminLibrariesProfileConfigurationCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-controllers/superadmin-libraries-profile-configuration-command.controller.js';
import { SuperadminLibrariesProfileConfigurationQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-controllers/superadmin-libraries-profile-configuration-query.controller.js';
import { SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-constants/superadmin-libraries-profile-configuration-events.constants.js';
import { SuperadminLibrariesProfileConfigurationAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-services/superadmin-libraries-profile-configuration-authorization.service.js';
import {
  SuperadminLibrariesProfileConfigurationLibraryProfileQueryService,
  type LibraryProfileReadPort,
} from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-services/superadmin-libraries-profile-configuration-library-profile-query.service.js';
import {
  SuperadminLibrariesProfileConfigurationLibraryProfileUpdateService,
  type LibraryProfileWritePort,
} from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-services/superadmin-libraries-profile-configuration-library-profile-update.service.js';

import type {
  LibraryProfileConfigurationDomainRecord,
  LibraryProfileSessionSummary,
  ProfileWriteActorMeta,
} from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-types/superadmin-libraries-profile-configuration-types.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function assertInitialized(dataSource?: DataSource): DataSource {
  if (!dataSource?.isInitialized) {
    throw new ServiceUnavailableException('POSTGRESQL_DATA_SOURCE_UNAVAILABLE');
  }
  return dataSource;
}

function normalizeAuditMeta(meta?: ProfileWriteActorMeta): {
  requestId: string | null;
  actorRole: string;
  ipAddress: string | null;
} {
  const requestId = meta?.requestId && UUID_REGEX.test(meta.requestId) ? meta.requestId : null;
  const actorRole = meta?.roleId?.trim() || 'SUPERADMIN';
  const ipCandidate = meta?.ipAddress?.trim() || '';
  const ipAddress =
    ipCandidate.length > 0 && isIP(ipCandidate) !== 0 && !ipCandidate.includes('%') ? ipCandidate : null;
  return { requestId, actorRole, ipAddress };
}

async function loadTelemetry(
  dataSource: DataSource,
  actorId: string,
): Promise<{
  mfaEnabled: boolean;
  mfaMethod: string | null;
  activeSessions: LibraryProfileSessionSummary[];
}> {
  const mfaRows = (await dataSource.query(
    `SELECT method
     FROM public.user_mfa_enrollments
     WHERE user_id = $1::uuid AND deleted_at IS NULL AND UPPER(status) = 'ACTIVE'
     ORDER BY enrolled_at DESC NULLS LAST, created_at DESC
     LIMIT 1`,
    [actorId],
  )) as Array<{ method: string }>;

  const sessionRows = (await dataSource.query(
    `SELECT id::text AS id, device, browser, location, ip_address::text AS ip_address, last_seen_at, status
     FROM public.user_sessions
     WHERE user_id = $1::uuid AND deleted_at IS NULL AND UPPER(status) = 'ACTIVE'
     ORDER BY last_seen_at DESC
     LIMIT 5`,
    [actorId],
  )) as Array<{
    id: string;
    device: string;
    browser: string | null;
    location: string | null;
    ip_address: string | null;
    last_seen_at: Date | string;
    status: string;
  }>;

  return {
    mfaEnabled: mfaRows.length > 0,
    mfaMethod: mfaRows[0]?.method ?? null,
    activeSessions: sessionRows.map((row) => ({
      id: row.id,
      device: row.device,
      browser: row.browser ?? null,
      location: row.location ?? null,
      ipAddress: row.ip_address ?? null,
      lastSeenAt: row.last_seen_at instanceof Date ? row.last_seen_at.toISOString() : String(row.last_seen_at),
      status: row.status,
    })),
  };
}

@Module({
  imports: [SuperadminCoreModule],
  controllers: [
    SuperadminLibrariesProfileConfigurationCommandController,
    SuperadminLibrariesProfileConfigurationQueryController,
  ],
  providers: [
    SuperadminLibrariesProfileConfigurationAuthorizationService,
    {
      provide: SuperadminLibrariesProfileConfigurationLibraryProfileQueryService,
      inject: [SuperadminLibrariesProfileConfigurationAuthorizationService, DataSource],
      useFactory: (auth: SuperadminLibrariesProfileConfigurationAuthorizationService, dataSource: DataSource) => {
        const reader: LibraryProfileReadPort = {
          async findByActorId(actorId: string): Promise<LibraryProfileConfigurationDomainRecord | null> {
            const ds = assertInitialized(dataSource);
            const rows = (await ds.query(
              `SELECT id::text, display_name, email, phone, status, revision
               FROM public.users
               WHERE id = $1::uuid AND deleted_at IS NULL
               LIMIT 1`,
              [actorId],
            )) as { id: string; display_name: string; email: string; phone: string | null; status: string; revision: number }[];
            if (rows.length === 0) return null;
            const telemetry = await loadTelemetry(ds, actorId);
            return {
              id: rows[0].id,
              fullName: rows[0].display_name,
              email: rows[0].email,
              phone: rows[0].phone ?? '',
              revision: rows[0].revision,
              status: rows[0].status,
              ...telemetry,
            };
          },
        };
        return new SuperadminLibrariesProfileConfigurationLibraryProfileQueryService(auth, reader);
      },
    },
    {
      provide: SuperadminLibrariesProfileConfigurationLibraryProfileUpdateService,
      inject: [SuperadminLibrariesProfileConfigurationAuthorizationService, DataSource],
      useFactory: (auth: SuperadminLibrariesProfileConfigurationAuthorizationService, dataSource: DataSource) => {
        const writer: LibraryProfileWritePort = {
          async updateProfile(
            actorId: string,
            _idempotencyKey: string,
            payload: unknown,
            meta?: ProfileWriteActorMeta,
          ): Promise<LibraryProfileConfigurationDomainRecord> {
            const ds = assertInitialized(dataSource);
            const p = payload as { fullName: string; email: string; phone: string };
            const auditMeta = normalizeAuditMeta(meta);

            const updated = await ds.transaction(async (tx) => {
              const existing = (await tx.query(
                `SELECT revision, status FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL FOR UPDATE`,
                [actorId],
              )) as Array<{ revision: number; status: string }>;
              if (existing.length === 0) {
                throw new NotFoundException('LIBRARIES.PROFILE.NOT_FOUND');
              }

              const conflicts = (await tx.query(
                `SELECT 1 FROM public.users WHERE LOWER(email) = LOWER($1) AND id <> $2::uuid AND deleted_at IS NULL LIMIT 1`,
                [p.email, actorId],
              )) as Array<Record<string, unknown>>;
              if (conflicts.length > 0) {
                throw new ConflictException('Email address is already in use by another account.');
              }

              const rows = extractReturningRows<{
                id: string;
                display_name: string;
                email: string;
                phone: string | null;
                status: string;
                revision: number;
              }>(
                await tx.query(
                  `UPDATE public.users
                   SET display_name = $2, email = LOWER($3), phone = $4, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
                   WHERE id = $1::uuid AND deleted_at IS NULL
                   RETURNING id::text, display_name, email, phone, status, revision`,
                  [actorId, p.fullName, p.email, p.phone],
                ),
              );
              if (rows.length === 0) {
                throw new NotFoundException('LIBRARIES.PROFILE.NOT_FOUND');
              }

              const eventId = randomUUID();
              await tx.query(
                `INSERT INTO public.audit_logs (
                   id, actor_id, actor_role, operation, occurred_at, outcome,
                   resource_type, resource_id, request_id, old_value, new_value, ip_address
                 ) VALUES (
                   $1::uuid, $2::uuid, $3, $4, CURRENT_TIMESTAMP, 'SUCCESS',
                   'PROFILE', $2, $5::uuid, $6::jsonb, $7::jsonb, $8::inet
                 )`,
                [
                  randomUUID(),
                  actorId,
                  auditMeta.actorRole,
                  SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_EVENTS.PROFILE_UPDATED,
                  auditMeta.requestId,
                  JSON.stringify({ revision: existing[0].revision }),
                  JSON.stringify({ revision: rows[0].revision }),
                  auditMeta.ipAddress,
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
                  eventId,
                  SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_EVENTS.PROFILE_UPDATED,
                  actorId,
                  JSON.stringify({
                    aggregateId: actorId,
                    revision: rows[0].revision,
                    requestId: auditMeta.requestId,
                  }),
                ],
              );

              return rows[0];
            });

            const telemetry = await loadTelemetry(ds, actorId);
            return {
              id: updated.id,
              fullName: updated.display_name,
              email: updated.email,
              phone: updated.phone ?? p.phone,
              revision: updated.revision,
              status: updated.status,
              ...telemetry,
            };
          },
          async changePassword(
            actorId: string,
            _idempotencyKey: string,
            currentPassword: string,
            newPassword: string,
            meta?: ProfileWriteActorMeta,
          ): Promise<void> {
            const ds = assertInitialized(dataSource);
            const auditMeta = normalizeAuditMeta(meta);

            await ds.transaction(async (tx) => {
              const existing = (await tx.query(
                `SELECT password_hash, revision FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL FOR UPDATE`,
                [actorId],
              )) as Array<{ password_hash: string | null; revision: number }>;
              if (existing.length === 0) {
                throw new NotFoundException('LIBRARIES.PROFILE.NOT_FOUND');
              }
              const storedHash = existing[0].password_hash;
              if (!storedHash) {
                throw new BadRequestException('No password hash configured for current account verification.');
              }
              const [salt, expectedHex] = storedHash.split(':');
              if (!salt || !expectedHex) {
                throw new BadRequestException('Current master password verification failed.');
              }
              const actual = scryptSync(currentPassword, salt, 64);
              const expected = Buffer.from(expectedHex, 'hex');
              if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
                throw new BadRequestException('Current master password is incorrect.');
              }

              const nextSalt = randomBytes(16).toString('hex');
              const nextDerived = scryptSync(newPassword, nextSalt, 64).toString('hex');
              const rows = extractReturningRows<{ revision: number }>(
                await tx.query(
                  `UPDATE public.users
                   SET password_hash = $2, is_temporary_password = false, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
                   WHERE id = $1::uuid AND deleted_at IS NULL
                   RETURNING revision`,
                  [actorId, `${nextSalt}:${nextDerived}`],
                ),
              );
              const nextRevision = rows[0]?.revision ?? existing[0].revision + 1;

              await tx.query(
                `INSERT INTO public.audit_logs (
                   id, actor_id, actor_role, operation, occurred_at, outcome,
                   resource_type, resource_id, request_id, old_value, new_value, ip_address
                 ) VALUES (
                   $1::uuid, $2::uuid, $3, $4, CURRENT_TIMESTAMP, 'SUCCESS',
                   'PROFILE', $2, $5::uuid, $6::jsonb, $7::jsonb, $8::inet
                 )`,
                [
                  randomUUID(),
                  actorId,
                  auditMeta.actorRole,
                  SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_EVENTS.PASSWORD_CHANGED,
                  auditMeta.requestId,
                  JSON.stringify({ revision: existing[0].revision }),
                  JSON.stringify({ revision: nextRevision }),
                  auditMeta.ipAddress,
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
                  SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_EVENTS.PASSWORD_CHANGED,
                  actorId,
                  JSON.stringify({
                    aggregateId: actorId,
                    revision: nextRevision,
                    requestId: auditMeta.requestId,
                  }),
                ],
              );
            });
          },
        };
        return new SuperadminLibrariesProfileConfigurationLibraryProfileUpdateService(auth, writer);
      },
    },
  ],
  exports: [SuperadminLibrariesProfileConfigurationAuthorizationService],
})
export class LibrariesProfileConfigurationModule {}
