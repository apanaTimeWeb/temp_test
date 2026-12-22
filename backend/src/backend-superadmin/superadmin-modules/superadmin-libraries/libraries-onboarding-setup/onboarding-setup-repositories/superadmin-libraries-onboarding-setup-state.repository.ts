// RESPONSIBILITY: PostgreSQL persistence repository for libraries-onboarding-setup state read/write ports.
// FLOW: services -> SuperadminLibrariesOnboardingSetupStateRepository -> PostgreSQL (libraries, superadmin_libraries_onboarding_setups)

import { randomUUID } from 'node:crypto';

import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { DataSource } from 'typeorm';

import { extractReturningRows } from '@/backend-superadmin/superadmin-core/superadmin-utils/normalize-pg-rows.js';

import { SUPERADMIN_LIBRARIES_ONBOARDING_SETUP_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-constants/superadmin-libraries-onboarding-setup-constants.js';
import { SuperadminLibrariesOnboardingSetupException } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-exceptions/superadmin-libraries-onboarding-setup-exceptions.js';
import {
  ONBOARDING_UUID_PATTERN,
  buildSaveResult,
  mapOnboardingPgError,
  mapOnboardingStateRow,
  persistOnboardingAuditAndOutbox,
  runWithOptionalTransaction,
  type OnboardingStateDbRow,
  type SaveStepPayloadInput,
} from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-repositories/superadmin-libraries-onboarding-setup-state-helpers.js';
import type { OnboardingStateWritePort } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-services/superadmin-libraries-onboarding-setup-onboarding-save.service.js';
import type { OnboardingStateReadPort } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-services/superadmin-libraries-onboarding-setup-onboarding-state-query.service.js';
import type { OnboardingSetupDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-types/superadmin-libraries-onboarding-setup-types.js';

@Injectable()
export class SuperadminLibrariesOnboardingSetupStateRepository
  implements OnboardingStateWritePort, OnboardingStateReadPort
{
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  private assertDataSource(): DataSource {
    if (!this.dataSource?.isInitialized) {
      throw new SuperadminLibrariesOnboardingSetupException(
        SUPERADMIN_LIBRARIES_ONBOARDING_SETUP_CONSTANTS.ERROR_CODES.REPOSITORY_UNAVAILABLE,
        'PostgreSQL DataSource is required for onboarding setup persistence.',
        HttpStatus.INTERNAL_SERVER_ERROR,
        'errors.onboarding_repository_unavailable',
      );
    }
    return this.dataSource;
  }

  /**
   * @description Executes saveStep operation transactionally with audit_logs and outbox_events.
   * @returns Promise resolving to the persisted OnboardingSetupDomainRecord.
   */
  async saveStep(
    actorId: string,
    _idempotencyKey: string,
    payload: unknown,
    requestId?: string,
  ): Promise<OnboardingSetupDomainRecord> {
    const ds = this.assertDataSource();
    const p = payload as SaveStepPayloadInput;
    const codes = SUPERADMIN_LIBRARIES_ONBOARDING_SETUP_CONSTANTS.ERROR_CODES;

    try {
      return await runWithOptionalTransaction(ds, async (runner) => {
        const libExists = extractReturningRows<{ id: string }>(
          await runner.query('SELECT id FROM public.libraries WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1', [p.libraryId]),
        );
        const fkLibraryId = libExists.length > 0 ? p.libraryId : null;
        const existing = extractReturningRows<{ id: string; revision: number }>(
          await runner.query(
            `SELECT id::text, revision FROM public.superadmin_libraries_onboarding_setups
             WHERE (library_id = $1::uuid OR id = $1::uuid) AND deleted_at IS NULL
             ORDER BY created_at DESC, id DESC LIMIT 1`,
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
          if (updated.length === 0) {
            throw new SuperadminLibrariesOnboardingSetupException(
              codes.CONFLICT,
              'Onboarding draft was modified or removed concurrently.',
              HttpStatus.CONFLICT,
              'errors.onboarding_draft_conflict',
            );
          }
          await persistOnboardingAuditAndOutbox(runner, { actorId, setupId: updated[0].id, step: p.step, libraryId: p.libraryId, fkLibraryId, requestId });
          return buildSaveResult(updated[0].id, p.libraryId, p.step, updated[0].revision);
        }

        if (!p.branchDetails) {
          throw new SuperadminLibrariesOnboardingSetupException(
            codes.VALIDATION_FAILED,
            'Step 1 branch details are required before initializing an onboarding draft.',
            HttpStatus.BAD_REQUEST,
            'errors.validation_dto_failed',
          );
        }

        if (!fkLibraryId) {
          const softDeleted = extractReturningRows<{ id: string }>(
            await runner.query(
              'SELECT id::text FROM public.superadmin_libraries_onboarding_setups WHERE id = $1::uuid AND deleted_at IS NOT NULL LIMIT 1',
              [p.libraryId],
            ),
          );
          if (softDeleted.length > 0) {
            throw new SuperadminLibrariesOnboardingSetupException(
              codes.CONFLICT,
              'Onboarding draft with this identifier has been archived.',
              HttpStatus.CONFLICT,
              'errors.onboarding_draft_conflict',
            );
          }
        }

        const id = fkLibraryId ? randomUUID() : p.libraryId;
        const shifts = JSON.stringify(p.shifts ?? [{ name: 'Default Shift', start: '06:00', end: '14:00' }]);
        const plans = JSON.stringify(p.plans ?? [{ name: 'Standard', days: 30, price: 0 }]);
        const inserted = extractReturningRows<{ id: string; revision: number }>(
          await runner.query(
            `INSERT INTO public.superadmin_libraries_onboarding_setups
              (id, library_id, created_by_id, library_name, address, city, gst, seat_count, seat_prefix, shift_draft, plan_draft, workflow_view, revision)
             VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, $6, $7, $8, $9, $10::jsonb, $11::jsonb, 'overview', 0)
             RETURNING id::text, revision`,
            [id, fkLibraryId, actorId, p.branchDetails.name, p.branchDetails.address, p.branchDetails.city, p.branchDetails.gst ?? null, p.seats?.count ?? 1, p.seats?.prefix ?? 'S', shifts, plans],
          ),
        );
        if (inserted.length === 0) {
          throw new SuperadminLibrariesOnboardingSetupException(
            codes.PERSISTENCE_FAILED,
            'Onboarding draft insert returned no persisted record.',
            HttpStatus.INTERNAL_SERVER_ERROR,
            'errors.onboarding_persistence_failed',
          );
        }
        await persistOnboardingAuditAndOutbox(runner, { actorId, setupId: inserted[0].id, step: p.step, libraryId: p.libraryId, fkLibraryId, requestId });
        return buildSaveResult(inserted[0].id, p.libraryId, p.step, inserted[0].revision);
      });
    } catch (error) {
      mapOnboardingPgError(error);
    }
  }

  /**
   * @description Loads active onboarding draft by library_id or draft id.
   * @returns Promise resolving to OnboardingSetupDomainRecord or null.
   */
  async findByLibraryId(libraryId: string): Promise<OnboardingSetupDomainRecord | null> {
    const ds = this.assertDataSource();
    if (!ONBOARDING_UUID_PATTERN.test(libraryId)) {
      return null;
    }
    try {
      const rows = (await ds.query(
        `SELECT id::text, library_id::text, revision, library_name, address, city, gst, seat_count, seat_prefix, shift_draft, plan_draft
         FROM public.superadmin_libraries_onboarding_setups
         WHERE (library_id = $1::uuid OR id = $1::uuid) AND deleted_at IS NULL
         ORDER BY created_at DESC, id DESC LIMIT 1`,
        [libraryId],
      )) as OnboardingStateDbRow[];
      if (rows.length === 0) return null;
      return mapOnboardingStateRow(rows[0], libraryId);
    } catch (error) {
      mapOnboardingPgError(error);
    }
  }
}
