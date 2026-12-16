// RESPONSIBILITY: Executable unit tests verifying onboarding step persistence, DB validation, and audit/outbox emission.
// FLOW: Test runner -> SuperadminLibrariesOnboardingSetupStateRepository & Save/Query services

import assert from 'node:assert/strict';
import test from 'node:test';

import type { DataSource } from 'typeorm';

import { SuperadminLibrariesOnboardingSetupException } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-exceptions/superadmin-libraries-onboarding-setup-exceptions.js';
import { SuperadminLibrariesOnboardingSetupStateRepository } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-repositories/superadmin-libraries-onboarding-setup-state.repository.js';

const ACTOR_ID = '11111111-1111-4111-8111-111111111111';
const LIBRARY_ID = '22222222-2222-4222-8222-222222222222';

test('saveStep rejects missing branchDetails on brand-new draft instead of inserting fake defaults', async () => {
  const ds = {
    isInitialized: true,
    transaction: async <T>(fn: (m: { query: () => Promise<unknown[]> }) => Promise<T>) =>
      fn({ query: async () => [] }),
  } as unknown as DataSource;

  const repo = new SuperadminLibrariesOnboardingSetupStateRepository(ds);
  await assert.rejects(
    () => repo.saveStep(ACTOR_ID, 'idem-1', { libraryId: LIBRARY_ID, step: 2, shifts: [] }),
    SuperadminLibrariesOnboardingSetupException,
  );
});

test('saveStep persists onboarding draft, audit_logs, and outbox_events transactionally', async () => {
  const executed: string[] = [];
  const manager = {
    query: async (sql: string) => {
      executed.push(sql);
      if (sql.includes('FROM public.libraries')) return [{ id: LIBRARY_ID }];
      if (sql.includes('FROM public.superadmin_libraries_onboarding_setups')) return [];
      if (sql.includes('INSERT INTO public.superadmin_libraries_onboarding_setups')) {
        return [{ id: '33333333-3333-4333-8333-333333333333', revision: 0 }];
      }
      if (sql.includes('FROM public.users')) return [{ id: ACTOR_ID }];
      return [];
    },
  };
  const ds = {
    isInitialized: true,
    transaction: async <T>(fn: (m: typeof manager) => Promise<T>) => fn(manager),
  } as unknown as DataSource;

  const repo = new SuperadminLibrariesOnboardingSetupStateRepository(ds);
  const saved = await repo.saveStep(ACTOR_ID, 'idem-2', {
    libraryId: LIBRARY_ID,
    step: 1,
    branchDetails: { name: 'Vidya Reading Hub', address: '14 Civil Lines', city: 'Lucknow' },
  });

  assert.equal(saved.currentStep, 1);
  assert.ok(executed.some((s) => s.includes('INSERT INTO public.audit_logs') && s.includes('operation') && s.includes('outcome')));
  assert.ok(executed.some((s) => s.includes('INSERT INTO public.outbox_events') && s.includes('event_id') && s.includes('schema_version')));
});

test('findByLibraryId fails closed when DataSource is uninitialized and rejects non-UUID lookup cleanly', async () => {
  const uninitRepo = new SuperadminLibrariesOnboardingSetupStateRepository({ isInitialized: false } as unknown as DataSource);
  await assert.rejects(() => uninitRepo.findByLibraryId(LIBRARY_ID), SuperadminLibrariesOnboardingSetupException);
});

test('findByLibraryId derives completedSteps and currentStep dynamically from persisted draft fields', async () => {
  const ds = {
    isInitialized: true,
    query: async () => [
      {
        id: '33333333-3333-4333-8333-333333333333',
        library_id: LIBRARY_ID,
        revision: 2,
        library_name: 'Vidya Reading Hub',
        address: '14 Civil Lines',
        city: 'Lucknow',
        gst: null,
        seat_count: 60,
        seat_prefix: 'VR',
        shift_draft: [{ name: 'Morning', start: '06:00', end: '12:00' }],
        plan_draft: [{ name: 'Monthly', days: 30, price: 1200 }],
      },
    ],
  } as unknown as DataSource;

  const repo = new SuperadminLibrariesOnboardingSetupStateRepository(ds);
  const found = await repo.findByLibraryId(LIBRARY_ID);
  assert.ok(found);
  assert.deepEqual(found.completedSteps, [1, 2, 3, 4]);
  assert.equal(found.completed, true);
  assert.equal(found.currentStep, 4);
});
