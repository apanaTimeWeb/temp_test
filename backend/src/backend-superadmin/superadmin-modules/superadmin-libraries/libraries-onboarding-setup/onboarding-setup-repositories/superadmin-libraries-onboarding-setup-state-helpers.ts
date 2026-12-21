// RESPONSIBILITY: Shared transactional, audit/outbox, and PostgreSQL error-mapping helpers for libraries-onboarding-setup state repository.
// FLOW: SuperadminLibrariesOnboardingSetupStateRepository -> superadmin-libraries-onboarding-setup-state-helpers.ts -> PostgreSQL (users, audit_logs, outbox_events)

import { randomUUID } from 'node:crypto';

import { HttpStatus } from '@nestjs/common';

import type { DataSource } from 'typeorm';

import { extractReturningRows } from '@/backend-superadmin/superadmin-core/superadmin-utils/normalize-pg-rows.js';

import { SUPERADMIN_LIBRARIES_ONBOARDING_SETUP_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-constants/superadmin-libraries-onboarding-setup-constants.js';
import { SUPERADMIN_LIBRARIES_ONBOARDING_SETUP_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-constants/superadmin-libraries-onboarding-setup-events.constants.js';
import { SuperadminLibrariesOnboardingSetupException } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-exceptions/superadmin-libraries-onboarding-setup-exceptions.js';
import type { OnboardingSetupDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-types/superadmin-libraries-onboarding-setup-types.js';

export const ONBOARDING_UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface QueryRunnerLike {
  query(sql: string, params?: unknown[]): Promise<unknown>;
}

export interface OnboardingStateDbRow {
  readonly id: string;
  readonly library_id: string | null;
  readonly revision: number;
  readonly library_name?: string | null;
  readonly address?: string | null;
  readonly city?: string | null;
  readonly gst?: string | null;
  readonly seat_count?: number | null;
  readonly seat_prefix?: string | null;
  readonly shift_draft?: { name: string; start: string; end: string }[] | null;
  readonly plan_draft?: { name: string; days: number; price: number }[] | null;
}

export interface SaveStepPayloadInput {
  readonly libraryId: string;
  readonly step: number;
  readonly branchDetails?: { readonly name: string; readonly address: string; readonly city: string; readonly gst?: string };
  readonly seats?: { readonly count: number; readonly prefix: string };
  readonly shifts?: readonly { readonly name: string; readonly start: string; readonly end: string }[];
  readonly plans?: readonly { readonly name: string; readonly days: number; readonly price: number }[];
}

export function extractPgCode(error: unknown): string | undefined {
  if (!error || typeof error !== 'object') return undefined;
  const err = error as { code?: unknown; driverError?: { code?: unknown } };
  if (typeof err.code === 'string') return err.code;
  if (typeof err.driverError?.code === 'string') return err.driverError.code;
  return undefined;
}

export function mapOnboardingPgError(error: unknown): never {
  if (error instanceof SuperadminLibrariesOnboardingSetupException) {
    throw error;
  }
  const code = extractPgCode(error);
  const codes = SUPERADMIN_LIBRARIES_ONBOARDING_SETUP_CONSTANTS.ERROR_CODES;
  if (code === '23505') {
    throw new SuperadminLibrariesOnboardingSetupException(
      codes.CONFLICT,
      'Onboarding draft conflicts with an existing record.',
      HttpStatus.CONFLICT,
      'errors.onboarding_draft_conflict',
    );
  }
  if (code === '22P02' || code === '23514' || code === '23503') {
    throw new SuperadminLibrariesOnboardingSetupException(
      codes.VALIDATION_FAILED,
      'Onboarding setup data violates database validation constraints.',
      HttpStatus.BAD_REQUEST,
      'errors.validation_dto_failed',
    );
  }
  throw new SuperadminLibrariesOnboardingSetupException(
    codes.PERSISTENCE_FAILED,
    'Unable to persist onboarding setup state in PostgreSQL.',
    HttpStatus.INTERNAL_SERVER_ERROR,
    'errors.onboarding_persistence_failed',
  );
}

export async function runWithOptionalTransaction<T>(
  ds: DataSource,
  fn: (runner: QueryRunnerLike) => Promise<T>,
): Promise<T> {
  if (typeof ds.transaction === 'function') {
    return ds.transaction(async (manager) => fn(manager as unknown as QueryRunnerLike));
  }
  return fn(ds as unknown as QueryRunnerLike);
}

export function buildSaveResult(id: string, libraryId: string, step: number, revision: number): OnboardingSetupDomainRecord {
  return {
    id,
    libraryId,
    currentStep: step,
    completedSteps: Array.from({ length: Math.min(4, Math.max(1, step)) }, (_, i) => i + 1),
    skipped: false,
    completed: step >= 4,
    revision,
  };
}

export function mapOnboardingStateRow(row: OnboardingStateDbRow, fallbackLibraryId: string): OnboardingSetupDomainRecord {
  const hasBranch = Boolean(row.library_name);
  const hasShifts = Array.isArray(row.shift_draft) && row.shift_draft.length > 0;
  const hasSeats = typeof row.seat_count === 'number' && row.seat_count > 0;
  const hasPlans = Array.isArray(row.plan_draft) && row.plan_draft.length > 0;
  const completedSteps: number[] = [];
  if (hasBranch) completedSteps.push(1);
  if (hasShifts) completedSteps.push(2);
  if (hasSeats) completedSteps.push(3);
  if (hasPlans) completedSteps.push(4);
  const currentStep = completedSteps.length > 0 ? Math.min(4, completedSteps[completedSteps.length - 1]!) : 1;

  return {
    id: row.id,
    libraryId: row.library_id ?? fallbackLibraryId,
    currentStep,
    completedSteps,
    skipped: false,
    completed: completedSteps.length === 4,
    revision: row.revision,
    ...(row.library_name
      ? {
          branch: {
            name: row.library_name,
            address: row.address ?? '',
            city: row.city ?? '',
            ...(row.gst ? { gst: row.gst } : {}),
          },
        }
      : {}),
    ...(Array.isArray(row.shift_draft) ? { shifts: { shifts: row.shift_draft } } : {}),
    ...(typeof row.seat_count === 'number' ? { seats: { count: row.seat_count, prefix: row.seat_prefix ?? '' } } : {}),
    ...(Array.isArray(row.plan_draft) ? { plans: { plans: row.plan_draft } } : {}),
  };
}

export async function persistOnboardingAuditAndOutbox(
  runner: QueryRunnerLike,
  params: { actorId: string; setupId: string; step: number; libraryId: string; fkLibraryId?: string | null; requestId?: string },
): Promise<void> {
  let resolvedActorId: string | null = null;
  if (params.actorId && ONBOARDING_UUID_PATTERN.test(params.actorId)) {
    const users = extractReturningRows<{ id?: string }>(
      await runner.query(`SELECT id FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`, [params.actorId]),
    );
    resolvedActorId = users.length > 0 ? params.actorId : null;
  }
  let fkLibId: string | null = null;
  if (params.fkLibraryId !== undefined) {
    fkLibId = params.fkLibraryId && ONBOARDING_UUID_PATTERN.test(params.fkLibraryId) ? params.fkLibraryId : null;
  } else if (params.libraryId && ONBOARDING_UUID_PATTERN.test(params.libraryId)) {
    const libs = extractReturningRows<{ id?: string }>(
      await runner.query(`SELECT id FROM public.libraries WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`, [params.libraryId]),
    );
    fkLibId = libs.length > 0 ? params.libraryId : null;
  }
  const reqUuid = params.requestId && ONBOARDING_UUID_PATTERN.test(params.requestId) ? params.requestId : randomUUID();
  const auditPayload = { step: params.step, libraryId: params.libraryId };
  const eventType =
    params.step >= SUPERADMIN_LIBRARIES_ONBOARDING_SETUP_CONSTANTS.MAX_STEPS
      ? SUPERADMIN_LIBRARIES_ONBOARDING_SETUP_EVENTS.ONBOARDING_COMPLETED
      : SUPERADMIN_LIBRARIES_ONBOARDING_SETUP_EVENTS.ONBOARDING_SAVED;

  await runner.query(
    `INSERT INTO public.audit_logs (
       id, actor_id, actor_role, operation, occurred_at, outcome,
       resource_type, resource_id, request_id, reason, library_id, new_value, created_at
     ) VALUES ($1::uuid, $2::uuid, 'SUPERADMIN', 'ONBOARDING_STEP_SAVED', NOW(), 'SUCCESS', 'onboarding_setup', $3::text, $4::uuid, 'Onboarding setup step persisted', $5::uuid, $6::jsonb, NOW())`,
    [randomUUID(), resolvedActorId, params.setupId, reqUuid, fkLibId, JSON.stringify(auditPayload)],
  );
  await runner.query(
    `INSERT INTO public.outbox_events (
       id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status
     ) VALUES ($1::uuid, $2::uuid, $3::text, $4::uuid, $5::jsonb, 1, NOW(), 0, 'PENDING')`,
    [randomUUID(), randomUUID(), eventType, params.setupId, JSON.stringify(auditPayload)],
  );
}
