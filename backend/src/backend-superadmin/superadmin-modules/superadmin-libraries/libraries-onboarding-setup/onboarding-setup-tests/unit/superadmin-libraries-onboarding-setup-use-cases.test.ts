// RESPONSIBILITY: Behavioral unit tests for libraries-onboarding-setup & profile-configuration use-cases (Rule 101).
// FLOW: tsc + node --test -> superadmin-libraries-onboarding-setup-use-cases.test.ts -> verifies DTO, auth, & RAG.

import test from 'node:test';
import assert from 'node:assert/strict';

import { SuperadminLibrariesOnboardingSetupAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-services/superadmin-libraries-onboarding-setup-authorization.service.js';
import { SuperadminLibrariesOnboardingSetupOnboardingStateQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-services/superadmin-libraries-onboarding-setup-onboarding-state-query.service.js';
import { SuperadminLibrariesOnboardingSetupOnboardingSaveService } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-services/superadmin-libraries-onboarding-setup-onboarding-save.service.js';

test('onboarding query & save services enforce DTO validation, auth, and RAG projection', async () => {
  const auth = new SuperadminLibrariesOnboardingSetupAuthorizationService();
  const actor = { actorId: 'a1', sessionId: 's1', requestId: 'r1', expiresAtMs: Date.now() + 60_000 };
  const record = {
    id: '44444444-4444-4444-8444-444444444401',
    libraryId: '33333333-3333-4333-8333-333333333301',
    currentStep: 2,
    completedSteps: [1],
    skipped: false,
    completed: false,
    revision: 1,
  };

  const queryService = new SuperadminLibrariesOnboardingSetupOnboardingStateQueryService(auth, {
    async findByLibraryId(libId) {
      return libId === record.libraryId ? record : null;
    },
  });
  const json = await queryService.getStateJson(actor, record.libraryId);
  assert.equal(json.data.currentStep, 2);

  const rag = await queryService.getStateRag(actor, record.libraryId);
  assert.match(rag, /Current Step: 2 \/ 4/);

  const saveService = new SuperadminLibrariesOnboardingSetupOnboardingSaveService(auth, {
    async saveStep() {
      return record;
    },
  });
  await assert.rejects(
    saveService.execute(actor, '11111111-1111-4111-8111-111111111111', { libraryId: 'bad', step: 99 }),
    /validation/i,
  );
  const saved = await saveService.execute(actor, '11111111-1111-4111-8111-111111111111', {
    libraryId: record.libraryId,
    step: 2,
    shifts: [{ name: 'Morning', start: '06:00', end: '12:00' }],
  });
  assert.equal(saved.success, true);

  // Non-UUID libraryId rejected with 400
  await assert.rejects(
    () => queryService.getStateJson(actor, 'not-a-uuid'),
    /valid UUID/i,
  );
  await assert.rejects(
    () => queryService.getStateRag(actor, 'not-a-uuid'),
    /valid UUID/i,
  );

  // Expired/missing expiry fails closed with 403
  assert.throws(
    () => auth.assertAuthorized({ actorId: 'a1', sessionId: 's1', requestId: 'r1', expiresAtMs: 0 }),
    /expired/i,
  );

  // >100 shifts rejected to match DB CHECK constraint
  await assert.rejects(
    () =>
      saveService.execute(actor, '11111111-1111-4111-8111-111111111111', {
        libraryId: record.libraryId,
        step: 2,
        shifts: Array.from({ length: 101 }, (_, i) => ({ name: `S${i}`, start: '06:00', end: '07:00' })),
      }),
    /validation/i,
  );
});
