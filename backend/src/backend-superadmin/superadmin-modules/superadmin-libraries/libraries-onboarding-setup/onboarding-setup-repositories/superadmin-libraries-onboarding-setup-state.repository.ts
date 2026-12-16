// RESPONSIBILITY: PostgreSQL persistence repository for libraries-onboarding-setup state read/write ports.
// FLOW: services -> SuperadminLibrariesOnboardingSetupStateRepository -> PostgreSQL (libraries, superadmin_libraries_onboarding_setups)

import { randomUUID } from 'node:crypto';

import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { DataSource } from 'typeorm';

import { extractReturningRows } from '@/backend-superadmin/superadmin-core/superadmin-utils/normalize-pg-rows.js';

import { SUPERADMIN_LIBRARIES_ONBOARDING_SETUP_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-constants/superadmin-libraries-onboarding-setup-constants.js';
import { SuperadminLibrariesOnboardingSetupException } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-exceptions/superadmin-libraries-onboarding-setup-exceptions.js';
import type { OnboardingStateWritePort } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-services/superadmin-libraries-onboarding-setup-onboarding-save.service.js';
import type { OnboardingStateReadPort } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-services/superadmin-libraries-onboarding-setup-onboarding-state-query.service.js';
import type { OnboardingSetupDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-types/superadmin-libraries-onboarding-setup-types.js';

interface QueryRunnerLike {
  query(sql: string, params?: unknown[]): Promise<unknown>;
}

async function runWithOptionalTransaction<T>(
  ds: DataSource,
  fn: (runner: QueryRunnerLike) => Promise<T>,
): Promise<T> {
  if (typeof ds.transaction === 'function') {
    return ds.transaction(async (manager) => fn(manager as unknown as QueryRunnerLike));
  }
  return fn(ds as unknown as QueryRunnerLike);
}

async function persistOnboardingAuditAndOutbox(
  runner: QueryRunnerLike,
  params: { actorId: string; setupId: string; step: number; libraryId: string; requestId?: string },
): Promise<void> {
  const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  let resolvedActorId: string | null = null;
  if (params.actorId && UUID_PATTERN.test(params.actorId)) {
    const users = extractReturningRows<{ id?: string }>(
      await runner.query(`SELECT id FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`, [params.actorId]),
    );
    resolvedActorId = users.length > 0 ? params.actorId : null;
  }
  const fkLibId = UUID_PATTERN.test(params.libraryId) ? params.libraryId : null;
  const reqUuid = params.requestId && UUID_PATTERN.test(params.requestId) ? params.requestId : randomUUID();
  const auditPayload = { step: params.step, libraryId: params.libraryId };

  await runner.query(
    `INSERT INTO public.audit_logs (
       id, actor_id, actor_role, operation, occurred_at, outcome,
       resource_type, resource_id, request_id, reason, library_id, new_value, created_at
     ) VALUES ($1::uuid, $2::uuid, 'SUPERADMIN', 'ONBOARDING_STEP_SAVED', NOW(), 'SUCCESS', 'onboarding_setup', $3, $4::uuid, 'Onboarding setup step persisted', $5::uuid, $6::jsonb, NOW())`,
    [randomUUID(), resolvedActorId, params.setupId, reqUuid, fkLibId, JSON.stringify(auditPayload)],
  );
  await runner.query(
    `INSERT INTO public.outbox_events (
       id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status
     ) VALUES ($1::uuid, $2::uuid, 'superadmin.libraries.onboarding.saved', $3::uuid, $4::jsonb, 1, NOW(), 0, 'PENDING')`,
    [randomUUID(), randomUUID(), params.setupId, JSON.stringify(auditPayload)],
  );
}

@Injectable()
export class SuperadminLibrariesOnboardingSetupStateRepository
  implements OnboardingStateWritePort, OnboardingStateReadPort
{
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  /**
   * @description Executes saveStep operation.
   * @returns Promise resolving to the operation result.
   */
  async saveStep(actorId: string, _idempotencyKey: string, payload: unknown): Promise<OnboardingSetupDomainRecord> {
    const p = payload as {
      libraryId: string;
      step: number;
      branchDetails?: { name: string; address: string; city: string; gst?: string };
      seats?: { count: number; prefix: string };
      shifts?: { name: string; start: string; end: string }[];
      plans?: { name: string; days: number; price: number }[];
    };
    if (!this.dataSource?.isInitialized) {
      throw new SuperadminLibrariesOnboardingSetupException(
        'ONBOARDING.REPOSITORY.UNAVAILABLE',
        'PostgreSQL DataSource is required for saving onboarding setup progress.',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    return runWithOptionalTransaction(this.dataSource, async (runner) => {
      const libExists = extractReturningRows<{ id: string }>(
        await runner.query('SELECT id FROM public.libraries WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1', [p.libraryId]),
      );
      const fkLibraryId = libExists.length > 0 ? p.libraryId : null;
      const existing = extractReturningRows<{ id: string; revision: number }>(
        await runner.query(
          `SELECT id::text, revision FROM public.superadmin_libraries_onboarding_setups
           WHERE (library_id = $1::uuid OR id = $1::uuid) AND deleted_at IS NULL
           ORDER BY created_at DESC LIMIT 1`,
          [p.libraryId],
        ),
      );

      if (existing.length > 0) {
        const updated = extractReturningRows<{ id: string; revision: number }>(
          await runner.query(
            `UPDATE public.superadmin_libraries_onboarding_setups
             SET library_name = COALESCE($2, library_name),
                 address = COALESCE($3, address),
                 city = COALESCE($4, city),
                 gst = COALESCE($5, gst),
                 seat_count = COALESCE($6, seat_count),
                 seat_prefix = COALESCE($7, seat_prefix),
                 shift_draft = COALESCE($8::jsonb, shift_draft),
                 plan_draft = COALESCE($9::jsonb, plan_draft),
                 revision = revision + 1,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $1::uuid AND deleted_at IS NULL RETURNING id::text, revision`,
            [
              existing[0].id,
              p.branchDetails?.name ?? null,
              p.branchDetails?.address ?? null,
              p.branchDetails?.city ?? null,
              p.branchDetails?.gst ?? null,
              p.seats?.count ?? null,
              p.seats?.prefix ?? null,
              p.shifts ? JSON.stringify(p.shifts) : null,
              p.plans ? JSON.stringify(p.plans) : null,
            ],
          ),
        );
        await persistOnboardingAuditAndOutbox(runner, {
          actorId,
          setupId: updated[0].id,
          step: p.step,
          libraryId: p.libraryId,
        });
        return {
          id: updated[0].id,
          libraryId: p.libraryId,
          currentStep: p.step,
          completedSteps: Array.from({ length: Math.min(4, Math.max(1, p.step)) }, (_, i) => i + 1),
          skipped: false,
          completed: p.step >= 4,
          revision: updated[0].revision,
        };
      }

      if (!p.branchDetails) {
        throw new SuperadminLibrariesOnboardingSetupException(
          SUPERADMIN_LIBRARIES_ONBOARDING_SETUP_CONSTANTS.ERROR_CODES.VALIDATION_FAILED,
          'Step 1 branch details are required before initializing an onboarding draft.',
          HttpStatus.BAD_REQUEST,
        );
      }

      const libName = p.branchDetails.name;
      const address = p.branchDetails.address;
      const city = p.branchDetails.city;
      const seatCount = p.seats?.count ?? 1;
      const seatPrefix = p.seats?.prefix ?? 'S';
      const shifts = JSON.stringify(p.shifts ?? [{ name: 'Default Shift', start: '06:00', end: '14:00' }]);
      const plans = JSON.stringify(p.plans ?? [{ name: 'Standard', days: 30, price: 0 }]);

      const id = fkLibraryId ? randomUUID() : p.libraryId;
      const inserted = extractReturningRows<{ id: string; revision: number }>(
        await runner.query(
          `INSERT INTO public.superadmin_libraries_onboarding_setups
            (id, library_id, created_by_id, library_name, address, city, gst, seat_count, seat_prefix, shift_draft, plan_draft, workflow_view, revision)
           VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, $6, $7, $8, $9, $10::jsonb, $11::jsonb, 'overview', 0)
           RETURNING id::text, revision`,
          [id, fkLibraryId, actorId, libName, address, city, p.branchDetails.gst ?? null, seatCount, seatPrefix, shifts, plans],
        ),
      );
      await persistOnboardingAuditAndOutbox(runner, {
        actorId,
        setupId: inserted[0].id,
        step: p.step,
        libraryId: p.libraryId,
      });
      return {
        id: inserted[0].id,
        libraryId: p.libraryId,
        currentStep: p.step,
        completedSteps: Array.from({ length: Math.min(4, Math.max(1, p.step)) }, (_, i) => i + 1),
        skipped: false,
        completed: p.step >= 4,
        revision: inserted[0].revision,
      };
    });
  }

  /**
   * @description Executes findByLibraryId operation.
   * @returns Promise resolving to the operation result.
   */
  async findByLibraryId(libraryId: string): Promise<OnboardingSetupDomainRecord | null> {
    if (!this.dataSource?.isInitialized) {
      throw new SuperadminLibrariesOnboardingSetupException(
        'ONBOARDING.REPOSITORY.UNAVAILABLE',
        'PostgreSQL DataSource is required for loading onboarding setup progress.',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(libraryId);
    if (!isUuid) {
      return null;
    }
    const rows = (await this.dataSource.query(
      `SELECT id::text, library_id::text, revision, library_name, address, city, gst, seat_count, seat_prefix, shift_draft, plan_draft
       FROM public.superadmin_libraries_onboarding_setups
       WHERE (library_id = $1::uuid OR id = $1::uuid) AND deleted_at IS NULL
       ORDER BY created_at DESC LIMIT 1`,
      [libraryId],
    )) as {
      id: string;
      library_id: string | null;
      revision: number;
      library_name?: string | null;
      address?: string | null;
      city?: string | null;
      gst?: string | null;
      seat_count?: number | null;
      seat_prefix?: string | null;
      shift_draft?: { name: string; start: string; end: string }[] | null;
      plan_draft?: { name: string; days: number; price: number }[] | null;
    }[];
    if (rows.length === 0) return null;
    const row = rows[0];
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
      libraryId: row.library_id ?? libraryId,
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
      ...(typeof row.seat_count === 'number'
        ? { seats: { count: row.seat_count, prefix: row.seat_prefix ?? '' } }
        : {}),
      ...(Array.isArray(row.plan_draft) ? { plans: { plans: row.plan_draft } } : {}),
    };
  }
}
