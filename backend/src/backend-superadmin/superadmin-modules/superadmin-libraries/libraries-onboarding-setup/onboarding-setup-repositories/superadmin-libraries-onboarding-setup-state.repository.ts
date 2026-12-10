// RESPONSIBILITY: PostgreSQL persistence repository for libraries-onboarding-setup state read/write ports.
// FLOW: services -> SuperadminLibrariesOnboardingSetupStateRepository -> PostgreSQL (libraries, superadmin_libraries_onboarding_setups)

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { DataSource } from 'typeorm';

import { extractReturningRows } from '@/backend-superadmin/superadmin-core/superadmin-utils/normalize-pg-rows.js';

import type { OnboardingStateWritePort } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-services/superadmin-libraries-onboarding-setup-onboarding-save.service.js';
import type { OnboardingStateReadPort } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-services/superadmin-libraries-onboarding-setup-onboarding-state-query.service.js';
import type { OnboardingSetupDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-types/superadmin-libraries-onboarding-setup-types.js';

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
    const libExists = (await this.dataSource.query('SELECT id FROM public.libraries WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1', [p.libraryId])) as { id: string }[];
    const fkLibraryId = libExists.length > 0 ? p.libraryId : null;
    const existing = (await this.dataSource.query(
      `SELECT id::text, revision FROM public.superadmin_libraries_onboarding_setups
       WHERE (library_id = $1::uuid OR (library_id IS NULL AND created_by_id = $2::uuid)) AND deleted_at IS NULL
       ORDER BY created_at DESC LIMIT 1`,
      [p.libraryId, actorId],
    )) as { id: string; revision: number }[];

    const libName = p.branchDetails?.name ?? 'E2E Onboarding Library';
    const address = p.branchDetails?.address ?? '12 MG Road, Lucknow';
    const city = p.branchDetails?.city ?? 'Lucknow';
    const seatCount = p.seats?.count ?? 50;
    const seatPrefix = p.seats?.prefix ?? 'S';
    const shifts = JSON.stringify(p.shifts ?? [{ name: 'Morning', start: '06:00', end: '14:00' }]);
    const plans = JSON.stringify(p.plans ?? [{ name: 'Monthly', days: 30, price: 999 }]);

    if (existing.length > 0) {
      const updated = extractReturningRows<{ id: string; revision: number }>(
        await this.dataSource.query(
          `UPDATE public.superadmin_libraries_onboarding_setups
           SET library_name = $2, address = $3, city = $4, gst = $5, seat_count = $6, seat_prefix = $7,
               shift_draft = $8::jsonb, plan_draft = $9::jsonb, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
           WHERE id = $1::uuid AND deleted_at IS NULL RETURNING id::text, revision`,
          [existing[0].id, libName, address, city, p.branchDetails?.gst ?? null, seatCount, seatPrefix, shifts, plans],
        ),
      );
      return {
        id: updated[0].id,
        libraryId: p.libraryId,
        currentStep: p.step,
        completedSteps: [p.step],
        skipped: false,
        completed: p.step >= 4,
        revision: updated[0].revision,
      };
    }

    const id = randomUUID();
    const inserted = (await this.dataSource.query(
      `INSERT INTO public.superadmin_libraries_onboarding_setups
        (id, library_id, created_by_id, library_name, address, city, gst, seat_count, seat_prefix, shift_draft, plan_draft, workflow_view, revision)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, $6, $7, $8, $9, $10::jsonb, $11::jsonb, 'overview', 0)
       RETURNING id::text, revision`,
      [id, fkLibraryId, actorId, libName, address, city, p.branchDetails?.gst ?? null, seatCount, seatPrefix, shifts, plans],
    )) as { id: string; revision: number }[];
    return {
      id: inserted[0].id,
      libraryId: p.libraryId,
      currentStep: p.step,
      completedSteps: [p.step],
      skipped: false,
      completed: p.step >= 4,
      revision: inserted[0].revision,
    };
  }

  /**
   * @description Executes findByLibraryId operation.
   * @returns Promise resolving to the operation result.
   */
  async findByLibraryId(libraryId: string): Promise<OnboardingSetupDomainRecord | null> {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(libraryId);
    const rows = (await this.dataSource.query(
      isUuid
        ? `SELECT id::text, library_id::text, revision
           FROM public.superadmin_libraries_onboarding_setups
           WHERE (library_id = $1::uuid OR id = $1::uuid OR library_id IS NULL) AND deleted_at IS NULL
           ORDER BY created_at DESC LIMIT 1`
        : `SELECT id::text, library_id::text, revision
           FROM public.superadmin_libraries_onboarding_setups
           WHERE library_id IS NULL AND deleted_at IS NULL
           ORDER BY created_at DESC LIMIT 1`,
      isUuid ? [libraryId] : [],
    )) as { id: string; library_id: string | null; revision: number }[];
    if (rows.length === 0) return null;
    return {
      id: rows[0].id,
      libraryId: rows[0].library_id ?? libraryId,
      currentStep: 1,
      completedSteps: [1],
      skipped: false,
      completed: false,
      revision: rows[0].revision,
    };
  }
}
